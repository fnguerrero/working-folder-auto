// El código que recomienda el escrito. Es el mismo que ejecuta Program.cs para medir.
using System.Buffers.Text;
using System.Text;
using Microsoft.EntityFrameworkCore;

public sealed class Pedido
{
    public int Id { get; set; }
    public int ClienteId { get; set; }
    public DateTime Fecha { get; set; }
    public byte Estado { get; set; }
    public decimal Total { get; set; }
    public string Observacion { get; set; } = "";
}

public sealed record PedidoDto(int Id, int ClienteId, DateTime Fecha, byte Estado, decimal Total);

public sealed record Pagina<T>(IReadOnlyList<T> Items, string? Siguiente);

/// <summary>Dónde terminó la página anterior: la clave completa del ORDER BY.</summary>
public readonly record struct Cursor(DateTime Fecha, int Id)
{
    public string Codificar() =>
        Base64Url.EncodeToString(Encoding.ASCII.GetBytes($"{Fecha.Ticks}:{Id}"));

    public static bool TryLeer(string? texto, out Cursor cursor)
    {
        cursor = default;
        if (string.IsNullOrEmpty(texto) || texto.Length > 100 || !Base64Url.IsValid(texto))
            return false;

        var partes = Encoding.ASCII.GetString(Base64Url.DecodeFromChars(texto)).Split(':');
        if (partes.Length != 2
            || !long.TryParse(partes[0], out var ticks)
            || ticks < 0 || ticks > DateTime.MaxValue.Ticks
            || !int.TryParse(partes[1], out var id))
            return false;

        cursor = new Cursor(new DateTime(ticks), id);
        return true;
    }
}

public static class Paginacion
{
    public const int TamMaximo = 100;

    // Orden total: Fecha se repite, Id desempata.
    public static IQueryable<Pedido> EnOrden(this IQueryable<Pedido> q) =>
        q.OrderByDescending(p => p.Fecha).ThenByDescending(p => p.Id);

    // "Lo que viene después de (Fecha, Id)". El primer término es redundante en lo lógico:
    // deja explícito un rango sobre la primera columna del índice.
    public static IQueryable<Pedido> DespuesDe(this IQueryable<Pedido> q, Cursor c) =>
        q.Where(p => p.Fecha <= c.Fecha && (p.Fecha < c.Fecha || p.Id < c.Id));

    public static IQueryable<PedidoDto> ADto(this IQueryable<Pedido> q) =>
        q.Select(p => new PedidoDto(p.Id, p.ClienteId, p.Fecha, p.Estado, p.Total));

    public static async Task<Pagina<PedidoDto>> PaginarAsync(
        this IQueryable<Pedido> consulta, Cursor? desde, int tam, CancellationToken ct = default)
    {
        tam = Math.Clamp(tam, 1, TamMaximo);

        if (desde is { } c)
            consulta = consulta.DespuesDe(c);

        // Se pide una fila de más: si viene, hay página siguiente. Sin COUNT.
        var filas = await consulta.AsNoTracking()
            .EnOrden()
            .ADto()
            .Take(tam + 1)
            .ToListAsync(ct);

        string? siguiente = null;
        if (filas.Count > tam)
        {
            filas.RemoveAt(tam);
            var ultima = filas[^1];
            siguiente = new Cursor(ultima.Fecha, ultima.Id).Codificar();
        }

        return new Pagina<PedidoDto>(filas, siguiente);
    }
}
