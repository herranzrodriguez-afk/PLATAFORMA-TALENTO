// Perfil del candidato: disponibilidad, pausa, CV, carnés y revisión del admin.
var ET_DIAS_SEMANA = [
  { id: "lunes", nombre: "Lunes", corto: "Lun" },
  { id: "martes", nombre: "Martes", corto: "Mar" },
  { id: "miercoles", nombre: "Miércoles", corto: "Mié" },
  { id: "jueves", nombre: "Jueves", corto: "Jue" },
  { id: "viernes", nombre: "Viernes", corto: "Vie" },
  { id: "sabado", nombre: "Sábado", corto: "Sáb" },
  { id: "domingo", nombre: "Domingo", corto: "Dom" }
];
var ET_DIAS_DISP = ET_DIAS_SEMANA;
var ET_FRANJAS_DISP = [
  { id: "manana", nombre: "Mañana" },
  { id: "tarde", nombre: "Tarde" },
  { id: "noche", nombre: "Noche" },
  { id: "todo_el_dia", nombre: "Todo el día" }
];
var ET_NOMBRE_DIA_CAL = {
  lunes: "Lunes", martes: "Martes", miercoles: "Miércoles", jueves: "Jueves",
  viernes: "Viernes", sabado: "Sábado", domingo: "Domingo"
};
var ET_CLAVE_DIA_CAL = {
  Lunes: "lunes", Martes: "martes", Miércoles: "miercoles", Jueves: "jueves",
  Viernes: "viernes", Sábado: "sabado", Domingo: "domingo"
};
var ET_TIPOS_CARNE = [
  { id: "manipulador_alimentos", nombre: "Manipulador de alimentos" },
  { id: "tip", nombre: "TIP" },
  { id: "carne_c", nombre: "Carné C" },
  { id: "carne_carretillero", nombre: "Carretillero" }
];
var documentosCandidato = [];

function diaVacio() {
  return {
    franjas: [],
    todo_el_dia: false,
    horario_exacto: false,
    inicio: "",
    fin: "",
    jornada_partida: false,
    inicio2: "",
    fin2: ""
  };
}

function disponibilidadVacia() {
  var dias = {};
  ET_DIAS_SEMANA.forEach(function (d) { dias[d.id] = diaVacio(); });
  return { version: 2, dias: dias, incorporacion_inmediata: false };
}

function horaValida(txt) {
  return typeof txt === "string" && /^\d{2}:\d{2}/.test(txt);
}

function franjasDesdeHorario(inicio, fin) {
  if (!horaValida(inicio) || !horaValida(fin)) return ["todo_el_dia"];
  var ini = parseInt(inicio.slice(0, 2), 10);
  var end = parseInt(fin.slice(0, 2), 10);
  var cruza = end <= ini;
  var out = [];
  if (!cruza && ini <= 8 && end >= 20) return ["todo_el_dia"];
  if (!cruza && ini < 15 && end > 6) out.push("manana");
  if ((!cruza && end > 14 && ini < 22) || (cruza && ini < 22)) out.push("tarde");
  if (cruza || ini >= 22 || end <= 6 || end >= 23) out.push("noche");
  if (!out.length) out.push("manana");
  return out;
}

function normalizarDia(valor) {
  var dia = diaVacio();
  if (!valor || typeof valor !== "object") return dia;
  var ok = { manana: true, tarde: true, noche: true, todo_el_dia: true };
  dia.franjas = (valor.franjas || []).filter(function (id) { return ok[id]; });
  dia.todo_el_dia = valor.todo_el_dia === true || dia.franjas.indexOf("todo_el_dia") !== -1;
  if (dia.todo_el_dia && dia.franjas.indexOf("todo_el_dia") === -1) dia.franjas.push("todo_el_dia");
  dia.horario_exacto = valor.horario_exacto === true;
  dia.inicio = horaValida(valor.inicio) ? valor.inicio.slice(0, 5) : "";
  dia.fin = horaValida(valor.fin) ? valor.fin.slice(0, 5) : "";
  dia.jornada_partida = valor.jornada_partida === true;
  dia.inicio2 = horaValida(valor.inicio2) ? valor.inicio2.slice(0, 5) : "";
  dia.fin2 = horaValida(valor.fin2) ? valor.fin2.slice(0, 5) : "";
  return dia;
}

