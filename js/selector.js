// Selector visual de familias, puestos y especialidades.
// Lo elegido se guarda igual que antes: categorias[] y, según la pantalla,
// subcategorias[] (búsqueda) u oficios{} (perfil).

function asegurarEstadoSelector(estado) {
  if (!estado.categorias) estado.categorias = [];
  if (!estado.abiertas) estado.abiertas = [];
  if (!estado.puestosAbiertos) estado.puestosAbiertos = [];
  if (!estado.oficios && !estado.subcategorias) estado.subcategorias = [];
  return estado;
}

function categoriaDeSubcategoria(id) {
  var encontrada = null;
  (catalogo || []).some(function (cat) {
    var dentro = (cat.subcategorias || []).some(function (sub) { return sub.id === id; });
    if (dentro) encontrada = cat;
    return dentro;
  });
  return encontrada;
}

function puestoPorId(id) {
  var hallado = null;
  (catalogo || []).some(function (cat) {
    return (cat.puestos || []).some(function (puesto) {
      if (puesto.id !== id) return false;
      hallado = { categoria: cat, puesto: puesto };
      return true;
    });
  });
  return hallado;
}

function puestoDeHoja(id) {
  if (typeof fichaOficio === "function") {
    var ficha = fichaOficio(id);
    if (ficha) return ficha;
  }
  var cat = categoriaDeSubcategoria(id);
  return cat ? { categoria: cat, puesto: null, especialidad: null, hojaId: id } : null;
}

function hojasDePuestoSelector(puesto) {
  if (typeof hojasDePuesto === "function") return hojasDePuesto(puesto);
  if ((puesto.especialidades || []).length) return puesto.especialidades;
  return [{ id: puesto.id, nombre: puesto.nombre, alias: puesto.alias || "", requisitos: puesto.requisitos || [] }];
}

function oficiosMarcados(estado, cat) {
  var ids = [];
  (cat.subcategorias || []).forEach(function (sub) {
    if (estado.oficios) {
      if (estado.oficios[sub.id]) ids.push(sub.id);
    } else if ((estado.subcategorias || []).indexOf(sub.id) !== -1) {
      ids.push(sub.id);
    }
  });
  return ids;
}

function hojasMarcadasPuesto(estado, puesto) {
  return hojasDePuestoSelector(puesto).filter(function (hoja) {
    return oficioEstaMarcado(estado, hoja.id);
  }).map(function (hoja) { return hoja.id; });
}

function familiaEntera(estado, cat, modo) {
  if ((estado.categorias || []).indexOf(cat.id) === -1) return false;
  var subs = cat.subcategorias || [];
  if (modo === "perfil") {
    return subs.length > 0 && subs.every(function (sub) { return estado.oficios && estado.oficios[sub.id]; });
  }
  return oficiosMarcados(estado, cat).length === 0;
}

function puestoEntero(estado, puesto, modo) {
  var hojas = hojasDePuestoSelector(puesto);
  if (!hojas.length) return false;
  if (modo === "perfil") {
    return hojas.every(function (hoja) { return estado.oficios && estado.oficios[hoja.id]; });
  }
  return hojas.every(function (hoja) { return oficioEstaMarcado(estado, hoja.id); });
}

function ponerIdLista(lista, id) {
  if (lista.indexOf(id) === -1) lista.push(id);
}

function quitarIdLista(lista, id) {
  var i = lista.indexOf(id);
  if (i !== -1) lista.splice(i, 1);
}

function ponerOficioSeleccionado(estado, subId) {
  var cat = categoriaDeSubcategoria(subId);
  if (!cat) return;
  if (estado.oficios) {
    if (typeof asegurarOficio === "function") asegurarOficio(estado.oficios, subId);
    else if (!estado.oficios[subId]) estado.oficios[subId] = { experiencia: "menos_1", requisitos: [] };
  } else {
    ponerIdLista(estado.subcategorias, subId);
  }
  ponerIdLista(estado.categorias, cat.id);
}

