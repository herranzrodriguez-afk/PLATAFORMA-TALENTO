// Asistente de alta del candidato y editor de oficios del portal.
var borradorAlta = { paso: 0, categorias: [], oficios: {} };
var borradorEdicion = { categorias: [], oficios: {} };
var CLAVE_BORRADOR = "et_borrador_alta_v1";

function oficioVacio(id) {
  var sub = null;
  (catalogo || []).forEach(function (cat) {
    (cat.subcategorias || []).forEach(function (s) { if (s.id === id) sub = s; });
  });
  return { experiencia: "menos_1", requisitos: (sub && sub.requisitos) ? sub.requisitos.slice() : [] };
}

function asegurarOficio(mapa, id) {
  if (!mapa[id]) mapa[id] = oficioVacio(id);
  return mapa[id];
}

function pintarAsistenteAlta() {
  var root = document.getElementById("asistenteAlta");
  if (!root) return;
  if (root.dataset.listo !== "1") {
    root.dataset.listo = "1";
    root.innerHTML = plantillaAsistente();
    var guardado = null;
    try { guardado = JSON.parse(localStorage.getItem(CLAVE_BORRADOR) || "null"); } catch (e) { guardado = null; }
    if (guardado && guardado.categorias) {
      borradorAlta = guardado;
      var aviso = document.getElementById("altaBorradorAviso");
      if (aviso) aviso.hidden = false;
    }
  }
  pintarPasoAlta();
}

function plantillaAsistente() {
  return ''
    + '<div id="altaBorradorAviso" hidden style="background:#eef2ff;border:1px solid #c7d2fe;color:#3730a3;border-radius:12px;padding:10px 12px;font-size:13px;margin-bottom:12px;">Seguimos con el alta que guardaste en este dispositivo.</div>'
    + '<div id="altaProgreso" class="wizard-progress"></div>'
    + '<p id="altaPasoTitulo" class="wizard-step-title"></p>'
    + '<div class="wizard-panel" data-paso="0"><div id="altaCards" class="cat-cards"></div></div>'
    + '<div class="wizard-panel" data-paso="1">'
    + '<input id="altaFiltroOficio" type="search" placeholder="Busca un oficio, por ejemplo cocinero italiano" style="width:100%;padding:12px 14px;border:1px solid #cbd5e1;border-radius:12px;font-size:16px;">'
    + '<div id="altaChips" class="chip-list"></div></div>'
    + '<div class="wizard-panel" data-paso="2"><div id="altaExperiencia"></div></div>'
    + '<div class="wizard-panel" data-paso="3">'
    + '<div class="register-form-grid">'
    + '<div class="form-group"><label>Provincia *</label><input id="regProvincia" list="provincias" placeholder="Ej. Madrid"></div>'
    + '<div class="form-group"><label>Municipio *</label><input id="regPoblacion" list="poblaciones" placeholder="Ej. Getafe"></div>'
    + '<div class="form-group"><label>Tarifa deseada (€/hora) *</label><input id="regPrice" type="number" min="6" max="50" step="0.5" placeholder="Ej. 11"></div>'
    + '</div>'
    + '<div class="register-form-grid" style="margin-top:10px;">'
    + '<div class="form-group"><label>Disponible desde *</label><input id="regStartDate" type="date"></div>'
    + '<div class="form-group"><label>Disponible hasta *</label><input id="regEndDate" type="date"></div>'
    + '</div>'
    + '<p style="font-size:12px;color:#64748b;">Horario semanal que se repetirá en esas fechas. Luego podrás cambiar días sueltos en tu calendario.</p>'
    + '<div class="reg-week-grid" id="regWeekContainer"></div>'
    + '</div>'
    + '<div class="wizard-panel" data-paso="4">'
    + '<p style="font-size:13px;color:#64748b;margin-top:0;">Tu teléfono y tu correo no los ve ninguna empresa hasta que pague por desbloquear el contacto.</p>'
    + '<div class="register-form-grid">'
    + '<div class="form-group"><label>Nombre y apellidos *</label><input id="regName" type="text" autocomplete="name"></div>'
    + '<div class="form-group"><label>Teléfono *</label><input id="regPhone" type="tel" autocomplete="tel"></div>'
    + '<div class="form-group"><label>Correo electrónico *</label><input id="regEmail" type="email" autocomplete="username"></div>'
    + '<div class="form-group"><label>Contraseña *</label><input id="regPassword" type="password" minlength="8" autocomplete="new-password" placeholder="Mínimo 8 caracteres"></div>'
    + '</div>'
    + '<div class="register-form-grid" style="margin-top:8px;">'
    + '<div class="form-group"><label>Foto de perfil</label><div class="upload-box" onclick="document.getElementById(\'regPhotoInput\').click()"><span id="regPhotoLabel">Haz clic para subir una foto</span><input type="file" id="regPhotoInput" accept="image/*" onchange="handlePhotoPreview(this)"></div></div>'
    + '<div class="form-group"><label>Currículum (opcional)</label><div class="upload-box" onclick="document.getElementById(\'regCvInput\').click()"><span id="regCvLabel">PDF o Word</span><input type="file" id="regCvInput" accept=".pdf,.doc,.docx" onchange="handleCvSelect(this)"></div></div>'
    + '</div></div>'
    + '<div class="wizard-nav">'
    + '<button type="button" id="altaAtras" class="wizard-secondary">Atrás</button>'
    + '<button type="button" id="altaGuardar" class="wizard-secondary">Guardar y seguir después</button>'
    + '<button type="button" id="altaSeguir" class="wizard-primary">Continuar</button>'
    + '</div>';
}

