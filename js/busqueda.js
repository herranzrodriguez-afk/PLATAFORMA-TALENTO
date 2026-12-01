// Buscador de empresas sobre la vista pública (sin teléfono ni correo).
var filtrosElegidos = { categorias: [], subcategorias: [], abiertas: [] };
var requisitosMarcados = [];
var modoResultados = "lista";
var centroBusqueda = null;

function leerFiltrosBusqueda() {
  function val(id) {
    var el = document.getElementById(id);
    return el ? String(el.value || "").trim() : "";
  }
  var distancia = val("distanciaKm");
  var precio = parseFloat(val("precio"));
  podarRequisitosActivos();
  var requisitos = requisitosMarcados.slice();
  var dias = [];
  document.querySelectorAll("#week .day-card").forEach(function (card, i) {
    var inicio = card.querySelector(".inicio") && card.querySelector(".inicio").value;
    var fin = card.querySelector(".fin") && card.querySelector(".fin").value;
    var partida = card.querySelector(".partida") && card.querySelector(".partida").checked;
    if (inicio || fin || partida) dias.push(typeof diasSemana !== "undefined" ? diasSemana[i] : "");
  });
  var ciudadTxt = val("poblacion");
  var provinciaTxt = val("provincia");
  if (typeof resolverCiudad === "function" && ciudadTxt) {
    var oficial = resolverCiudad(ciudadTxt, provinciaTxt);
    if (oficial) {
      ciudadTxt = oficial.nombre;
      if (!provinciaTxt) provinciaTxt = oficial.provincia;
    }
  }
  var radios = [];
  document.querySelectorAll(".filtro-radio:checked").forEach(function (el) { radios.push(el.value); });
  var carnet = document.getElementById("filtroCarnet");
  var coche = document.getElementById("filtroCoche");
  return {
    categorias: filtrosElegidos.categorias.slice(),
    subcategorias: filtrosElegidos.subcategorias.slice(),
    provincia: provinciaTxt,
    municipio: ciudadTxt,
    distanciaKm: distancia ? Number(distancia) : 0,
    fechaInicio: val("fechaInicio"),
    fechaFin: val("fechaFin"),
    precioMax: isNaN(precio) ? 0 : precio,
    experiencia: val("experienciaMin"),
    requisitos: requisitos,
    dias: dias.filter(Boolean),
    radios: radios,
    carnet: !!(carnet && carnet.checked),
    coche: !!(coche && coche.checked)
  };
}

function filtrosActivos(f) {
  return f.categorias.length || f.subcategorias.length || f.provincia || f.municipio || f.distanciaKm || f.fechaInicio || f.fechaFin || f.precioMax || f.experiencia || f.requisitos.length || f.dias.length || (f.radios && f.radios.length) || f.carnet || f.coche;
}

