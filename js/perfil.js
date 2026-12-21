// Perfil del candidato: disponibilidad, pausa, CV, carnés y revisión del admin.
var ET_DIAS_DISP = [
  { id: "entre_semana", nombre: "Entre semana" },
  { id: "fin_semana", nombre: "Fines de semana" }
];
var ET_FRANJAS_DISP = [
  { id: "manana", nombre: "Mañanas" },
  { id: "tarde", nombre: "Tardes" },
  { id: "noche", nombre: "Noches" }
];
var ET_TIPOS_CARNE = [
  { id: "manipulador_alimentos", nombre: "Manipulador de alimentos" },
  { id: "tip", nombre: "TIP" },
  { id: "carne_c", nombre: "Carné C" },
  { id: "carne_carretillero", nombre: "Carretillero" }
];
var documentosCandidato = [];

function disponibilidadVacia() {
  return { dias: [], franjas: [], incorporacion_inmediata: false };
}

function normalizarDisponibilidad(valor) {
  var base = disponibilidadVacia();
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) return base;
  var diasOk = { entre_semana: true, fin_semana: true };
  var franjasOk = { manana: true, tarde: true, noche: true };
  base.dias = (valor.dias || []).filter(function (id) { return diasOk[id]; });
  base.franjas = (valor.franjas || []).filter(function (id) { return franjasOk[id]; });
  base.incorporacion_inmediata = valor.incorporacion_inmediata === true;
  return base;
}

function htmlDisponibilidad(prefijo) {
  var html = '<div class="disp-caja" id="' + prefijo + 'Disp">';
  html += '<p class="sel-tags-label">Días</p><div class="chip-list">';
  ET_DIAS_DISP.forEach(function (op) {
    html += '<label class="req-check"><input type="checkbox" data-disp="dia" value="' + op.id + '"> ' + op.nombre + "</label>";
  });
  html += '</div><p class="sel-tags-label">Franjas</p><div class="chip-list">';
  ET_FRANJAS_DISP.forEach(function (op) {
    html += '<label class="req-check"><input type="checkbox" data-disp="franja" value="' + op.id + '"> ' + op.nombre + "</label>";
  });
  html += '</div><label class="req-check"><input type="checkbox" data-disp="inmediata"> Incorporación inmediata</label></div>';
  return html;
}

function pintarDisponibilidad(prefijo, valor) {
  var caja = document.getElementById(prefijo + "Disp");
  if (!caja) return;
  var disp = normalizarDisponibilidad(valor);
  caja.querySelectorAll('[data-disp="dia"]').forEach(function (el) {
    el.checked = disp.dias.indexOf(el.value) !== -1;
  });
  caja.querySelectorAll('[data-disp="franja"]').forEach(function (el) {
    el.checked = disp.franjas.indexOf(el.value) !== -1;
  });
  var inmediata = caja.querySelector('[data-disp="inmediata"]');
  if (inmediata) inmediata.checked = disp.incorporacion_inmediata;
}

function leerDisponibilidadEstructurada(prefijo) {
  var caja = document.getElementById(prefijo + "Disp");
  var disp = disponibilidadVacia();
  if (!caja) return disp;
  caja.querySelectorAll('[data-disp="dia"]:checked').forEach(function (el) { disp.dias.push(el.value); });
  caja.querySelectorAll('[data-disp="franja"]:checked').forEach(function (el) { disp.franjas.push(el.value); });
  var inmediata = caja.querySelector('[data-disp="inmediata"]');
  disp.incorporacion_inmediata = !!(inmediata && inmediata.checked);
  return disp;
}

function textoDisponibilidad(valor) {
  var disp = normalizarDisponibilidad(valor);
  var partes = [];
  disp.dias.forEach(function (id) {
    var op = ET_DIAS_DISP.filter(function (x) { return x.id === id; })[0];
    if (op) partes.push(op.nombre);
  });
  disp.franjas.forEach(function (id) {
    var op = ET_FRANJAS_DISP.filter(function (x) { return x.id === id; })[0];
    if (op) partes.push(op.nombre.toLowerCase());
  });
  if (disp.incorporacion_inmediata) partes.push("incorporación inmediata");
  return partes.join(" · ");
}

