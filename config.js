// ============================================================
//  CONFIGURACIÓN DEL PANEL
//  Este es el único archivo que necesitas tocar para cambiar
//  textos, colores y de dónde se leen los datos.
//  Después de editarlo, guarda y recarga la página.
//
//  Lo que pongas en la pestaña CONFIG de la planilla (desde el
//  administrador, enlace terminado en #admin) reemplaza estos valores.
// ============================================================

window.PANEL_CONFIG = {

  // ---------- Encabezado ----------
  antetitulo: "Datos de ventas",
  titulo: "Special Tours Panel de Ventas",
  subtitulo: "Mercado completo · venta 2025, 2026 y 2027 · montos en dólares",

  // Bloque de la derecha del encabezado. Deja correo en "" para no mostrarlo.
  contacto: {
    nombre: "CONTACTOS SPECIALTOURS",
    correo: "",
    iniciales: "CO"
  },

  // ---------- Planilla de Google (base de datos) ----------
  // El ID es la parte larga del enlace de la planilla:
  // https://docs.google.com/spreadsheets/d/  ESTE_ID  /edit
  // La planilla debe poder verse con el enlace ("Cualquier persona con el enlace").
  planilla: {
    id: "1tVzYCNYuqChPR5BdjnEnCDU8icbppwH2",
    gid: "420076012",           // número de la pestaña BBDD (aparece como gid= en el enlace)
    pestanaAjustes: "CONFIG"    // pestaña con los ajustes que guardas desde el administrador (#admin)
  },

  // Si no se puede leer la planilla en vivo, el panel muestra la copia de datos-respaldo.js.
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
    partZona: "Participación de mercado por zona",
    partGeo: "Participación por zona geográfica",
    partGeoNota: "Venta del mercado según zona. Porcentaje de participación por año.",
    variacion: "Variación",
    zona: "Zona",
    sinDatos: "No hay ventas para estos filtros.",
    respaldo: "Mostrando la copia guardada del",
    errorCarga: "No se pudo leer la planilla. Revisa que se pueda ver con el enlace."
  }
};