function quitarOficioSeleccionado(estado, subId) {
  if (estado.oficios) delete estado.oficios[subId];
  else quitarIdLista(estado.subcategorias, subId);
  var cat = categoriaDeSubcategoria(subId);
  if (!cat) return;
  if (!oficiosMarcados(estado, cat).length) quitarIdLista(estado.categorias, cat.id);
}

function oficioEstaMarcado(estado, subId) {
  if (estado.oficios) return !!estado.oficios[subId];
  return (estado.subcategorias || []).indexOf(subId) !== -1;
}

function alternarOficioSeleccionado(estado, subId, modo) {
  var cat = categoriaDeSubcategoria(subId);
  if (!cat) return;
  if (modo !== "perfil" && familiaEntera(estado, cat, modo)) {
    ponerOficioSeleccionado(estado, subId);
    return;
  }
  if (oficioEstaMarcado(estado, subId)) quitarOficioSeleccionado(estado, subId);
  else ponerOficioSeleccionado(estado, subId);
}

function ponerPuestoEntero(estado, puesto, modo) {
  var hojas = hojasDePuestoSelector(puesto);
  if (puestoEntero(estado, puesto, modo) || (modo !== "perfil" && hojasMarcadasPuesto(estado, puesto).length === hojas.length && hojas.length)) {
    hojas.forEach(function (hoja) { quitarOficioSeleccionado(estado, hoja.id); });
    return;
  }
  hojas.forEach(function (hoja) { ponerOficioSeleccionado(estado, hoja.id); });
}

function ponerFamiliaEntera(estado, cat, modo) {
  if (modo === "perfil") {
    if (familiaEntera(estado, cat, "perfil")) {
      (cat.subcategorias || []).forEach(function (sub) { delete estado.oficios[sub.id]; });
      quitarIdLista(estado.categorias, cat.id);
      return;
    }
    ponerIdLista(estado.categorias, cat.id);
    (cat.subcategorias || []).forEach(function (sub) { ponerOficioSeleccionado(estado, sub.id); });
    return;
  }
  if (familiaEntera(estado, cat, "busqueda")) {
    quitarIdLista(estado.categorias, cat.id);
    (cat.subcategorias || []).forEach(function (sub) { quitarIdLista(estado.subcategorias, sub.id); });
    return;
  }
  (cat.subcategorias || []).forEach(function (sub) { quitarIdLista(estado.subcategorias, sub.id); });
  ponerIdLista(estado.categorias, cat.id);
}

function nombreEtiquetaOficio(id) {
  if (typeof nombreVisibleOficio === "function") return nombreVisibleOficio(id);
  if (typeof nombreSubcategoria === "function") return nombreSubcategoria(id);
  return id;
}

function etiquetasSeleccion(estado, modo) {
  var tags = [];
  (catalogo || []).forEach(function (cat) {
    var oficios = oficiosMarcados(estado, cat);
    var enFamilia = (estado.categorias || []).indexOf(cat.id) !== -1;
    if (modo === "perfil" && familiaEntera(estado, cat, "perfil")) {
      tags.push({ tipo: "familia", id: cat.id, nombre: cat.nombre + " · todos", detalle: "Toda la familia" });
      return;
    }
    if (modo !== "perfil" && enFamilia && !oficios.length) {
      tags.push({ tipo: "familia", id: cat.id, nombre: cat.nombre + " · todos", detalle: "Toda la familia" });
      return;
    }
    (cat.puestos || []).forEach(function (puesto) {
      var hojas = hojasDePuestoSelector(puesto);
      var marcadas = hojasMarcadasPuesto(estado, puesto);
      if (!marcadas.length) return;
      if (hojas.length > 1 && marcadas.length === hojas.length) {
        tags.push({
          tipo: "puesto",
          id: puesto.id,
          nombre: puesto.nombre + " · todas",
          detalle: cat.nombre,
          categoriaId: cat.id
        });
        return;
      }
      marcadas.forEach(function (id) {
        tags.push({
          tipo: "oficio",
          id: id,
          nombre: nombreEtiquetaOficio(id),
          detalle: cat.nombre,
          categoriaId: cat.id
        });
      });
    });
    if (modo === "perfil" && enFamilia && !oficios.length) {
      tags.push({ tipo: "familia", id: cat.id, nombre: cat.nombre, detalle: "Sin oficios todavía" });
    }
  });
  return tags;
}

