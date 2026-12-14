// Cobro con Stripe y desbloqueo de contacto. La clave secreta no está aquí.
function pedirCheckout(precioId) {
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
  if (!currentProfile || currentProfile.rol !== "empresa") {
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
  var extra = fila.es_demo ? "\n\nEste perfil es DEMO." : "";
  alert("Contacto desbloqueado\n" + (fila.nombre || "Profesional") + "\n" + (fila.email || "—") + "\n" + (fila.telefono || "—") + extra);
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