function migrarDisponibilidadAntigua(valor, calendario) {
  var base = disponibilidadVacia();
  if (valor && typeof valor === "object") {
    base.incorporacion_inmediata = valor.incorporacion_inmediata === true;
  }
  var oldDias = (valor && Array.isArray(valor.dias)) ? valor.dias : [];
  var oldFranjas = (valor && Array.isArray(valor.franjas)) ? valor.franjas.filter(function (id) {
    return id === "manana" || id === "tarde" || id === "noche" || id === "todo_el_dia";
  }) : [];
  if (calendario && typeof calendario === "object") {
    Object.keys(calendario).forEach(function (nombre) {
      var clave = ET_CLAVE_DIA_CAL[nombre];
      var item = calendario[nombre];
      if (!clave || !item) return;
      var franjas = franjasDesdeHorario(item.inicio, item.fin);
      base.dias[clave] = normalizarDia({
        franjas: franjas,
        todo_el_dia: franjas.indexOf("todo_el_dia") !== -1,
        horario_exacto: !!(item.inicio || item.fin),
        inicio: item.inicio || "",
        fin: item.fin || "",
        jornada_partida: !!item.partida,
        inicio2: item.inicio2 || "",
        fin2: item.fin2 || ""
      });
    });
  }
  var hayDia = ET_DIAS_SEMANA.some(function (d) { return base.dias[d.id].franjas.length; });
  if (!hayDia && (oldDias.length || oldFranjas.length)) {
    if (!oldFranjas.length) oldFranjas = ["manana", "tarde"];
    ET_DIAS_SEMANA.forEach(function (d) {
      var aplica = !oldDias.length
        || ((d.id === "sabado" || d.id === "domingo") && oldDias.indexOf("fin_semana") !== -1)
        || (d.id !== "sabado" && d.id !== "domingo" && oldDias.indexOf("entre_semana") !== -1);
      if (aplica) {
        base.dias[d.id] = normalizarDia({ franjas: oldFranjas.slice(), todo_el_dia: oldFranjas.indexOf("todo_el_dia") !== -1 });
      }
    });
  }
  return base;
}

function normalizarDisponibilidad(valor, calendario) {
  if (valor && typeof valor === "object" && !Array.isArray(valor) && Number(valor.version) >= 2 && valor.dias && !Array.isArray(valor.dias)) {
    var base = disponibilidadVacia();
    base.incorporacion_inmediata = valor.incorporacion_inmediata === true;
    ET_DIAS_SEMANA.forEach(function (d) {
      base.dias[d.id] = normalizarDia(valor.dias[d.id]);
    });
    return base;
  }
  return migrarDisponibilidadAntigua(valor, calendario);
}

function diaTieneAlgo(dia) {
  return !!(dia && ((dia.franjas && dia.franjas.length) || dia.todo_el_dia));
}

function dosDigitos(n) {
  return (n < 10 ? "0" : "") + n;
}

function textoHora24(valor) {
  if (!valor) return "";
  var m = String(valor).match(/^(\d{1,2}):(\d{2})/);
  if (!m) return "";
  var h = parseInt(m[1], 10);
  var min = parseInt(m[2], 10);
  if (isNaN(h) || isNaN(min) || h > 23 || min > 59) return "";
  return dosDigitos(h) + ":" + dosDigitos(min);
}

function htmlSelectorHora(atributos) {
  var horas = '<option value="">--</option>';
  for (var h = 0; h < 24; h++) horas += '<option value="' + dosDigitos(h) + '">' + dosDigitos(h) + "</option>";
  return '<span class="hora24">'
    + '<input type="hidden" ' + (atributos || "") + ' value="">'
    + '<select data-hora-parte="h" aria-label="Hora">' + horas + "</select>"
    + '<span class="hora24-sep">:</span>'
    + '<select data-hora-parte="m" aria-label="Minutos"><option value="">--</option><option value="00">00</option><option value="15">15</option><option value="30">30</option><option value="45">45</option></select>'
    + "</span>";
}