function quitarEtiquetaSeleccion(estado, tag) {
  if (tag.tipo === "familia") {
    var cat = null;
    (catalogo || []).some(function (item) {
      if (item.id === tag.id) cat = item;
      return !!cat;
    });
    if (cat) {
      (cat.subcategorias || []).forEach(function (sub) {
        if (estado.oficios) delete estado.oficios[sub.id];
        else quitarIdLista(estado.subcategorias, sub.id);
      });
    }
    quitarIdLista(estado.categorias, tag.id);
    return;
  }
  if (tag.tipo === "puesto") {
    var info = puestoPorId(tag.id);
    if (info) {
      hojasDePuestoSelector(info.puesto).forEach(function (hoja) {
        quitarOficioSeleccionado(estado, hoja.id);
      });
    }
    return;
  }
  quitarOficioSeleccionado(estado, tag.id);
}

function elegirItemCatalogo(estado, item, modo) {
  if (!item) return;
  if (item.tipo === "categoria") {
    var cat = null;
    (catalogo || []).some(function (itemCat) {
      if (itemCat.id === item.id) cat = itemCat;
      return !!cat;
    });
    if (!cat) return;
    if (!familiaEntera(estado, cat, modo)) ponerFamiliaEntera(estado, cat, modo);
    ponerIdLista(estado.abiertas, cat.id);
    return;
  }
  if (item.tipo === "puesto") {
    var info = puestoPorId(item.id);
    if (!info) return;
    ponerIdLista(estado.abiertas, info.categoria.id);
    if ((info.puesto.especialidades || []).length) {
      ponerIdLista(estado.puestosAbiertos, info.puesto.id);
      if (!puestoEntero(estado, info.puesto, modo)) ponerPuestoEntero(estado, info.puesto, modo);
    } else if (!oficioEstaMarcado(estado, info.puesto.id)) {
      ponerOficioSeleccionado(estado, info.puesto.id);
    }
    return;
  }
  var ficha = puestoDeHoja(item.id);
  if (ficha && ficha.categoria) {
    ponerIdLista(estado.abiertas, ficha.categoria.id);
    if (ficha.puesto) ponerIdLista(estado.puestosAbiertos, ficha.puesto.id);
    if (modo !== "perfil" && familiaEntera(estado, ficha.categoria, modo)) {
      ponerOficioSeleccionado(estado, item.id);
      return;
    }
  }
  if (!oficioEstaMarcado(estado, item.id)) ponerOficioSeleccionado(estado, item.id);
}

var selectorModal = null;

function clonarEstadoSelector(estado) {
  var copia = {
    categorias: (estado.categorias || []).slice(),
    subcategorias: (estado.subcategorias || []).slice(),
    abiertas: [],
    puestosAbiertos: []
  };
  if (estado.oficios) {
    copia.oficios = {};
    Object.keys(estado.oficios).forEach(function (id) {
      var item = estado.oficios[id] || {};
      copia.oficios[id] = {
        experiencia: item.experiencia || "menos_1",
        requisitos: (item.requisitos || []).slice(),
        tarifa: item.tarifa
      };
    });
  }
  return copia;
}

function volcarEstadoSelector(destino, origen) {
  destino.categorias = (origen.categorias || []).slice();
  if (origen.oficios) {
    destino.oficios = {};
    Object.keys(origen.oficios).forEach(function (id) {
      var item = origen.oficios[id] || {};
      destino.oficios[id] = {
        experiencia: item.experiencia || "menos_1",
        requisitos: (item.requisitos || []).slice(),
        tarifa: item.tarifa
      };
    });
  } else {
    destino.subcategorias = (origen.subcategorias || []).slice();
  }
}

