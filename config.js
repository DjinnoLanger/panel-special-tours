// ============================================================
//  CONFIGURACIÓN DEL PANEL
//  Valores de fábrica: textos, colores y de dónde se leen los datos.
//  Lo que guardes desde el botón "Administrar" del panel
//  reemplaza estos valores para todos los que abren el panel.
// ============================================================

window.PANEL_CONFIG = {

  // ---------- Encabezado ----------
  antetitulo: "Datos de ventas",
  titulo: "Special Tours Panel de Ventas",
  subtitulo: "Mercado completo · venta 2025, 2026 y 2027 · montos en dólares",

  // Bloque de la derecha del encabezado. Deja correo en "" para no mostrarlo.
  contacto: {
    nombre: "SPECIAL TOURS",
    correo: "",
    iniciales: "DJL"
  },

  // ---------- Archivo base (Excel en Google Drive) ----------
  // El ID es la parte larga del enlace del archivo en Drive:
  // https://drive.google.com/file/d/  ESTE_ID  /view
  // El panel lo lee con el conector de Google Drive de quien lo abre.
  archivo: {
    id: "1tVzYCNYuqChPR5BdjnEnCDU8icbppwH2",
    hoja: "BBDD",               // pestaña con los datos
    maxFilas: 3000              // máximo de filas con datos que lee el panel (sin contar la fila de títulos)
  },

  // Repositorio de la copia en GitHub Pages (donde "Guardar para todos" deja los ajustes)
  github: {repo: "DjinnoLanger/panel-special-tours", rama: "main"},

  // ---------- Acceso al administrador ----------
  // Usuario y contraseña cifrados (PBKDF2-SHA256): aquí no queda la contraseña escrita.
  // Para cambiarlos, pídele a Claude que genere un acceso nuevo.
  // Ingreso para ver el panel (usuario de consulta). El usuario administrador también puede entrar.
  vista: {
    sal: "ZMAkQ4I32IRKL8Fo+xZzmg==",
    iteraciones: 210000,
    huella: "F2KQ2r30ORoxkWDqA7mZNGXWXK9A71YSA/NL8gsuO2A="
  },

  acceso: {
    sal: "RmVdUJ0Ixu3VyXW5cDlfdw==",
    iteraciones: 210000,
    huella: "fVLJD0GU7fVZkOOloSP7H5b+EelNA2QQtuiUTMedWvM="
  },

  // Si no se puede leer el archivo en vivo, el panel muestra la copia de datos-respaldo.js.
  usarRespaldo: true,

  // Nombres de las columnas tal como aparecen en la fila 1 de la hoja.
  columnas: {
    pais: "PAIS",
    madre: "AGENCIA MADRE",
    agencia: "AGENCIA",
    res: "Tipo Reserva",
    zona: "Zona"
  },

  // Columnas de años (también son encabezados de la hoja). Agrega "2028" cuando exista.
  anios: ["2025", "2026", "2027"],
  anioActual: "2026",           // año que se usa cuando el filtro dice "Todos los años"

  // Orden, nombre visible y color de las zonas ("dato" es como aparece en la planilla)
  zonas: [
    {dato: "Europa", nombre: "Europa", color: "#17324d"},
    {dato: "Medio Oriente", nombre: "Medio Oriente", color: "#2389dc"},
    {dato: "Oriente", nombre: "Oriente", color: "#26b5a5"},
    {dato: "Exoticos", nombre: "Exóticos", color: "#6fa3d8"},
    {dato: "España", nombre: "España", color: "#7fd6cc"},
    {dato: "Varios", nombre: "Varios", color: "#b8c5d6"}
  ],

  // ---------- Formato de montos ----------
  moneda: {prefijo: "US$ ", idioma: "es-CL"},

  // ---------- Colores ----------
  colores: {
    encabezadoDesde: "#1d5a63",   // degradado del encabezado (izquierda)
    encabezadoHasta: "#173a63",   // degradado del encabezado (derecha)
    acentoEncabezado: "#7fd6cc",  // color de "DATOS DE VENTAS"
    fondo: "#f4f6fa",             // fondo de la página
    tarjeta: "#ffffff",           // fondo de las tarjetas
    panelInterno: "#f8fafc",      // fondo de las tablas dentro de las tarjetas
    texto: "#1e293b",
    textoSuave: "#64748b",
    bordes: "#e2e8f0",
    sube: "#0f9b7a",
    baja: "#d64545",
    anios: ["#17324d", "#2389dc", "#26b5a5"],  // un color por año, mismo orden que "anios"
    agencia: "#2389dc",
    resto: "#b8c5d6"
  },

  // ---------- Etiquetas de la pantalla ----------
  textos: {
    pais: "País",
    todosPaises: "Todos los países",
    anio: "Año",
    todosAnios: "Todos los años",
    anioComparar: "Año a comparar",
    anioAnterior: "Año anterior (auto)",
    madre: "Agencia madre",
    todasMadres: "Todas las agencias madre",
    agencia: "Agencia",
    todasAgencias: "Todas las agencias",
    tipo: "Individuales o grupos",
    todas: "Todas",
    individuales: "Individuales",
    grupos: "Grupos",
    informe: "Informe de ventas",           // línea bajo el título; le sigue la agencia elegida
    ventaActual: "Venta año actual",
    ventaActualNota: "Mercado filtrado, solo ese año",
    ventaAgencia: "Venta de la agencia",
    ventaSeleccion: "Venta de la selección",
    participacion: "Participación de mercado",
    zonaLider: "Zona líder",
    porZona: "Venta por zona",
    porZonaNota: "Venta de la selección actual por zona.",
    datosZona: "Datos por zona",
    totalAgencia: "Total agencia",
    vsResto: "Agencia vs resto del mercado",
    vsRestoNota: "Total del mercado por año menos la venta de",
    agenciaLeyenda: "Agencia",
    restoLeyenda: "Resto",
    partZona: "Participación de la agencia por zona vs mercado",
    colAgencia: "Agencia",
    colMercado: "Mercado",        // mercado sin la agencia elegida
    totalPart: "Total",
    partGeo: "Participación por zona geográfica",
    partGeoNota: "Venta del mercado según zona. Porcentaje de participación por año.",
    variacion: "Variación",
    zona: "Zona",
    sinDatos: "No hay ventas para estos filtros.",
    respaldo: "Mostrando la copia guardada del",
    errorCarga: "No se pudo leer el archivo base en Google Drive.",
    actualizar: "Actualizar datos",
    actualizando: "Leyendo…",
    pdf: "Descargar PDF",
    preparandoPdf: "Preparando PDF…",
    administrar: "Administrar",
    cerrarSesion: "Cerrar sesión",
    leyendo: "Leyendo el archivo base en Google Drive…",
    leidoA: "Datos leídos del archivo base a las",
    filas: "filas",
    mantiene: "Se mantienen los últimos datos leídos.",
    datosAl: "Datos al",
    revisadoA: "revisado a las"
  }
};