function crearBadgeVerificado() {
  var badge = document.createElement("span");
  badge.className = "verificado-badge";
  badge.textContent = "Verificado";
  return badge;
}

function nombreEstadoDoc(estado) {
  if (estado === "verificado") return "Verificado";
  if (estado === "rechazado") return "Rechazado";
  return "Pendiente de revisión";
}

async function cargarDocumentosCandidato() {
  documentosCandidato = [];
  if (!supabaseClient || !currentProfile || currentProfile.rol !== "candidato") return documentosCandidato;
  var res = await supabaseClient.from("documentos_candidato").select("id, tipo, ruta, nombre, estado, motivo").eq("user_id", currentProfile.id);
  if (!res.error) documentosCandidato = res.data || [];
  return documentosCandidato;
}

function pintarDocumentosEdicion() {
  var caja = document.getElementById("editDocumentos");
  if (!caja) return;
  var cv = documentosCandidato.filter(function (d) { return d.tipo === "cv"; })[0];
  var cvEstado = document.getElementById("editCvEstado");
  if (cvEstado) {
    cvEstado.textContent = cv
      ? ("Currículum: " + nombreEstadoDoc(cv.estado) + (cv.motivo ? " · " + cv.motivo : ""))
      : (activeWorkerCandidate && activeWorkerCandidate.cvPath ? "Hay un currículum guardado." : "Todavía no has subido el currículum.");
  }
  caja.textContent = "";
  ET_TIPOS_CARNE.forEach(function (tipo) {
    var doc = documentosCandidato.filter(function (d) { return d.tipo === tipo.id; })[0];
    var fila = document.createElement("div");
    fila.className = "doc-fila";
    var titulo = document.createElement("strong");
    titulo.textContent = tipo.nombre;
    var estado = document.createElement("span");
    estado.className = "doc-estado " + (doc ? doc.estado : "");
    estado.textContent = doc ? nombreEstadoDoc(doc.estado) : "Sin subir";
    if (doc && doc.motivo) estado.textContent += " · " + doc.motivo;
    var input = document.createElement("input");
    input.type = "file";
    input.accept = ".pdf,image/jpeg,image/png,image/webp";
    input.setAttribute("aria-label", "Subir " + tipo.nombre);
    input.onchange = function () { subirDocumentoCandidato(tipo.id, input); };
    fila.appendChild(titulo);
    fila.appendChild(estado);
    fila.appendChild(input);
    caja.appendChild(fila);
  });
}

async function guardarFilaDocumento(tipo, ruta, nombre) {
  var actual = documentosCandidato.filter(function (d) { return d.tipo === tipo; })[0];
  var fila = { user_id: currentProfile.id, tipo: tipo, ruta: ruta, nombre: nombre || null };
  var res = actual
    ? await supabaseClient.from("documentos_candidato").update({ ruta: ruta, nombre: nombre || null }).eq("id", actual.id)
    : await supabaseClient.from("documentos_candidato").insert(fila);
  if (res.error) throw res.error;
}

async function subirDocumentoCandidato(tipo, input) {
  if (!input.files || !input.files[0] || !currentProfile) return;
  var file = input.files[0];
  var aviso = mensajeArchivo(file, tipo === "cv" ? "cv" : "carne");
  if (aviso) { alert(aviso); input.value = ""; return; }
  try {
    var carpeta = tipo === "cv" ? "cv" : "carnes";
    var ruta = await subirArchivoCandidato(currentProfile.id, file, carpeta);
    await guardarFilaDocumento(tipo, ruta, file.name);
    if (tipo === "cv") {
      var upd = await supabaseClient.from("perfiles_candidato").update({ cv_ruta: ruta, cv_nombre: file.name }).eq("user_id", currentProfile.id);
      if (upd.error) throw upd.error;
      if (activeWorkerCandidate) {
        activeWorkerCandidate.cvPath = ruta;
        activeWorkerCandidate.cvFileName = file.name;
      }
    }
    await cargarDocumentosCandidato();
    pintarDocumentosEdicion();
    alert(tipo === "cv" ? "Currículum guardado. Queda pendiente de revisión." : "Carné enviado. Queda pendiente de revisión.");
  } catch (error) {
    alert(mensajeErrorDatos(error));
  }
}

