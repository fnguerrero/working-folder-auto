// Mediciones del escrito. Necesita la variable PAG_CONN apuntando a un SQL Server DESCARTABLE:
// borra y vuelve a crear la base "PaginacionCrono".
using System.Data.Common;
using System.Diagnostics;
using System.Globalization;
using System.Text.Json;
using System.Xml.Linq;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;

var connBase = Environment.GetEnvironmentVariable("PAG_CONN")
    ?? throw new InvalidOperationException("Falta la variable de entorno PAG_CONN.");
var conn = new SqlConnectionStringBuilder(connBase) { InitialCatalog = "PaginacionCrono" }.ConnectionString;
var salida = args.Length > 0 ? args[0] : "resultados.json";

const int Filas = 1_000_000;
const int Tam = 20;
const int ClienteGrande = 7;

var captura = new Captura();
var opciones = new DbContextOptionsBuilder<Tienda>().UseSqlServer(conn, o => o.CommandTimeout(300))
    .AddInterceptors(captura).Options;

var res = new Dictionary<string, object?>();

// ---------- carga ----------
await Sql(new SqlConnectionStringBuilder(connBase) { InitialCatalog = "master" }.ConnectionString, """
    IF DB_ID('PaginacionCrono') IS NOT NULL
    BEGIN ALTER DATABASE PaginacionCrono SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE PaginacionCrono; END;
    CREATE DATABASE PaginacionCrono;
    ALTER DATABASE PaginacionCrono SET RECOVERY SIMPLE;
    """);

// 10 pedidos comparten cada Fecha. El cliente 7 es un mayorista con 1 de cada 10 pedidos.
await Sql(conn, $"""
    CREATE TABLE dbo.Pedidos(
        Id int IDENTITY(1,1) NOT NULL CONSTRAINT PK_Pedidos PRIMARY KEY CLUSTERED,
        ClienteId int NOT NULL, Fecha datetime2(3) NOT NULL, Estado tinyint NOT NULL,
        Total decimal(12,2) NOT NULL, Observacion nvarchar(100) NOT NULL);

    INSERT INTO dbo.Pedidos WITH (TABLOCK) (ClienteId, Fecha, Estado, Total, Observacion)
    SELECT CASE WHEN n % 10 = 0 THEN {ClienteGrande} ELSE 100 + (n * 7919) % 20000 END,
           DATEADD(SECOND, ((n - 1) / 10) * 300, '2025-01-01'),
           (n * 31) % 5,
           (n * 37) % 100000 / 100.0,
           REPLICATE(N'x', 100)
    FROM (SELECT TOP ({Filas}) CAST(ROW_NUMBER() OVER (ORDER BY (SELECT NULL)) AS bigint) AS n
          FROM sys.all_objects a CROSS JOIN sys.all_objects b CROSS JOIN sys.all_objects c) t
    ORDER BY n;
    """);

const string IxFecha = "CREATE INDEX IX_Pedidos_Fecha ON dbo.Pedidos(Fecha DESC, Id DESC) INCLUDE (ClienteId, Estado, Total);";
const string IxFechaSinInclude = "CREATE INDEX IX_Pedidos_Fecha ON dbo.Pedidos(Fecha DESC, Id DESC);";
const string IxCliente = "CREATE INDEX IX_Pedidos_Cliente ON dbo.Pedidos(ClienteId, Fecha DESC, Id DESC) INCLUDE (Estado, Total);";
const string SinIxFecha = "DROP INDEX IF EXISTS IX_Pedidos_Fecha ON dbo.Pedidos;";
await Sql(conn, IxFecha + " UPDATE STATISTICS dbo.Pedidos WITH FULLSCAN;");

res["entorno"] = new
{
    sqlServer = await Escalar<string>(conn, "SELECT CAST(SERVERPROPERTY('ProductVersion') AS nvarchar(50))"),
    cpu = await Escalar<int>(conn, "SELECT cpu_count FROM sys.dm_os_sys_info"),
    efCore = typeof(DbContext).Assembly.GetName().Version!.ToString(3),
    dotnet = Environment.Version.ToString(),
    filas = Filas,
    tamPagina = Tam,
    paginasTabla = await Escalar<long>(conn, "SELECT SUM(used_page_count) FROM sys.dm_db_partition_stats WHERE object_id=OBJECT_ID('dbo.Pedidos') AND index_id=1"),
    paginasIxFecha = await Escalar<long>(conn, "SELECT SUM(used_page_count) FROM sys.dm_db_partition_stats WHERE object_id=OBJECT_ID('dbo.Pedidos') AND index_id>1")
};