function pintarPasoAlta() {
  var root = document.getElementById("asistenteAlta");
  if (!root || root.dataset.listo !== "1") return;
  var paso = borradorAlta.paso || 0;
  var progreso = document.getElementById("altaProgreso");
  var titulos = ["Elige una o varias familias de oficio", "Marca los oficios que sabes hacer", "Años de experiencia y carnés", "Zona, tarifa y disponibilidad", "Foto y datos de contacto"];
  if (progreso) {
    progreso.innerHTML = "";
    ["Oficios", "Detalle", "Experiencia", "Zona", "Contacto"].forEach(function (nombre, i) {
      var span = document.createElement("span");
      span.textContent = (i + 1) + ". " + nombre;
      if (i === paso) span.className = "is-current";
      else if (i < paso) span.className = "is-done";
      progreso.appendChild(span);
    });
  }
  var titulo = document.getElementById("altaPasoTitulo");
  if (titulo) titulo.textContent = titulos[paso] || "";
  root.querySelectorAll(".wizard-panel").forEach(function (panel) {
    panel.hidden = Number(panel.dataset.paso) !== paso;
  });
  var atras = document.getElementById("altaAtras");
  var seguir = document.getElementById("altaSeguir");
  if (atras) atras.hidden = paso === 0;
  if (seguir) seguir.textContent = paso === 4 ? "Crear mi perfil" : "Continuar";
  if (paso === 0) pintarTarjetasOficio("altaCards", borradorAlta);
  if (paso === 1) pintarChipsOficio("altaChips", "altaFiltroOficio", borradorAlta);
  if (paso === 2) pintarExperienciaOficio("altaExperiencia", borradorAlta);
  if (paso === 3 && typeof buildRegisterWeekGrid === "function") {
    var cont = document.getElementById("regWeekContainer");
    if (cont && !cont.children.length) buildRegisterWeekGrid();
    var hoy = new Date();
    var fin = new Date();
    fin.setMonth(hoy.getMonth() + 3);
    var ini = document.getElementById("regStartDate");
    var end = document.getElementById("regEndDate");
    if (ini && !ini.value) ini.value = borradorAlta.fechaInicio || hoy.toISOString().slice(0, 10);
    if (end && !end.value) end.value = borradorAlta.fechaFin || fin.toISOString().slice(0, 10);
    ["regProvincia", "regPoblacion", "regPrice"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && !el.value && borradorAlta[id]) el.value = borradorAlta[id];
    });
  }
  if (!root.dataset.wired) {
    root.dataset.wired = "1";
    document.getElementById("altaAtras").onclick = function () { cambiarPasoAlta(-1); };
    document.getElementById("altaSeguir").onclick = function () { cambiarPasoAlta(1); };
    document.getElementById("altaGuardar").onclick = guardarBorradorAlta;
  }
}

function cambiarPasoAlta(delta) {
  if (delta > 0 && !validarPasoAlta(borradorAlta.paso || 0)) return;
  recogerCamposAlta();
  var siguiente = (borradorAlta.paso || 0) + delta;
  if (siguiente > 4) {
    document.getElementById("registerWorkerForm").requestSubmit();
    return;
  }
  borradorAlta.paso = Math.max(0, siguiente);
  pintarPasoAlta();
}

function validarPasoAlta(paso) {
  mostrarMensajeAuth("workerRegisterMsg", "");
  if (paso === 0 && !borradorAlta.categorias.length) {
    mostrarMensajeAuth("workerRegisterMsg", "Elige al menos una familia de oficio.");
    return false;
  }
  if (paso === 1 && !Object.keys(borradorAlta.oficios).length) {
    mostrarMensajeAuth("workerRegisterMsg", "Marca al menos un oficio.");
    return false;
  }
  if (paso === 3) {
    recogerCamposAlta();
    if (!borradorAlta.regProvincia || !borradorAlta.regPoblacion || !borradorAlta.regPrice) {
      mostrarMensajeAuth("workerRegisterMsg", "Indica provincia, municipio y tarifa por hora.");
      return false;
    }
    if (!document.getElementById("regStartDate").value || !document.getElementById("regEndDate").value) {
      mostrarMensajeAuth("workerRegisterMsg", "Indica desde cuándo y hasta cuándo estás disponible.");
      return false;
    }
  }
  return true;
}