async function prepararEdicionPerfil(cand) {
  var visible = document.getElementById("editVisible");
  if (visible) visible.checked = !cand || cand.visible !== false;
  var hueco = document.getElementById("editDispHueco");
  if (hueco && !hueco.dataset.listo) {
    hueco.dataset.listo = "1";
    hueco.innerHTML = htmlDisponibilidad("edit");
  }
  pintarDisponibilidad("edit", cand && cand.disponibilidadEstructurada);
  await cargarDocumentosCandidato();
  pintarDocumentosEdicion();
}

function prepararAltaDisponibilidad() {
  var hueco = document.getElementById("regDispHueco");
  if (!hueco) return;
  if (!hueco.dataset.listo) {
    hueco.dataset.listo = "1";
    hueco.innerHTML = htmlDisponibilidad("reg");
  }
  pintarDisponibilidad("reg", borradorAlta && borradorAlta.disponibilidadEstructurada);
}

async function cargarRevisionAdmin() {
  var cont = document.getElementById("adminDocumentos");
  if (!cont || !supabaseClient || !currentProfile || !currentProfile.es_admin) return;
  var res = await supabaseClient
    .from("documentos_candidato")
    .select("id, user_id, tipo, ruta, nombre, estado, motivo, created_at")
    .order("created_at", { ascending: false });
  cont.textContent = "";
  if (res.error) {
    cont.textContent = "No se han podido leer los documentos.";
    return;
  }
  var filas = res.data || [];
  if (!filas.length) {
    cont.textContent = "No hay documentos enviados.";
    return;
  }
  filas.forEach(function (doc) {
    var item = document.createElement("div");
    item.className = "doc-fila";
    var tipo = doc.tipo === "cv" ? "Currículum" : ((ET_TIPOS_CARNE.filter(function (t) { return t.id === doc.tipo; })[0] || {}).nombre || doc.tipo);
    var texto = document.createElement("div");
    texto.innerHTML = "<strong></strong><div></div>";
    texto.querySelector("strong").textContent = tipo + " · " + nombreEstadoDoc(doc.estado);
    texto.querySelector("div").textContent = (doc.nombre || "Archivo") + " · " + String(doc.user_id).slice(0, 8);
    var acciones = document.createElement("div");
    acciones.className = "doc-acciones";
    var ver = document.createElement("button");
    ver.type = "button";
    ver.className = "company-dash-close";
    ver.textContent = "Ver";
    ver.onclick = async function () {
      var url = await urlFirmada(doc.ruta);
      if (url) window.open(url, "_blank", "noopener");
      else alert("No se ha podido abrir el archivo.");
    };
    var ok = document.createElement("button");
    ok.type = "button";
    ok.className = "company-dash-primary";
    ok.textContent = "Aprobar";
    ok.onclick = function () { revisarDocumentoAdmin(doc.id, "verificado"); };
    var no = document.createElement("button");
    no.type = "button";
    no.className = "company-dash-close";
    no.textContent = "Rechazar";
    no.onclick = function () {
      var motivo = prompt("Motivo del rechazo (opcional)") || "";
      revisarDocumentoAdmin(doc.id, "rechazado", motivo);
    };
    acciones.appendChild(ver);
    acciones.appendChild(ok);
    acciones.appendChild(no);
    item.appendChild(texto);
    item.appendChild(acciones);
    cont.appendChild(item);
  });
}

async function revisarDocumentoAdmin(id, estado, motivo) {
  var res = await supabaseClient.rpc("revisar_documento", { p_id: id, p_estado: estado, p_motivo: motivo || null });
  if (res.error) {
    alert(res.error.message || "No se ha podido guardar la revisión.");
    return;
  }
  cargarRevisionAdmin();
  if (typeof cargarCandidatosPublicos === "function") cargarCandidatosPublicos();
}

async function abrirCvDesbloqueado(candidatoId) {
  if (!supabaseClient) return;
  var res = await supabaseClient.rpc("cv_desbloqueado", { p_candidato: candidatoId });
  if (res.error || !res.data) {
    alert("Este candidato no tiene currículum, o el contacto todavía no está desbloqueado.");
    return;
  }
  var url = await urlFirmada(res.data);
  if (url) window.open(url, "_blank", "noopener");
  else alert("No se ha podido abrir el currículum.");
}