function haversineKm(aLat, aLng, bLat, bLng) {
  var r = 6371;
  var dLat = (bLat - aLat) * Math.PI / 180;
  var dLng = (bLng - aLng) * Math.PI / 180;
  var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(aLat * Math.PI / 180) * Math.cos(bLat * Math.PI / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * r * Math.asin(Math.min(1, Math.sqrt(x)));
}

function solapaFechas(c, inicio, fin) {
  if (!inicio && !fin) return 1;
  var desde = inicio ? new Date(inicio + "T00:00:00") : null;
  var hasta = fin ? new Date(fin + "T00:00:00") : null;
  var cDesde = c.startDateRange ? new Date(c.startDateRange + "T00:00:00") : null;
  var cHasta = c.endDateRange ? new Date(c.endDateRange + "T00:00:00") : null;
  if (cDesde && hasta && cDesde > hasta) return 0;
  if (cHasta && desde && cHasta < desde) return 0;
  if (!desde || !hasta) return 0.6;
  var dias = 0;
  var ok = 0;
  var cursor = new Date(desde);
  var limite = new Date(hasta);
  var guard = 0;
  while (cursor <= limite && guard < 45) {
    dias += 1;
    var clave = cursor.toISOString().slice(0, 10);
    var idx = cursor.getDay() === 0 ? 6 : cursor.getDay() - 1;
    var dia = (typeof diasSemana !== "undefined") ? diasSemana[idx] : "";
    var custom = c.customDates && c.customDates[clave];
    if (custom) {
      if (custom.status !== "unavailable") ok += 1;
    } else if (c.availability && c.availability[dia]) ok += 1;
    cursor.setDate(cursor.getDate() + 1);
    guard += 1;
  }
  if (!dias) return 0;
  return ok / dias;
}

function tarifaVisible(c, f) {
  var mapa = c.tarifas || {};
  var pedidos = (f && f.subcategorias) || [];
  var nums = [];
  pedidos.forEach(function (id) {
    if (mapa[id] != null && mapa[id] !== "" && !isNaN(Number(mapa[id]))) nums.push(Number(mapa[id]));
  });
  if (nums.length) return Math.min.apply(null, nums);
  var base = Number(c.price);
  return isNaN(base) ? null : base;
}

function familiasCompletasFiltro(f) {
  var completas = [];
  (f.categorias || []).forEach(function (catId) {
    var cat = null;
    (catalogo || []).some(function (item) { if (item.id === catId) cat = item; });
    if (!cat) {
      if (!(f.subcategorias || []).length) completas.push(catId);
      return;
    }
    var tieneHijo = (cat.subcategorias || []).some(function (sub) {
      return (f.subcategorias || []).indexOf(sub.id) !== -1;
    });
    if (!tieneHijo) completas.push(catId);
  });
  return completas;
}

function normalizarFiltrosGuardados(f) {
  f = f || {};
  var cats = (f.categorias || []).slice();
  var subs = (f.subcategorias || []).slice();
  if ((f.version || 0) >= 2 || !subs.length) return { categorias: cats, subcategorias: subs };
  if (typeof categoriaDeSubcategoria !== "function") return { categorias: cats, subcategorias: subs };
  var padres = {};
  subs.forEach(function (id) {
    var cat = categoriaDeSubcategoria(id);
    if (cat) padres[cat.id] = true;
  });
  if (!Object.keys(padres).length) return { categorias: cats, subcategorias: subs };
  return { categorias: cats.filter(function (id) { return padres[id]; }), subcategorias: subs };
}

function puntuarCandidato(c, f) {
  var total = 0;
  var logrado = 0;
  var coincide = true;
  var subs = c.subcategories || [];
  var cats = c.categories || [];
  var completas = familiasCompletasFiltro(f);
  var nOficios = (f.subcategorias || []).length;
  if (nOficios || completas.length) {
    total += 4;
    var aciertosOficio = (f.subcategorias || []).filter(function (id) { return subs.indexOf(id) !== -1; }).length;
    var aciertosFam = completas.filter(function (id) { return cats.indexOf(id) !== -1; }).length;
    if (!(aciertosOficio + aciertosFam)) coincide = false;
    else logrado += 4 * ((aciertosOficio + aciertosFam) / (nOficios + completas.length));
  }
  if (f.provincia || f.municipio) {
    total += 3;
    var provOk = f.provincia && normalizarTexto(c.prov) === normalizarTexto(f.provincia);
    var munOk = f.municipio && normalizarTexto(c.city) === normalizarTexto(f.municipio);
    if (f.municipio && munOk && (!f.provincia || provOk)) logrado += 3;
    else if (f.provincia && provOk) logrado += 1.5;
    else coincide = false;
  }
  if (f.distanciaKm && centroBusqueda && c.lat && c.lng) {
    total += 2;
    var km = haversineKm(centroBusqueda.lat, centroBusqueda.lng, Number(c.lat), Number(c.lng));
    if (km <= f.distanciaKm) logrado += 2;
    else coincide = false;
  }
  if (f.precioMax) {
    total += 2;
    var tarifaCandidato = tarifaVisible(c, f);
    if (tarifaCandidato != null && tarifaCandidato <= f.precioMax) logrado += 2;
    else if (tarifaCandidato != null && tarifaCandidato <= f.precioMax * 1.15) logrado += 1;
    else coincide = false;
  }
  if (f.fechaInicio || f.fechaFin) {
    total += 2;
    var cobertura = solapaFechas(c, f.fechaInicio, f.fechaFin);
    if (cobertura <= 0) coincide = false;
    else logrado += 2 * cobertura;
  }
  if (f.dias.length) {
    total += 2;
    var diasOk = f.dias.filter(function (dia) { return c.availability && c.availability[dia]; }).length;
    if (!diasOk) coincide = false;
    else logrado += 2 * (diasOk / f.dias.length);
  }
  if (f.experiencia && f.subcategorias.length) {
    total += 2;
    var expMap = c.experiencia || {};
    var cumple = f.subcategorias.filter(function (id) {
      return subs.indexOf(id) !== -1 && experienciaCubre(expMap[id], f.experiencia);
    }).length;
    var familiaOk = completas.some(function (id) { return cats.indexOf(id) !== -1; });
    if (!cumple && !familiaOk) coincide = false;
    else logrado += 2 * (cumple / f.subcategorias.length);
  }
  if (f.requisitos.length) {
    total += 2;
    var tiene = f.requisitos.filter(function (id) { return (c.requisitos || []).indexOf(id) !== -1; }).length;
    if (tiene < f.requisitos.length) coincide = false;
    else logrado += 2;
  }
  if (f.radios && f.radios.length) {
    total += 1;
    var radiosCand = c.radio || [];
    var radioOk = radiosCand.some(function (id) { return f.radios.indexOf(id) !== -1; });
    if (radioOk) logrado += 1;
    else if (radiosCand.length) coincide = false;
  }
  if (f.carnet) {
    total += 1;
    if (c.carnetConducir === true) logrado += 1;
    else if (c.carnetConducir === false) coincide = false;
  }
  if (f.coche) {
    total += 1;
    if (c.cochePropio === true) logrado += 1;
    else if (c.cochePropio === false) coincide = false;
  }
  var porcentaje = total ? Math.round((logrado / total) * 100) : 100;
  return { coincide: coincide, porcentaje: porcentaje };
}

async function resolverCentroBusqueda(f) {
  centroBusqueda = null;
  if (!f.distanciaKm || !f.municipio) return;
  var clave = normalizarTexto(f.municipio + " " + f.provincia);
  if (!window.__geoCache) window.__geoCache = {};
  if (window.__geoCache[clave]) {
    centroBusqueda = window.__geoCache[clave];
    return;
  }
  try {
    var url = "https://geocoding-api.open-meteo.com/v1/search?count=5&language=es&countryCode=ES&name=" + encodeURIComponent(f.municipio);
    var res = await fetch(url);
    if (!res.ok) return;
    var data = await res.json();
    var lista = data.results || [];
    var elegido = lista[0];
    if (f.provincia) {
      var prov = normalizarTexto(f.provincia);
      var match = lista.find(function (r) { return normalizarTexto(r.admin1 || "").indexOf(prov) !== -1 || prov.indexOf(normalizarTexto(r.admin1 || "")) !== -1; });
      if (match) elegido = match;
    }
    if (elegido) {
      centroBusqueda = { lat: elegido.latitude, lng: elegido.longitude };
      window.__geoCache[clave] = centroBusqueda;
    }
  } catch (e) {
    centroBusqueda = null;
  }
}

async function buscarTalento(shouldZoom) {
  var f = leerFiltrosBusqueda();
  await resolverCentroBusqueda(f);
  var nota = document.getElementById("notaDistancia");
  if (nota) {
    nota.hidden = !(f.distanciaKm && f.municipio && !centroBusqueda);
  }
  var base = candidatosPublicos || [];
  var activos = filtrosActivos(f);
  var lista = base.map(function (c) {
    var score = puntuarCandidato(c, f);
    return Object.assign({}, c, { matchPercentage: score.porcentaje, coincide: activos ? score.coincide : true });
  }).filter(function (c) { return c.coincide; });
  if (!activos) lista.forEach(function (c) { c.matchPercentage = 100; });
  lista.sort(function (a, b) { return b.matchPercentage - a.matchPercentage || Number(a.price) - Number(b.price); });
  if (typeof lastSearchResults !== "undefined") lastSearchResults = lista;
  pintarResultados(lista, activos);
  pintarMapaBusqueda(activos ? lista : base, activos, shouldZoom);
}

function crearBadgeDemo(enFoto) {
  var badge = document.createElement("span");
  badge.className = "demo-badge" + (enFoto ? " demo-badge-foto" : "");
  badge.textContent = "DEMO";
  return badge;
}

function htmlBadgeDemo() {
  return '<span class="demo-badge">DEMO</span>';
}

function pintarResultados(lista, activos) {
  var cont = document.getElementById("resultadosLista");
  var cuenta = document.getElementById("resultadosCuenta");
  if (cuenta) {
    cuenta.textContent = lista.length
      ? ("Hemos encontrado " + lista.length + " profesionales" + (activos ? " que encajan con tu búsqueda." : " disponibles."))
      : (candidatosPublicos.length ? "Ningún profesional encaja con esos filtros." : "Todavía no hay candidatos publicados. Cuando alguien termine el alta, aparecerá aquí.");
  }
  if (!cont) return;
  cont.textContent = "";
  lista.forEach(function (c, index) {
    var card = document.createElement("article");
    card.className = "result-card";
    var foto = document.createElement("div");
    foto.className = "result-photo";
    var url = typeof urlFotoPublica === "function" ? urlFotoPublica(c.fotoPublica) : "";
    if (url) {
      var img = document.createElement("img");
      img.src = url;
      img.alt = "";
      foto.appendChild(img);
    } else {
      foto.textContent = "👤";
    }
    var cuerpo = document.createElement("div");
    var filaTitulo = document.createElement("div");
    filaTitulo.className = "result-title";
    var titulo = document.createElement("strong");
    titulo.textContent = "Profesional disponible";
    filaTitulo.appendChild(titulo);
    if (c.esDemo) filaTitulo.appendChild(crearBadgeDemo(false));
    cuerpo.appendChild(filaTitulo);
    if (c.esDemo) foto.appendChild(crearBadgeDemo(true));
    var oficios = document.createElement("div");
    oficios.className = "result-tags";
    (c.subcategories || []).slice(0, 3).forEach(function (id) {
      var tag = document.createElement("span");
      tag.textContent = typeof nombreSubcategoria === "function" ? nombreSubcategoria(id) : id;
      oficios.appendChild(tag);
    });
    cuerpo.appendChild(oficios);
    var meta = document.createElement("p");
    var expId = "";
    var expMap = c.experiencia || {};
    (c.subcategories || []).some(function (id) { if (expMap[id]) { expId = expMap[id]; return true; } return false; });
    meta.textContent = (c.city || "") + (c.prov ? " · " + c.prov : "") + " · " + (tarifaVisible(c, leerFiltrosBusqueda()) || "—") + " €/h"
      + (expId ? " · " + nombreExperiencia(expId) : "");
    cuerpo.appendChild(meta);
    var match = document.createElement("div");
    match.className = "result-match";
    match.textContent = c.matchPercentage + "% de coincidencia";
    cuerpo.appendChild(match);
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-unlock-single";
    btn.textContent = "Desbloquear contacto";
    btn.onclick = function () {
      if (typeof openSinglePaymentGateway === "function") openSinglePaymentGateway(index, 1000 + index);
    };
    cuerpo.appendChild(btn);
    card.appendChild(foto);
    card.appendChild(cuerpo);
    cont.appendChild(card);
  });
}

function pintarMapaBusqueda(lista, activos, shouldZoom) {
  if (typeof populationLayer === "undefined" || typeof L === "undefined") return;
  populationLayer.clearLayers();
  var bounds = [];
  var vacio = document.getElementById("mapaVacio");
  if (!lista.length) {
    if (vacio) vacio.hidden = false;
    if (shouldZoom && typeof map !== "undefined") map.setView([40.4, -3.7], 6);
    return;
  }
  if (vacio) vacio.hidden = true;
  if (!activos) {
    var grupos = {};
    lista.forEach(function (c) {
      if (!c.lat || !c.lng) return;
      var clave = (c.city || "") + "|" + (c.prov || "");
      if (!grupos[clave]) grupos[clave] = { city: c.city, prov: c.prov, lat: 0, lng: 0, n: 0, demo: 0 };
      grupos[clave].lat += Number(c.lat);
      grupos[clave].lng += Number(c.lng);
      grupos[clave].n += 1;
      if (c.esDemo) grupos[clave].demo += 1;
    });
    Object.keys(grupos).forEach(function (clave) {
      var g = grupos[clave];
      var lat = g.lat / g.n;
      var lng = g.lng / g.n;
      var marker = L.marker([lat, lng], {
        personCount: g.n,
        icon: L.divIcon({ html: '<div class="bubble" title="' + escaparHtml(g.city) + '">' + g.n + "</div>", className: "" })
      });
      var demoZona = g.demo ? "<br>" + htmlBadgeDemo() + " " + g.demo + (g.demo === 1 ? " perfil de demostración" : " perfiles de demostración") : "";
      marker.bindPopup("<strong>" + escaparHtml(g.city || "Zona") + "</strong><br>" + g.n + " profesionales" + demoZona);
      populationLayer.addLayer(marker);
      bounds.push([lat, lng]);
    });
  } else {
    lista.forEach(function (c) {
      if (!c.lat || !c.lng) return;
      var marker = L.marker([Number(c.lat), Number(c.lng)], {
        personCount: 1,
        icon: L.divIcon({ html: '<div class="bubble" title="Profesional">•</div>', className: "" })
      });
      var oficio = (c.subcategories && c.subcategories[0] && typeof nombreSubcategoria === "function") ? nombreSubcategoria(c.subcategories[0]) : "Profesional";
      var demoPopup = c.esDemo ? " " + htmlBadgeDemo() : "";
      var tarifaPopup = tarifaVisible(c, leerFiltrosBusqueda());
      marker.bindPopup("<strong>" + escaparHtml(oficio) + "</strong>" + demoPopup + "<br>" + escaparHtml(c.city || "") + "<br>" + escaparHtml(tarifaPopup) + " €/h · " + escaparHtml(c.matchPercentage) + "%<br>Contacto protegido");
      populationLayer.addLayer(marker);
      bounds.push([Number(c.lat), Number(c.lng)]);
    });
  }
  if (shouldZoom && bounds.length && typeof map !== "undefined") {
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 11 });
  }
}