function recogerCamposAlta() {
  ["regProvincia", "regPoblacion", "regPrice", "regName", "regPhone", "regEmail"].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) borradorAlta[id] = el.value.trim();
  });
  var ini = document.getElementById("regStartDate");
  var fin = document.getElementById("regEndDate");
  if (ini) borradorAlta.fechaInicio = ini.value;
  if (fin) borradorAlta.fechaFin = fin.value;
}

function guardarBorradorAlta() {
  recogerCamposAlta();
  var copia = JSON.parse(JSON.stringify(borradorAlta));
  delete copia.regPassword;
  try { localStorage.setItem(CLAVE_BORRADOR, JSON.stringify(copia)); } catch (e) { /* almacenamiento lleno */ }
  mostrarMensajeAuth("workerRegisterMsg", "Avance guardado en este dispositivo. La foto tendrás que elegirla otra vez. Termina el alta para publicarlo en tu cuenta.", "info");
  var aviso = document.getElementById("altaBorradorAviso");
  if (aviso) aviso.hidden = false;
}

function leerSeleccionAlta() {
  var oficios = Object.keys(borradorAlta.oficios || {}).map(function (id) {
    var item = borradorAlta.oficios[id];
    return { id: id, experiencia: item.experiencia || "menos_1", requisitos: item.requisitos || [] };
  });
  return { categorias: (borradorAlta.categorias || []).slice(), oficios: oficios };
}

function pasoAltaActual() {
  return document.getElementById("asistenteAlta") ? (borradorAlta.paso || 0) : 4;
}

function olvidarBorradorAlta() {
  try { localStorage.removeItem(CLAVE_BORRADOR); } catch (e) {}
}

function pintarTarjetasOficio(contenedorId, estado) {
  var cont = document.getElementById(contenedorId);
  if (!cont) return;
  cont.textContent = "";
  (catalogo || []).forEach(function (cat) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cat-card" + (estado.categorias.indexOf(cat.id) !== -1 ? " is-on" : "");
    btn.innerHTML = '<span class="cat-card-icon"></span><strong></strong>';
    btn.querySelector(".cat-card-icon").textContent = cat.icono || "•";
    btn.querySelector("strong").textContent = cat.nombre;
    btn.onclick = function () {
      var i = estado.categorias.indexOf(cat.id);
      if (i === -1) estado.categorias.push(cat.id);
      else {
        estado.categorias.splice(i, 1);
        Object.keys(estado.oficios).forEach(function (id) {
          var pertenece = (cat.subcategorias || []).some(function (s) { return s.id === id; });
          if (pertenece) delete estado.oficios[id];
        });
      }
      pintarTarjetasOficio(contenedorId, estado);
      if (contenedorId === "editCards") pintarChipsOficio("editChips", "editFiltroOficio", estado);
    };
    cont.appendChild(btn);
  });
}

function pintarChipsOficio(contenedorId, filtroId, estado) {
  var cont = document.getElementById(contenedorId);
  if (!cont) return;
  var filtro = "";
  var input = document.getElementById(filtroId);
  if (input) {
    filtro = normalizarTexto(input.value);
    if (!input.dataset.wired) {
      input.dataset.wired = "1";
      input.addEventListener("input", function () { pintarChipsOficio(contenedorId, filtroId, estado); });
    }
  }
  cont.textContent = "";
  var alguno = false;
  (catalogo || []).forEach(function (cat) {
    if (estado.categorias.indexOf(cat.id) === -1) return;
    (cat.subcategorias || []).forEach(function (sub) {
      var texto = normalizarTexto(sub.nombre + " " + (sub.alias || ""));
      if (filtro && texto.indexOf(filtro) === -1 && normalizarTexto(cat.nombre).indexOf(filtro) === -1) return;
      alguno = true;
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "oficio-chip" + (estado.oficios[sub.id] ? " is-on" : "");
      chip.textContent = sub.nombre;
      chip.onclick = function () {
        if (estado.oficios[sub.id]) delete estado.oficios[sub.id];
        else asegurarOficio(estado.oficios, sub.id);
        pintarChipsOficio(contenedorId, filtroId, estado);
        if (contenedorId === "editChips") pintarExperienciaOficio("editExperiencia", estado);
      };
      cont.appendChild(chip);
    });
  });
  if (!estado.categorias.length) {
    cont.textContent = "";
    var p = document.createElement("p");
    p.className = "wizard-hint";
    p.textContent = "Primero elige una familia de oficio.";
    cont.appendChild(p);
  } else if (!alguno) {
    var vacio = document.createElement("p");
    vacio.className = "wizard-hint";
    vacio.textContent = "Ningún oficio coincide con esa búsqueda.";
    cont.appendChild(vacio);
  }
}

