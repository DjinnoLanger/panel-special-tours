// Administrador del panel: se abre con el botón "Administrar" (o con #admin al final del enlace).
// Los cambios se ven al instante en el panel. Con "Guardar para todos" quedan guardados
// en la base de datos del panel y los ve cualquiera que lo abra.
{
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

function esquema() {
  const C = window.PANEL.C;
  const g = [
    {titulo: "Encabezado", campos: [
      ["antetitulo", "Texto pequeño sobre el título"], ["titulo", "Título"], ["subtitulo", "Subtítulo"],
      ["contacto.nombre", "Nombre a la derecha"], ["contacto.correo", "Correo a la derecha (vacío para ocultarlo)"], ["contacto.iniciales", "Iniciales del círculo"]
    ]},
    {titulo: "Colores generales", campos: [
      ["colores.encabezadoDesde", "Encabezado, lado izquierdo", "color"], ["colores.encabezadoHasta", "Encabezado, lado derecho", "color"],
      ["colores.acentoEncabezado", "Texto pequeño del encabezado", "color"], ["colores.fondo", "Fondo de la página", "color"],
      ["colores.tarjeta", "Fondo de las tarjetas", "color"], ["colores.panelInterno", "Fondo de las tablas", "color"],
      ["colores.texto", "Texto principal", "color"], ["colores.textoSuave", "Texto secundario", "color"], ["colores.bordes", "Bordes y líneas", "color"],
      ["colores.sube", "Variación positiva", "color"], ["colores.baja", "Variación negativa", "color"],
      ["colores.agencia", "Barra de la agencia", "color"], ["colores.resto", "Barra del resto del mercado", "color"]
    ]},
    {titulo: "Color de cada año", campos: C.anios.map((a, i) => [`colores.anios.${i}`, `Año ${a}`, "color"])},
    {titulo: "Zonas", campos: C.zonas.flatMap((z) => [[`zonas.${z.dato}.nombre`, `Nombre de ${z.dato}`], [`zonas.${z.dato}.color`, `Color de ${z.dato} en la dona`, "color"]])},
    {titulo: "Otros textos de la pantalla", cerrado: true, campos: Object.keys(C.textos).map((k) => [`textos.${k}`, C.textos[k]])}
  ];
  return g;
}

let original = null;

function abrir() {
  const P = window.PANEL;
  const panel = $("admin");
  if (!original) original = esquema().flatMap((g) => g.campos).map(([k]) => [k, P.leerAjuste(k)]);
  panel.innerHTML = `
    <div class="adm-cab"><h2>Administrar panel</h2><a href="#" class="adm-cerrar" id="adm-cerrar" aria-label="Cerrar">×</a></div>
    <ol class="adm-pasos">
      <li>Cambia los textos o colores. El panel muestra cada cambio al instante.</li>
      <li>Pulsa <b>Guardar para todos</b>. Desde ese momento, todos los que abran el panel lo ven así.</li>
    </ol>
    <p class="adm-nota">Solo el dueño y los editores del panel pueden guardar. Hasta que guardes, los cambios solo se ven en tu pantalla.</p>
    <div class="adm-botones">
      <button type="button" id="adm-guardar" class="adm-primario">Guardar para todos</button>
      <button type="button" id="adm-deshacer">Deshacer cambios</button>
      <button type="button" id="adm-fabrica">Valores originales</button>
    </div>
    <p class="adm-estado" id="adm-estado" role="status"></p>
    ${esquema().map((g) => `<details class="adm-grupo"${g.cerrado ? "" : " open"}><summary>${esc(g.titulo)}</summary>${g.campos.map(([k, rot, tipo]) => campo(k, rot, tipo)).join("")}</details>`).join("")}
`;
  panel.hidden = false;
  document.body.classList.add("con-admin");
}

function campo(k, rot, tipo) {
  const v = window.PANEL.leerAjuste(k) ?? "";
  const id = "adm-" + k.replace(/[^a-z0-9]/gi, "-");
  if (tipo === "color") {
    const hex = /^#[0-9a-f]{6}$/i.test(v) ? v : "#000000";
    return `<label class="adm-campo adm-color"><span>${esc(rot)}</span><span class="adm-par"><input type="color" id="${id}" data-k="${esc(k)}" value="${esc(hex)}"><input type="text" data-k="${esc(k)}" value="${esc(v)}" spellcheck="false" aria-label="${esc(rot)}, código"></span></label>`;
  }
  return `<label class="adm-campo"><span>${esc(rot)}</span><input type="text" id="${id}" data-k="${esc(k)}" value="${esc(v)}"></label>`;
}

function cerrar() {
  $("admin").hidden = true;
  document.body.classList.remove("con-admin");
}

const claves = () => esquema().flatMap((g) => g.campos.map(([k]) => k));
function estado(t, error) { const e = $("adm-estado"); e.textContent = t; e.classList.toggle("error", !!error); }

document.addEventListener("input", (e) => {
  const el = e.target;
  if (!el.closest || !el.closest("#admin") || !el.dataset.k) return;
  const P = window.PANEL, k = el.dataset.k;
  if (!P.ponerAjuste(k, el.value)) { if (k.startsWith("colores") || k.endsWith(".color")) estado("Ese color no es válido. Usa el formato #1240e0."); return; }
  document.querySelectorAll("#admin [data-k]").forEach((o) => { if (o !== el && o.dataset.k === k && (o.type !== "color" || /^#[0-9a-f]{6}$/i.test(el.value))) o.value = el.value; });
  estado("");
  P.redibujar();
});

document.addEventListener("click", async (e) => {
  if (e.target.id === "adm-cerrar") { e.preventDefault(); history.replaceState(null, "", location.pathname + location.search); cerrar(); }
  if (e.target.id === "adm-deshacer") {
    original.forEach(([k, v]) => window.PANEL.ponerAjuste(k, v ?? ""));
    window.PANEL.redibujar(); abrir(); estado("Volviste a los valores que tenía el panel al abrir el administrador.");
  }
  if (e.target.id === "adm-fabrica") {
    claves().forEach((k) => window.PANEL.ponerAjuste(k, window.PANEL.leerFabrica(k) ?? ""));
    window.PANEL.redibujar(); abrir(); estado("Volviste a los valores originales del panel. Pulsa Guardar para todos para dejarlos así.");
  }
  if (e.target.id === "adm-guardar") {
    const b = e.target, P = window.PANEL;
    b.disabled = true; b.textContent = "Guardando…"; estado("");
    try {
      await P.guardarAjustes(Object.fromEntries(claves().map((k) => [k, String(P.leerAjuste(k) ?? "")])));
      original = null; original = claves().map((k) => [k, P.leerAjuste(k)]);
      estado("Guardado. Todos los que abran el panel verán estos cambios.");
    } catch (err) {
      estado(err && err.code === "sin-db"
        ? (window.claude ? "No se puede guardar en esta vista. Abre el panel en claude.ai con tu cuenta." : "Esta copia del panel no puede guardar para todos. Los cambios se guardan desde el panel en claude.ai.")
        : "No se pudo guardar. Solo el dueño o los editores del panel pueden guardar cambios.", true);
    } finally { b.disabled = false; b.textContent = "Guardar para todos"; }
  }
});

function revisarHash() { if (location.hash === "#admin") abrir(); else if (!$("admin").hidden) cerrar(); }
window.addEventListener("hashchange", revisarHash);
window.addEventListener("panel-listo", () => { original = null; revisarHash(); }, {once: true});
}