function oficiosCubiertosPorFiltro() {
  var ids = [];
  (catalogo || []).forEach(function (cat) {
    if (typeof familiaEntera === "function" && familiaEntera(filtrosElegidos, cat, "busqueda")) {
      (cat.subcategorias || []).forEach(function (sub) { ids.push(sub.id); });
      return;
    }
    if (typeof oficiosMarcados === "function") {
      oficiosMarcados(filtrosElegidos, cat).forEach(function (id) { ids.push(id); });
    }
  });
  return ids;
}

function requisitosAplicables() {
  var vistos = {};
  var salida = [];
  oficiosCubiertosPorFiltro().forEach(function (id) {
    var sub = null;
    (catalogo || []).forEach(function (cat) {
      (cat.subcategorias || []).forEach(function (item) { if (item.id === id) sub = item; });
    });
    (sub && sub.requisitos || []).forEach(function (reqId) {
      if (reqId === "carne_c" || vistos[reqId]) return;
      vistos[reqId] = true;
      salida.push(reqId);
    });
  });
  return salida;
}

function podarRequisitosActivos() {
  var validos = {};
  requisitosAplicables().forEach(function (id) { validos[id] = true; });
  requisitosMarcados = requisitosMarcados.filter(function (id) { return validos[id] && id !== "carne_c"; });
}