// Cursor = la fila que quedó justo antes del salto (se busca fuera de la medición).
var cursores = new Dictionary<int, Cursor>();
int[] saltos = [0, 1_000, 10_000, 100_000, 500_000, 999_000];
await using (var db = new Tienda(opciones))
    foreach (var s in saltos.Where(s => s > 0))
    {
        var f = await db.Pedidos.AsNoTracking().EnOrden().Skip(s - 1).Take(1).Select(p => new { p.Fecha, p.Id }).SingleAsync();
        cursores[s] = new Cursor(f.Fecha, f.Id);
    }

Func<Tienda, Task> Offset(int salto) => db => db.Pedidos.AsNoTracking().EnOrden().Skip(salto).Take(Tam).ADto().ToListAsync();
Func<Tienda, Task> Keyset(int salto) => db => salto == 0
    ? db.Pedidos.AsNoTracking().EnOrden().Take(Tam).ADto().ToListAsync()
    : db.Pedidos.AsNoTracking().DespuesDe(cursores[salto]).EnOrden().Take(Tam).ADto().ToListAsync();
Func<Tienda, Task> KeysetOr(int salto) => db =>
{
    var c = cursores[salto];
    return db.Pedidos.AsNoTracking().Where(p => p.Fecha < c.Fecha || (p.Fecha == c.Fecha && p.Id < c.Id))
        .EnOrden().Take(Tam).ADto().ToListAsync();
};

// ---------- 1. OFFSET vs keyset con índice cubriente ----------
var cap1 = new List<object>();
foreach (var s in saltos)
    cap1.Add(new { salto = s, offset = await Medir(Offset(s)), keyset = await Medir(Keyset(s)), keysetOr = s == 0 ? null : await Medir(KeysetOr(s)) });
res["offsetVsKeyset"] = cap1;

// ---------- 2. índices ----------
var cap2 = new List<object>();
foreach (var (nombre, ddl) in new[] { ("sin índice", SinIxFecha), ("solo la clave", SinIxFecha + IxFechaSinInclude), ("cubriente", SinIxFecha + IxFecha) })
{
    await Sql(conn, ddl);
    foreach (var s in new[] { 0, 1_000, 10_000, 100_000, 500_000 })
        cap2.Add(new { indice = nombre, salto = s, offset = await Medir(Offset(s)), keyset = await Medir(Keyset(s)) });
}
res["indices"] = cap2;

// El mismo OFFSET grande sin reusar el plan que se compiló para la primera página.
await Sql(conn, SinIxFecha + IxFechaSinInclude);
{
    var (sql, ps) = await Capturar(Offset(500_000));
    res["soloClaveRecompilado"] = await MedirSql(sql + " OPTION (RECOMPILE)", ps);
}
await Sql(conn, SinIxFecha + IxFecha);

// Direcciones mezcladas: ORDER BY Fecha DESC, Id ASC
var medio = cursores[500_000];
res["direcciones"] = new
{
    descDesc = await Medir(db => db.Pedidos.AsNoTracking().EnOrden().Take(Tam).ADto().ToListAsync()),
    ascAsc = await Medir(db => db.Pedidos.AsNoTracking().OrderBy(p => p.Fecha).ThenBy(p => p.Id).Take(Tam).ADto().ToListAsync()),
    descAsc = await Medir(db => db.Pedidos.AsNoTracking().OrderByDescending(p => p.Fecha).ThenBy(p => p.Id).Take(Tam).ADto().ToListAsync())
};

// Filtro + orden
async Task<object> Filtrado() => new
{
    offset0 = await Medir(db => db.Pedidos.AsNoTracking().Where(p => p.ClienteId == 1234).EnOrden().Take(Tam).ADto().ToListAsync()),
    mayorista = await Medir(db => db.Pedidos.AsNoTracking().Where(p => p.ClienteId == ClienteGrande).EnOrden().Take(Tam).ADto().ToListAsync()),
    mayoristaKeyset = await Medir(db => db.Pedidos.AsNoTracking().Where(p => p.ClienteId == ClienteGrande).DespuesDe(medio).EnOrden().Take(Tam).ADto().ToListAsync()),
    mayoristaOffset = await Medir(db => db.Pedidos.AsNoTracking().Where(p => p.ClienteId == ClienteGrande).EnOrden().Skip(50_000).Take(Tam).ADto().ToListAsync()),
    countCliente = await Medir(db => db.Pedidos.CountAsync(p => p.ClienteId == 1234))
};
var sinIxCliente = await Filtrado();
await Sql(conn, IxCliente);
var conIxCliente = await Filtrado();
res["filtro"] = new { soloIxFecha = sinIxCliente, conIxCliente };

