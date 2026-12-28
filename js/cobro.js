// Cobro con Stripe y desbloqueo de contacto. La clave secreta no está aquí.
function pedirCheckout(precioId) {
  if (typeof esAdminPuro === "function" && esAdminPuro()) {
    if (typeof mostrarAvisoAdminSinBusqueda === "function") mostrarAvisoAdminSinBusqueda();
    return Promise.resolve(null);
  }
  if (!supabaseClient) return Promise.reject(new Error("Sin conexión"));
  return supabaseClient.functions.invoke("stripe-checkout", {
    body: { precio_id: precioId, return_url: window.location.origin + window.location.pathname }
  }).then(function (res) {
    if (res.error) throw res.error;
    if (!res.data || !res.data.url) throw new Error((res.data && res.data.error) || "No se ha podido abrir el pago");
    window.location.href = res.data.url;
  });
}

function cargarPrecios() {
  if (!supabaseClient) return Promise.resolve([]);
  return supabaseClient.from("precios").select("id, nombre, creditos, importe_centimos").eq("activo", true)
    .then(function (res) { return res.data || []; });
}

function saldoCreditos() {
  if (!supabaseClient || !currentProfile) return Promise.resolve(0);
  return supabaseClient.from("creditos_empresa").select("saldo").eq("empresa_id", currentProfile.id).maybeSingle()
    .then(function (res) { return (res.data && res.data.saldo) || 0; });
}

function desbloquearContacto(candidatoId) {
  if (typeof esAdminPuro === "function" && esAdminPuro()) {
    if (typeof mostrarAvisoAdminSinBusqueda === "function") mostrarAvisoAdminSinBusqueda();
    return Promise.resolve(null);
  }
  if (typeof esEmpresaCompradora === "function" ? !esEmpresaCompradora() : (!currentProfile || currentProfile.rol !== "empresa")) {
    if (typeof openCompanyLoginModal === "function") openCompanyLoginModal();
    return Promise.resolve(null);
  }
  return supabaseClient.rpc("desbloquear_contacto", { p_candidato: candidatoId }).then(function (res) {
    if (res.error && /sin_creditos/i.test(res.error.message || "")) {
      return ofrecerCompra();
    }
    if (res.error) {
      alert(res.error.message || "No se ha podido desbloquear.");
      return null;
    }
    var fila = (res.data && res.data[0]) || null;
    if (fila) mostrarContacto(fila);
    return fila;
  });
}

function ofrecerCompra() {
  return cargarPrecios().then(function (precios) {
    var texto = "No tienes créditos. Elige una compra de prueba (Stripe, modo test):\n";
    precios.forEach(function (p, i) {
      texto += (i + 1) + ". " + p.nombre + " — " + (p.importe_centimos / 100).toFixed(2).replace(".", ",") + " €\n";
    });
    var eleccion = window.prompt(texto + "Escribe 1 o 2", "1");
    var elegido = precios[(Number(eleccion) || 1) - 1];
    if (!elegido) return null;
    return pedirCheckout(elegido.id);
  }).catch(function (e) {
    alert(e.message || "El pago todavía no está configurado. Revisa los pasos de Stripe en el repositorio.");
  });
}

function mostrarContacto(fila) {
  var extra = fila.es_demo ? "\n\nEste perfil es DEMO. No se ha gastado un crédito." : "";
  alert("Contacto desbloqueado\n" + (fila.nombre || "Profesional") + "\n" + (fila.email || "—") + "\n" + (fila.telefono || "—") + extra);
  if (typeof cargarPanelEmpresa === "function") cargarPanelEmpresa("preseleccion");
}

function euros(centimos) {
  return (Number(centimos) / 100).toFixed(2).replace(".", ",") + " €";
}

function cargarPanelEmpresa(seccion) {
  if (typeof esAdminPuro === "function" && esAdminPuro()) return;
  if (typeof esEmpresaCompradora === "function" ? !esEmpresaCompradora() : (!currentProfile || currentProfile.rol !== "empresa")) return;
  if (!seccion || seccion === "inicio" || seccion === "preseleccion") {
    saldoCreditos().then(function (n) {
      var el = document.getElementById("kpiCreditos");
      if (el) el.textContent = String(n);
    });
    listarDesbloqueos().then(pintarDesbloqueados);
  }
  if (!seccion || seccion === "pagos" || seccion === "inicio") {
    listarCompras().then(pintarCompras);
  }
  if (seccion === "busquedas" && typeof cargarBusquedasGuardadas === "function") cargarBusquedasGuardadas();
}

function pintarDesbloqueados(filas) {
  var cont = document.getElementById("listaDesbloqueos");
  if (!cont) return;
  cont.textContent = "";
  if (!filas || !filas.length) {
    cont.textContent = "Todavía no has desbloqueado a nadie.";
    return;
  }
  filas.forEach(function (f) {
    var item = document.createElement("div");
    item.className = "saved-search";
    item.setAttribute("data-candidato", f.candidato_id);
    var texto = document.createElement("div");
    var fuerte = document.createElement("strong");
    fuerte.textContent = f.nombre || "Profesional";
    var linea = document.createElement("div");
    linea.style.color = "#475569";
    linea.style.fontSize = "13px";
    linea.textContent = (f.email || "—") + " · " + (f.telefono || "—") + (f.ciudad ? " · " + f.ciudad : "");
    texto.appendChild(fuerte);
    texto.appendChild(linea);
    item.appendChild(texto);
    if (f.es_demo) {
      var badge = document.createElement("span");
      badge.className = "demo-badge";
      badge.textContent = "DEMO";
      item.appendChild(badge);
    }
    var cvBtn = document.createElement("button");
    cvBtn.type = "button";
    cvBtn.className = "company-dash-close";
    cvBtn.textContent = "Ver currículum";
    cvBtn.onclick = function () {
      if (typeof abrirCvDesbloqueado === "function") abrirCvDesbloqueado(f.candidato_id);
    };
    var acciones = document.createElement("div");
    acciones.className = "contacto-acciones";
    acciones.appendChild(cvBtn);
    item.appendChild(acciones);
    cont.appendChild(item);
  });
  if (typeof completarBotonesContacto === "function") completarBotonesContacto(cont);
}

function pintarCompras(filas) {
  var cont = document.getElementById("listaCompras");
  if (!cont) return;
  cont.textContent = "";
  if (!filas || !filas.length) {
    cont.textContent = "Todavía no hay compras.";
    return;
  }
  filas.forEach(function (f) {
    var item = document.createElement("div");
    item.className = "saved-search";
    var fuerte = document.createElement("strong");
    fuerte.textContent = f.creditos + " créditos · " + euros(f.importe_centimos);
    var estado = document.createElement("span");
    estado.textContent = f.estado;
    item.appendChild(fuerte);
    item.appendChild(estado);
    cont.appendChild(item);
  });
}

var paramsCobro = new URLSearchParams(window.location.search);
if (paramsCobro.get("cobro") === "ok") {
  window.history.replaceState({}, document.title, window.location.pathname);
  setTimeout(function () { alert("Pago recibido. Los créditos aparecen en cuanto Stripe confirma el webhook."); }, 400);
}

function listarDesbloqueos() {
  if (!supabaseClient) return Promise.resolve([]);
  return supabaseClient.rpc("listar_desbloqueos").then(function (res) { return res.data || []; });
}

function listarCompras() {
  if (!supabaseClient || !currentProfile) return Promise.resolve([]);
  return supabaseClient.from("compras").select("id, creditos, importe_centimos, estado, created_at").order("created_at", { ascending: false })
    .then(function (res) { return res.data || []; });
}