function pintarFiltrosRequisito() {
  var reqs = document.getElementById("filtroRequisitos");
  if (!reqs) return;
  podarRequisitosActivos();
  reqs.textContent = "";
  requisitosAplicables().forEach(function (id) {
    var nombre = typeof requisitoPorId === "function" ? requisitoPorId(id).nombre : id;
    var label = document.createElement("label");
    label.className = "req-check";
    var box = document.createElement("input");
    box.type = "checkbox";
    box.className = "filtro-req";
    box.value = id;
    box.checked = requisitosMarcados.indexOf(id) !== -1;
    box.onchange = function () {
      var pos = requisitosMarcados.indexOf(id);
      if (box.checked && pos === -1) requisitosMarcados.push(id);
      if (!box.checked && pos !== -1) requisitosMarcados.splice(pos, 1);
    };
    label.appendChild(box);
    label.appendChild(document.createTextNode(" " + nombre));
    reqs.appendChild(label);
  });
}

function pintarBuscadorVisual() {
  if (!filtrosElegidos.abiertas) filtrosElegidos.abiertas = [];
  if (typeof pintarSelectorOficios === "function") {
    pintarSelectorOficios("selectorBusqueda", filtrosElegidos, {
      modo: "busqueda",
      inputId: "busquedaTexto",
      placeholder: "Escribe un oficio, por ejemplo cocinero italiano",
      aria: "Qué perfil buscas",
      alCambiar: function () { pintarFiltrosRequisito(); }
    });
  }
  pintarFiltrosRequisito();
  var despl = document.getElementById("filtroDesplazamiento");
  if (despl && !despl.dataset.listo && typeof ET_RADIOS !== "undefined") {
    despl.dataset.listo = "1";
    var titulo = document.createElement("p");
    titulo.className = "sel-tags-label";
    titulo.textContent = "Desplazamiento";
    despl.appendChild(titulo);
    ET_RADIOS.forEach(function (op) {
      var label = document.createElement("label");
      label.className = "req-check";
      var box = document.createElement("input");
      box.type = "checkbox";
      box.className = "filtro-radio";
      box.value = op.id;
      label.appendChild(box);
      label.appendChild(document.createTextNode(" " + op.nombre));
      despl.appendChild(label);
    });
    var carnet = document.createElement("label");
    carnet.className = "req-check";
    carnet.innerHTML = '<input type="checkbox" id="filtroCarnet"> Tiene carnet de conducir';
    var coche = document.createElement("label");
    coche.className = "req-check";
    coche.innerHTML = '<input type="checkbox" id="filtroCoche"> Tiene coche para desplazarse';
    despl.appendChild(carnet);
    despl.appendChild(coche);
  }
}