function pintarExperienciaOficio(contenedorId, estado) {
  var cont = document.getElementById(contenedorId);
  if (!cont) return;
  cont.textContent = "";
  var ids = Object.keys(estado.oficios);
  if (!ids.length) {
    var p = document.createElement("p");
    p.className = "wizard-hint";
    p.textContent = "Vuelve atrás y marca al menos un oficio.";
    cont.appendChild(p);
    return;
  }
  ids.forEach(function (id) {
    var sub = null;
    (catalogo || []).forEach(function (cat) {
      (cat.subcategorias || []).forEach(function (s) { if (s.id === id) sub = s; });
    });
    var datos = asegurarOficio(estado.oficios, id);
    var bloque = document.createElement("div");
    bloque.className = "exp-block";
    var h = document.createElement("strong");
    h.textContent = sub ? sub.nombre : id;
    bloque.appendChild(h);
    var fila = document.createElement("div");
    fila.className = "exp-choices";
    ET_EXPERIENCIA.forEach(function (op) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "oficio-chip" + (datos.experiencia === op.id ? " is-on" : "");
      b.textContent = op.nombre;
      b.onclick = function () { datos.experiencia = op.id; pintarExperienciaOficio(contenedorId, estado); };
      fila.appendChild(b);
    });
    bloque.appendChild(fila);
    (sub && sub.requisitos || []).forEach(function (reqId) {
      var req = requisitoPorId(reqId);
      var label = document.createElement("label");
      label.className = "req-check";
      var box = document.createElement("input");
      box.type = "checkbox";
      box.checked = (datos.requisitos || []).indexOf(reqId) !== -1;
      box.onchange = function () {
        datos.requisitos = datos.requisitos || [];
        var pos = datos.requisitos.indexOf(reqId);
        if (box.checked && pos === -1) datos.requisitos.push(reqId);
        if (!box.checked && pos !== -1) datos.requisitos.splice(pos, 1);
      };
      label.appendChild(box);
      label.appendChild(document.createTextNode(" Tengo " + req.nombre.toLowerCase()));
      bloque.appendChild(label);
    });
    cont.appendChild(bloque);
  });
}

function pintarEditorOficios() {
  var root = document.getElementById("asistenteEdicion");
  if (!root) return;
  if (root.dataset.listo !== "1") {
    root.dataset.listo = "1";
    root.innerHTML = ''
      + '<div class="register-section-title">Oficios</div>'
      + '<p style="font-size:13px;color:#64748b;margin-top:0;">Toca las familias y después los oficios. En cada uno indica la experiencia y los carnés que tengas.</p>'
      + '<div id="editCards" class="cat-cards"></div>'
      + '<input id="editFiltroOficio" type="search" placeholder="Filtra oficios" style="width:100%;margin:12px 0;padding:12px 14px;border:1px solid #cbd5e1;border-radius:12px;font-size:16px;">'
      + '<div id="editChips" class="chip-list"></div>'
      + '<div id="editExperiencia" style="margin-top:14px;"></div>';
  }
  pintarTarjetasOficio("editCards", borradorEdicion);
  pintarChipsOficio("editChips", "editFiltroOficio", borradorEdicion);
  pintarExperienciaOficio("editExperiencia", borradorEdicion);
}

function cargarEditorOficios(cand) {
  borradorEdicion = { categorias: (cand && cand.categories) ? cand.categories.slice() : [], oficios: {} };
  var mapa = (cand && cand.oficios) || {};
  Object.keys(mapa).forEach(function (id) {
    borradorEdicion.oficios[id] = {
      experiencia: mapa[id].experiencia || "menos_1",
      requisitos: (mapa[id].requisitos || []).slice()
    };
  });
  (cand && cand.subcategories || []).forEach(function (id) { asegurarOficio(borradorEdicion.oficios, id); });
  pintarEditorOficios();
}

function leerSeleccionEdicion() {
  var oficios = Object.keys(borradorEdicion.oficios || {}).map(function (id) {
    var item = borradorEdicion.oficios[id];
    return { id: id, experiencia: item.experiencia || "menos_1", requisitos: item.requisitos || [] };
  });
  return { categorias: (borradorEdicion.categorias || []).slice(), oficios: oficios };
}
