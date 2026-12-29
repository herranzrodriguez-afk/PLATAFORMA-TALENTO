// Asistente de alta del candidato y editor de oficios del portal.
var borradorAlta = { paso: 0, version: 2, categorias: [], oficios: {}, abiertas: [], radio: [], carnet: false, coche: false, idiomas: [], idiomaOtro: "", tarifaModo: "todos", tarifaComun: null, tarifasRecordadas: {} };
var borradorEdicion = { categorias: [], oficios: {}, abiertas: [], radio: [], carnet: false, coche: false, idiomas: [], idiomaOtro: "", tarifaModo: "todos", tarifaComun: null, tarifasRecordadas: {} };
var ET_IDIOMAS = [
  { id: "castellano", nombre: "Castellano" },
  { id: "ingles", nombre: "Inglés" },
  { id: "aleman", nombre: "Alemán" },
  { id: "frances", nombre: "Francés" },
  { id: "italiano", nombre: "Italiano" },
  { id: "catalan", nombre: "Catalán" },
  { id: "gallego", nombre: "Gallego" },
  { id: "euskera", nombre: "Euskera" },
  { id: "otro", nombre: "Otros" }
];
var ET_IDIOMA_NOMBRE = {
  portugues: "Portugués", chino: "Chino", arabe: "Árabe", rumano: "Rumano", ruso: "Ruso",
  valenciano: "Valenciano", aranes: "Aranés"
};
var ET_RADIOS = [
  { id: "misma_ciudad", nombre: "Misma ciudad" },
  { id: "fuera_ciudad", nombre: "Fuera de mi ciudad" },
  { id: "fuera_provincia", nombre: "Fuera de mi provincia" }
];
var CLAVE_BORRADOR = "et_borrador_alta_v1";

function oficioVacio(id) {
  var sub = null;
  (catalogo || []).forEach(function (cat) {
    (cat.subcategorias || []).forEach(function (s) { if (s.id === id) sub = s; });
  });
  return { experiencia: "menos_1", requisitos: (sub && sub.requisitos) ? sub.requisitos.slice() : [] };
}

function estadoDeOficios(mapa) {
  if (borradorAlta && borradorAlta.oficios === mapa) return borradorAlta;
  if (borradorEdicion && borradorEdicion.oficios === mapa) return borradorEdicion;
  return null;
}

function recordarTarifa(estado, id, valor) {
  if (!estado.tarifasRecordadas) estado.tarifasRecordadas = {};
  var n = Number(valor);
  if (valor == null || valor === "" || isNaN(n)) delete estado.tarifasRecordadas[id];
  else estado.tarifasRecordadas[id] = n;
}

function aplicarTarifaComun(estado) {
  var n = Number(estado.tarifaComun);
  if (isNaN(n)) return;
  Object.keys(estado.oficios || {}).forEach(function (id) {
    if (estado.oficios[id]) estado.oficios[id].tarifa = n;
    recordarTarifa(estado, id, n);
  });
}

function tarifaValida(valor) {
  var n = Number(valor);
  return !isNaN(n) && n >= 6 && n <= 50;
}