function iniciarBuscador() {
  pintarBuscadorVisual();
  document.querySelectorAll(".vista-toggle button").forEach(function (btn) {
    btn.onclick = function () {
      modoResultados = btn.dataset.vista;
      document.querySelectorAll(".vista-toggle button").forEach(function (b) { b.classList.toggle("is-on", b === btn); });
      var listaEl = document.getElementById("resultadosLista");
      var mapa = document.getElementById("map");
      if (listaEl) listaEl.hidden = modoResultados !== "lista";
      if (mapa) mapa.style.display = modoResultados === "mapa" ? "block" : "none";
      if (modoResultados === "mapa" && typeof map !== "undefined") setTimeout(function () { map.invalidateSize(); }, 60);
    };
  });
  var guardar = document.getElementById("guardarBusquedaBtn");
  if (guardar) guardar.onclick = guardarBusquedaActual;
  if (window.matchMedia && window.matchMedia("(max-width: 700px)").matches) {
    var mapa = document.getElementById("map");
    var listaEl = document.getElementById("resultadosLista");
    if (mapa) mapa.style.display = "none";
    if (listaEl) listaEl.hidden = false;
  }
}

async function guardarBusquedaActual() {
  if (typeof currentProfile === "undefined" || !currentProfile || currentProfile.rol !== "empresa" || !supabaseClient) {
    alert("Entra como empresa para guardar la búsqueda.");
    if (typeof openCompanyLoginModal === "function") openCompanyLoginModal();
    return;
  }
  var f = leerFiltrosBusqueda();
  var nombre = (f.subcategorias[0] && typeof nombreSubcategoria === "function" ? nombreSubcategoria(f.subcategorias[0]) : "")
    || (f.categorias[0] && typeof nombreCategoria === "function" ? nombreCategoria(f.categorias[0]) : "")
    || "Búsqueda";
  if (f.municipio || f.provincia) nombre += " · " + (f.municipio || f.provincia);
  var ins = await supabaseClient.from("busquedas_guardadas").insert({
    empresa_id: currentProfile.id,
    nombre: nombre,
    filtros: {
      version: 2,
      categorias: f.categorias,
      subcategorias: f.subcategorias,
      provincia: f.provincia,
      municipio: f.municipio,
      distanciaKm: f.distanciaKm,
      fechaInicio: f.fechaInicio,
      fechaFin: f.fechaFin,
      precioMax: f.precioMax,
      experiencia: f.experiencia,
      requisitos: f.requisitos,
      radios: f.radios,
      carnet: f.carnet,
      coche: f.coche
    }
  });
  if (ins.error) {
    alert(typeof mensajeErrorDatos === "function" ? mensajeErrorDatos(ins.error) : "No se ha podido guardar la búsqueda.");
    return;
  }
  alert("Búsqueda guardada. El aviso automático cuando entre alguien nuevo todavía no está conectado.");
  cargarBusquedasGuardadas();
}

