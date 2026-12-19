// Lógica del panel. Para cambiar textos o colores usa config.js, no este archivo.
{
const C = window.PANEL_CONFIG;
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

// ---------- Ajustes desde la pestaña CONFIG de la planilla ----------
// Cada ajuste tiene una clave. Las mismas claves se usan en la pestaña CONFIG y en el administrador.
function leerAjuste(clave) {
  const p = clave.split(".");
  if (p[0] === "zonas") { const z = C.zonas.find((x) => x.dato === p[1]); return z ? z[p[2]] : undefined; }
  if (p[0] === "colores" && p[1] === "anios") return C.colores.anios[+p[2]];
  return p.reduce((o, k) => (o == null ? undefined : o[k]), C);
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
function leerConfigHoja() {
  return leerGviz(`sheet=${encodeURIComponent(C.planilla.pestanaAjustes || "CONFIG")}&headers=1`).then((t) => {
    let n = 0;
    for (const r of t.rows) { const c = r.c || []; const k = c[0]?.v, v = c[1]?.f ?? c[1]?.v; if (k && v != null && v !== "" && ponerAjuste(String(k).trim(), v)) n++; }
    return n;
  }).catch(() => 0);
}

// ---------- Lectura de datos ----------
function leerGviz(consulta) {
  return new Promise((ok, mal) => {
    const cb = "__panel" + Date.now() + Math.floor(Math.random() * 1e6);
    const s = document.createElement("script");
    const fin = () => { delete window[cb]; s.remove(); clearTimeout(t); };
    const t = setTimeout(() => { fin(); mal(new Error("tiempo")); }, 15000);
    window[cb] = (r) => {
      fin();
      if (!r || r.status === "error" || !r.table) return mal(new Error("respuesta"));
      ok(r.table);
    };
    s.onerror = () => { fin(); mal(new Error("red")); };
    s.src = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(C.planilla.id)}/gviz/tq?tqx=responseHandler:${cb}&${consulta}&_=${Date.now()}`;
    document.head.appendChild(s);
  });
}
const leerPlanilla = () => leerGviz(`headers=1&gid=${encodeURIComponent(C.planilla.gid)}`).then(desdeGviz);

function desdeGviz(tabla) {
  const etiquetas = tabla.cols.map((c) => sinTilde(c.label));
  const idx = (n) => etiquetas.indexOf(sinTilde(n));
  const pos = Object.fromEntries(Object.entries(C.columnas).map(([k, n]) => [k, idx(n)]));
  const posAn = AN.map(idx);
  const faltan = Object.entries(pos).filter(([, i]) => i < 0).map(([k]) => C.columnas[k]).concat(AN.filter((a, i) => posAn[i] < 0));
  if (faltan.length) throw new Error("Faltan columnas en la planilla: " + faltan.join(", "));
  const val = (c, i) => (i >= 0 && c[i] ? c[i].v : null);
  const txt = (c, k) => String(val(c, pos[k]) ?? "").trim();
  const num = (x) => typeof x === "number" ? x : (x == null || x === "" ? 0 : Number(String(x).replace(/\./g, "").replace(",", ".")) || 0);
  return tabla.rows.map((r) => r.c || []).map((c) => ({
    pais: txt(c, "pais"), madre: txt(c, "madre"), agencia: txt(c, "agencia"), res: txt(c, "res"), zona: txt(c, "zona"),
    v: Object.fromEntries(AN.map((a, i) => [a, num(val(c, posAn[i]))]))
  })).filter((f) => f.pais && sinTilde(f.pais) !== sinTilde(C.columnas.pais));
}

function desdeRespaldo() {
  const R = window.PANEL_RESPALDO;
  if (!R) return null;
  return R.filas.map((f) => {
    const o = Object.fromEntries(R.columnas.map((n, i) => [n, f[i]]));
    return {pais: o.pais, madre: o.madre, agencia: o.agencia, res: o.res, zona: o.zona, v: Object.fromEntries(AN.map((a) => [a, Number(o[a]) || 0]))};
  });
}

async function cargar() {
  const aviso = $("aviso");
  aviso.hidden = true;
  const ajustes = leerConfigHoja();
  try {
    filas = await leerPlanilla();
  } catch (e) {
    const r = C.usarRespaldo ? desdeRespaldo() : null;
    filas = r || [];
    aviso.textContent = (e && /Faltan columnas/.test(e.message) ? e.message + ". " : "") + (r ? `${T.respaldo} ${window.PANEL_RESPALDO.fecha}.` : T.errorCarga);
    aviso.hidden = false;
  }
  if (await ajustes) aplicarConfig();
  dibujar();
  window.dispatchEvent(new Event("panel-listo"));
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
  const izq = 52, der = 8, arr = 12, abj = conSub ? 50 : 34;
  const ancho = W - izq - der, alto = H - arr - abj;
  const y = (v) => arr + alto - v / top * alto;
  const n = grupos[0].valores.length, celda = ancho / grupos.length;
  const bw = Math.max(8, Math.min(n === 2 ? 48 : 25, celda / (n * 2.2)));
  const hueco = Math.min(bw * 2.9, (celda - bw) / Math.max(1, n - 1) * 0.8);
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de barras"><g class="eje">`;
  for (let v = 0; v <= top + 1e-9; v += paso) s += `<line x1="${izq}" x2="${W - der}" y1="${y(v)}" y2="${y(v)}"/><text x="${izq - 10}" y="${y(v) + 4}" text-anchor="end">${esc(corto(v))}</text>`;
  s += `</g>`;
  grupos.forEach((g, i) => {
    const cx = izq + celda * (i + 0.5), x0 = cx - ((n - 1) * hueco) / 2 - bw / 2;
    g.valores.forEach((v, j) => {
      const yy = y(Math.max(0, v.valor)), h = Math.max(v.valor > 0 ? 2 : 0, arr + alto - yy);
      s += `<rect class="barra" data-g="${i}" data-j="${j}" x="${x0 + j * hueco}" y="${arr + alto - h}" width="${bw}" height="${h}" rx="4" style="fill:${v.color}"/>`;
    });
    s += `<text class="x-zona" x="${cx}" y="${arr + alto + 24}" text-anchor="middle">${esc(g.etiqueta)}</text>`;
    if (g.sub) s += `<text class="x-var ${g.sub.cls}" x="${cx}" y="${arr + alto + 42}" text-anchor="middle">${g.sub.n > 0 ? "▲" : g.sub.n < 0 ? "▼" : ""} ${esc(g.sub.txt)}</text>`;
  });
  el.innerHTML = s + `</svg>`;
  el.querySelectorAll("rect.barra").forEach((r) => {
    const g = grupos[+r.dataset.g], v = g.valores[+r.dataset.j];
    r.addEventListener("mousemove", (e) => tip(e, `<b>${esc(plata(v.valor))}</b>${esc(g.etiqueta)} · ${esc(v.nombre)}`));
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
  t.innerHTML = `<thead><tr><th>${esc(T.zona)}</th>${AN.map((a) => `<th class="n">${esc(a)}</th>`).join("")}${P ? `<th class="n">${esc(col)}</th>` : ""}</tr></thead><tbody>` +
    zS.map((z) => `<tr><td>${esc(nombreZona(z.zona))}</td>${AN.map((a) => `<td class="n">${esc(plata(z.v[a]))}</td>`).join("")}${P ? celdaVar(variacion(z.v[A], z.v[P])) : ""}</tr>`).join("") +
    `<tr class="total"><td>${esc(T.totalAgencia)}</td>${AN.map((a) => `<td class="n">${esc(plata(totS[a]))}</td>`).join("")}${P ? celdaVar(variacion(totS[A], totS[P])) : ""}</tr></tbody>`;
}

function tablaPart(zS, zM) {
  const t = $("t-part");
  if (!zS.length) { t.innerHTML = `<tr><td class="vacio">${esc(T.sinDatos)}</td></tr>`; return; }
  const mapaM = new Map(zM.map((z) => [z.zona, z.v]));
  t.innerHTML = `<thead><tr><th>${esc(T.zona)}</th>${AN.map((a) => `<th class="n">${esc(a)}</th>`).join("")}</tr></thead><tbody>` +
    zS.map((z) => `<tr><td>${esc(nombreZona(z.zona))}</td>${AN.map((a) => {
      const m = mapaM.get(z.zona)?.[a] || 0, p = m ? z.v[a] / m * 100 : 0;
      return `<td class="n"><span class="pbar">${esc(pf.format(p))}%<span class="pista"><b style="width:${Math.min(100, p).toFixed(1)}%"></b></span></span></td>`;
    }).join("")}</tr>`).join("") + `</tbody>`;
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
    p.addEventListener("mousemove", (e) => tip(e, `<b>${esc(plata(z.v[A]))}</b>${esc(nombreZona(z.zona))} · ${esc(A)}`));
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

window.PANEL = {C, leerAjuste, ponerAjuste, esColor, redibujar: () => { aplicarConfig(); dibujar(); }};

function iniciar(d) {
  recuperar(d);
  aplicarConfig();
  conectar();
  cargar();
}
window.claude?.hot?.ready ? window.claude.hot.ready(iniciar) : iniciar(window.claude?.hot?.data ?? {});
}