function asegurarOficio(mapa, id) {
  if (!mapa[id]) {
    mapa[id] = oficioVacio(id);
    var estado = estadoDeOficios(mapa);
    if (estado && estado.tarifasRecordadas && estado.tarifasRecordadas[id] != null) {
      mapa[id].tarifa = estado.tarifasRecordadas[id];
    } else if (estado && estado.tarifaModo !== "detalle" && tarifaValida(estado.tarifaComun)) {
      mapa[id].tarifa = Number(estado.tarifaComun);
    }
  }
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
      if (guardado.version !== 2 && typeof guardado.paso === "number" && guardado.paso > 0) guardado.paso = guardado.paso - 1;
      if (guardado.paso > 3) guardado.paso = 3;
      guardado.version = 2;
      if (!guardado.oficios) guardado.oficios = {};
      if (!guardado.abiertas) guardado.abiertas = [];
      if (!guardado.radio) guardado.radio = [];
      if (!guardado.idiomas) guardado.idiomas = [];
      if (!guardado.idiomaOtro) guardado.idiomaOtro = "";
      if (!guardado.tarifasRecordadas) guardado.tarifasRecordadas = {};
      if (!guardado.tarifaModo) guardado.tarifaModo = "todos";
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
    + '<div class="wizard-panel" data-paso="0"><div id="altaSelector"></div></div>'
    + '<div class="wizard-panel" data-paso="1"><div id="altaExperiencia"></div></div>'
    + '<div class="wizard-panel" data-paso="2">'
    + '<div class="register-form-grid">'
    + '<div class="form-group"><label>Provincia *</label><input id="regProvincia" list="provincias" placeholder="Ej. Almería" autocomplete="off"></div>'
    + '<div class="form-group"><label>Ciudad *</label><input id="regPoblacion" placeholder="Escribe y elige, por ejemplo Roquetas" autocomplete="off"></div>'
    + '</div>'
    + '<div class="form-group" style="margin-top:10px;"><label>Radio de desplazamiento *</label><p class="wizard-hint" style="margin-top:0;">Hasta dónde te desplazas desde tu ciudad. Puedes marcar más de una.</p><div id="regRadios" class="exp-choices"></div></div>'
    + '<div class="register-section-title" style="margin-top:16px;">Información de interés</div>'
    + '<label class="req-check"><input type="checkbox" id="regCarnet"> Dispone de carnet de coche</label>'
    + '<label class="req-check"><input type="checkbox" id="regCoche"> Dispone de coche propio</label>'
    + '<div class="form-group" style="margin-top:10px;"><label>Idiomas</label><p class="wizard-hint" style="margin-top:0;">Puedes marcar varios. Si no está en la lista, elige Otros.</p><div id="regIdiomas" class="idioma-caja"></div></div>'
    + '<div class="register-form-grid" style="margin-top:10px;">'
    + '<div class="form-group"><label>Disponible desde *</label><input id="regStartDate" type="date"></div>'
    + '<div class="form-group"><label>Disponible hasta *</label><input id="regEndDate" type="date"></div>'
    + '</div>'
    + '<p style="font-size:12px;color:#64748b;margin:12px 0 6px;">Disponibilidad por día. Las empresas podrán filtrar por esto. Luego podrás cambiar días sueltos en tu calendario.</p>'
    + '<div id="regDispHueco"></div>'
    + '</div>'
    + '<div class="wizard-panel" data-paso="3">'
    + '<p style="font-size:13px;color:#64748b;margin-top:0;">Tu teléfono y tu correo no los ve ninguna empresa hasta que pague por desbloquear el contacto.</p>'
    + '<div class="register-form-grid">'
    + '<div class="form-group"><label>Nombre y apellidos *</label><input id="regName" type="text" autocomplete="name"></div>'
    + '<div class="form-group"><label>Teléfono *</label><input id="regPhone" type="tel" autocomplete="tel"></div>'
    + '<div class="form-group"><label>Correo electrónico *</label><input id="regEmail" type="email" autocomplete="username"></div>'
    + '<div class="form-group"><label>Contraseña *</label><input id="regPassword" type="password" minlength="8" autocomplete="new-password" placeholder="Mínimo 8 caracteres"></div>'
    + '</div>'
    + '<div class="register-form-grid" style="margin-top:8px;">'
    + '<div class="form-group"><label>Foto de perfil (opcional)</label><div class="upload-box" onclick="document.getElementById(\'regPhotoInput\').click()"><span id="regPhotoLabel">Sin foto también puedes crear el perfil</span><input type="file" id="regPhotoInput" accept="image/*" onchange="handlePhotoPreview(this)"></div></div>'
    + '<div class="form-group"><label>Currículum (opcional, PDF)</label><div class="upload-box" onclick="document.getElementById(\'regCvInput\').click()"><span id="regCvLabel">Solo PDF</span><input type="file" id="regCvInput" accept=".pdf,application/pdf" onchange="handleCvSelect(this)"></div></div>'
    + '</div>'
    + '<label class="req-check"><input type="checkbox" id="regTerms" required> Acepto las <a href="legal.html#condiciones" target="_blank" rel="noopener">condiciones de uso</a>. *</label>'
    + '<label class="req-check"><input type="checkbox" id="regPrivacy" required> He leído la <a href="legal.html#privacidad" target="_blank" rel="noopener">política de privacidad</a>. *</label>'
    + '</div>'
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
  var titulos = ["Busca tus oficios o abre una familia", "Experiencia, carnés y tarifa", "Zona y disponibilidad", "Foto y datos de contacto"];
  if (progreso) {
    progreso.innerHTML = "";
    ["Oficios", "Experiencia", "Zona", "Contacto"].forEach(function (nombre, i) {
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
  if (seguir) seguir.textContent = paso === 3 ? "Crear mi perfil" : "Continuar";
  if (paso === 0 && typeof pintarSelectorOficios === "function") {
    pintarSelectorOficios("altaSelector", borradorAlta, {
      modo: "perfil",
      inputId: "altaFiltroOficio",
      placeholder: "Busca un oficio, por ejemplo cocinero italiano",
      aria: "Buscar oficio para el alta"
    });
  }
  if (paso === 1) pintarExperienciaOficio("altaExperiencia", borradorAlta);
  if (paso === 2) {
    var hoy = new Date();
    var fin = new Date();
    fin.setMonth(hoy.getMonth() + 3);
    var ini = document.getElementById("regStartDate");
    var end = document.getElementById("regEndDate");
    if (ini && !ini.value) ini.value = borradorAlta.fechaInicio || hoy.toISOString().slice(0, 10);
    if (end && !end.value) end.value = borradorAlta.fechaFin || fin.toISOString().slice(0, 10);
    ["regProvincia", "regPoblacion"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && !el.value && borradorAlta[id]) el.value = borradorAlta[id];
    });
    pintarRadiosDesplazamiento("regRadios", borradorAlta);
    enlazarCheckAlta("regCarnet", "carnet");
    enlazarCheckAlta("regCoche", "coche");
    pintarIdiomas("regIdiomas", borradorAlta);
    if (typeof prepararCamposCiudad === "function") prepararCamposCiudad();
    if (typeof prepararAltaDisponibilidad === "function") prepararAltaDisponibilidad();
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
  if (siguiente > 3) {
    document.getElementById("registerWorkerForm").requestSubmit();
    return;
  }
  borradorAlta.paso = Math.max(0, siguiente);
  pintarPasoAlta();
}

function validarPasoAlta(paso) {
  mostrarMensajeAuth("workerRegisterMsg", "");
  if (paso === 0 && !Object.keys(borradorAlta.oficios || {}).length) {
    mostrarMensajeAuth("workerRegisterMsg", "Elige al menos un oficio. Puedes buscarlo o marcar toda la familia.");
    return false;
  }
  if (paso === 1 && !validarTarifas(borradorAlta)) {
    mostrarMensajeAuth("workerRegisterMsg", "Indica una tarifa entre 6 y 50 €/hora. Puedes usar la misma para todos los oficios o detallar cada uno.");
    return false;
  }
  if (paso === 2) {
    recogerCamposAlta();
    var ciudad = typeof resolverCiudad === "function" ? resolverCiudad(borradorAlta.regPoblacion, borradorAlta.regProvincia) : null;
    if (!borradorAlta.regProvincia || !ciudad) {
      mostrarMensajeAuth("workerRegisterMsg", "Elige la provincia y una ciudad de la lista. Si escribes «ro» en Almería, elige Roquetas de Mar.");
      return false;
    }
    borradorAlta.regPoblacion = ciudad.nombre;
    borradorAlta.regProvincia = ciudad.provincia;
    var pob = document.getElementById("regPoblacion");
    var prov = document.getElementById("regProvincia");
    if (pob) pob.value = ciudad.nombre;
    if (prov) prov.value = ciudad.provincia;
    if (!borradorAlta.radio || !borradorAlta.radio.length) {
      mostrarMensajeAuth("workerRegisterMsg", "Indica hasta dónde te desplazas. Puedes marcar más de una opción.");
      return false;
    }
    if (!document.getElementById("regStartDate").value || !document.getElementById("regEndDate").value) {
      mostrarMensajeAuth("workerRegisterMsg", "Indica desde cuándo y hasta cuándo estás disponible.");
      return false;
    }
    if (typeof leerDisponibilidadEstructurada === "function") {
      var dispAlta = leerDisponibilidadEstructurada("reg");
      var hayDia = typeof ET_DIAS_SEMANA !== "undefined" && ET_DIAS_SEMANA.some(function (d) {
        return typeof diaTieneAlgo === "function" && diaTieneAlgo(dispAlta.dias[d.id]);
      });
      if (!hayDia) {
        mostrarMensajeAuth("workerRegisterMsg", "Marca al menos un día y una franja (mañana, tarde, noche o todo el día).");
        return false;
      }
    }
  }
  if (paso === 3) {
    var terms = document.getElementById("regTerms");
    var privacy = document.getElementById("regPrivacy");
    if (!terms || !terms.checked || !privacy || !privacy.checked) {
      mostrarMensajeAuth("workerRegisterMsg", "Acepta las condiciones de uso y la política de privacidad.");
      return false;
    }
  }
  return true;
}

function recogerCamposAlta() {
  ["regProvincia", "regPoblacion", "regName", "regPhone", "regEmail"].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) borradorAlta[id] = el.value.trim();
  });
  var carnet = document.getElementById("regCarnet");
  var coche = document.getElementById("regCoche");
  if (carnet) borradorAlta.carnet = carnet.checked;
  if (coche) borradorAlta.coche = coche.checked;
  recogerIdiomas("regIdiomas", borradorAlta);
  var ini = document.getElementById("regStartDate");
  var fin = document.getElementById("regEndDate");
  if (ini) borradorAlta.fechaInicio = ini.value;
  if (fin) borradorAlta.fechaFin = fin.value;
  if (typeof leerDisponibilidadEstructurada === "function") {
    borradorAlta.disponibilidadEstructurada = leerDisponibilidadEstructurada("reg");
  }
}