function contarChipsEstado(estado, modo, catId, puestoId) {
  var tags = etiquetasSeleccion(estado, modo);
  if (!catId && !puestoId) return tags.length;
  return tags.filter(function (tag) {
    if (puestoId) {
      if (tag.tipo === "puesto") return tag.id === puestoId;
      if (tag.tipo !== "oficio") return false;
      var ficha = puestoDeHoja(tag.id);
      return !!(ficha && ficha.puesto && ficha.puesto.id === puestoId);
    }
    if (tag.tipo === "familia") return tag.id === catId;
    return tag.categoriaId === catId;
  }).length;
}

function botonesFlotantesEsquina() {
  var salida = [];
  Array.prototype.forEach.call(document.body.querySelectorAll("*"), function (el) {
    if (el.closest && el.closest(".sel-modal")) return;
    var estilo = window.getComputedStyle(el);
    if (estilo.position !== "fixed") return;
    var caja = el.getBoundingClientRect();
    if (caja.width < 28 || caja.width > 72 || caja.height < 28 || caja.height > 72) return;
    if (Math.abs(caja.width - caja.height) > 8) return;
    var abajo = window.innerHeight - caja.bottom < 96;
    var lado = caja.left < 96 || window.innerWidth - caja.right < 96;
    if (abajo && lado) salida.push(el);
  });
  return salida;
}

function cerrarModalSelector(aplicar) {
  if (!selectorModal) return;
  var ctx = selectorModal;
  selectorModal = null;
  (ctx.flotantes || []).forEach(function (el) {
    el.style.visibility = el.dataset.selVisibilidad || "";
    delete el.dataset.selVisibilidad;
  });
  if (ctx.nodo && ctx.nodo.parentNode) ctx.nodo.parentNode.removeChild(ctx.nodo);
  document.removeEventListener("keydown", ctx.alEscape);
  document.body.style.overflow = ctx.overflowPrevio || "";
  document.body.classList.remove("sel-modal-abierto");
  if (aplicar) {
    volcarEstadoSelector(ctx.estado, ctx.borrador);
    refrescarSelector(ctx.rootId, ctx.estado, ctx.opciones);
  }
}

function abrirModalSelector(rootId, estado, opciones, catId, puestoId) {
  var cat = null;
  (catalogo || []).some(function (item) {
    if (item.id === catId) cat = item;
    return !!cat;
  });
  if (!cat) return;
  if (selectorModal) cerrarModalSelector(false);
  var borrador = clonarEstadoSelector(estado);
  var nodo = document.createElement("div");
  nodo.className = "sel-modal";
  nodo.setAttribute("role", "dialog");
  nodo.setAttribute("aria-modal", "true");
  var tarjeta = document.createElement("div");
  tarjeta.className = "sel-modal-card";
  nodo.appendChild(tarjeta);
  var overflowPrevio = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  var alEscape = function (ev) {
    if (ev.key === "Escape") cerrarModalSelector(false);
  };
  document.addEventListener("keydown", alEscape);
  nodo.addEventListener("click", function (ev) {
    if (ev.target === nodo) cerrarModalSelector(false);
  });
  document.body.classList.add("sel-modal-abierto");
  var flotantes = botonesFlotantesEsquina();
  flotantes.forEach(function (el) {
    el.dataset.selVisibilidad = el.style.visibility || "";
    el.style.visibility = "hidden";
  });
  selectorModal = {
    flotantes: flotantes,
    nodo: nodo,
    tarjeta: tarjeta,
    rootId: rootId,
    estado: estado,
    opciones: opciones,
    borrador: borrador,
    cat: cat,
    puestoId: puestoId || null,
    alEscape: alEscape,
    overflowPrevio: overflowPrevio
  };
  document.body.appendChild(nodo);
  pintarModalSelector();
}

