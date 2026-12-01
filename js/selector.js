// Selector de familias y oficios, compartido por el buscador, el alta y la edición.
// Lo elegido se guarda igual que antes: categorias[] y, según la pantalla,
// subcategorias[] (búsqueda) u oficios{} (perfil).

function asegurarEstadoSelector(estado) {
  if (!estado.categorias) estado.categorias = [];
  if (!estado.abiertas) estado.abiertas = [];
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

function familiaEntera(estado, cat, modo) {
  if ((estado.categorias || []).indexOf(cat.id) === -1) return false;
  var subs = cat.subcategorias || [];
  if (modo === "perfil") {
    return subs.length > 0 && subs.every(function (sub) { return estado.oficios && estado.oficios[sub.id]; });
  }
  return oficiosMarcados(estado, cat).length === 0;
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

function etiquetasSeleccion(estado, modo) {
  var tags = [];
  (catalogo || []).forEach(function (cat) {
    var oficios = oficiosMarcados(estado, cat);
    var enFamilia = (estado.categorias || []).indexOf(cat.id) !== -1;
    if (modo === "perfil" && familiaEntera(estado, cat, "perfil")) {
      tags.push({ tipo: "familia", id: cat.id, nombre: cat.nombre, detalle: "Toda la familia" });
      return;
    }
    if (modo !== "perfil" && enFamilia && !oficios.length) {
      tags.push({ tipo: "familia", id: cat.id, nombre: cat.nombre, detalle: "Toda la familia" });
      return;
    }
    oficios.forEach(function (id) {
      tags.push({
        tipo: "oficio",
        id: id,
        nombre: typeof nombreSubcategoria === "function" ? nombreSubcategoria(id) : id,
        detalle: cat.nombre,
        categoriaId: cat.id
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
  var catOficio = categoriaDeSubcategoria(item.id);
  if (catOficio && modo !== "perfil" && familiaEntera(estado, catOficio, modo)) {
    ponerOficioSeleccionado(estado, item.id);
    return;
  }
  if (!oficioEstaMarcado(estado, item.id)) ponerOficioSeleccionado(estado, item.id);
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
    input.placeholder = opciones.placeholder || "Escribe un oficio, por ejemplo cocinero italiano";
    input.className = "selector-input";
    input.setAttribute("aria-label", opciones.aria || "Buscar oficio");
    var sugerencias = document.createElement("div");
    sugerencias.className = "sugerencias";
    sugerencias.hidden = true;
    sugerencias.id = inputId + "Sugerencias";
    buscador.appendChild(input);
    buscador.appendChild(sugerencias);
    var pista = document.createElement("p");
    pista.className = "wizard-hint";
    pista.textContent = "Escribe un oficio para añadirlo, o abre una familia para ver los suyos aparte.";
    var tags = document.createElement("div");
    tags.className = "sel-tags";
    tags.id = rootId + "Tags";
    var cards = document.createElement("div");
    cards.className = "cat-cards";
    cards.id = rootId + "Cards";
    var groups = document.createElement("div");
    groups.id = rootId + "Groups";
    root.appendChild(buscador);
    root.appendChild(pista);
    root.appendChild(tags);
    root.appendChild(cards);
    root.appendChild(groups);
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
    btn.textContent = item.tipo === "categoria"
      ? (item.nombre + " · Toda la familia")
      : (item.nombre + " · " + item.categoria);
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
  titulo.textContent = "Seleccionado";
  cont.appendChild(titulo);
  tags.forEach(function (tag) {
    var pieza = document.createElement("span");
    pieza.className = "sel-tag";
    var texto = document.createElement("span");
    var nombre = document.createElement("span");
    nombre.className = "sel-tag-name";
    nombre.textContent = tag.nombre;
    var detalle = document.createElement("span");
    detalle.className = "sel-tag-cat";
    detalle.textContent = tag.detalle;
    texto.appendChild(nombre);
    texto.appendChild(detalle);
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

function columnasSelector() {
  if (window.matchMedia && window.matchMedia("(min-width: 900px)").matches) return 3;
  return 2;
}

function pintarTarjetasSelector(rootId, estado, opciones) {
  var cont = document.getElementById(rootId + "Cards");
  if (!cont) return;
  var huecos = document.getElementById(rootId + "Groups");
  if (huecos) huecos.textContent = "";
  cont.textContent = "";
  var lista = catalogo || [];
  var cols = columnasSelector();
  var modo = opciones.modo;
  for (var indice = 0; indice < lista.length; indice += cols) {
    var fila = document.createElement("div");
    fila.className = "cat-row";
    var abiertasFila = [];
    for (var columna = 0; columna < cols && indice + columna < lista.length; columna++) {
      var catFila = lista[indice + columna];
      fila.appendChild(botonFamiliaSelector(catFila, estado, opciones, rootId));
      if ((estado.abiertas || []).indexOf(catFila.id) !== -1) abiertasFila.push(catFila);
    }
    cont.appendChild(fila);
    abiertasFila.forEach(function (catAbierta) {
      cont.appendChild(bloqueOficiosSelector(catAbierta, estado, opciones, rootId, modo));
    });
  }
}

function botonFamiliaSelector(cat, estado, opciones, rootId) {
  var abierta = (estado.abiertas || []).indexOf(cat.id) !== -1;
  var tiene = (estado.categorias || []).indexOf(cat.id) !== -1 || oficiosMarcados(estado, cat).length > 0;
  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "cat-card" + (abierta ? " is-open" : "") + (tiene ? " has-sel" : "");
  btn.setAttribute("aria-expanded", abierta ? "true" : "false");
  var icono = document.createElement("span");
  icono.className = "cat-card-icon";
  icono.textContent = cat.icono || "•";
  var nombre = document.createElement("strong");
  nombre.textContent = cat.nombre;
  btn.appendChild(icono);
  btn.appendChild(nombre);
  if (tiene) {
    var marca = document.createElement("span");
    marca.className = "cat-card-check";
    marca.textContent = "✓";
    btn.appendChild(marca);
  }
  btn.onclick = function () {
    if (abierta) quitarIdLista(estado.abiertas, cat.id);
    else ponerIdLista(estado.abiertas, cat.id);
    refrescarSelector(rootId, estado, opciones);
  };
  return btn;
}

function bloqueOficiosSelector(cat, estado, opciones, rootId, modo) {
  var bloque = document.createElement("section");
  bloque.className = "oficio-group";
  var cabeza = document.createElement("div");
  cabeza.className = "oficio-group-head";
  var toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "oficio-group-toggle";
  var icono = document.createElement("span");
  icono.textContent = cat.icono || "•";
  var nombre = document.createElement("strong");
  nombre.textContent = cat.nombre;
  var chevron = document.createElement("span");
  chevron.className = "oficio-group-chev";
  chevron.textContent = "Ocultar";
  toggle.appendChild(icono);
  toggle.appendChild(nombre);
  toggle.appendChild(chevron);
  toggle.onclick = function () {
    quitarIdLista(estado.abiertas, cat.id);
    refrescarSelector(rootId, estado, opciones);
  };
  var toda = document.createElement("button");
  toda.type = "button";
  toda.className = "oficio-chip" + (familiaEntera(estado, cat, modo) ? " is-on" : "");
  toda.textContent = "Toda la familia";
  toda.onclick = function () {
    ponerFamiliaEntera(estado, cat, modo);
    refrescarSelector(rootId, estado, opciones);
  };
  cabeza.appendChild(toggle);
  cabeza.appendChild(toda);
  var chips = document.createElement("div");
  chips.className = "chip-list";
  (cat.subcategorias || []).forEach(function (sub) {
    var chip = document.createElement("button");
    chip.type = "button";
    chip.className = "oficio-chip" + (oficioEstaMarcado(estado, sub.id) ? " is-on" : "");
    chip.textContent = sub.nombre;
    chip.onclick = function () {
      alternarOficioSeleccionado(estado, sub.id, modo);
      refrescarSelector(rootId, estado, opciones);
    };
    chips.appendChild(chip);
  });
  bloque.appendChild(cabeza);
  bloque.appendChild(chips);
  return bloque;
}