function enlazarCheckAlta(id, campo) {
  var el = document.getElementById(id);
  if (!el) return;
  if (el.dataset.wired !== "1") {
    el.dataset.wired = "1";
    el.addEventListener("change", function () { borradorAlta[campo] = el.checked; });
  }
  if (document.activeElement !== el) el.checked = !!borradorAlta[campo];
}

function pintarIdiomas(contenedorId, estado) {
  var cont = document.getElementById(contenedorId);
  if (!cont) return;
  if (!estado.idiomas) estado.idiomas = [];
  if (cont.dataset.listo !== "1") {
    cont.dataset.listo = "1";
    var resumen = document.createElement("button");
    resumen.type = "button";
    resumen.className = "idioma-toggle";
    resumen.id = contenedorId + "Toggle";
    var lista = document.createElement("div");
    lista.className = "idioma-lista";
    lista.hidden = true;
    ET_IDIOMAS.forEach(function (op) {
      var label = document.createElement("label");
      label.className = "req-check";
      var box = document.createElement("input");
      box.type = "checkbox";
      box.value = op.id;
      box.dataset.idioma = "1";
      label.appendChild(box);
      label.appendChild(document.createTextNode(" " + op.nombre));
      lista.appendChild(label);
    });
    var otro = document.createElement("input");
    otro.type = "text";
    otro.id = contenedorId + "Otro";
    otro.maxLength = 80;
    otro.placeholder = "Escribe el otro idioma";
    otro.className = "idioma-otro";
    otro.hidden = true;
    resumen.onclick = function () { lista.hidden = !lista.hidden; };
    lista.addEventListener("change", function () {
      recogerIdiomas(contenedorId, estado);
      actualizarResumenIdiomas(contenedorId, estado);
    });
    otro.addEventListener("input", function () { estado.idiomaOtro = otro.value.trim(); });
    cont.appendChild(resumen);
    cont.appendChild(lista);
    cont.appendChild(otro);
  }
  cont.querySelectorAll("[data-idioma]").forEach(function (el) {
    el.checked = estado.idiomas.indexOf(el.value) !== -1;
  });
  var otroCampo = document.getElementById(contenedorId + "Otro");
  if (otroCampo) {
    otroCampo.hidden = estado.idiomas.indexOf("otro") === -1;
    if (document.activeElement !== otroCampo) otroCampo.value = estado.idiomaOtro || "";
  }
  actualizarResumenIdiomas(contenedorId, estado);
}