function pintarModalSelector() {
  if (!selectorModal) return;
  var cat = selectorModal.cat;
  var modo = selectorModal.opciones.modo;
  var borrador = selectorModal.borrador;
  var puesto = null;
  if (selectorModal.puestoId) {
    (cat.puestos || []).some(function (item) {
      if (item.id === selectorModal.puestoId) puesto = item;
      return !!puesto;
    });
  }
  var tarjeta = selectorModal.tarjeta;
  tarjeta.textContent = "";
  var cabeza = document.createElement("div");
  cabeza.className = "sel-modal-head";
  if (puesto) {
    var volver = document.createElement("button");
    volver.type = "button";
    volver.className = "sel-modal-back";
    volver.textContent = "‹ Volver";
    volver.onclick = function () {
      selectorModal.puestoId = null;
      pintarModalSelector();
    };
    cabeza.appendChild(volver);
  }
  var titulo = document.createElement("h3");
  titulo.textContent = puesto ? puesto.nombre : cat.nombre;
  cabeza.appendChild(titulo);
  var cerrar = document.createElement("button");
  cerrar.type = "button";
  cerrar.className = "sel-modal-x";
  cerrar.setAttribute("aria-label", "Cerrar");
  cerrar.textContent = "×";
  cerrar.onclick = function () { cerrarModalSelector(false); };
  cabeza.appendChild(cerrar);
  tarjeta.appendChild(cabeza);

  var cuerpo = document.createElement("div");
  cuerpo.className = "sel-modal-body";
  if (!puesto) {
    var todos = document.createElement("button");
    todos.type = "button";
    todos.className = "sel-pill" + (familiaEntera(borrador, cat, modo) ? " is-on" : "");
    todos.textContent = "Todos los puestos";
    todos.onclick = function () {
      ponerFamiliaEntera(borrador, cat, modo);
      pintarModalSelector();
    };
    cuerpo.appendChild(todos);
    var lista = document.createElement("div");
    lista.className = "sel-puesto-list";
    (cat.puestos || []).forEach(function (item) {
      lista.appendChild(filaPuestoModal(item, borrador, modo));
    });
    cuerpo.appendChild(lista);
  } else {
    var todas = document.createElement("button");
    todas.type = "button";
    todas.className = "sel-pill" + (puestoEntero(borrador, puesto, modo) ? " is-on" : "");
    todas.textContent = "Todas las especialidades";
    todas.onclick = function () {
      ponerPuestoEntero(borrador, puesto, modo);
      pintarModalSelector();
    };
    cuerpo.appendChild(todas);
    var chips = document.createElement("div");
    chips.className = "sel-pill-row";
    (puesto.especialidades || []).forEach(function (esp) {
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "sel-pill" + (oficioEstaMarcado(borrador, esp.id) ? " is-on" : "");
      chip.textContent = esp.nombre;
      chip.onclick = function () {
        alternarOficioSeleccionado(borrador, esp.id, modo);
        pintarModalSelector();
      };
      chips.appendChild(chip);
    });
    cuerpo.appendChild(chips);
  }
  tarjeta.appendChild(cuerpo);

  var pie = document.createElement("div");
  pie.className = "sel-modal-foot";
  var cuenta = document.createElement("span");
  var n = puesto
    ? contarChipsEstado(borrador, modo, cat.id, puesto.id)
    : contarChipsEstado(borrador, modo, cat.id, null);
  cuenta.textContent = n + (n === 1 ? " seleccionado" : " seleccionados");
  var limpiar = document.createElement("button");
  limpiar.type = "button";
  limpiar.className = "sel-modal-clear";
  limpiar.textContent = "Limpiar";
  limpiar.onclick = function () {
    if (puesto) {
      hojasDePuestoSelector(puesto).forEach(function (hoja) { quitarOficioSeleccionado(borrador, hoja.id); });
    } else {
      (cat.subcategorias || []).forEach(function (sub) {
        if (borrador.oficios) delete borrador.oficios[sub.id];
        else quitarIdLista(borrador.subcategorias, sub.id);
      });
      quitarIdLista(borrador.categorias, cat.id);
    }
    pintarModalSelector();
  };
  var aplicar = document.createElement("button");
  aplicar.type = "button";
  aplicar.className = "sel-modal-apply";
  aplicar.textContent = "Aplicar";
  aplicar.onclick = function () { cerrarModalSelector(true); };
  pie.appendChild(cuenta);
  pie.appendChild(limpiar);
  pie.appendChild(aplicar);
  tarjeta.appendChild(pie);
}