function asegurarMinutoHora(select, minuto) {
  if (!select || !minuto || select.querySelector('option[value="' + minuto + '"]')) return;
  var opt = document.createElement("option");
  opt.value = minuto;
  opt.textContent = minuto;
  var puesto = false;
  Array.prototype.forEach.call(select.options, function (actual) {
    if (!puesto && actual.value && actual.value > minuto) {
      select.insertBefore(opt, actual);
      puesto = true;
    }
  });
  if (!puesto) select.appendChild(opt);
}

function ponerSelectorHora(campo, valor) {
  if (!campo) return;
  var txt = textoHora24(valor);
  campo.value = txt;
  var caja = campo.closest ? campo.closest(".hora24") : null;
  if (!caja) return;
  var hora = caja.querySelector('[data-hora-parte="h"]');
  var minuto = caja.querySelector('[data-hora-parte="m"]');
  if (!txt) {
    if (hora) hora.value = "";
    if (minuto) minuto.value = "";
    return;
  }
  if (hora) hora.value = txt.slice(0, 2);
  if (minuto) {
    asegurarMinutoHora(minuto, txt.slice(3, 5));
    minuto.value = txt.slice(3, 5);
  }
}

function sincronizarSelectorHora(caja) {
  if (!caja) return;
  var campo = caja.querySelector('input[type="hidden"]');
  var hora = caja.querySelector('[data-hora-parte="h"]');
  var minuto = caja.querySelector('[data-hora-parte="m"]');
  if (!campo || !hora || !minuto) return;
  campo.value = hora.value && minuto.value ? hora.value + ":" + minuto.value : "";
}

function enlazarSelectoresHora(raiz) {
  (raiz || document).querySelectorAll(".hora24").forEach(function (caja) {
    if (caja.dataset.wired === "1") return;
    caja.dataset.wired = "1";
    caja.addEventListener("change", function () { sincronizarSelectorHora(caja); });
  });
}

function montarSelectoresHora() {
  document.querySelectorAll("[data-montar-hora]").forEach(function (hueco) {
    if (hueco.dataset.listo === "1") return;
    var id = hueco.getAttribute("data-montar-hora");
    hueco.innerHTML = htmlSelectorHora(id ? 'id="' + id + '"' : "");
    hueco.dataset.listo = "1";
  });
  enlazarSelectoresHora(document);
}

function opcionesHora(seleccion) {
  var html = '<option value="">Hora</option>';
  for (var h = 0; h < 24; h++) {
    ["00", "30"].forEach(function (m) {
      var v = (h < 10 ? "0" : "") + h + ":" + m;
      html += '<option value="' + v + '"' + (seleccion === v ? " selected" : "") + ">" + v + "</option>";
    });
  }
  return html;
}

function htmlDisponibilidad(prefijo, opciones) {
  var html = '<div class="disp-caja" id="' + prefijo + 'Disp">';
  html += '<div class="disp-semana">';
  ET_DIAS_SEMANA.forEach(function (d) {
    html += '<div class="disp-dia" data-dia="' + d.id + '">';
    html += '<strong>' + d.nombre + "</strong>";
    ET_FRANJAS_DISP.forEach(function (op) {
      html += '<label class="disp-check"><input type="checkbox" data-franja="' + op.id + '" value="' + op.id + '"> ' + op.nombre + "</label>";
    });
    html += '<label class="disp-check"><input type="checkbox" data-exacto> ¿Definir un horario?</label>';
    html += '<div class="disp-horas" hidden>';
    html += "<label>Inicio " + htmlSelectorHora('data-hora="inicio"') + "</label>";
    html += "<label>Final " + htmlSelectorHora('data-hora="fin"') + "</label>";
    html += '<label class="disp-check"><input type="checkbox" data-partida> Jornada partida</label>';
    html += '<div class="disp-horas2" hidden>';
    html += "<label>Inicio 2 " + htmlSelectorHora('data-hora="inicio2"') + "</label>";
    html += "<label>Final 2 " + htmlSelectorHora('data-hora="fin2"') + "</label>";
    html += "</div></div>";
    html += "</div>";
  });
  html += "</div></div>";
  return html;
}

