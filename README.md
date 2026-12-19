# Panel de Ventas · Mercado por Zona

Panel web que lee la planilla de Google **BBDD VENTAS POR ZONA GEOGRÁFICA** (pestaña BBDD) y muestra las ventas por zona, país y agencia para 2025, 2026 y 2027.

Es una página estática: no necesita servidor ni base de datos aparte. Funciona en GitHub Pages, que es gratis.

## Administrador: cambiar textos y colores sin tocar código

1. Abre el panel con `#admin` al final del enlace, por ejemplo `https://TU-USUARIO.github.io/panel-special-tours/#admin`.
2. Cambia los textos y colores. El panel muestra cada cambio al instante.
3. Pulsa **Copiar para la planilla**.
4. En tu planilla, abre la pestaña **CONFIG** (créala la primera vez con ese nombre exacto), haz clic en la celda A1 y pega.
5. Recarga el panel: los cambios quedan para todos los que lo abran.

Puedes también editar directamente la pestaña CONFIG: la columna A es el ajuste y la B su valor. Los colores van en formato `#RRGGBB`. Si borras una fila, ese ajuste vuelve al valor de `config.js`.

Cualquiera que tenga el enlace puede abrir el administrador, pero solo quien puede editar la planilla puede guardar cambios.

## Qué archivo tocar

| Quiero cambiar… | Archivo |
|---|---|
| Título, subtítulo, etiquetas y mensajes | Administrador (#admin) o `config.js` |
| Colores | Administrador (#admin) o `config.js` (sección `colores`) |
| Moneda o formato de números | `config.js` (sección `moneda`) |
| Qué planilla se lee | `config.js` (sección `planilla`) |
| Agregar el año 2028 | `config.js` (lista `anios`), después de crear la columna 2028 en la planilla |
| Tamaños, espacios, tipografía | `estilos.css` |
| Cálculos o gráficos nuevos | `app.js` |

En la mayoría de los casos basta con `config.js`.

## Cómo editar desde GitHub, sin instalar nada

1. Abre el repositorio en github.com y haz clic en `config.js`.
2. Pulsa el ícono del lápiz (Edit this file).
3. Cambia el texto o el color. Los colores van en formato `#RRGGBB`, por ejemplo `#1240e0`.
4. Pulsa **Commit changes**.
5. En uno o dos minutos la página publicada muestra el cambio. Si no, recarga con Ctrl+F5.

Cuida no borrar comillas `"` ni comas `,` al editar. Si la página queda en blanco, lo más probable es que falte una coma o una comilla en `config.js`.

## De dónde salen los datos

- Al abrir la página, el panel lee la planilla **en vivo**. Cualquier cambio en la planilla aparece al recargar o al pulsar **Actualizar datos**.
- La planilla tiene que poder verse con el enlace ("Cualquier persona con el enlace puede ver").
- La pestaña BBDD tiene que tener estos encabezados en la fila 1: `PAIS`, `AGENCIA MADRE`, `AGENCIA`, `Tipo Reserva`, `Zona`, `2025`, `2026`, `2027`. Si cambias un encabezado, cámbialo también en `columnas` dentro de `config.js`.
- Si la planilla no se puede leer, el panel muestra la copia guardada en `datos-respaldo.js` y lo avisa arriba ("Copia guardada del…"). Para no usar nunca esa copia, pon `usarRespaldo: false` en `config.js`.

## Publicar gratis con GitHub Pages

1. En el repositorio, ve a **Settings → Pages**.
2. En **Build and deployment**, elige **Deploy from a branch**, rama `main` y carpeta `/ (root)`. Guarda.
3. En un par de minutos GitHub muestra el enlace, con la forma `https://TU-USUARIO.github.io/panel-special-tours/`.

En el plan gratis de GitHub, Pages solo funciona con repositorios **públicos** (Settings → General → Danger Zone → Change visibility). Ten en cuenta que, si el repositorio y la página son públicos, cualquiera con el enlace puede ver las ventas, y `datos-respaldo.js` también queda a la vista. Si prefieres que no, borra ese archivo y pon `usarRespaldo: false`.

## Archivos

- `index.html`: estructura de la página.
- `config.js`: textos, colores y planilla.
- `estilos.css`: diseño.
- `app.js`: lectura de datos, filtros y gráficos.
- `admin.js`: pantalla de administración (#admin).
- `datos-respaldo.js`: copia de los datos del 18-12-2026, solo para emergencias.