function filaPuestoModal(puesto, borrador, modo) {
  var hojas = hojasDePuestoSelector(puesto);
  var marcadas = hojasMarcadasPuesto(borrador, puesto);
  var conEsp = (puesto.especialidades || []).length > 0;
  var btn = document.createElement("button");
  btn.type = "button";
  var entero = conEsp ? puestoEntero(borrador, puesto, modo) : marcadas.length > 0;
  btn.className = "sel-puesto-row" + (marcadas.length ? " is-on" : "");
  if (!conEsp) {
    var caja = document.createElement("span");
    caja.className = "sel-puesto-box" + (marcadas.length ? " is-on" : "");
    caja.setAttribute("aria-hidden", "true");
    caja.textContent = marcadas.length ? "✓" : "";
    btn.appendChild(caja);
  }
  var icono = document.createElement("span");
  icono.className = "sel-pill-icon";
  pintarIconoSelector(icono, puesto.id);
  var texto = document.createElement("span");
  texto.className = "sel-puesto-name";
  var nombre = document.createElement("span");
  nombre.textContent = puesto.nombre;
  texto.appendChild(nombre);
  if (conEsp) {
    var meta = document.createElement("small");
    meta.className = "sel-puesto-meta";
    meta.textContent = hojas.length + (hojas.length === 1 ? " especialidad" : " especialidades");
    texto.appendChild(meta);
  }
  btn.appendChild(icono);
  btn.appendChild(texto);
  if (conEsp && marcadas.length) {
    var check = document.createElement("span");
    check.className = "sel-puesto-check";
    check.textContent = entero ? "✓" : String(marcadas.length);
    btn.appendChild(check);
  }
  if (conEsp) {
    var flecha = document.createElement("span");
    flecha.className = "sel-puesto-arrow";
    flecha.textContent = "›";
    btn.appendChild(flecha);
  }
  btn.onclick = function () {
    if (conEsp) {
      selectorModal.puestoId = puesto.id;
      pintarModalSelector();
      return;
    }
    alternarOficioSeleccionado(borrador, puesto.id, modo);
    pintarModalSelector();
  };
  return btn;
}

function pintarSelectorOficios(rootId, estado, opciones) {
  var root = document.getElementById(rootId);
  if (!root) return;
  opciones = opciones || {};
  var modo = opciones.modo === "perfil" ? "perfil" : "busqueda";
  opciones.modo = modo;
  asegurarEstadoSelector(estado);
  var inputId = opciones.inputId || (rootId + "Texto");
  if (root.dataset.selector !== "1") {
    root.dataset.selector = "1";
    root.textContent = "";
    var buscador = document.createElement("div");
    buscador.className = "selector-buscador";
    var input = document.createElement("input");
    input.id = inputId;
    input.type = "search";
    input.autocomplete = "off";
    input.enterKeyHint = "search";
    input.placeholder = opciones.placeholder || "Escribe un puesto o una especialidad, por ejemplo camarero de sala";
    input.className = "selector-input";
    input.setAttribute("aria-label", opciones.aria || "Buscar puesto o especialidad");
    var sugerencias = document.createElement("div");
    sugerencias.className = "sugerencias";
    sugerencias.hidden = true;
    sugerencias.id = inputId + "Sugerencias";
    buscador.appendChild(input);
    buscador.appendChild(sugerencias);
    var pista = document.createElement("p");
    pista.className = "wizard-hint";
    pista.textContent = "Pulsa una familia para elegir puestos y especialidades, o escribe para encontrarlos.";
    var tags = document.createElement("div");
    tags.className = "sel-tags";
    tags.id = rootId + "Tags";
    var cards = document.createElement("div");
    cards.className = "cat-pills";
    cards.id = rootId + "Cards";
    root.appendChild(buscador);
    root.appendChild(cards);
    root.appendChild(pista);
    root.appendChild(tags);
    input.addEventListener("input", function () {
      pintarSugerenciasSelector(input, sugerencias, estado, opciones, rootId);
    });
    input.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") sugerencias.hidden = true;
      if (ev.key === "Enter") {
        ev.preventDefault();
        var primero = sugerencias.querySelector("button");
        if (primero) primero.click();
      }
    });
    input.addEventListener("blur", function () {
      setTimeout(function () { sugerencias.hidden = true; }, 180);
    });
  }
  var caja = document.getElementById(inputId);
  if (caja && opciones.placeholder) caja.placeholder = opciones.placeholder;
  pintarEtiquetasSelector(rootId, estado, opciones);
  pintarTarjetasSelector(rootId, estado, opciones);
}