function sincronizarTarjetaDia(card) {
  if (!card) return;
  var todo = card.querySelector('[data-franja="todo_el_dia"]');
  var otras = card.querySelectorAll('[data-franja="manana"], [data-franja="tarde"], [data-franja="noche"]');
  if (todo && todo.checked) {
    otras.forEach(function (el) { el.checked = true; });
  }
  var horas = card.querySelector(".disp-horas");
  var exactoOn = card.querySelector("[data-exacto]");
  if (horas) horas.hidden = !(exactoOn && exactoOn.checked);
  var partida = card.querySelector("[data-partida]");
  var horas2 = card.querySelector(".disp-horas2");
  if (horas2) horas2.hidden = !(horas && !horas.hidden && partida && partida.checked);
}

function enlazarDisponibilidad(prefijo) {
  var caja = document.getElementById(prefijo + "Disp");
  if (!caja || caja.dataset.wired === "1") return;
  caja.dataset.wired = "1";
  enlazarSelectoresHora(caja);
  caja.addEventListener("change", function (ev) {
    var card = ev.target.closest(".disp-dia");
    if (!card) return;
    if (ev.target.matches('[data-franja="todo_el_dia"]') && !ev.target.checked) {
      /* deja las otras franjas como estén */
    }
    if (ev.target.matches('[data-franja="manana"], [data-franja="tarde"], [data-franja="noche"]')) {
      var todo = card.querySelector('[data-franja="todo_el_dia"]');
      var todas = ["manana", "tarde", "noche"].every(function (id) {
        var el = card.querySelector('[data-franja="' + id + '"]');
        return el && el.checked;
      });
      if (todo) todo.checked = todas;
    }
    sincronizarTarjetaDia(card);
  });
}

function pintarDisponibilidad(prefijo, valor, calendario) {
  var caja = document.getElementById(prefijo + "Disp");
  if (!caja) return;
  enlazarDisponibilidad(prefijo);
  var disp = normalizarDisponibilidad(valor, calendario);
  ET_DIAS_SEMANA.forEach(function (d) {
    var card = caja.querySelector('.disp-dia[data-dia="' + d.id + '"]');
    if (!card) return;
    var dia = disp.dias[d.id] || diaVacio();
    card.querySelectorAll("[data-franja]").forEach(function (el) {
      el.checked = dia.todo_el_dia || dia.franjas.indexOf(el.dataset.franja) !== -1;
    });
    var exacto = card.querySelector("[data-exacto]");
    if (exacto) exacto.checked = !!dia.horario_exacto;
    ["inicio", "fin", "inicio2", "fin2"].forEach(function (k) {
      ponerSelectorHora(card.querySelector('[data-hora="' + k + '"]'), dia[k] || "");
    });
    var partida = card.querySelector("[data-partida]");
    if (partida) partida.checked = !!dia.jornada_partida;
    sincronizarTarjetaDia(card);
  });
}

