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

// ---------- Ingreso con usuario y contraseña ----------
// Se compara una huella cifrada (PBKDF2-SHA256); la contraseña no está escrita en el código.
const CLAVE_SESION = "panel-special-tours-admin";
let autorizado = false;
try { autorizado = sessionStorage.getItem(CLAVE_SESION) === window.PANEL_CONFIG.acceso?.huella; } catch (e) {}
let fallos = 0, bloqueoHasta = 0;

const deB64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
async function verificar(usuario, clave) {
  const A = window.PANEL_CONFIG.acceso;
  if (!A || !crypto?.subtle) throw new Error("sin-cripto");
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(usuario.trim().toLowerCase() + "\n" + clave), "PBKDF2", false, ["deriveBits"]);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({name: "PBKDF2", hash: "SHA-256", salt: deB64(A.sal), iterations: A.iteraciones}, base, 256));
  const ok = deB64(A.huella);
  return bits.length === ok.length && bits.every((b, i) => b === ok[i]);
}

function pedirIngreso() {
  const panel = $("admin");
  panel.innerHTML = `
    <div class="adm-cab"><h2>Ingresar al administrador</h2><a href="#" class="adm-cerrar" id="adm-cerrar" aria-label="Cerrar">×</a></div>
    <p class="adm-nota">Para cambiar textos y colores, ingresa con el usuario y la contraseña del administrador.</p>
    <form id="adm-ingreso" class="adm-ingreso" autocomplete="on">
      <label class="adm-campo"><span>Usuario</span><input type="email" id="adm-usuario" autocomplete="username" required></label>
      <label class="adm-campo"><span>Contraseña</span><input type="password" id="adm-clave" autocomplete="current-password" required></label>
      <div class="adm-botones"><button type="submit" class="adm-primario" id="adm-entrar">Ingresar</button></div>
      <p class="adm-estado" id="adm-estado" role="status"></p>
    </form>`;
  panel.hidden = false;
  document.body.classList.add("con-admin");
  $("adm-usuario").focus();
}

document.addEventListener("submit", async (e) => {
  if (e.target.id !== "adm-ingreso") return;
  e.preventDefault();
  if (Date.now() < bloqueoHasta) { estado(`Demasiados intentos. Espera ${Math.ceil((bloqueoHasta - Date.now()) / 1000)} segundos.`, true); return; }
  const b = $("adm-entrar"); b.disabled = true; b.textContent = "Revisando…"; estado("");
  try {
    if (await verificar($("adm-usuario").value, $("adm-clave").value)) {
      autorizado = true; fallos = 0;
      try { sessionStorage.setItem(CLAVE_SESION, window.PANEL_CONFIG.acceso.huella); } catch (err) {}
      abrir();
      return;
    }
    fallos++;
    if (fallos >= 5) { bloqueoHasta = Date.now() + 30000; fallos = 0; }
    $("adm-clave").value = "";
    estado("Usuario o contraseña incorrectos.", true);
  } catch (err) {
    estado("Este navegador no puede revisar la contraseña. Prueba con otro navegador actualizado.", true);
  } finally { if ($("adm-entrar")) { b.disabled = false; b.textContent = "Ingresar"; } }
});

window.addEventListener("panel-salir", () => {
  autorizado = false;
  if (location.hash === "#admin") history.replaceState(null, "", location.pathname + location.search);
  cerrar();
});

function salir() {
  autorizado = false;
  try { sessionStorage.removeItem(CLAVE_SESION); } catch (e) {}
  history.replaceState(null, "", location.pathname + location.search);
  cerrar();
}