// ---------- 3. COUNT ----------
res["count"] = new
{
    total = await Medir(db => db.Pedidos.CountAsync()),
    porEstadoSinIndice = await Medir(db => db.Pedidos.CountAsync(p => p.Estado == 3)),
    porClienteGrande = await Medir(db => db.Pedidos.CountAsync(p => p.ClienteId == ClienteGrande)),
    porClienteChico = await Medir(db => db.Pedidos.CountAsync(p => p.ClienteId == 1234)),
    topeMil = await Medir(db => db.Pedidos.Where(p => p.Estado == 3).Take(1001).CountAsync()),
    pedirUnaDeMas = await Medir(db => db.Pedidos.AsNoTracking().EnOrden().Take(Tam + 1).ADto().ToListAsync()),
    over = await MedirSql($"""
        SELECT Id, ClienteId, Fecha, Estado, Total, COUNT(*) OVER() AS Cuantos
        FROM dbo.Pedidos ORDER BY Fecha DESC, Id DESC OFFSET 0 ROWS FETCH NEXT {Tam} ROWS ONLY;
        """),
    metadatos = await MedirSql("SELECT SUM(row_count) FROM sys.dm_db_partition_stats WHERE object_id = OBJECT_ID('dbo.Pedidos') AND index_id IN (0,1);")
};

// ---------- 4. recorrer 100.000 filas de a 500 ----------
{
    await using var db = new Tienda(opciones);
    const int lote = 500, total = 100_000;
    var reloj = Stopwatch.StartNew();
    var vistos = new HashSet<int>();
    for (var s = 0; s < total; s += lote)
        foreach (var p in await db.Pedidos.AsNoTracking().EnOrden().Skip(s).Take(lote).ADto().ToListAsync()) vistos.Add(p.Id);
    var msOffset = reloj.Elapsed.TotalMilliseconds;
    var unicosOffset = vistos.Count;

    reloj.Restart();
    vistos.Clear();
    Cursor? cur = null;
    while (vistos.Count < total)
    {
        var q = db.Pedidos.AsNoTracking();
        if (cur is { } c) q = q.DespuesDe(c);
        var filas = await q.EnOrden().ADto().Take(lote).ToListAsync();
        foreach (var p in filas) vistos.Add(p.Id);
        cur = new Cursor(filas[^1].Fecha, filas[^1].Id);
    }
    var msKeyset = reloj.Elapsed.TotalMilliseconds;
    var lectOffset = 0L; var lectKeyset = 0L;
    // lecturas totales: se miden aparte para no ensuciar el reloj
    cur = null;
    for (var s = 0; s < total; s += lote)
    {
        lectOffset += (await Medir(x => x.Pedidos.AsNoTracking().EnOrden().Skip(s).Take(lote).ADto().ToListAsync(), 1)).lecturas;
        var desde = cur;
        lectKeyset += (await Medir(x => (desde is { } c ? x.Pedidos.AsNoTracking().DespuesDe(c) : x.Pedidos.AsNoTracking()).EnOrden().ADto().Take(lote).ToListAsync(), 1)).lecturas;
        var u = await db.Pedidos.AsNoTracking().EnOrden().Skip(s + lote - 1).Take(1).ADto().SingleAsync();
        cur = new Cursor(u.Fecha, u.Id);
    }
    res["recorrido"] = new { filas = total, lote, msOffset = Math.Round(msOffset), msKeyset = Math.Round(msKeyset), lectOffset, lectKeyset, unicosOffset, unicosKeyset = vistos.Count };
}

// ---------- 5. orden no determinista ----------
async Task<object> Recorrer(Func<IQueryable<Pedido>, IQueryable<Pedido>> ordenar, int paginas, int tam)
{
    await using var db = new Tienda(opciones);
    var ids = new List<int>();
    for (var i = 0; i < paginas; i++)
        ids.AddRange(await ordenar(db.Pedidos.AsNoTracking()).Skip(i * tam).Take(tam).Select(p => p.Id).ToListAsync());
    return new { pedidas = ids.Count, distintas = ids.Distinct().Count(), repetidas = ids.Count - ids.Distinct().Count() };
}
res["desempate"] = new
{
    porEstado = await Recorrer(q => q.OrderBy(p => p.Estado), 200, 20),
    porEstadoConId = await Recorrer(q => q.OrderBy(p => p.Estado).ThenBy(p => p.Id), 200, 20),
    porFecha = await Recorrer(q => q.OrderByDescending(p => p.Fecha), 200, 7),
    porFechaConId = await Recorrer(q => q.EnOrden(), 200, 7)
};