function recogerIdiomas(contenedorId, estado) {
  var cont = document.getElementById(contenedorId);
  if (!cont || !estado) return;
  var ids = [];
  cont.querySelectorAll("[data-idioma]:checked").forEach(function (el) { ids.push(el.value); });
  estado.idiomas = ids;
  var otroCampo = document.getElementById(contenedorId + "Otro");
  if (otroCampo) {
    otroCampo.hidden = ids.indexOf("otro") === -1;
    estado.idiomaOtro = ids.indexOf("otro") !== -1 ? otroCampo.value.trim() : "";
  }
}

function actualizarResumenIdiomas(contenedorId, estado) {
  var btn = document.getElementById(contenedorId + "Toggle");
  if (!btn) return;
  var nombres = (estado.idiomas || []).map(function (id) {
    var op = ET_IDIOMAS.filter(function (x) { return x.id === id; })[0];
    return op ? op.nombre : id;
  });
  btn.textContent = nombres.length ? nombres.join(", ") : "Elige uno o varios idiomas";
}

function pintarRadiosDesplazamiento(contenedorId, estado) {
  var cont = document.getElementById(contenedorId);
  if (!cont) return;
  if (!estado.radio) estado.radio = [];
  cont.textContent = "";
  ET_RADIOS.forEach(function (op) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "oficio-chip" + (estado.radio.indexOf(op.id) !== -1 ? " is-on" : "");
    b.textContent = op.nombre;
    b.onclick = function () {
      var i = estado.radio.indexOf(op.id);
      if (i === -1) estado.radio.push(op.id);
      else estado.radio.splice(i, 1);
      pintarRadiosDesplazamiento(contenedorId, estado);
    };
    cont.appendChild(b);
  });
}