function abrir() {
  if (!autorizado) { pedirIngreso(); return; }
  const P = window.PANEL;
  const panel = $("admin");
  if (!original) original = esquema().flatMap((g) => g.campos).map(([k]) => [k, P.leerAjuste(k)]);
  panel.innerHTML = `
    <div class="adm-cab"><h2>Administrar panel</h2><span><button type="button" class="adm-salir" id="adm-salir">Cerrar sesión</button><a href="#" class="adm-cerrar" id="adm-cerrar" aria-label="Cerrar">×</a></span></div>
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
  if (!autorizado || !el.closest || !el.closest("#admin") || !el.dataset.k) return;
  const P = window.PANEL, k = el.dataset.k;
  if (!P.ponerAjuste(k, el.value)) { if (k.startsWith("colores") || k.endsWith(".color")) estado("Ese color no es válido. Usa el formato #1240e0."); return; }
  document.querySelectorAll("#admin [data-k]").forEach((o) => { if (o !== el && o.dataset.k === k && (o.type !== "color" || /^#[0-9a-f]{6}$/i.test(el.value))) o.value = el.value; });
  estado("");
  P.redibujar();
});

document.addEventListener("click", async (e) => {
  if (e.target.id === "adm-salir") { salir(); return; }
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
    const valores = Object.fromEntries(claves().map((k) => [k, String(P.leerAjuste(k) ?? "")]));
    if (!window.claude) { b.disabled = false; b.textContent = "Guardar para todos"; guardarEnGithub(valores); return; }
    try {
      await P.guardarAjustes(valores);
      original = null; original = claves().map((k) => [k, P.leerAjuste(k)]);
      estado("Guardado. Todos los que abran el panel verán estos cambios.");
    } catch (err) {
      estado(err && err.code === "sin-db"
        ? (window.claude ? "No se puede guardar en esta vista. Abre el panel en claude.ai con tu cuenta." : "Esta copia del panel no puede guardar para todos. Los cambios se guardan desde el panel en claude.ai.")
        : "No se pudo guardar. Solo el dueño o los editores del panel pueden guardar cambios.", true);
    } finally { b.disabled = false; b.textContent = "Guardar para todos"; }
  }
});

// ---------- Guardar en la copia de GitHub ----------
// Sin servidor, los ajustes quedan en el archivo ajustes.js del repositorio.
// Solo quien puede editar el repositorio en GitHub puede guardarlos.
function guardarEnGithub(valores) {
  const G = window.PANEL_CONFIG.github || {};
  const fab = window.PANEL.leerFabrica;
  const cambios = Object.fromEntries(Object.entries(valores).filter(([k, v]) => String(fab(k) ?? "") !== v));
  const texto = `// Ajustes guardados desde el botón "Administrar" (textos y colores).
// En la copia de GitHub, "Guardar para todos" te da el texto para pegar aquí.
// Lo que está aquí reemplaza los valores de config.js para todos los que abren el panel.
window.PANEL_AJUSTES = ${JSON.stringify(cambios, null, 2)};
`;
  const caja = $("adm-github") || Object.assign(document.createElement("div"), {id: "adm-github", className: "adm-github"});
  caja.innerHTML = `
    <p><b>Para que todos vean estos cambios:</b></p>
    <ol class="adm-pasos">
      <li>Pulsa <b>Copiar ajustes</b>.</li>
      <li>Abre <a id="adm-gh-link" target="_blank" rel="noopener">ajustes.js en GitHub</a> (con tu cuenta de GitHub).</li>
      <li>Borra todo el texto, pega (Ctrl+V) y pulsa <b>Commit changes</b>.</li>
      <li>En 1–2 minutos, todos los que abran el panel lo ven así.</li>
    </ol>
    <div class="adm-botones"><button type="button" id="adm-gh-copiar" class="adm-primario">Copiar ajustes</button></div>
    <textarea id="adm-gh-texto" class="adm-texto" readonly hidden aria-label="Ajustes para pegar en ajustes.js"></textarea>`;
  $("adm-estado").after(caja);
  $("adm-gh-link").href = `https://github.com/${G.repo}/edit/${G.rama || "main"}/ajustes.js`;
  $("adm-gh-texto").value = texto;
  estado("");
  caja.scrollIntoView({block: "nearest"});
}

document.addEventListener("click", async (e) => {
  if (e.target.id !== "adm-gh-copiar") return;
  const ta = $("adm-gh-texto");
  try {
    await navigator.clipboard.writeText(ta.value);
    estado("Copiado. Ahora pégalo en ajustes.js en GitHub y pulsa Commit changes.");
  } catch (err) {
    ta.hidden = false; ta.focus(); ta.select();
    estado("Copia el texto de abajo (Ctrl+C) y pégalo en ajustes.js en GitHub.");
  }
});

function revisarHash() { if (location.hash === "#admin") abrir(); else if (!$("admin").hidden) cerrar(); }
window.addEventListener("hashchange", revisarHash);
window.addEventListener("panel-listo", () => { original = null; revisarHash(); }, {once: true});
}
