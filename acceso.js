// Ingreso para ver el panel. Se compara una huella cifrada (PBKDF2-SHA256):
// la contraseña no está escrita en el código. Sirve el usuario de consulta (config.vista)
// y también el del administrador (config.acceso).
(function () {
  const C = window.PANEL_CONFIG;
  const CLAVE = "panel-special-tours-vista";
  const $ = (id) => document.getElementById(id);
  const cuentas = [C.vista, C.acceso].filter(Boolean);
  const abrir = () => document.documentElement.classList.add("abierto");

  // Botón "Cerrar sesión": oculta el informe y vuelve a pedir usuario y contraseña
  function cerrarSesion() {
    try {
      sessionStorage.removeItem(CLAVE);
      sessionStorage.removeItem("panel-special-tours-admin");
    } catch (e) {}
    window.dispatchEvent(new Event("panel-salir"));        // el administrador también se cierra
    document.documentElement.classList.remove("abierto");
    window.scrollTo(0, 0);
    const u = $("puerta-usuario"), c = $("puerta-clave");
    if (u) { u.value = ""; c.value = ""; $("puerta-estado").textContent = ""; setTimeout(() => u.focus(), 50); }
  }
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("#b-salir")) cerrarSesion(); });

  let guardada = null;
  try { guardada = sessionStorage.getItem(CLAVE); } catch (e) {}
  if (!cuentas.length || cuentas.some((a) => a.huella === guardada)) abrir();

  const deB64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
  async function revisar(usuario, clave) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(usuario.trim().toLowerCase() + "\n" + clave), "PBKDF2", false, ["deriveBits"]);
    for (const a of cuentas) {
      const bits = new Uint8Array(await crypto.subtle.deriveBits({name: "PBKDF2", hash: "SHA-256", salt: deB64(a.sal), iterations: a.iteraciones}, base, 256));
      const ok = deB64(a.huella);
      if (bits.length === ok.length && bits.every((b, i) => b === ok[i])) return a;
    }
    return null;
  }

  let fallos = 0, bloqueoHasta = 0;
  const estado = (t) => { $("puerta-estado").textContent = t; };
  function preparar() {
    const f = $("puerta-form");
    setTimeout(() => $("puerta-usuario").focus(), 50);
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (Date.now() < bloqueoHasta) { estado(`Demasiados intentos. Espera ${Math.ceil((bloqueoHasta - Date.now()) / 1000)} segundos.`); return; }
      const b = $("puerta-entrar"); b.disabled = true; b.textContent = "Revisando…"; estado("");
      try {
        const a = await revisar($("puerta-usuario").value, $("puerta-clave").value);
        if (a) {
          try { sessionStorage.setItem(CLAVE, a.huella); } catch (err) {}
          $("puerta-clave").value = "";
          abrir();
          window.dispatchEvent(new Event("resize"));   // los gráficos se dibujan con el ancho real
          return;
        }
        fallos++;
        if (fallos >= 5) { bloqueoHasta = Date.now() + 30000; fallos = 0; }
        $("puerta-clave").value = "";
        estado("Usuario o contraseña incorrectos.");
      } catch (err) {
        estado("Este navegador no puede revisar la contraseña. Prueba con otro navegador actualizado.");
      } finally { b.disabled = false; b.textContent = "Ingresar"; }
    });
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", preparar) : preparar();
})();
