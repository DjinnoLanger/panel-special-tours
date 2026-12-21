// Lógica del panel. Para cambiar textos o colores usa config.js, no este archivo.
{
const C = window.PANEL_CONFIG;
const FABRICA = JSON.parse(JSON.stringify(C));   // valores de config.js, antes de cualquier ajuste guardado
const T = C.textos;
const AN = C.anios;
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const nf = new Intl.NumberFormat(C.moneda.idioma, {maximumFractionDigits: 0});
const pf = new Intl.NumberFormat(C.moneda.idioma, {minimumFractionDigits: 1, maximumFractionDigits: 1});
const plata = (v) => C.moneda.prefijo + nf.format(Math.round(v));
const corto = (v) => v >= 1e6 ? pf.format(v / 1e6).replace(/,0$/, "") + "M" : v >= 1e3 ? nf.format(v / 1e3) + "K" : nf.format(v);
const sinTilde = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
const nombreZona = (z) => (C.zonas.find((x) => x.dato === z) || {}).nombre || z;
const colorZona = (z, i) => (C.zonas.find((x) => x.dato === z) || {}).color || ["#17324d","#2389dc","#26b5a5","#6fa3d8","#7fd6cc","#b8c5d6"][i % 6];
const colorAnio = (a) => `var(--a${AN.indexOf(a)})`;
const ordenZona = (z) => { const i = C.zonas.findIndex((x) => x.dato === z); return i < 0 ? 99 : i; };

let filas = [];
const est = {pais: "", anio: "", comp: "", madre: "", agencia: null, tipo: "", dona: AN[0]};

// ---------- Apariencia desde config ----------
const esColor = (v) => /^#[0-9a-f]{3,8}$/i.test(String(v).trim()) || /^rgba?\([\d\s.,%]+\)$/i.test(String(v).trim());
function aplicarConfig() {
  const c = C.colores;
  const lim = (v, d) => esColor(v) ? String(v).trim() : d;
  let st = $("estilo-config");
  if (!st) { st = document.createElement("style"); st.id = "estilo-config"; document.head.appendChild(st); }
  st.textContent = `:root{--enc-desde:${lim(c.encabezadoDesde, "#1d5a63")};--enc-hasta:${lim(c.encabezadoHasta, "#173a63")};--enc-acento:${lim(c.acentoEncabezado, "#7fd6cc")};--fondo:${lim(c.fondo, "#f4f6fa")};--tarjeta:${lim(c.tarjeta, "#fff")};--interno:${lim(c.panelInterno, "#f8fafc")};--texto:${lim(c.texto, "#1e293b")};--suave:${lim(c.textoSuave, "#64748b")};--bordes:${lim(c.bordes, "#e2e8f0")};--sube:${lim(c.sube, "#0f9b7a")};--baja:${lim(c.baja, "#d64545")};--agencia:${lim(c.agencia, "#2389dc")};--resto:${lim(c.resto, "#b8c5d6")};${c.anios.map((x, i) => `--a${i}:${lim(x, "#94a3b8")};`).join("")}}`;
  document.querySelectorAll("[data-t]").forEach((el) => { const v = C[el.dataset.t] ?? T[el.dataset.t]; if (v != null) el.textContent = v; });
  document.title = C.titulo;
  const k = C.contacto || {};
  $("contacto-nombre").textContent = k.nombre || "";
  $("contacto-correo").textContent = k.correo || "";
  $("contacto-ini").textContent = k.iniciales || "";
  $("contacto").hidden = !k.nombre && !k.iniciales;
}

// ---------- Ajustes guardados desde el administrador ----------
// Cada ajuste tiene una clave (por ejemplo "colores.fondo"). El administrador los guarda
// para todos en la base de datos del panel; aquí se leen y se aplican.
function leerAjuste(clave, base = C) {
  const p = clave.split(".");
  if (p[0] === "zonas") { const z = base.zonas.find((x) => x.dato === p[1]); return z ? z[p[2]] : undefined; }
  if (p[0] === "colores" && p[1] === "anios") return base.colores.anios[+p[2]];
  return p.reduce((o, k) => (o == null ? undefined : o[k]), base);
}
function ponerAjuste(clave, valor) {
  const p = clave.split(".");
  valor = String(valor ?? "").replace(/[\t\r\n]+/g, " ").trim();
  if (p.some((k) => k === "__proto__" || k === "constructor" || k === "prototype")) return false;
  if ((p[0] === "colores") && !esColor(valor)) return false;
  if (p[0] === "zonas") {
    const z = C.zonas.find((x) => x.dato === p[1]);
    if (!z || !["nombre", "color"].includes(p[2]) || (p[2] === "color" && !esColor(valor))) return false;
    z[p[2]] = valor; return true;
  }
  if (p[0] === "colores" && p[1] === "anios") { const i = +p[2]; if (!(i >= 0 && i < C.colores.anios.length)) return false; C.colores.anios[i] = valor; return true; }
  const permitidas = ["antetitulo", "titulo", "subtitulo", "contacto", "colores", "textos"];
  if (!permitidas.includes(p[0])) return false;
  let o = C;
  for (const k of p.slice(0, -1)) { if (o[k] == null || typeof o[k] !== "object") return false; o = o[k]; }
  if (!(p[p.length - 1] in o) || typeof o[p[p.length - 1]] === "object") return false;
  o[p[p.length - 1]] = valor; return true;
}

// Capacidades de Claude (conector de Drive, base de datos, descargas). null si esta vista no las tiene.
const usar = (n, ms = 15000) => Promise.race([
  Promise.resolve().then(() => window.claude?.use?.(n)).catch(() => null),
  new Promise((r) => setTimeout(() => r(null), ms))
]).then((x) => x || null);

const DOC_AJUSTES = "ajustes/panel";
async function leerAjustesGuardados() {
  const db = await usar("db", 10000);
  if (!db) return 0;
  const snap = await db.doc(DOC_AJUSTES).get();
  if (!snap.exists) return 0;
  const v = (snap.data() || {}).valores || {};
  let n = 0;
  for (const [k, x] of Object.entries(v)) if (ponerAjuste(k, x)) n++;
  return n;
}
async function guardarAjustes(valores) {
  const db = await usar("db", 10000);
  if (!db) throw Object.assign(new Error("sin-db"), {code: "sin-db"});
  await db.doc(DOC_AJUSTES).set({valores, guardado: new Date().toISOString()});
}

// ---------- Librerías (se cargan solo cuando hacen falta) ----------
const LIB = {
  xlsx: "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js",
  canvas: "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js",
  pdf: "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"
};
const cargadas = {};
function lib(n) {
  return cargadas[n] ||= new Promise((ok, mal) => {
    const s = document.createElement("script");
    s.src = LIB[n];
    s.onload = ok;
    s.onerror = () => { delete cargadas[n]; s.remove(); mal(Object.assign(new Error("lib"), {code: "lib"})); };
    document.head.appendChild(s);
  });
}

// ---------- Lectura del archivo base (Excel en Google Drive) ----------
function base64DelResultado(r) {
  for (const b of r?.content || []) {
    if (b?.resource?.blob) return b.resource.blob;
    if (typeof b?.blob === "string") return b.blob;
  }
  const textos = [r?.payload, ...(r?.content || []).filter((b) => b?.type === "text").map((b) => { try { return JSON.parse(b.text); } catch (e) { return null; } })];
  for (const t of textos) {
    const c = t && typeof t === "object" ? t.content : null;
    if (typeof c === "string" && c.length > 100 && /^[A-Za-z0-9+/=\s]+$/.test(c.slice(0, 200))) return c;
  }
  return null;
}

async function leerArchivo() {
  const mcp = await usar("mcp");
  if (!mcp) throw Object.assign(new Error("sin-mcp"), {code: "sin-mcp"});
  const [r] = await Promise.all([
    mcp.callTool("Google Drive", "download_file_content", {fileId: C.archivo.id}, {cache: false}),
    lib("xlsx")
  ]);
  const b64 = base64DelResultado(r);
  if (!b64) throw Object.assign(new Error("formato"), {code: "formato"});
  return desdeExcel(b64);
}

function desdeExcel(b64) {
  const libro = XLSX.read(b64.replace(/\s+/g, ""), {type: "base64"});
  const hoja = libro.Sheets[C.archivo.hoja] || libro.Sheets[libro.SheetNames[0]];
  return desdeTabla(XLSX.utils.sheet_to_json(hoja, {header: 1, raw: true, defval: null}));
}

function desdeTabla(tabla) {
  const [cab = [], ...resto] = tabla;
  const etiquetas = cab.map((c) => sinTilde(c));
  const idx = (n) => etiquetas.indexOf(sinTilde(n));
  const pos = Object.fromEntries(Object.entries(C.columnas).map(([k, n]) => [k, idx(n)]));
  const posAn = AN.map(idx);
  const faltan = Object.entries(pos).filter(([, i]) => i < 0).map(([k]) => C.columnas[k]).concat(AN.filter((a, i) => posAn[i] < 0));
  if (faltan.length) throw Object.assign(new Error("Faltan columnas en el archivo base: " + faltan.join(", ")), {code: "columnas"});
  const num = (x) => typeof x === "number" ? x : (x == null || x === "" ? 0 : Number(String(x).replace(/\./g, "").replace(",", ".")) || 0);
  const txt = (f, k) => String(f[pos[k]] ?? "").trim();
  return resto.filter((f) => f && f.length).map((f) => ({
    pais: txt(f, "pais"), madre: txt(f, "madre"), agencia: txt(f, "agencia"), res: txt(f, "res"), zona: txt(f, "zona"),
    v: Object.fromEntries(AN.map((a, i) => [a, num(f[posAn[i]])]))
  })).filter((f) => f.pais);
}

// Límite de filas que lee el panel (archivo.maxFilas en config.js)
let filasEnArchivo = 0;
function limitar(lista) {
  filasEnArchivo = lista.length;
  const max = Number(C.archivo.maxFilas) || Infinity;
  return lista.length > max ? lista.slice(0, max) : lista;
}

function desdeRespaldo() {
  const R = window.PANEL_RESPALDO;
  if (!R) return null;
  return R.filas.map((f) => {
    const o = Object.fromEntries(R.columnas.map((n, i) => [n, f[i]]));
    return {pais: o.pais, madre: o.madre, agencia: o.agencia, res: o.res, zona: o.zona, v: Object.fromEntries(AN.map((a) => [a, Number(o[a]) || 0]))};
  });
}

function mensajeError(e) {
  const c = e && e.code;
  if (c === "columnas") return e.message + ".";
  if (c === "held_export" && e.message) return e.message;
  if (c === "sin-mcp" && !window.claude) return "Esta copia del panel no puede leer el archivo base en Google Drive: para ver los datos al día, ábrelo en claude.ai.";
  if (["sin-mcp", "not_granted", "capability_disabled", "capability_removed", "held_export"].includes(c))
    return "Esta vista no puede leer Google Drive. Abre el panel en claude.ai con tu cuenta.";
  if (c === "server_not_connected" || c === "selection_required") return "Google Drive no está conectado. Conéctalo en claude.ai → Configuración → Conectores y pulsa Actualizar datos.";
  if (c === "needs_reauth") return "Tu conexión con Google Drive venció. Vuelve a conectarla en claude.ai → Configuración → Conectores y pulsa Actualizar datos.";
  if (c === "not_in_manifest" || c === "approval_required" || c === "consent_required") return "El panel necesita tu permiso para leer el archivo base en Google Drive. Pulsa Actualizar datos y acepta.";
  if (c === "blocked_by_policy") return "La lectura de Google Drive no está disponible para tu cuenta en este panel.";
  if (c === "tool_error") return "Google Drive no entregó el archivo base. Revisa que tu cuenta pueda abrirlo.";
  if (c === "server_unavailable" || c === "rate_limited") return "Google Drive no respondió. Intenta de nuevo en un momento.";
  if (c === "lib") return "No se pudo cargar el lector de Excel. Revisa tu conexión a internet.";
  if (c === "formato") return "Google Drive entregó el archivo en un formato que el panel no reconoce.";
  if (c === "vacio") return "El archivo base no tiene filas con datos.";
  return T.errorCarga;
}

let origen = "", enCurso = false, primera = true, ultimoEstado = "";
const hora = () => new Date().toLocaleTimeString(C.moneda.idioma, {hour: "2-digit", minute: "2-digit"});
function ponerEstado(t) { $("estado-datos").textContent = t; }
function boton(id, ocupado, texto) {
  const b = $(id); if (!b) return;
  b.disabled = ocupado; b.setAttribute("aria-busy", String(ocupado));
  b.querySelector("span").textContent = texto;
}

// true cuando el panel se abre fuera de claude.ai (por ejemplo, en GitHub Pages)
const copiaFija = () => !window.claude;

// Vuelve a pedir al servidor un archivo .js del panel (sin usar la copia del navegador)
function recargarScript(nombre) {
  return new Promise((ok, mal) => {
    const s = document.createElement("script");
    s.src = `${nombre}?t=${Date.now()}`;
    s.onload = () => { s.remove(); ok(); };
    s.onerror = () => { s.remove(); mal(Object.assign(new Error("red"), {code: "red"})); };
    document.head.appendChild(s);
  });
}

// Copia fuera de claude.ai (GitHub Pages): Actualizar relee los datos y ajustes publicados en el repositorio
async function cargarCopiaFija() {
  enCurso = true;
  boton("b-actualizar", true, T.actualizando);
  const aviso = $("aviso");
  try {
    await Promise.all([recargarScript("datos-respaldo.js"), recargarScript("ajustes.js").catch(() => {})]);
    for (const [k, v] of Object.entries(window.PANEL_AJUSTES || {})) ponerAjuste(k, v);
    const r = desdeRespaldo();
    if (r && r.length) { filas = limitar(r); origen = "respaldo"; }
    aviso.hidden = true;
    ultimoEstado = `${T.datosAl} ${window.PANEL_RESPALDO.fecha} · ${T.revisadoA} ${hora()}`;
  } catch (e) {
    aviso.textContent = "No se pudieron releer los datos. Revisa tu conexión a internet e intenta de nuevo.";
    aviso.hidden = false;
  }
  ponerEstado(ultimoEstado);
  aplicarConfig();
  dibujar();
  enCurso = false;
  boton("b-actualizar", false, T.actualizar);
  if (primera) { primera = false; window.dispatchEvent(new Event("panel-listo")); }
}

async function cargar() {
  if (enCurso) return;
  if (copiaFija()) return cargarCopiaFija();
  enCurso = true;
  boton("b-actualizar", true, T.actualizando);
  ponerEstado(T.leyendo);
  const ajustes = leerAjustesGuardados().catch(() => 0);
  const aviso = $("aviso");
  try {
    const nuevas = limitar(await leerArchivo());
    if (!nuevas.length) throw Object.assign(new Error("vacio"), {code: "vacio"});
    filas = nuevas; origen = "vivo";
    const nf0 = (x) => nf.format(x);
    ultimoEstado = `${T.leidoA} ${hora()} · ${nf0(nuevas.length)} ${T.filas}`;
    if (filasEnArchivo > nuevas.length) {
      aviso.textContent = `El archivo base tiene ${nf0(filasEnArchivo)} filas con datos. El panel lee solo las primeras ${nf0(nuevas.length)}; las demás no se cuentan en las cifras.`;
      aviso.hidden = false;
    } else aviso.hidden = true;
  } catch (e) {
    let extra = "";
    if (origen === "vivo") extra = " " + T.mantiene;
    else {
      const r = C.usarRespaldo ? desdeRespaldo() : null;
      filas = r || []; origen = r ? "respaldo" : "";
      if (r) extra = ` ${T.respaldo} ${window.PANEL_RESPALDO.fecha}.`;
      ultimoEstado = r ? `${T.respaldo} ${window.PANEL_RESPALDO.fecha}` : "";
    }
    if (copiaFija() && e && e.code === "sin-mcp") {
      // Copia publicada fuera de claude.ai (GitHub Pages): sin aviso, solo la fecha de los datos
      aviso.hidden = true;
      if (origen === "respaldo") ultimoEstado = `${T.datosAl} ${window.PANEL_RESPALDO.fecha}`;
    } else {
      aviso.textContent = mensajeError(e) + extra;
      aviso.hidden = false;
    }
  }
  ponerEstado(ultimoEstado);
  if (await ajustes) aplicarConfig();
  dibujar();
  enCurso = false;
  boton("b-actualizar", false, T.actualizar);
  if (primera) { primera = false; window.dispatchEvent(new Event("panel-listo")); }
}

// ---------- Descargar PDF ----------
// Copia el panel como imagen y lo reparte en páginas A4 sin cortar las tarjetas.
function fijarEstilosSvg(doc) {
  const props = ["fill", "stroke", "stroke-dasharray", "stroke-width", "font-size", "font-family", "font-weight", "opacity"];
  doc.querySelectorAll("svg").forEach((svg) => {
    svg.setAttribute("width", svg.clientWidth); svg.setAttribute("height", svg.clientHeight);
    svg.querySelectorAll("*").forEach((el) => {
      const cs = doc.defaultView.getComputedStyle(el);
      props.forEach((p) => el.style.setProperty(p, cs.getPropertyValue(p)));
    });
  });
  // Las listas desplegables se copian como texto simple (html2canvas las dibuja descentradas)
  doc.querySelectorAll(".filtros select").forEach((sel) => {
    const t = doc.createElement("span");
    t.className = "sel-pdf";
    t.textContent = sel.options[sel.selectedIndex]?.text || "";
    sel.replaceWith(t);
  });
}

async function crearPdf() {
  await Promise.all([lib("canvas"), lib("pdf")]);
  const hoja = document.querySelector(".pagina");
  const fondo = /^#[0-9a-f]{6}$/i.test(String(C.colores.fondo).trim()) ? String(C.colores.fondo).trim() : "#ffffff";
  // Oculta los botones mientras se copia el panel
  document.body.classList.add("imprimiendo");
  let lienzo, cortes, ancho;
  try {
    lienzo = await html2canvas(hoja, {scale: 2, backgroundColor: fondo, logging: false, onclone: (doc) => {
      fijarEstilosSvg(doc);
      // Los cortes de página se miden en la copia que se dibuja, no en la pantalla
      const h = doc.querySelector(".pagina"), arriba = h.getBoundingClientRect().top;
      ancho = h.offsetWidth;
      cortes = [...h.querySelectorAll(".encabezado, .contenido > *:not([hidden])")].map((b) => b.getBoundingClientRect().top - arriba);
    }});
  } finally { document.body.classList.remove("imprimiendo"); }

  const {jsPDF} = window.jspdf;
  const pdf = new jsPDF({orientation: "p", unit: "pt", format: "a4"});
  const pw = pdf.internal.pageSize.getWidth(), ph = pdf.internal.pageSize.getHeight(), m = 20;
  const k = (pw - 2 * m) / lienzo.width;                 // puntos por píxel del lienzo
  const altoPag = Math.floor((ph - 2 * m) / k);          // píxeles del lienzo que caben en una página
  const esc = lienzo.width / ancho;
  cortes = cortes.map((y) => Math.round(y * esc)).filter((y) => y > 0);
  let y0 = 0, n = 0;
  while (y0 < lienzo.height - 4) {
    const lim = y0 + altoPag;
    let y1 = lienzo.height;
    if (lim < lienzo.height) {
      const c = cortes.filter((y) => y > y0 && y <= lim).pop();
      y1 = c && c - y0 > altoPag * 0.3 ? c : lim;
    }
    const trozo = document.createElement("canvas");
    trozo.width = lienzo.width; trozo.height = y1 - y0;
    const ctx = trozo.getContext("2d");
    ctx.fillStyle = fondo; ctx.fillRect(0, 0, trozo.width, trozo.height);
    ctx.drawImage(lienzo, 0, y0, lienzo.width, y1 - y0, 0, 0, lienzo.width, y1 - y0);
    if (n++) pdf.addPage();
    pdf.setFillColor(fondo); pdf.rect(0, 0, pw, ph, "F");
    pdf.addImage(trozo.toDataURL("image/jpeg", 0.92), "JPEG", m, m, pw - 2 * m, (y1 - y0) * k);
    y0 = y1;
  }
  return pdf;
}

async function descargarPdf() {
  const aviso = $("aviso-pdf");
  aviso.hidden = true;
  boton("b-pdf", true, T.preparandoPdf);
  try {
    const dl = await usar("downloads", 8000);
    if (!dl && window.claude) throw Object.assign(new Error("sin-descargas"), {code: "sin-descargas"});
    const pdf = await crearPdf();
    const d = new Date(), dd = (x) => String(x).padStart(2, "0");
    const nombre = `${C.titulo} ${d.getFullYear()}-${dd(d.getMonth() + 1)}-${dd(d.getDate())}.pdf`.replace(/[\\/:*?"<>|]+/g, " ");
    if (dl) await dl.save({filename: nombre, data: pdf.output("blob")});
    else pdf.save(nombre);   // fuera de claude.ai (por ejemplo, GitHub Pages) el navegador lo descarga directo
  } catch (e) {
    const c = e && e.code;
    if (c !== "declined") {
      aviso.textContent =
        ["sin-descargas", "unavailable", "not_granted", "capability_disabled", "capability_removed"].includes(c) ? "Descargar PDF no está disponible en esta vista. Abre el panel en claude.ai con tu cuenta." :
        c === "host_unavailable" ? "Esta app no puede guardar archivos. Abre el panel en un navegador o en un computador." :
        c === "rate_limited" ? "Ya hay una descarga esperando tu confirmación." :
        c === "lib" ? "No se pudo cargar el generador de PDF. Revisa tu conexión a internet." :
        "No se pudo crear el PDF. Intenta de nuevo.";
      aviso.hidden = false;
    }
  } finally {
    boton("b-pdf", false, T.pdf);
  }
}

// ---------- Selecciones ----------
const anioActual = () => est.anio || (AN.includes(C.anioActual) ? C.anioActual : AN[AN.length - 1]);
const anioComp = () => est.comp || AN[AN.indexOf(anioActual()) - 1] || null;
const mercado = () => filas.filter((f) => (!est.pais || f.pais === est.pais) && (!est.tipo || f.res === est.tipo));
const suma = (lista, a) => lista.reduce((s, f) => s + (f.v[a] || 0), 0);

function porZona(lista) {
  const m = new Map();
  for (const f of lista) {
    const o = m.get(f.zona) || Object.fromEntries(AN.map((a) => [a, 0]));
    AN.forEach((a) => { o[a] += f.v[a] || 0; });
    m.set(f.zona, o);
  }
  return [...m.entries()].map(([zona, v]) => ({zona, v})).sort((x, y) => ordenZona(x.zona) - ordenZona(y.zona) || y.v[AN[0]] - x.v[AN[0]]);
}

function variacion(act, ant) {
  if (ant == null) return null;
  if (!ant) return act ? {txt: "nuevo", cls: "sube", n: Infinity} : null;
  const p = (act - ant) / ant * 100;
  return {txt: (p > 0 ? "+" : "") + pf.format(p) + "%", cls: p > 0 ? "sube" : p < 0 ? "baja" : "", n: p};
}

function opciones(sel, valores, todos, actual) {
  sel.innerHTML = (todos != null ? `<option value="">${esc(todos)}</option>` : "") + valores.map((v) => `<option value="${esc(v)}">${esc(v)}</option>`).join("");
  sel.value = actual ?? "";
}

function armarFiltros(M) {
  const unicos = (lista, k) => [...new Set(lista.map((f) => f[k]).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
  opciones($("f-pais"), unicos(filas, "pais"), T.todosPaises, est.pais);
  opciones($("f-anio"), AN, T.todosAnios, est.anio);
  opciones($("f-comp"), AN.filter((a) => a !== anioActual()), T.anioAnterior, est.comp);
  opciones($("f-madre"), unicos(M, "madre"), T.todasMadres, est.madre);
  const deMadre = M.filter((f) => !est.madre || f.madre === est.madre);
  const agencias = unicos(deMadre, "agencia");
  if (est.agencia === null) {
    // Al abrir, el panel elige la agencia con más venta en el año actual (como el original)
    const A = anioActual(), tot = new Map();
    deMadre.forEach((f) => tot.set(f.agencia, (tot.get(f.agencia) || 0) + (f.v[A] || 0)));
    est.agencia = [...tot.entries()].sort((x, y) => y[1] - x[1])[0]?.[0] || "";
  }
  if (est.agencia && !agencias.includes(est.agencia)) est.agencia = "";
  opciones($("f-agencia"), agencias, T.todasAgencias, est.agencia);
  document.querySelectorAll("#f-tipo button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === est.tipo)));
}

// ---------- Dibujo general ----------
function dibujar() {
  const M = mercado();
  armarFiltros(M);
  const A = anioActual(), P = anioComp();
  const S = M.filter((f) => (!est.madre || f.madre === est.madre) && (!est.agencia || f.agencia === est.agencia));
  const nombreSel = est.agencia || est.madre || T.todas;
  const totM = Object.fromEntries(AN.map((a) => [a, suma(M, a)]));
  const totS = Object.fromEntries(AN.map((a) => [a, suma(S, a)]));
  const zS = porZona(S).filter((z) => AN.some((a) => z.v[a]));
  const zM = porZona(M);
  const vS = variacion(totS[A], P ? totS[P] : null);
  const vR = variacion(totM[A] - totS[A], P ? totM[P] - totS[P] : null);
  const lider = [...zS].sort((x, y) => y.v[A] - x.v[A])[0];

  const pon = (k, v) => document.querySelectorAll(`[data-k="${k}"]`).forEach((e) => { e.textContent = v; });
  const listaA = AN.length > 1 ? AN.slice(0, -1).join(", ") + " y " + AN[AN.length - 1] : AN[0];
  pon("anio", A);
  pon("mercado", plata(totM[A]));
  pon("rotuloAgencia", est.agencia || est.madre ? T.ventaAgencia : T.ventaSeleccion);
  pon("agencia", plata(totS[A]));
  pon("nombreAgencia", nombreSel);
  pon("informeNombre", `"${est.agencia || est.madre || T.todasAgencias}"`);
  pon("share", totM[A] ? pf.format(totS[A] / totM[A] * 100) + "%" : "—");
  pon("zonaLider", lider && lider.v[A] ? nombreZona(lider.zona) : "—");
  pon("listaAnios", listaA);
  pon("listaAniosPuntos", AN.join(" · "));
  pon("comparacion", P ? `${A} vs ${P}` : A);
  document.querySelectorAll('[data-k="varAgencia"]').forEach((e) => {
    e.className = "var " + (vS ? vS.cls : "");
    e.textContent = vS ? `${vS.n > 0 ? "↗" : vS.n < 0 ? "↘" : ""} ${vS.txt} vs ${P}` : "";
  });

  $("ley-anios").innerHTML = AN.map((a) => `<span><i style="background:${colorAnio(a)}"></i>${esc(a)}</span>`).join("");
  const flecha = (v) => v ? `<span class="var ${v.cls}">${v.n > 0 ? "↗" : v.n < 0 ? "↘" : ""} ${esc(v.txt)}</span>` : "";
  $("ley-resto").innerHTML = `<span><i style="background:var(--agencia)"></i>${esc(T.agenciaLeyenda)}</span>${flecha(vS)}<span><i style="background:var(--resto)"></i>${esc(T.restoLeyenda)}</span>${flecha(vR)}`;

  barras($("g-zona"), zS.map((z) => {
    const v = variacion(z.v[A], P ? z.v[P] : null);
    return {etiqueta: nombreZona(z.zona), sub: v, valores: AN.map((a) => ({nombre: a, valor: z.v[a], color: colorAnio(a)}))};
  }));
  barras($("g-resto"), AN.map((a) => ({etiqueta: a, valores: [
    {nombre: nombreSel, valor: totS[a], color: "var(--agencia)"},
    {nombre: T.restoLeyenda, valor: totM[a] - totS[a], color: "var(--resto)"}
  ]})));

  tablaZona(zS, totS, A, P);
  tablaPart(zS, zM);
  dona(zM);
}

// ---------- Gráfico de barras agrupadas (SVG) ----------
function escalaY(max) {
  if (max <= 0) return {top: 1, paso: 1};
  const crudo = max / 4, mag = 10 ** Math.floor(Math.log10(crudo));
  const paso = [1, 2, 2.5, 5, 7, 10].map((m) => m * mag).find((p) => p * 4 >= max) || 10 * mag;
  return {top: paso * 4, paso};
}

function barras(el, grupos) {
  el.__grupos = grupos;
  dibujarBarras(el);
}

function dibujarBarras(el) {
  const grupos = el.__grupos || [];
  const W = el.clientWidth || 800, H = el.clientHeight || 500;
  if (!grupos.length || !grupos.some((g) => g.valores.some((v) => v.valor))) { el.innerHTML = `<p class="vacio">${esc(T.sinDatos)}</p>`; return; }
  const max = Math.max(...grupos.flatMap((g) => g.valores.map((v) => v.valor)));
  const {top, paso} = escalaY(max);
  const conSub = grupos.some((g) => g.sub);
  const angosto = W < 520;
  // En celulares las etiquetas largas se parten en dos líneas para no chocar entre sí
  const lineas = (t) => angosto && String(t).includes(" ") ? String(t).split(/\s+/).reduce((acc, p) => { if (acc.length && (acc[acc.length - 1] + " " + p).length <= 9) acc[acc.length - 1] += " " + p; else acc.push(p); return acc; }, []).slice(0, 2) : [String(t)];
  const maxLin = Math.max(1, ...grupos.map((g) => lineas(g.etiqueta).length));
  const izq = angosto ? 40 : 52, der = angosto ? 4 : 8, arr = 12, abj = (conSub ? 50 : 34) + (maxLin - 1) * 14;
  const ancho = W - izq - der, alto = H - arr - abj;
  const y = (v) => arr + alto - v / top * alto;
  const n = grupos[0].valores.length, celda = ancho / grupos.length;
  const bw = Math.max(8, Math.min(n === 2 ? 48 : 25, celda / (n * 2.2)));
  const hueco = Math.min(bw * 2.9, (celda - bw) / Math.max(1, n - 1) * 0.8);
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de barras"><g class="eje">`;
  for (let v = 0; v <= top + 1e-9; v += paso) s += `<line x1="${izq}" x2="${W - der}" y1="${y(v)}" y2="${y(v)}"/><text x="${izq - (angosto ? 6 : 10)}" y="${y(v) + 4}" text-anchor="end">${esc(corto(v))}</text>`;
  s += `</g>`;
  grupos.forEach((g, i) => {
    const cx = izq + celda * (i + 0.5), x0 = cx - ((n - 1) * hueco) / 2 - bw / 2;
    g.valores.forEach((v, j) => {
      const yy = y(Math.max(0, v.valor)), h = Math.max(v.valor > 0 ? 2 : 0, arr + alto - yy);
      s += `<rect class="barra" data-g="${i}" data-j="${j}" x="${x0 + j * hueco}" y="${arr + alto - h}" width="${bw}" height="${h}" rx="4" style="fill:${v.color}"/>`;
    });
    const ls = lineas(g.etiqueta);
    s += `<text class="x-zona" x="${cx}" y="${arr + alto + 24}" text-anchor="middle">${ls.map((l, k) => `<tspan x="${cx}" dy="${k ? 14 : 0}">${esc(l)}</tspan>`).join("")}</text>`;
    if (g.sub) s += `<text class="x-var ${g.sub.cls}" x="${cx}" y="${arr + alto + 42 + (ls.length - 1) * 14}" text-anchor="middle">${celda < 75 ? "" : g.sub.n > 0 ? "▲ " : g.sub.n < 0 ? "▼ " : ""}${esc(celda < 75 ? String(g.sub.txt).replace(/([\d.]+),(\d+)%/, (m, a, b) => `${Math.round(Number(a.replace(/\./g, "") + "." + b)).toLocaleString("es-CL")}%`) : g.sub.txt)}</text>`;
  });
  el.innerHTML = s + `</svg>`;
  el.querySelectorAll("rect.barra").forEach((r) => {
    const g = grupos[+r.dataset.g], v = g.valores[+r.dataset.j];
    const ver = (e) => tip(e, `<b>${esc(plata(v.valor))}</b>${esc(g.etiqueta)} · ${esc(v.nombre)}`);
    r.addEventListener("mousemove", ver);
    r.addEventListener("click", ver);
    r.addEventListener("mouseleave", () => { $("tip").hidden = true; });
  });
}

function tip(e, html) {
  const t = $("tip");
  t.innerHTML = html; t.hidden = false;
  const x = Math.min(e.pageX + 14, document.documentElement.clientWidth + window.scrollX - t.offsetWidth - 8);
  t.style.left = x + "px"; t.style.top = (e.pageY - t.offsetHeight - 10) + "px";
}

// ---------- Tablas internas ----------
function tablaZona(zS, totS, A, P) {
  const t = $("t-zona");
  if (!zS.length) { t.innerHTML = `<tr><td class="vacio">${esc(T.sinDatos)}</td></tr>`; return; }
  const col = P ? `${A} vs ${P}` : "";
  const celdaVar = (v) => `<td class="n ${v ? v.cls : ""}">${v ? esc(v.txt) : "—"}</td>`;
  t.className = "stack";
  const celdaV = (v) => `<td class="n ${v ? v.cls : ""}" data-l="${esc(col)}">${v ? esc(v.txt) : "—"}</td>`;
  t.innerHTML = `<thead><tr><th>${esc(T.zona)}</th>${AN.map((a) => `<th class="n">${esc(a)}</th>`).join("")}${P ? `<th class="n">${esc(col)}</th>` : ""}</tr></thead><tbody>` +
    zS.map((z) => `<tr><td class="z">${esc(nombreZona(z.zona))}</td>${AN.map((a) => `<td class="n" data-l="${esc(a)}">${esc(plata(z.v[a]))}</td>`).join("")}${P ? celdaV(variacion(z.v[A], z.v[P])) : ""}</tr>`).join("") +
    `<tr class="total"><td class="z">${esc(T.totalAgencia)}</td>${AN.map((a) => `<td class="n" data-l="${esc(a)}">${esc(plata(totS[a]))}</td>`).join("")}${P ? celdaV(variacion(totS[A], totS[P])) : ""}</tr></tbody>`;
}

function tablaPart(zS, zM) {
  const t = $("t-part");
  if (!zS.length) { t.innerHTML = `<tr><td class="vacio">${esc(T.sinDatos)}</td></tr>`; return; }
  // Por cada año, dos columnas: cómo se reparte entre zonas la venta de la agencia
  // y la del mercado SIN la agencia elegida (cada columna suma 100%).
  const mapaS = new Map(zS.map((z) => [z.zona, z.v]));
  const filas = zM.map((z) => {
    const ag = {}, me = {};
    for (const a of AN) { ag[a] = mapaS.get(z.zona)?.[a] || 0; me[a] = Math.max(0, (z.v[a] || 0) - ag[a]); }
    return {zona: z.zona, ag, me};
  });
  const totAg = {}, totMe = {};
  for (const a of AN) { totAg[a] = filas.reduce((s, f) => s + f.ag[a], 0); totMe[a] = filas.reduce((s, f) => s + f.me[a], 0); }
  const celda = (a, quien, v, tot, cls) => {
    const p = tot ? v / tot * 100 : 0;
    return `<td class="n ${cls}" data-l="${esc(a)} · ${esc(quien)}"><span class="pbar">${tot ? esc(pf.format(p)) + "%" : "—"}<span class="pista"><b style="width:${Math.min(100, p).toFixed(1)}%"></b></span></span></td>`;
  };
  const fila = (nombre, f, clase) => `<tr${clase ? ` class="${clase}"` : ""}><td class="z">${esc(nombre)}</td>${AN.map((a) =>
    celda(a, T.colAgencia, f.ag[a], totAg[a], "ini") + celda(a, T.colMercado, f.me[a], totMe[a], "mer")).join("")}</tr>`;
  t.className = "stack part";
  t.innerHTML = `<thead><tr><th rowspan="2">${esc(T.zona)}</th>${AN.map((a) => `<th class="n anio" colspan="2">${esc(a)}</th>`).join("")}</tr>` +
    `<tr>${AN.map(() => `<th class="n ini">${esc(T.colAgencia)}</th><th class="n mer">${esc(T.colMercado)}</th>`).join("")}</tr></thead><tbody>` +
    filas.filter((f) => AN.some((a) => f.ag[a] || f.me[a])).map((f) => fila(nombreZona(f.zona), f)).join("") +
    fila(T.totalPart, {ag: totAg, me: totMe}, "total") + `</tbody>`;
}

// ---------- Dona ----------
function dona(zM) {
  $("anio-dona").innerHTML = AN.map((a) => `<button type="button" data-a="${esc(a)}" aria-pressed="${a === est.dona}">${esc(a)}</button>`).join("");
  const el = $("g-dona");
  el.__zonas = zM;
  dibujarDona(el);
}

function dibujarDona(el) {
  const A = est.dona, zM = (el.__zonas || []).filter((z) => z.v[A] > 0);
  const total = zM.reduce((s, z) => s + z.v[A], 0);
  if (!total) { el.innerHTML = `<p class="vacio">${esc(T.sinDatos)}</p>`; $("ley-dona").innerHTML = ""; return; }
  const W = el.clientWidth || 600, H = el.clientHeight || 380;
  const R = Math.min(H / 2 - 36, W / 2 - 60), r = R * 0.76, cx = W / 2, cy = H / 2;
  const pt = (rad, a) => [cx + rad * Math.sin(a), cy - rad * Math.cos(a)];
  let a0 = Math.PI / 2, s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Participación por zona ${esc(A)}">`;
  const gap = zM.length > 1 ? 0.025 : 0;
  zM.forEach((z, i) => {
    const frac = z.v[A] / total, a1 = a0 + frac * 2 * Math.PI;
    const s0 = a0 + gap / 2, s1 = Math.max(s0 + 0.001, a1 - gap / 2), large = s1 - s0 > Math.PI ? 1 : 0;
    const [x1, y1] = pt(R, s0), [x2, y2] = pt(R, s1), [x3, y3] = pt(r, s1), [x4, y4] = pt(r, s0);
    const d = frac >= 0.9999
      ? `M${cx} ${cy - R}A${R} ${R} 0 1 1 ${cx - 0.01} ${cy - R}L${cx - 0.01} ${cy - r}A${r} ${r} 0 1 0 ${cx} ${cy - r}Z`
      : `M${x1} ${y1}A${R} ${R} 0 ${large} 1 ${x2} ${y2}L${x3} ${y3}A${r} ${r} 0 ${large} 0 ${x4} ${y4}Z`;
    s += `<path d="${d}" style="fill:${colorZona(z.zona, i)}" data-i="${i}"/>`;
    if (frac >= 0.03) {
      const [lx, ly] = pt(R + 24, (a0 + a1) / 2);
      s += `<text x="${lx}" y="${ly + 4}" text-anchor="middle" style="fill:var(--texto);font-size:13px">${Math.round(frac * 100)}%</text>`;
    }
    a0 = a1;
  });
  el.innerHTML = s + `</svg>`;
  el.querySelectorAll("path").forEach((p) => {
    const z = zM[+p.dataset.i];
    const ver = (e) => tip(e, `<b>${esc(plata(z.v[A]))}</b>${esc(nombreZona(z.zona))} · ${esc(A)}`);
    p.addEventListener("mousemove", ver);
    p.addEventListener("click", ver);
    p.addEventListener("mouseleave", () => { $("tip").hidden = true; });
  });
  $("ley-dona").innerHTML = zM.map((z, i) => `<li><i style="background:${colorZona(z.zona, i)}"></i><span>${esc(nombreZona(z.zona))}</span><span class="pct">${esc(pf.format(z.v[A] / total * 100))}%</span></li>`).join("");
}

// ---------- Eventos ----------
function conectar() {
  const cambio = (id, k, extra) => $(id).addEventListener("change", (e) => { est[k] = e.target.value; extra && extra(); dibujar(); guardar(); });
  cambio("f-pais", "pais", () => { est.agencia = null; });
  cambio("f-anio", "anio", () => { if (est.comp === est.anio) est.comp = ""; });
  cambio("f-comp", "comp");
  cambio("f-madre", "madre", () => { est.agencia = ""; });
  cambio("f-agencia", "agencia");
  $("f-tipo").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { est.tipo = b.dataset.v; dibujar(); guardar(); } });
  $("anio-dona").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { est.dona = b.dataset.a; dona($("g-dona").__zonas || []); guardar(); } });
  let ancho = 0;
  const ro = new ResizeObserver(() => {
    const w = document.documentElement.clientWidth;
    if (w === ancho) return;
    ancho = w;
    ["g-zona", "g-resto"].forEach((id) => dibujarBarras($(id)));
    dibujarDona($("g-dona"));
  });
  ro.observe(document.body);
  $("b-actualizar").addEventListener("click", cargar);
  $("b-pdf").addEventListener("click", descargarPdf);
  $("b-admin").addEventListener("click", () => { if (location.hash === "#admin") window.dispatchEvent(new Event("hashchange")); else location.hash = "admin"; });
}

// Recuerda los filtros elegidos en este navegador
const CLAVE = "panel-special-tours-filtros";
function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(est)); } catch (e) {}
  window.claude?.hot?.snapshot?.(() => ({...est}));
}
function recuperar(d) {
  let g = d && Object.keys(d).length ? d : null;
  if (!g) { try { g = JSON.parse(localStorage.getItem(CLAVE) || "null"); } catch (e) {} }
  if (g) for (const k of Object.keys(est)) if (k in g) est[k] = g[k];
  if (est.anio && !AN.includes(est.anio)) est.anio = "";
  if (!AN.includes(est.dona)) est.dona = AN[0];
}

window.PANEL = {C, leerAjuste, leerFabrica: (k) => leerAjuste(k, FABRICA), ponerAjuste, esColor, guardarAjustes, desdeExcel, crearPdf, redibujar: () => { aplicarConfig(); dibujar(); }};

function iniciar(d) {
  recuperar(d);
  // Ajustes guardados en ajustes.js (copia de GitHub); en claude.ai los de la base de datos van encima
  for (const [k, v] of Object.entries(window.PANEL_AJUSTES || {})) ponerAjuste(k, v);
  aplicarConfig();
  conectar();
  // Muestra al instante la copia guardada y luego lee el archivo base en vivo
  const r = C.usarRespaldo ? desdeRespaldo() : null;
  if (r) { filas = r; origen = "respaldo"; ultimoEstado = `${copiaFija() ? T.datosAl : T.respaldo} ${window.PANEL_RESPALDO.fecha}`; dibujar(); }
  cargar();
}
window.claude?.hot?.ready ? window.claude.hot.ready(iniciar) : iniciar(window.claude?.hot?.data ?? {});
}