function refrescarSelector(rootId, estado, opciones) {
  pintarSelectorOficios(rootId, estado, opciones);
  if (typeof opciones.alCambiar === "function") opciones.alCambiar();
}

function pintarSugerenciasSelector(input, lista, estado, opciones, rootId) {
  var items = (typeof buscarEnCatalogo === "function") ? buscarEnCatalogo(input.value) : [];
  lista.textContent = "";
  if (!items.length) {
    lista.hidden = true;
    return;
  }
  lista.hidden = false;
  items.forEach(function (item) {
    var btn = document.createElement("button");
    btn.type = "button";
    if (item.tipo === "categoria") btn.textContent = item.nombre + " · Toda la familia";
    else if (item.tipo === "puesto") btn.textContent = item.nombre + " · " + item.categoria;
    else btn.textContent = item.nombre + " · " + item.categoria;
    btn.addEventListener("mousedown", function (ev) { ev.preventDefault(); });
    btn.onclick = function () {
      elegirItemCatalogo(estado, item, opciones.modo);
      input.value = "";
      lista.textContent = "";
      lista.hidden = true;
      refrescarSelector(rootId, estado, opciones);
    };
    lista.appendChild(btn);
  });
}

function pintarEtiquetasSelector(rootId, estado, opciones) {
  var cont = document.getElementById(rootId + "Tags");
  if (!cont) return;
  cont.textContent = "";
  var tags = etiquetasSeleccion(estado, opciones.modo);
  if (!tags.length) return;
  var titulo = document.createElement("p");
  titulo.className = "sel-tags-label";
  titulo.textContent = "Seleccionado · " + tags.length;
  cont.appendChild(titulo);
  tags.forEach(function (tag) {
    var pieza = document.createElement("span");
    pieza.className = "sel-tag";
    var texto = document.createElement("span");
    var nombre = document.createElement("span");
    nombre.className = "sel-tag-name";
    nombre.textContent = tag.nombre;
    texto.appendChild(nombre);
    var quitar = document.createElement("button");
    quitar.type = "button";
    quitar.setAttribute("aria-label", "Quitar " + tag.nombre);
    quitar.textContent = "×";
    quitar.onclick = function () {
      quitarEtiquetaSeleccion(estado, tag);
      refrescarSelector(rootId, estado, opciones);
    };
    pieza.appendChild(texto);
    pieza.appendChild(quitar);
    cont.appendChild(pieza);
  });
}

function pintarIconoSelector(destino, id) {
  destino.innerHTML = typeof iconoCatalogoSvg === "function" ? iconoCatalogoSvg(id) : "";
}

function pintarTarjetasSelector(rootId, estado, opciones) {
  var cont = document.getElementById(rootId + "Cards");
  if (!cont) return;
  cont.textContent = "";
  (catalogo || []).forEach(function (cat) {
    cont.appendChild(botonFamiliaSelector(cat, estado, opciones, rootId));
  });
}

function botonFamiliaSelector(cat, estado, opciones, rootId) {
  var n = contarChipsEstado(estado, opciones.modo, cat.id, null);
  var tiene = (estado.categorias || []).indexOf(cat.id) !== -1 || n > 0;
  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "cat-pill" + (tiene ? " has-sel" : "");
  if (tiene) {
    var marca = document.createElement("span");
    marca.className = "cat-pill-count";
    marca.textContent = String(n || 1);
    btn.appendChild(marca);
  } else {
    var icono = document.createElement("span");
    icono.className = "sel-pill-icon";
    pintarIconoSelector(icono, cat.id);
    btn.appendChild(icono);
  }
  var nombre = document.createElement("span");
  nombre.textContent = cat.nombre;
  btn.appendChild(nombre);
  btn.onclick = function () {
    abrirModalSelector(rootId, estado, opciones, cat.id, null);
  };
  return btn;
}