function validarTarifas(estado) {
  if (!estado) return false;
  if (estado.tarifaModo === "detalle") {
    return Object.keys(estado.oficios || {}).every(function (id) { return tarifaValida(estado.oficios[id] && estado.oficios[id].tarifa); });
  }
  if (!tarifaValida(estado.tarifaComun)) return false;
  aplicarTarifaComun(estado);
  return true;
}

function tarifaRepresentativa(oficios, comun) {
  var nums = (oficios || []).map(function (o) { return Number(o.tarifa); }).filter(function (n) { return !isNaN(n) && n > 0; });
  if (nums.length) return Math.min.apply(null, nums);
  var c = Number(comun);
  return isNaN(c) ? null : c;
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
    return { id: id, experiencia: item.experiencia || "menos_1", requisitos: item.requisitos || [], tarifa: item.tarifa != null && item.tarifa !== "" ? Number(item.tarifa) : null };
  });
  return { categorias: (borradorAlta.categorias || []).slice(), oficios: oficios };
}

function pasoAltaActual() {
  return document.getElementById("asistenteAlta") ? (borradorAlta.paso || 0) : 3;
}

function olvidarBorradorAlta() {
  try { localStorage.removeItem(CLAVE_BORRADOR); } catch (e) {}
}

function pintarExperienciaOficio(contenedorId, estado) {
  var cont = document.getElementById(contenedorId);
  if (!cont) return;
  cont.textContent = "";
  var ids = Object.keys(estado.oficios || {});
  cont.appendChild(bloqueTarifa(estado, contenedorId));
  if (!ids.length) {
    var p = document.createElement("p");
    p.className = "wizard-hint";
    p.textContent = "Vuelve atrás y marca al menos un oficio.";
    cont.appendChild(p);
    return;
  }
  ids.forEach(function (id) {
    var sub = null;
    var catPadre = null;
    (catalogo || []).forEach(function (cat) {
      (cat.subcategorias || []).forEach(function (s) {
        if (s.id === id) { sub = s; catPadre = cat; }
      });
    });
    var datos = asegurarOficio(estado.oficios, id);
    var bloque = document.createElement("div");
    bloque.className = "exp-block";
    var h = document.createElement("strong");
    h.textContent = typeof nombreVisibleOficio === "function" ? nombreVisibleOficio(id) : (sub ? sub.nombre : id);
    bloque.appendChild(h);
    if (catPadre) {
      var familia = document.createElement("span");
      familia.className = "exp-cat";
      familia.textContent = catPadre.nombre;
      bloque.appendChild(familia);
    }
    if (estado.tarifaModo === "detalle") {
      var precio = document.createElement("label");
      precio.className = "req-check";
      precio.appendChild(document.createTextNode("Tarifa de este oficio (€/hora) "));
      var caja = document.createElement("input");
      caja.type = "number";
      caja.min = "6";
      caja.max = "50";
      caja.step = "0.5";
      caja.value = datos.tarifa != null ? datos.tarifa : "";
      caja.style.cssText = "width:100px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:10px;font-size:16px;";
      caja.addEventListener("input", function () {
        datos.tarifa = caja.value === "" ? null : Number(caja.value);
        recordarTarifa(estado, id, datos.tarifa);
      });
      precio.appendChild(caja);
      bloque.appendChild(precio);
    }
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

function bloqueTarifa(estado, contenedorId) {
  if (!estado.tarifaModo) estado.tarifaModo = "todos";
  var caja = document.createElement("div");
  caja.className = "tarifa-caja";
  var titulo = document.createElement("p");
  titulo.textContent = "¿Cuánto quieres cobrar por hora?";
  caja.appendChild(titulo);
  var modos = document.createElement("div");
  modos.className = "exp-choices";
  [
    { id: "todos", nombre: "Para todos mis oficios quiero cobrar lo mismo" },
    { id: "detalle", nombre: "Quiero detallar el precio de cada oficio" }
  ].forEach(function (op) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "oficio-chip" + (estado.tarifaModo === op.id ? " is-on" : "");
    b.textContent = op.nombre;
    b.onclick = function () {
      estado.tarifaModo = op.id;
      if (op.id === "todos") aplicarTarifaComun(estado);
      pintarExperienciaOficio(contenedorId, estado);
    };
    modos.appendChild(b);
  });
  caja.appendChild(modos);
  if (estado.tarifaModo !== "detalle") {
    var linea = document.createElement("div");
    linea.className = "tarifa-linea";
    var etiqueta = document.createElement("span");
    etiqueta.textContent = "Para todos mis oficios quiero cobrar";
    var input = document.createElement("input");
    input.type = "number";
    input.min = "6";
    input.max = "50";
    input.step = "0.5";
    input.placeholder = "Ej. 11";
    input.value = estado.tarifaComun != null ? estado.tarifaComun : "";
    input.addEventListener("input", function () {
      estado.tarifaComun = input.value === "" ? null : Number(input.value);
      aplicarTarifaComun(estado);
    });
    var euro = document.createElement("span");
    euro.textContent = "€/hora";
    linea.appendChild(etiqueta);
    linea.appendChild(input);
    linea.appendChild(euro);
    caja.appendChild(linea);
  }
  return caja;
}

function inferirModoTarifa(estado, precioGlobal) {
  var ids = Object.keys(estado.oficios || {});
  var valores = ids.map(function (id) {
    var t = estado.oficios[id] && estado.oficios[id].tarifa;
    return t == null || t === "" ? null : Number(t);
  }).filter(function (n) { return n != null && !isNaN(n); });
  if (!valores.length) {
    estado.tarifaModo = "todos";
    estado.tarifaComun = precioGlobal != null && precioGlobal !== "" ? Number(precioGlobal) : null;
    if (tarifaValida(estado.tarifaComun)) aplicarTarifaComun(estado);
    return;
  }
  var iguales = valores.length === ids.length && valores.every(function (n) { return n === valores[0]; });
  if (iguales) {
    estado.tarifaModo = "todos";
    estado.tarifaComun = valores[0];
  } else {
    estado.tarifaModo = "detalle";
    estado.tarifaComun = valores[0];
  }
  ids.forEach(function (id) {
    if (estado.oficios[id] && estado.oficios[id].tarifa != null) recordarTarifa(estado, id, estado.oficios[id].tarifa);
  });
}
function pintarEditorOficios() {
  var root = document.getElementById("asistenteEdicion");
  if (!root) return;
  if (root.dataset.listo !== "1") {
    root.dataset.listo = "1";
    root.innerHTML = ''
      + '<div class="register-section-title">Oficios</div>'
      + '<p style="font-size:13px;color:#64748b;margin-top:0;">Busca un oficio de cualquier familia o abre las tarjetas para mirar. Arriba queda lo que hayas elegido.</p>'
      + '<div id="editSelector"></div>'
      + '<div id="editExperiencia" style="margin-top:14px;"></div>';
  }
  if (typeof pintarSelectorOficios === "function") {
    pintarSelectorOficios("editSelector", borradorEdicion, {
      modo: "perfil",
      inputId: "editFiltroOficio",
      placeholder: "Busca un oficio, por ejemplo barman o almacén",
      aria: "Buscar oficio del perfil",
      alCambiar: function () { pintarExperienciaOficio("editExperiencia", borradorEdicion); }
    });
  }
  pintarExperienciaOficio("editExperiencia", borradorEdicion);
}

function cargarEditorOficios(cand) {
  borradorEdicion = { categorias: (cand && cand.categories) ? cand.categories.slice() : [], oficios: {}, abiertas: [] };
  var mapa = (cand && cand.oficios) || {};
  Object.keys(mapa).forEach(function (id) {
    borradorEdicion.oficios[id] = {
      experiencia: mapa[id].experiencia || "menos_1",
      requisitos: (mapa[id].requisitos || []).slice(),
      tarifa: mapa[id].tarifa != null && mapa[id].tarifa !== "" ? Number(mapa[id].tarifa) : null
    };
  });
  (cand && cand.subcategories || []).forEach(function (id) { asegurarOficio(borradorEdicion.oficios, id); });
  borradorEdicion.abiertas = (borradorEdicion.categorias || []).slice();
  borradorEdicion.puestosAbiertos = [];
  Object.keys(borradorEdicion.oficios || {}).forEach(function (id) {
    var ficha = typeof fichaOficio === "function" ? fichaOficio(id) : null;
    if (ficha && ficha.puesto && (ficha.puesto.especialidades || []).length && borradorEdicion.puestosAbiertos.indexOf(ficha.puesto.id) === -1) {
      borradorEdicion.puestosAbiertos.push(ficha.puesto.id);
    }
  });
  borradorEdicion.radio = (cand && cand.radio) ? cand.radio.slice() : [];
  borradorEdicion.carnet = !!(cand && cand.carnetConducir);
  borradorEdicion.coche = !!(cand && cand.cochePropio);
  borradorEdicion.idiomas = [];
  borradorEdicion.idiomaOtro = (cand && cand.idiomaOtro) || "";
  ((cand && cand.idiomas) || []).forEach(function (id) {
    if (ET_IDIOMAS.some(function (op) { return op.id === id; })) {
      if (borradorEdicion.idiomas.indexOf(id) === -1) borradorEdicion.idiomas.push(id);
      return;
    }
    if (borradorEdicion.idiomas.indexOf("otro") === -1) borradorEdicion.idiomas.push("otro");
    var nombre = ET_IDIOMA_NOMBRE[id] || id;
    if (borradorEdicion.idiomaOtro.indexOf(nombre) === -1) {
      borradorEdicion.idiomaOtro = borradorEdicion.idiomaOtro ? (borradorEdicion.idiomaOtro + ", " + nombre) : nombre;
    }
  });
  if (!borradorEdicion.tarifasRecordadas) borradorEdicion.tarifasRecordadas = {};
  inferirModoTarifa(borradorEdicion, cand && cand.price);
  pintarRadiosDesplazamiento("editRadios", borradorEdicion);
  var carnet = document.getElementById("editCarnet");
  var coche = document.getElementById("editCoche");
  if (carnet) carnet.checked = !!borradorEdicion.carnet;
  if (coche) coche.checked = !!borradorEdicion.coche;
  pintarIdiomas("editIdiomas", borradorEdicion);
  pintarEditorOficios();
}

function leerSeleccionEdicion() {
  var oficios = Object.keys(borradorEdicion.oficios || {}).map(function (id) {
    var item = borradorEdicion.oficios[id];
    return { id: id, experiencia: item.experiencia || "menos_1", requisitos: item.requisitos || [], tarifa: item.tarifa != null && item.tarifa !== "" ? Number(item.tarifa) : null };
  });
  return { categorias: (borradorEdicion.categorias || []).slice(), oficios: oficios };
}
