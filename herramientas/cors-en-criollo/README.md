# CORS en criollo

Para destrabar errores de CORS: pegás el mensaje de la consola y te dice la causa y el arreglo; armás la petición y ves si hay preflight, si la configuración actual de la API la deja pasar y la política de ASP.NET Core que hace falta.

**Estado:** terminado.

**Probar:** https://fnguerrero.github.io/working-folder-auto/herramientas/cors-en-criollo/ (o abrir `index.html`).

**Tests:** `node --test tests/*.test.js`

**No probado:** el C# generado no se compiló y las reglas no se contrastaron contra un navegador y una API reales (salen de la especificación Fetch). Los mensajes reconocidos son los de Chrome, Edge y Firefox en inglés. No cubre Private Network Access.
