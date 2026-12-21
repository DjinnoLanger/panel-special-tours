# Special Tours · Panel de Ventas

Panel web con las ventas por zona, país y agencia para 2025, 2026 y 2027.

- **Versión en vivo (recomendada):** el panel en claude.ai lee el archivo base
  *BBDD VENTAS POR ZONA GEOGRÁFICA.xlsx* directamente desde Google Drive.
- **Esta copia (GitHub Pages):** muestra los datos guardados en `datos-respaldo.js`.
  No puede leer Google Drive ni guardar ajustes para todos.

## Botones

| Botón | En claude.ai | En esta copia |
|---|---|---|
| Actualizar datos | Vuelve a leer el Excel de Drive (hasta 3000 filas) | Avisa que los datos al día están en claude.ai |
| Descargar PDF | Descarga el panel en PDF (A4) | Igual, el navegador lo descarga directo |
| Administrar | Cambia textos y colores y los guarda para todos | Muestra los cambios solo en tu pantalla |

## Qué archivo tocar

| Quiero cambiar… | Archivo |
|---|---|
| Título, textos, colores | Botón **Administrar** o `config.js` |
| Archivo de Drive que se lee, pestaña, máximo de filas | `config.js` (sección `archivo`) |
| Moneda o formato de números | `config.js` (sección `moneda`) |
| Agregar el año 2028 | `config.js` (lista `anios`), después de crear la columna 2028 en el Excel |
| Datos que muestra esta copia | `datos-respaldo.js` |
| Tamaños, espacios, tipografía | `estilos.css` |
| Cálculos o gráficos nuevos | `app.js` |

## Publicar con GitHub Pages

Settings → Pages → *Deploy from a branch* → rama `main`, carpeta `/ (root)` → Save.
La dirección queda en `https://djinnolanger.github.io/panel-special-tours/`.
