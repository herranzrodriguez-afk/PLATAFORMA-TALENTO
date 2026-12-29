// Consentimiento de cookies (LSSI art. 22.2 y Guía AEPD julio 2023).
// Bloqueo previo: no se carga nada no necesario hasta que haya elección.
(function () {
  var CLAVE = "et_cookies";
  var CLAVE_ANTIGUA = "et_cookies_v1";
  var VERSION = "2026-12-29";
  var MESES_MAX = 13;
  var CATEGORIAS = ["necesarias", "preferencias", "analitica", "publicidad"];

  var estado = null;
  var scriptsCargados = {};

  function ahoraIso() {
    return new Date().toISOString();
  }

  function caducaEn() {
    var d = new Date();
    d.setMonth(d.getMonth() + MESES_MAX);
    return d.toISOString();
  }

  function leerCookie(nombre) {
    var partes = ("; " + document.cookie).split("; " + nombre + "=");
    if (partes.length < 2) return "";
    return decodeURIComponent(partes.pop().split(";").shift() || "");
  }

  function escribirCookie(nombre, valor, fechaCaducidad) {
    var caduca = new Date(fechaCaducidad);
    document.cookie = nombre + "=" + encodeURIComponent(valor)
      + "; expires=" + caduca.toUTCString()
      + "; path=/; SameSite=Lax";
  }

  function borrarCookie(nombre) {
    document.cookie = nombre + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax";
  }

  function parsear(texto) {
    if (!texto) return null;
    try { return JSON.parse(texto); } catch (e) { return null; }
  }

  function vigente(dato) {
    if (!dato || dato.version !== VERSION) return false;
    if (!dato.fecha || !dato.caduca) return false;
    if (new Date(dato.caduca).getTime() <= Date.now()) return false;
    if (!dato.categorias || typeof dato.categorias !== "object") return false;
    return true;
  }

  function leerGuardado() {
    var dato = parsear(leerCookie(CLAVE));
    if (!dato) {
      try { dato = parsear(localStorage.getItem(CLAVE)); } catch (e) { dato = null; }
    }
    if (vigente(dato)) return dato;
    return null;
  }

  function categoriasPorDefecto(activas) {
    return {
      necesarias: true,
      preferencias: !!activas,
      analitica: !!activas,
      publicidad: !!activas
    };
  }

  function guardarEleccion(categorias) {
    var dato = {
      version: VERSION,
      fecha: ahoraIso(),
      caduca: caducaEn(),
      categorias: {
        necesarias: true,
        preferencias: !!categorias.preferencias,
        analitica: !!categorias.analitica,
        publicidad: !!categorias.publicidad
      }
    };
    var texto = JSON.stringify(dato);
    try { localStorage.setItem(CLAVE, texto); } catch (e) {}
    try { localStorage.removeItem(CLAVE_ANTIGUA); } catch (e2) {}
    escribirCookie(CLAVE, texto, dato.caduca);
    estado = dato;
    aplicarConsentimiento(dato.categorias, true);
    cerrarBanner();
    return dato;
  }

  function permitido(categoria) {
    if (categoria === "necesarias") return true;
    if (!estado || !estado.categorias) return false;
    return estado.categorias[categoria] === true;
  }

  function cargarScript(src, categoria, attrs) {
    if (!permitido(categoria)) return;
    if (scriptsCargados[src]) return;
    scriptsCargados[src] = true;
    var s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.setAttribute("data-cookie-categoria", categoria);
    if (attrs) Object.keys(attrs).forEach(function (k) { s.setAttribute(k, attrs[k]); });
    document.head.appendChild(s);
  }

  function retirarScripts(categoria) {
    document.querySelectorAll('script[data-cookie-categoria="' + categoria + '"]').forEach(function (el) {
      el.remove();
    });
    Object.keys(scriptsCargados).forEach(function (src) {
      /* el script ya ejecutado no se puede deshacer; se evita recargarlo */
    });
  }

  function aplicarConsentimiento(categorias, esCambio) {
    window.etConsentimiento = {
      version: VERSION,
      categorias: categorias,
      permitido: permitido
    };
    if (categorias.preferencias) {
      /* reservado: no hay cookies de preferencias ahora mismo */
    } else if (esCambio) {
      /* si se retiran preferencias, no se borra el borrador técnico del alta */
    }
    if (categorias.analitica) {
      /* preparado: aquí se cargaría analítica cuando exista */
    } else if (esCambio) {
      retirarScripts("analitica");
    }
    if (categorias.publicidad) {
      /* preparado: aquí se cargaría publicidad cuando exista */
    } else if (esCambio) {
      retirarScripts("publicidad");
    }
    try {
      window.dispatchEvent(new CustomEvent("et-cookies", { detail: categorias }));
    } catch (e) {}
  }

  function cerrarBanner() {
    var banner = document.getElementById("bannerCookies");
    if (banner) banner.remove();
  }

  function htmlBanner() {
    return ''
      + '<div id="bannerCookies" role="dialog" aria-modal="true" aria-labelledby="ckTitulo" aria-describedby="ckTexto">'
      + '<p id="ckTitulo" class="ck-titulo">Cookies en yomeapunto.es</p>'
      + '<p id="ckTexto">Usamos cookies y almacenamiento técnico para que la web funcione (sesión, seguridad y recordar esta elección). Las cookies de preferencias, analítica o publicidad solo se usarían si las aceptas. Puedes aceptarlas todas, rechazarlas todas o configurarlas. Más detalle en la <a href="cookies.html">política de cookies</a>.</p>'
      + '<div class="ck-fila">'
      + '<button type="button" class="ck-btn" id="ckAceptar">Aceptar todas</button>'
      + '<button type="button" class="ck-btn" id="ckRechazar">Rechazar todas</button>'
      + '<button type="button" class="ck-btn" id="ckConfig">Configurar</button>'
      + "</div>"
      + '<div id="cfgCookies" hidden>'
      + '<p class="ck-ayuda">Las cookies técnicas están siempre activas porque la web no funciona sin ellas. El resto puedes activarlas o dejarlas apagadas.</p>'
      + filaCategoria("necesarias", "Técnicas o necesarias", "Sesión, seguridad, equilibrio de carga y guardar tu elección de cookies. No se pueden desactivar.", true, true)
      + filaCategoria("preferencias", "Preferencias", "Recordarían opciones de visualización que no son imprescindibles. Ahora mismo no usamos ninguna.", false, false)
      + filaCategoria("analitica", "Analítica", "Medirían visitas de forma agregada. Ahora mismo no hay cookies de analítica.", false, false)
      + filaCategoria("publicidad", "Publicidad", "Servirían para anuncios o perfiles. Ahora mismo no hay cookies de publicidad.", false, false)
      + '<div class="ck-fila"><button type="button" class="ck-btn" id="ckGuardar">Guardar preferencias</button></div>'
      + "</div></div>";
  }

  function filaCategoria(id, titulo, texto, marcada, fija) {
    return '<label class="ck-cat">'
      + '<span><strong>' + titulo + "</strong><small>" + texto + "</small></span>"
      + '<input type="checkbox" data-cat="' + id + '"' + (marcada ? " checked" : "") + (fija ? " disabled" : "") + ">"
      + "</label>";
  }

  function pintarBanner(abrirConfig) {
    cerrarBanner();
    var wrap = document.createElement("div");
    wrap.innerHTML = htmlBanner();
    document.body.appendChild(wrap.firstChild);
    document.getElementById("ckAceptar").onclick = function () {
      guardarEleccion(categoriasPorDefecto(true));
    };
    document.getElementById("ckRechazar").onclick = function () {
      guardarEleccion(categoriasPorDefecto(false));
    };
    document.getElementById("ckConfig").onclick = function () {
      var panel = document.getElementById("cfgCookies");
      panel.hidden = !panel.hidden;
      if (!panel.hidden) panel.scrollIntoView({ block: "nearest" });
    };
    document.getElementById("ckGuardar").onclick = function () {
      var cats = categoriasPorDefecto(false);
      document.querySelectorAll("#cfgCookies [data-cat]").forEach(function (el) {
        if (el.dataset.cat !== "necesarias") cats[el.dataset.cat] = !!el.checked;
      });
      guardarEleccion(cats);
    };
    if (estado && estado.categorias) {
      document.querySelectorAll("#cfgCookies [data-cat]").forEach(function (el) {
        if (el.dataset.cat !== "necesarias") el.checked = !!estado.categorias[el.dataset.cat];
      });
    }
    if (abrirConfig) {
      document.getElementById("cfgCookies").hidden = false;
    }
  }

  function abrirPanel() {
    if (!document.body) {
      document.addEventListener("DOMContentLoaded", function () { abrirPanel(); });
      return;
    }
    pintarBanner(true);
  }

  function inyectarEstilo() {
    if (document.getElementById("estiloCookies")) return;
    var estilo = document.createElement("style");
    estilo.id = "estiloCookies";
    estilo.textContent = ""
      + "#bannerCookies{position:fixed;left:12px;right:12px;bottom:12px;z-index:100000;background:#0f172a;color:#e2e8f0;border-radius:16px;padding:16px;box-shadow:0 12px 40px rgba(0,0,0,.25);font-family:Inter,system-ui,sans-serif;max-width:760px;margin:0 auto}"
      + "#bannerCookies .ck-titulo{margin:0 0 8px;font-size:16px;font-weight:800;color:#fff}"
      + "#bannerCookies p{margin:0 0 12px;font-size:14px;line-height:1.45}"
      + "#bannerCookies a{color:#38bdf8}"
      + "#bannerCookies .ck-fila{display:flex;flex-wrap:wrap;gap:8px}"
      + "#bannerCookies .ck-btn{flex:1 1 140px;border:1px solid #c7d2fe;border-radius:10px;padding:12px 14px;font-weight:800;cursor:pointer;background:#fff;color:#0f172a;min-height:44px;font-size:14px}"
      + "#bannerCookies .ck-btn:focus{outline:2px solid #38bdf8;outline-offset:2px}"
      + "#cfgCookies{margin-top:12px;background:#1e293b;border-radius:12px;padding:12px}"
      + "#cfgCookies .ck-ayuda{margin:0 0 10px;font-size:13px;color:#cbd5e1}"
      + "#cfgCookies .ck-cat{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;padding:10px 0;border-top:1px solid #334155;font-size:13px}"
      + "#cfgCookies .ck-cat small{display:block;color:#94a3b8;font-weight:500;margin-top:3px;line-height:1.4}"
      + "#cfgCookies .ck-cat input{width:20px;height:20px;margin-top:2px;flex:none}"
      + "#cfgCookies .ck-btn{margin-top:8px;width:100%;background:#6366f1;color:#fff;border-color:#6366f1}"
      + "@media(max-width:700px){#bannerCookies{left:8px;right:8px;bottom:8px;padding:14px}#bannerCookies .ck-btn{flex:1 1 100%}}";
    document.head.appendChild(estilo);
  }

  function iniciar() {
    inyectarEstilo();
    estado = leerGuardado();
    if (estado) aplicarConsentimiento(estado.categorias, false);
    else aplicarConsentimiento(categoriasPorDefecto(false), false);
    if (!estado) pintarBanner(false);
    document.querySelectorAll("[data-abrir-cookies]").forEach(function (el) {
      el.addEventListener("click", function (ev) {
        ev.preventDefault();
        abrirPanel();
      });
    });
  }

  window.etAbrirCookies = abrirPanel;
  window.etConsentimientoCookies = function () { return estado; };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