async function cargarBusquedasGuardadas() {
  var cont = document.getElementById("listaBusquedasEmpresa");
  if (!cont || !supabaseClient || typeof currentProfile === "undefined" || !currentProfile) return;
  var res = await supabaseClient.from("busquedas_guardadas").select("id, nombre, created_at, filtros").order("created_at", { ascending: false });
  if (res.error) return;
  cont.textContent = "";
  if (!res.data || !res.data.length) {
    var vacio = document.createElement("p");
    vacio.style.cssText = "margin:0;color:#64748b;font-size:13px;";
    vacio.textContent = "Todavía no has guardado ninguna búsqueda. Los avisos de candidatos nuevos se conectarán más adelante.";
    cont.appendChild(vacio);
    return;
  }
  res.data.forEach(function (fila) {
    var item = document.createElement("div");
    item.className = "saved-search";
    var strong = document.createElement("strong");
    strong.textContent = fila.nombre;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "company-dash-close";
    btn.textContent = "Repetir";
    btn.onclick = function () { aplicarBusquedaGuardada(fila.filtros || {}); };
    item.appendChild(strong);
    item.appendChild(btn);
    cont.appendChild(item);
  });
  var nota = document.createElement("p");
  nota.style.cssText = "margin:8px 0 0;color:#64748b;font-size:12px;";
  nota.textContent = "Pendiente: avisar cuando un candidato nuevo encaje con una búsqueda guardada.";
  cont.appendChild(nota);
}