function leerDisponibilidadEstructurada(prefijo) {
  var caja = document.getElementById(prefijo + "Disp");
  var disp = disponibilidadVacia();
  if (!caja) return disp;
  disp.incorporacion_inmediata = false;
  ET_DIAS_SEMANA.forEach(function (d) {
    var card = caja.querySelector('.disp-dia[data-dia="' + d.id + '"]');
    var dia = diaVacio();
    if (!card) {
      disp.dias[d.id] = dia;
      return;
    }
    card.querySelectorAll("[data-franja]:checked").forEach(function (el) { dia.franjas.push(el.dataset.franja); });
    dia.todo_el_dia = dia.franjas.indexOf("todo_el_dia") !== -1;
    var exacto = card.querySelector("[data-exacto]");
    dia.horario_exacto = !!(exacto && exacto.checked);
    if (dia.horario_exacto) {
      dia.inicio = (card.querySelector('[data-hora="inicio"]') || {}).value || "";
      dia.fin = (card.querySelector('[data-hora="fin"]') || {}).value || "";
      var partida = card.querySelector("[data-partida]");
      dia.jornada_partida = !!(partida && partida.checked);
      if (dia.jornada_partida) {
        dia.inicio2 = (card.querySelector('[data-hora="inicio2"]') || {}).value || "";
        dia.fin2 = (card.querySelector('[data-hora="fin2"]') || {}).value || "";
      }
      if (!diaTieneAlgo(dia) && dia.inicio && dia.fin) {
        dia.franjas = franjasDesdeHorario(dia.inicio, dia.fin);
        dia.todo_el_dia = dia.franjas.indexOf("todo_el_dia") !== -1;
      }
    }
    disp.dias[d.id] = dia;
  });
  return disp;
}

function calendarioDesdeDisponibilidad(disp) {
  var availability = {};
  disp = normalizarDisponibilidad(disp);
  ET_DIAS_SEMANA.forEach(function (d) {
    var dia = disp.dias[d.id];
    if (!diaTieneAlgo(dia)) return;
    var nombre = ET_NOMBRE_DIA_CAL[d.id];
    if (dia.horario_exacto && dia.inicio && dia.fin) {
      availability[nombre] = {
        inicio: dia.inicio,
        fin: dia.fin,
        partida: !!dia.jornada_partida,
        inicio2: dia.inicio2 || "",
        fin2: dia.fin2 || ""
      };
      return;
    }
    var inicio = "09:00";
    var fin = "17:00";
    if (dia.todo_el_dia) { inicio = "08:00"; fin = "22:00"; }
    else if (dia.franjas.indexOf("noche") !== -1 && dia.franjas.indexOf("manana") === -1 && dia.franjas.indexOf("tarde") === -1) {
      inicio = "22:00"; fin = "06:00";
    } else if (dia.franjas.indexOf("tarde") !== -1 && dia.franjas.indexOf("manana") === -1) {
      inicio = "14:00"; fin = "22:00";
    } else if (dia.franjas.indexOf("manana") !== -1 && dia.franjas.indexOf("tarde") === -1 && dia.franjas.indexOf("noche") === -1) {
      inicio = "07:00"; fin = "15:00";
    }
    availability[nombre] = { inicio: inicio, fin: fin, partida: false, inicio2: "", fin2: "" };
  });
  return availability;
}

function textoDisponibilidad(valor, calendario) {
  var disp = normalizarDisponibilidad(valor, calendario);
  var partes = [];
  ET_DIAS_SEMANA.forEach(function (d) {
    var dia = disp.dias[d.id];
    if (!diaTieneAlgo(dia)) return;
    var fr = dia.todo_el_dia ? "todo el día" : dia.franjas.filter(function (id) { return id !== "todo_el_dia"; }).map(function (id) {
      var op = ET_FRANJAS_DISP.filter(function (x) { return x.id === id; })[0];
      return op ? op.nombre.toLowerCase() : id;
    }).join(", ");
    var txt = d.corto + (fr ? " " + fr : "");
    if (dia.horario_exacto && dia.inicio && dia.fin) {
      txt += " " + textoHora24(dia.inicio) + "–" + textoHora24(dia.fin);
      if (dia.jornada_partida && dia.inicio2 && dia.fin2) txt += " y " + textoHora24(dia.inicio2) + "–" + textoHora24(dia.fin2);
    }
    partes.push(txt);
  });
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
  if (hueco && (!hueco.dataset.listo || !document.getElementById("editDisp"))) {
    hueco.dataset.listo = "1";
    hueco.innerHTML = htmlDisponibilidad("edit");
  }
  pintarDisponibilidad("edit", cand && cand.disponibilidadEstructurada, cand && cand.availability);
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

montarSelectoresHora();