// El mismo ORDER BY Fecha cuando ningún índice da el desempate de regalo.
await Sql(conn, SinIxFecha);
res["desempateSinIndice"] = new
{
    porFecha = await Recorrer(q => q.OrderByDescending(p => p.Fecha), 50, 7),
    porFechaConId = await Recorrer(q => q.EnOrden(), 50, 7)
};
await Sql(conn, IxFecha);

// Altas y bajas entre la página 1 y la 2
{
    await using var db = new Tienda(opciones);
    var p1 = await db.Pedidos.PaginarAsync(null, Tam);
    Cursor.TryLeer(p1.Siguiente, out var c);

    await using (var tx = await db.Database.BeginTransactionAsync())
    {
        for (var i = 0; i < 5; i++)
            db.Pedidos.Add(new Pedido { ClienteId = 1, Fecha = new DateTime(2030, 1, 1).AddSeconds(i), Observacion = "nuevo" });
        await db.SaveChangesAsync();
        var off = await db.Pedidos.AsNoTracking().EnOrden().Skip(Tam).Take(Tam).Select(p => p.Id).ToListAsync();
        var key = await db.Pedidos.PaginarAsync(c, Tam);
        res["altas"] = new { insertadas = 5, repetidasOffset = off.Intersect(p1.Items.Select(x => x.Id)).Count(), repetidasKeyset = key.Items.Select(x => x.Id).Intersect(p1.Items.Select(x => x.Id)).Count() };
        await tx.RollbackAsync();
    }
    db.ChangeTracker.Clear();
    await using (var tx = await db.Database.BeginTransactionAsync())
    {
        var esperadas = await db.Pedidos.AsNoTracking().EnOrden().Skip(Tam).Take(Tam).Select(p => p.Id).ToListAsync();
        var borrar = p1.Items.Take(5).Select(x => x.Id).ToList();
        await db.Pedidos.Where(p => borrar.Contains(p.Id)).ExecuteDeleteAsync();
        var off = await db.Pedidos.AsNoTracking().EnOrden().Skip(Tam).Take(Tam).Select(p => p.Id).ToListAsync();
        var key = await db.Pedidos.PaginarAsync(c, Tam);
        res["bajas"] = new { borradas = 5, salteadasOffset = esperadas.Except(off).Count(), salteadasKeyset = esperadas.Except(key.Items.Select(x => x.Id)).Count() };
        await tx.RollbackAsync();
    }
}

// ---------- 6. comprobación del código recomendado ----------
{
    await using var db = new Tienda(opciones);
    var consulta = db.Pedidos.Where(p => p.ClienteId == 1234);
    var esperados = await consulta.EnOrden().Select(p => p.Id).ToListAsync();
    var vistos = new List<int>();
    string? siguiente = null;
    do
    {
        Cursor? desde = Cursor.TryLeer(siguiente, out var c) ? c : null;
        var pag = await consulta.PaginarAsync(desde, 7);
        vistos.AddRange(pag.Items.Select(x => x.Id));
        siguiente = pag.Siguiente;
    } while (siguiente is not null);

    var basura = new[] { null, "", "###", "aG9sYQ", new string('A', 500), "OTk5OTk5OTk5OTk5OTk5OTk5OTo1" };
    res["comprobacion"] = new
    {
        esperadas = esperados.Count,
        recorridas = vistos.Count,
        mismoOrden = esperados.SequenceEqual(vistos),
        cursoresInvalidosRechazados = basura.Count(b => !Cursor.TryLeer(b, out _)),
        cursoresInvalidosProbados = basura.Length
    };
}

res["sql"] = new
{
    offset = await Texto(Offset(100_000)),
    keyset = await Texto(Keyset(100_000)),
    keysetOr = await Texto(KeysetOr(100_000)),
    count = await Texto(db => db.Pedidos.CountAsync()),
    topeMil = await Texto(db => db.Pedidos.Where(p => p.Estado == 3).Take(1001).CountAsync())
};

File.WriteAllText(salida, JsonSerializer.Serialize(res, new JsonSerializerOptions { WriteIndented = true, Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping }));
Console.WriteLine("OK " + salida);

// ---------- herramientas ----------
async Task Sql(string cs, string sql)
{
    await using var cn = new SqlConnection(cs);
    await cn.OpenAsync();
    await using var cmd = new SqlCommand(sql, cn) { CommandTimeout = 900 };
    await cmd.ExecuteNonQueryAsync();
}