function aplicarBusquedaGuardada(f) {
  var normal = normalizarFiltrosGuardados(f);
  filtrosElegidos.categorias = normal.categorias;
  filtrosElegidos.subcategorias = normal.subcategorias;
  var abiertas = {};
  normal.categorias.forEach(function (id) { abiertas[id] = true; });
  normal.subcategorias.forEach(function (id) {
    var cat = typeof categoriaDeSubcategoria === "function" ? categoriaDeSubcategoria(id) : null;
    if (cat) abiertas[cat.id] = true;
  });
  filtrosElegidos.abiertas = Object.keys(abiertas);
  function set(id, valor) {
    var el = document.getElementById(id);
    if (el) el.value = valor || "";
  }
  set("provincia", f.provincia);
  set("poblacion", f.municipio);
  set("distanciaKm", f.distanciaKm || "");
  set("fechaInicio", f.fechaInicio);
  set("fechaFin", f.fechaFin);
  set("precio", f.precioMax || "");
  set("experienciaMin", f.experiencia);
  document.querySelectorAll(".filtro-radio").forEach(function (el) {
    el.checked = (f.radios || []).indexOf(el.value) !== -1;
  });
  var carnet = document.getElementById("filtroCarnet");
  var coche = document.getElementById("filtroCoche");
  if (carnet) carnet.checked = !!f.carnet;
  if (coche) coche.checked = !!f.coche;
  requisitosMarcados = (f.requisitos || []).filter(function (id) { return id !== "carne_c"; });
  podarRequisitosActivos();
  pintarBuscadorVisual();
  if (typeof closeCompanyDashboard === "function") closeCompanyDashboard();
  if (typeof scrollToCompanySection === "function") scrollToCompanySection();
  buscarTalento(true);
}

function urlFotoPublica(ruta) {
  if (!ruta) return "";
  if (String(ruta).indexOf("http") === 0) return ruta;
  if (typeof SUPABASE_URL === "undefined") return "";
  return SUPABASE_URL + "/storage/v1/object/public/candidatos-publicos/" + String(ruta).replace(/^\/+/, "");
}
