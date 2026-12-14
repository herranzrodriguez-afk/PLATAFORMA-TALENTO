// Banner de cookies. Solo hay cookies técnicas: la decisión se guarda en localStorage.
(function () {
  var CLAVE = "et_cookies_v1";
  if (document.getElementById("bannerCookies")) return;

  function leido() {
    try { return localStorage.getItem(CLAVE); } catch (e) { return "rechazadas"; }
  }
  function guardar(valor) {
    try { localStorage.setItem(CLAVE, valor); } catch (e) {}
    var banner = document.getElementById("bannerCookies");
    if (banner) banner.remove();
  }

  var estilo = document.createElement("style");
  estilo.textContent = "#bannerCookies{position:fixed;left:12px;right:12px;bottom:12px;z-index:100000;background:#0f172a;color:#e2e8f0;border-radius:16px;padding:16px;box-shadow:0 12px 40px rgba(0,0,0,.25);font-family:Inter,system-ui,sans-serif;max-width:720px;margin:0 auto}"
    + "#bannerCookies p{margin:0 0 10px;font-size:14px;line-height:1.45}"
    + "#bannerCookies a{color:#c7d2fe}"
    + "#bannerCookies .fila{display:flex;flex-wrap:wrap;gap:8px}"
    + "#bannerCookies button{border:0;border-radius:10px;padding:10px 14px;font-weight:800;cursor:pointer}"
    + "#bannerCookies .ok{background:#4f46e5;color:#fff}"
    + "#bannerCookies .no{background:#fff;color:#0f172a}"
    + "#cfgCookies{margin-top:10px;background:#1e293b;border-radius:12px;padding:10px;font-size:13px}";
  document.head.appendChild(estilo);

  if (leido()) return;

  var banner = document.createElement("div");
  banner.id = "bannerCookies";
  banner.innerHTML = '<p>Usamos solo cookies técnicas para la sesión y para recordar esta elección. No hay cookies de analítica ni de publicidad. <a href="legal.html#cookies">Política de cookies</a></p>'
    + '<div class="fila"><button type="button" class="ok" id="ckAceptar">Aceptar</button><button type="button" class="no" id="ckRechazar">Rechazar</button><button type="button" class="no" id="ckConfig">Configurar</button></div>'
    + '<div id="cfgCookies" hidden><p>Cookies técnicas: siempre activas. Cookies opcionales: ninguna en este momento.</p><button type="button" class="ok" id="ckGuardar">Guardar elección</button></div>';
  document.body.appendChild(banner);
  document.getElementById("ckAceptar").onclick = function () { guardar("aceptadas"); };
  document.getElementById("ckRechazar").onclick = function () { guardar("rechazadas"); };
  document.getElementById("ckConfig").onclick = function () {
    document.getElementById("cfgCookies").hidden = false;
  };
  document.getElementById("ckGuardar").onclick = function () { guardar("configuradas"); };
})();