async Task<T> Escalar<T>(string cs, string sql)
{
    await using var cn = new SqlConnection(cs);
    await cn.OpenAsync();
    await using var cmd = new SqlCommand(sql, cn);
    return (T)(await cmd.ExecuteScalarAsync())!;
}

// Ejecuta la operación de EF y se queda con el comando que mandó.
async Task<(string Sql, SqlParameter[] Parametros)> Capturar(Func<Tienda, Task> op)
{
    await using var db = new Tienda(opciones);
    captura.Ultimo = null;
    await op(db);
    return captura.Ultimo!.Value;
}

async Task<string> Texto(Func<Tienda, Task> op)
{
    var (sql, ps) = await Capturar(op);
    var decl = string.Join("", ps.Select(p => $"-- {p.ParameterName} = {Convert.ToString(p.Value, CultureInfo.InvariantCulture)}\n"));
    return decl + sql.Replace("\r\n", "\n");
}

async Task<Medicion> Medir(Func<Tienda, Task> op, int veces = 7)
{
    var (sql, ps) = await Capturar(op);
    return await MedirSql(sql, ps, veces);
}

// Plan real (SET STATISTICS XML): lecturas lógicas, tiempo en el servidor y operadores.
// Se descarta la primera corrida y se toma la mediana del tiempo del resto.
async Task<Medicion> MedirSql(string sql, SqlParameter[]? ps = null, int veces = 7)
{
    await using var cn = new SqlConnection(conn);
    await cn.OpenAsync();
    await using (var on = new SqlCommand("SET STATISTICS XML ON", cn)) await on.ExecuteNonQueryAsync();

    var tiempos = new List<double>();
    Medicion m = null!;
    for (var i = 0; i <= veces; i++)
    {
        await using var cmd = new SqlCommand(sql, cn) { CommandTimeout = 300 };
        foreach (var p in ps ?? []) cmd.Parameters.Add((SqlParameter)((ICloneable)p).Clone());
        XDocument? plan = null;
        await using (var r = await cmd.ExecuteReaderAsync())
        {
            do
            {
                while (await r.ReadAsync())
                    if (r.GetName(0).Contains("Showplan")) plan = XDocument.Parse(r.GetString(0));
            } while (await r.NextResultAsync());
        }
        XNamespace ns = "http://schemas.microsoft.com/sqlserver/2004/07/showplan";
        var ops = plan!.Descendants(ns + "RelOp").ToList();
        // Las lecturas de cada operador son propias (no acumulan las de los hijos).
        var cont = ops.SelectMany(o => o.Elements(ns + "RunTimeInformation").Elements(ns + "RunTimeCountersPerThread")).ToList();
        long Suma(string a) => cont.Sum(c => (long?)c.Attribute(a) ?? 0);
        var t = plan.Descendants(ns + "QueryTimeStats").FirstOrDefault();
        if (i > 0) tiempos.Add((double?)t?.Attribute("ElapsedTime") ?? 0);
        m = new Medicion(Suma("ActualLogicalReads"), 0, Suma("ActualRowsRead"),
            (int?)plan.Descendants(ns + "QueryPlan").First().Attribute("DegreeOfParallelism") ?? 1,
            string.Join(" ← ", ops.Select(o => (string)o.Attribute("PhysicalOp")! +
                (o.Elements().Elements(ns + "Object").FirstOrDefault()?.Attribute("Index") is { } ix ? $" {ix.Value}" : ""))));
    }
    tiempos.Sort();
    return m with { ms = tiempos[tiempos.Count / 2] };
}

public sealed record Medicion(long lecturas, double ms, long filasLeidas, int dop, string plan);

public sealed class Tienda(DbContextOptions<Tienda> o) : DbContext(o)
{
    public DbSet<Pedido> Pedidos => Set<Pedido>();

    protected override void OnModelCreating(ModelBuilder b) => b.Entity<Pedido>(e =>
    {
        e.ToTable("Pedidos");
        e.Property(p => p.Fecha).HasColumnType("datetime2(3)");
        e.Property(p => p.Total).HasPrecision(12, 2);
        e.Property(p => p.Observacion).HasMaxLength(100);
    });
}

public sealed class Captura : DbCommandInterceptor
{
    public (string Sql, SqlParameter[] Parametros)? Ultimo;

    private void Guardar(DbCommand c) =>
        Ultimo = (c.CommandText, c.Parameters.Cast<SqlParameter>().Select(p => (SqlParameter)((ICloneable)p).Clone()).ToArray());

    public override ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(
        DbCommand command, CommandEventData eventData, InterceptionResult<DbDataReader> result, CancellationToken ct = default)
    {
        Guardar(command);
        return ValueTask.FromResult(result);
    }
}
