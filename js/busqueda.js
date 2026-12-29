// Buscador de empresas sobre la vista pública (sin teléfono ni correo).
var filtrosElegidos = { categorias: [], subcategorias: [], abiertas: [] };
var requisitosMarcados = [];
var modoResultados = "mapa";

function leerFiltrosBusqueda() {
  function val(id) {
    var el = document.getElementById(id);
    return el ? String(el.value || "").trim() : "";
  }
  var precio = parseFloat(val("precio"));
  podarRequisitosActivos();
  var requisitos = requisitosMarcados.slice();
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
  var idiomas = [];
  document.querySelectorAll(".filtro-idioma:checked").forEach(function (el) { idiomas.push(el.value); });
  var diasDisp = [];
  var franjasPorDia = {};
  var horarioPorDia = {};
  document.querySelectorAll("#filtroDisp .disp-dia").forEach(function (card) {
    var marcadas = [];
    card.querySelectorAll("[data-franja]:checked").forEach(function (el) { marcadas.push(el.dataset.franja); });
    var exacto = card.querySelector("[data-exacto]");
    var horario = null;
    if (exacto && exacto.checked) {
      var partida = card.querySelector("[data-partida]");
      horario = {
        inicio: (card.querySelector('[data-hora="inicio"]') || {}).value || "",
        fin: (card.querySelector('[data-hora="fin"]') || {}).value || "",
        jornada_partida: !!(partida && partida.checked),
        inicio2: (card.querySelector('[data-hora="inicio2"]') || {}).value || "",
        fin2: (card.querySelector('[data-hora="fin2"]') || {}).value || ""
      };
    }
    if (marcadas.length || (horario && horario.inicio && horario.fin)) {
      diasDisp.push(card.dataset.dia);
      franjasPorDia[card.dataset.dia] = marcadas;
      if (horario && horario.inicio && horario.fin) horarioPorDia[card.dataset.dia] = horario;
    }
  });
  return {
    categorias: filtrosElegidos.categorias.slice(),
    subcategorias: filtrosElegidos.subcategorias.slice(),
    provincia: provinciaTxt,
    municipio: ciudadTxt,
    fechaInicio: val("fechaInicio"),
    fechaFin: val("fechaFin"),
    precioMax: isNaN(precio) ? 0 : precio,
    experiencia: val("experienciaMin"),
    requisitos: requisitos,
    dias: [],
    radios: radios,
    carnet: !!(carnet && carnet.checked),
    coche: !!(coche && coche.checked),
    idiomas: idiomas,
    diasDisp: diasDisp,
    franjasPorDia: franjasPorDia,
    horarioPorDia: horarioPorDia,
    franjas: [],
    inmediata: false
  };
}

function filtrosActivos(f) {
  return f.categorias.length || f.subcategorias.length || f.provincia || f.municipio || f.fechaInicio || f.fechaFin || f.precioMax || f.experiencia || f.requisitos.length || f.dias.length || (f.radios && f.radios.length) || f.carnet || f.coche || (f.idiomas && f.idiomas.length) || (f.diasDisp && f.diasDisp.length);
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

function puestoDeFiltro(id) {
  var hallado = null;
  (catalogo || []).some(function (cat) {
    return (cat.puestos || []).some(function (puesto) {
      var hojas = typeof hojasDePuesto === "function" ? hojasDePuesto(puesto) : (puesto.especialidades || []);
      var dentro = puesto.id === id || hojas.some(function (hoja) { return hoja.id === id; });
      if (!dentro) return false;
      hallado = { puesto: puesto, hojas: hojas.map(function (hoja) { return hoja.id; }) };
      return true;
    });
  });
  return hallado;
}

function gruposOficioFiltro(f) {
  var pedidos = (f && f.subcategorias) || [];
  var grupos = [];
  var vistos = {};
  pedidos.forEach(function (id) {
    var info = puestoDeFiltro(id);
    var clave = info ? info.puesto.id : id;
    if (vistos[clave]) return;
    vistos[clave] = true;
    var hojas = info ? info.hojas : [id];
    var elegidas = hojas.filter(function (hojaId) { return pedidos.indexOf(hojaId) !== -1; });
    if (!elegidas.length) elegidas = [id];
    var entero = !!(info && hojas.length > 1 && elegidas.length === hojas.length);
    grupos.push({ ids: elegidas, entero: entero });
  });
  return grupos;
}

function candidatoCubreGrupo(subs, grupo) {
  return (grupo.ids || []).some(function (id) { return subs.indexOf(id) !== -1; });
}

function coberturaGrupo(subs, grupo) {
  if (grupo.entero) return candidatoCubreGrupo(subs, grupo) ? 1 : 0;
  var aciertos = (grupo.ids || []).filter(function (id) { return subs.indexOf(id) !== -1; }).length;
  return grupo.ids.length ? aciertos / grupo.ids.length : 0;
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
  var grupos = gruposOficioFiltro(f);
  if (grupos.length || completas.length) {
    total += 4;
    var cubiertos = grupos.filter(function (grupo) { return candidatoCubreGrupo(subs, grupo); }).length;
    var aciertosFam = completas.filter(function (id) { return cats.indexOf(id) !== -1; }).length;
    if (grupos.length && cubiertos < grupos.length) coincide = false;
    else if (!grupos.length && !aciertosFam) coincide = false;
    else {
      var suma = 0;
      grupos.forEach(function (grupo) { suma += coberturaGrupo(subs, grupo); });
      suma += aciertosFam;
      logrado += 4 * (suma / (grupos.length + completas.length));
    }
  }
  if (f.provincia || f.municipio) {
    total += 3;
    var provOk = f.provincia && normalizarTexto(c.prov) === normalizarTexto(f.provincia);
    var munOk = f.municipio && normalizarTexto(c.city) === normalizarTexto(f.municipio);
    if (f.municipio && munOk && (!f.provincia || provOk)) logrado += 3;
    else if (f.provincia && provOk) logrado += 1.5;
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
  if (f.experiencia && (f.subcategorias.length || completas.length)) {
    total += 2;
    var expMap = c.experiencia || {};
    var gruposExp = gruposOficioFiltro(f);
    var cubreExp = gruposExp.filter(function (grupo) {
      return (grupo.ids || []).some(function (id) {
        return subs.indexOf(id) !== -1 && experienciaCubre(expMap[id], f.experiencia);
      });
    }).length;
    var familiaOk = completas.some(function (id) { return cats.indexOf(id) !== -1; });
    if (gruposExp.length && cubreExp < gruposExp.length) coincide = false;
    else if (!gruposExp.length && !familiaOk) coincide = false;
    else logrado += 2 * ((cubreExp + (familiaOk ? 1 : 0)) / (gruposExp.length + (completas.length ? 1 : 0) || 1));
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
  if (f.idiomas && f.idiomas.length) {
    total += 1;
    var idiomasCand = c.idiomas || [];
    var idiomasOk = f.idiomas.filter(function (id) { return idiomasCand.indexOf(id) !== -1; }).length;
    if (!idiomasOk && idiomasCand.length) coincide = false;
    else if (idiomasOk) logrado += idiomasOk / f.idiomas.length;
  }
  var disp = typeof normalizarDisponibilidad === "function"
    ? normalizarDisponibilidad(c.disponibilidadEstructurada, c.availability)
    : { dias: {}, incorporacion_inmediata: false };
  function diaActivo(id) {
    var dia = disp.dias && disp.dias[id];
    if (!dia) return false;
    if (typeof diaTieneAlgo === "function") return diaTieneAlgo(dia);
    return !!(dia.franjas && dia.franjas.length);
  }
  function diaCubreFranja(id, franja) {
    var dia = disp.dias && disp.dias[id];
    if (!dia) return false;
    if (dia.todo_el_dia || (dia.franjas && dia.franjas.indexOf("todo_el_dia") !== -1)) return true;
    return !!(dia.franjas && dia.franjas.indexOf(franja) !== -1);
  }
  function minutosHora(txt) {
    if (!txt || String(txt).length < 4) return null;
    var p = String(txt).split(":");
    return parseInt(p[0], 10) * 60 + parseInt(p[1], 10);
  }
  function tramo(inicio, fin) {
    var a = minutosHora(inicio);
    var b = minutosHora(fin);
    if (a == null || b == null) return null;
    if (b <= a) b += 24 * 60;
    return [a, b];
  }
  function contiene(fuera, dentro) {
    if (!fuera || !dentro) return false;
    if (dentro[0] >= fuera[0] && dentro[1] <= fuera[1]) return true;
    return dentro[0] + 24 * 60 >= fuera[0] && dentro[1] + 24 * 60 <= fuera[1];
  }
  function ventanasDia(dia) {
    if (!dia) return [];
    if (dia.todo_el_dia || (dia.franjas && dia.franjas.indexOf("todo_el_dia") !== -1)) return [[0, 24 * 60]];
    var out = [];
    if (dia.horario_exacto && dia.inicio && dia.fin) {
      var uno = tramo(dia.inicio, dia.fin);
      if (uno) out.push(uno);
      if (dia.jornada_partida && dia.inicio2 && dia.fin2) {
        var dos = tramo(dia.inicio2, dia.fin2);
        if (dos) out.push(dos);
      }
    }
    if (dia.franjas && dia.franjas.indexOf("manana") !== -1) out.push([6 * 60, 15 * 60]);
    if (dia.franjas && dia.franjas.indexOf("tarde") !== -1) out.push([14 * 60, 22 * 60]);
    if (dia.franjas && dia.franjas.indexOf("noche") !== -1) out.push([22 * 60, 30 * 60]);
    return out;
  }
  function cubreTramos(ventanas, pedidos) {
    return pedidos.every(function (pedido) {
      return ventanas.some(function (ventana) { return contiene(ventana, pedido); });
    });
  }
  function diaCubreHorario(id, pedido) {
    var dia = disp.dias && disp.dias[id];
    var pedidos = [];
    var uno = tramo(pedido.inicio, pedido.fin);
    if (uno) pedidos.push(uno);
    if (pedido.jornada_partida) {
      var dos = tramo(pedido.inicio2, pedido.fin2);
      if (dos) pedidos.push(dos);
    }
    if (!pedidos.length) return diaActivo(id);
    return cubreTramos(ventanasDia(dia), pedidos);
  }
  var diasCandidato = (typeof ET_DIAS_SEMANA !== "undefined" ? ET_DIAS_SEMANA : []).map(function (d) { return d.id; }).filter(diaActivo);
  if (f.diasDisp && f.diasDisp.length) {
    total += 2;
    var diasOk = 0;
    f.diasDisp.forEach(function (diaId) {
      var pedidas = (f.franjasPorDia && f.franjasPorDia[diaId]) || [];
      var pedido = f.horarioPorDia && f.horarioPorDia[diaId];
      if (!pedidas.length && !pedido) {
        if (diaActivo(diaId)) diasOk += 1;
        return;
      }
      var cubre = !pedidas.length || pedidas.every(function (franja) {
        if (franja === "todo_el_dia") return diaCubreFranja(diaId, "todo_el_dia") || diaActivo(diaId) && (disp.dias[diaId].todo_el_dia);
        return diaCubreFranja(diaId, franja);
      });
      if (cubre && pedido) cubre = diaCubreHorario(diaId, pedido);
      if (cubre) diasOk += 1;
    });
    if (!diasOk && diasCandidato.length) coincide = false;
    else if (diasOk) logrado += 2 * (diasOk / f.diasDisp.length);
  }
  var porcentaje = total ? Math.round((logrado / total) * 100) : 100;
  return { coincide: coincide, porcentaje: porcentaje };
}

async function buscarTalento(shouldZoom, registrar) {
  if (typeof esAdminPuro === "function" && esAdminPuro()) {
    var publica = document.getElementById("publicView");
    var enPublica = publica && publica.style.display !== "none";
    if ((registrar || enPublica) && typeof mostrarAvisoAdminSinBusqueda === "function") {
      mostrarAvisoAdminSinBusqueda();
    }
    return;
  }
  if (typeof currentProfile !== "undefined" && currentProfile && currentProfile.rol === "candidato") {
    return;
  }
  if (typeof cargarResumenValoraciones === "function") await cargarResumenValoraciones();
  var f = leerFiltrosBusqueda();
  var base = candidatosPublicos || [];
  var activos = filtrosActivos(f);
  var lista = base.map(function (c) {
    var score = puntuarCandidato(c, f);
    return Object.assign({}, c, { matchPercentage: score.porcentaje, coincide: activos ? score.coincide : true });
  }).filter(function (c) { return c.coincide; });
  if (!activos) lista.forEach(function (c) { c.matchPercentage = 100; });
  ordenarResultados(lista);
  if (typeof lastSearchResults !== "undefined") lastSearchResults = lista;
  pintarResultados(lista, activos);
  pintarMapaBusqueda(activos ? lista : base, activos, shouldZoom);
  if (registrar && typeof registrarBusquedaSiToca === "function") registrarBusquedaSiToca(f, lista);
}

var ultimaBusquedaLog = "";

function registrarBusquedaSiToca(f, lista) {
  if (typeof esAdminPuro === "function" && esAdminPuro()) return;
  if (typeof supabaseClient === "undefined" || !supabaseClient) return;
  var resultados = lista || [];
  var reales = resultados.filter(function (c) { return !c.esDemo; }).length;
  var categoria = (f.categorias && f.categorias[0]) || "";
  var subcategoria = (f.subcategorias && f.subcategorias[0]) || "";
  var clave = [categoria, subcategoria, f.provincia || "", f.municipio || "", resultados.length, reales].join("|");
  if (clave === ultimaBusquedaLog) return;
  ultimaBusquedaLog = clave;
  supabaseClient.rpc("registrar_busqueda_log", {
    p_categoria: categoria || null,
    p_subcategoria: subcategoria || null,
    p_provincia: f.provincia || null,
    p_ciudad: f.municipio || null,
    p_total_resultados: resultados.length,
    p_total_reales: reales
  }).then(function () { /* no frenar el buscador */ }, function () { /* ignore */ });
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

function ordenarResultados(lista) {
  var sel = document.getElementById("ordenResultados");
  var orden = sel ? sel.value : "coincidencia";
  lista.sort(function (a, b) {
    if (orden === "tarifa_asc") return Number(a.price) - Number(b.price) || b.matchPercentage - a.matchPercentage;
    if (orden === "tarifa_desc") return Number(b.price) - Number(a.price) || b.matchPercentage - a.matchPercentage;
    if (orden === "verificados") return Number(!!b.verificado) - Number(!!a.verificado) || b.matchPercentage - a.matchPercentage;
    if (orden === "valorados") {
      var av = resumenValoraciones[a.id] ? Number(resumenValoraciones[a.id].media) : -1;
      var bv = resumenValoraciones[b.id] ? Number(resumenValoraciones[b.id].media) : -1;
      return bv - av || b.matchPercentage - a.matchPercentage;
    }
    return b.matchPercentage - a.matchPercentage || Number(a.price) - Number(b.price);
  });
}

function pintarResultados(lista, activos) {
  var cont = document.getElementById("resultadosLista");
  var cuenta = document.getElementById("resultadosCuenta");
  if (cuenta) {
    cuenta.textContent = lista.length === 1
      ? "1 profesional" + (activos ? " encaja con tu búsqueda." : " disponible.")
      : (lista.length
        ? (lista.length + " profesionales" + (activos ? " encajan con tu búsqueda." : " disponibles."))
        : "0 profesionales");
  }
  if (!cont) return;
  cont.textContent = "";
  if (!lista.length) {
    var vacio = document.createElement("div");
    vacio.className = "resultados-vacio";
    var titulo = document.createElement("strong");
    var detalle = document.createElement("p");
    detalle.style.margin = "0";
    if (!candidatosPublicos.length) {
      titulo.textContent = "Todavía no hay candidatos publicados";
      detalle.textContent = "Cuando alguien termine el alta y deje el perfil visible, aparecerá aquí.";
    } else if (activos) {
      titulo.textContent = "Ningún profesional encaja con esos filtros";
      detalle.textContent = "Prueba otra ciudad, sube la tarifa máxima o quita la disponibilidad o el carné.";
    } else {
      titulo.textContent = "No hay resultados que mostrar";
      detalle.textContent = "Pulsa Buscar candidatos para ver los perfiles visibles.";
    }
    vacio.appendChild(titulo);
    vacio.appendChild(detalle);
    cont.appendChild(vacio);
    return;
  }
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
    if (c.verificado && typeof crearBadgeVerificado === "function") filaTitulo.appendChild(crearBadgeVerificado());
    cuerpo.appendChild(filaTitulo);
    if (c.esDemo) foto.appendChild(crearBadgeDemo(true));
    var oficios = document.createElement("div");
    oficios.className = "result-tags";
    oficiosVisiblesResultado(c).forEach(function (id) {
      var tag = document.createElement("span");
      tag.textContent = typeof nombreSubcategoria === "function" ? nombreSubcategoria(id) : id;
      oficios.appendChild(tag);
    });
    cuerpo.appendChild(oficios);
    var meta = document.createElement("p");
    var expId = "";
    var expMap = c.experiencia || {};
    (c.subcategories || []).some(function (id) { if (expMap[id]) { expId = expMap[id]; return true; } return false; });
    var dispTxt = typeof textoDisponibilidad === "function" ? textoDisponibilidad(c.disponibilidadEstructurada, c.availability) : "";
    meta.textContent = (c.city || "") + (c.prov ? " · " + c.prov : "") + " · " + (tarifaVisible(c, leerFiltrosBusqueda()) || "—") + " €/h"
      + (expId ? " · " + nombreExperiencia(expId) : "")
      + (dispTxt ? " · " + dispTxt : "");
    cuerpo.appendChild(meta);
    var match = document.createElement("div");
    match.className = "result-match";
    match.textContent = c.matchPercentage + "% de coincidencia";
    cuerpo.appendChild(match);
    if (typeof pintarResumenEnTarjeta === "function") pintarResumenEnTarjeta(cuerpo, c);
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-unlock-single";
    btn.textContent = "Desbloquear contacto";
    btn.onclick = function () {
      if (typeof esAdminPuro === "function" && esAdminPuro()) {
        if (typeof mostrarAvisoAdminSinBusqueda === "function") mostrarAvisoAdminSinBusqueda();
        return;
      }
      if (typeof desbloquearContacto === "function") desbloquearContacto(c.id);
      else if (typeof openCompanyAccessModal === "function") openCompanyAccessModal();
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

function oficiosVisiblesResultado(c) {
  var pedidos = [];
  try { pedidos = (leerFiltrosBusqueda().subcategorias || []).slice(); } catch (e) { pedidos = []; }
  var propios = (c.subcategories || []).slice();
  var orden = [];
  pedidos.forEach(function (id) {
    if (propios.indexOf(id) !== -1 && orden.indexOf(id) === -1) orden.push(id);
  });
  propios.forEach(function (id) {
    if (orden.indexOf(id) === -1) orden.push(id);
  });
  return orden.slice(0, 4);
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
  }
  var interes = document.getElementById("filtroInteres");
  if (interes && !interes.dataset.listo) {
    interes.dataset.listo = "1";
    var tituloInt = document.createElement("p");
    tituloInt.className = "sel-tags-label";
    tituloInt.textContent = "Información de interés";
    interes.appendChild(tituloInt);
    var carnet = document.createElement("label");
    carnet.className = "req-check";
    carnet.innerHTML = '<input type="checkbox" id="filtroCarnet"> Dispone de carnet de coche';
    var coche = document.createElement("label");
    coche.className = "req-check";
    coche.innerHTML = '<input type="checkbox" id="filtroCoche"> Dispone de coche propio';
    interes.appendChild(carnet);
    interes.appendChild(coche);
    if (typeof ET_IDIOMAS !== "undefined") {
      var titIdioma = document.createElement("p");
      titIdioma.className = "sel-tags-label";
      titIdioma.textContent = "Idiomas";
      interes.appendChild(titIdioma);
      ET_IDIOMAS.forEach(function (op) {
        if (op.id === "otro") return;
        var label = document.createElement("label");
        label.className = "req-check";
        var box = document.createElement("input");
        box.type = "checkbox";
        box.className = "filtro-idioma";
        box.value = op.id;
        label.appendChild(box);
        label.appendChild(document.createTextNode(" " + op.nombre));
        interes.appendChild(label);
      });
    }
  }
  var dispBox = document.getElementById("filtroDisponibilidad");
  if (dispBox && !dispBox.dataset.listo && typeof htmlDisponibilidad === "function") {
    dispBox.dataset.listo = "1";
    dispBox.className = "";
    var detalle = document.createElement("details");
    detalle.className = "disp-desplegable";
    var resumen = document.createElement("summary");
    resumen.textContent = "Disponibilidad";
    detalle.appendChild(resumen);
    var hueco = document.createElement("div");
    hueco.innerHTML = htmlDisponibilidad("filtro");
    detalle.appendChild(hueco);
    dispBox.appendChild(detalle);
    if (typeof enlazarDisponibilidad === "function") enlazarDisponibilidad("filtro");
  }
}

function aplicarFiltrosDesdeUrl() {
  var params = new URLSearchParams(window.location.search);
  var oficio = params.get("oficio");
  var categoria = params.get("categoria");
  var ciudad = params.get("ciudad");
  var provincia = params.get("provincia");
  if (!oficio && !categoria && !ciudad && !provincia && params.get("alta") !== "empresa") return;
  if (typeof esAdminPuro === "function" && esAdminPuro()) {
    if (typeof mostrarAvisoAdminSinBusqueda === "function") mostrarAvisoAdminSinBusqueda();
    return;
  }
  if (typeof currentProfile !== "undefined" && currentProfile && currentProfile.rol === "candidato") return;
  if (categoria) {
    filtrosElegidos.categorias = [categoria];
    filtrosElegidos.abiertas = [categoria];
  }
  if (oficio) {
    var puestoUrl = typeof puestoPorId === "function" ? puestoPorId(oficio) : null;
    if (puestoUrl && (puestoUrl.puesto.especialidades || []).length) {
      filtrosElegidos.subcategorias = puestoUrl.puesto.especialidades.map(function (esp) { return esp.id; });
      filtrosElegidos.puestosAbiertos = [puestoUrl.puesto.id];
    } else {
      filtrosElegidos.subcategorias = [oficio];
      var fichaUrl = typeof fichaOficio === "function" ? fichaOficio(oficio) : null;
      if (fichaUrl && fichaUrl.puesto) filtrosElegidos.puestosAbiertos = [fichaUrl.puesto.id];
    }
    var cat = typeof categoriaDeSubcategoria === "function" ? categoriaDeSubcategoria(filtrosElegidos.subcategorias[0] || oficio) : null;
    if (cat) {
      if (filtrosElegidos.categorias.indexOf(cat.id) === -1) filtrosElegidos.categorias.push(cat.id);
      if (filtrosElegidos.abiertas.indexOf(cat.id) === -1) filtrosElegidos.abiertas.push(cat.id);
    }
  }
  if (provincia) {
    var prov = document.getElementById("provincia");
    if (prov) prov.value = provincia;
  }
  if (ciudad) {
    var pob = document.getElementById("poblacion");
    if (pob) pob.value = ciudad;
  }
  pintarBuscadorVisual();
  if (typeof buscarTalento === "function") buscarTalento(true, true);
  var destino = document.getElementById("companySearchSection");
  if (destino && (oficio || categoria || ciudad)) destino.scrollIntoView({ behavior: "smooth", block: "start" });
  if (params.get("alta") === "empresa" && typeof openCompanyAccessModal === "function") {
    openCompanyAccessModal();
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
  var orden = document.getElementById("ordenResultados");
  if (orden) orden.onchange = function () { buscarTalento(false); };
  var listaEl0 = document.getElementById("resultadosLista");
  var mapa0 = document.getElementById("map");
  if (listaEl0) listaEl0.hidden = modoResultados !== "lista";
  if (mapa0) mapa0.style.display = modoResultados === "mapa" ? "block" : "none";
  if (modoResultados === "mapa" && typeof map !== "undefined") setTimeout(function () { map.invalidateSize(); }, 80);
}

async function guardarBusquedaActual() {
  if (typeof esAdminPuro === "function" && esAdminPuro()) {
    if (typeof mostrarAvisoAdminSinBusqueda === "function") mostrarAvisoAdminSinBusqueda();
    return;
  }
  var empresaOk = typeof esEmpresaCompradora === "function"
    ? esEmpresaCompradora()
    : (typeof currentProfile !== "undefined" && currentProfile && currentProfile.rol === "empresa" && !currentProfile.es_admin);
  if (!empresaOk || !supabaseClient) {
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
      fechaInicio: f.fechaInicio,
      fechaFin: f.fechaFin,
      precioMax: f.precioMax,
      experiencia: f.experiencia,
      requisitos: f.requisitos,
      radios: f.radios,
      carnet: f.carnet,
      coche: f.coche,
      idiomas: f.idiomas,
      diasDisp: f.diasDisp,
      franjasPorDia: f.franjasPorDia,
      horarioPorDia: f.horarioPorDia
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
  filtrosElegidos.puestosAbiertos = [];
  normal.subcategorias.forEach(function (id) {
    var ficha = typeof fichaOficio === "function" ? fichaOficio(id) : null;
    if (ficha && ficha.puesto && (ficha.puesto.especialidades || []).length && filtrosElegidos.puestosAbiertos.indexOf(ficha.puesto.id) === -1) {
      filtrosElegidos.puestosAbiertos.push(ficha.puesto.id);
    }
  });
  function set(id, valor) {
    var el = document.getElementById(id);
    if (el) el.value = valor || "";
  }
  set("provincia", f.provincia);
  set("poblacion", f.municipio);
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
  document.querySelectorAll(".filtro-idioma").forEach(function (el) {
    el.checked = (f.idiomas || []).indexOf(el.value) !== -1;
  });
  document.querySelectorAll("#filtroDisp .disp-dia").forEach(function (card) {
    var pedidas = (f.franjasPorDia && f.franjasPorDia[card.dataset.dia]) || [];
    if (!pedidas.length && (f.diasDisp || []).indexOf(card.dataset.dia) !== -1) pedidas = f.franjas || [];
    card.querySelectorAll("[data-franja]").forEach(function (el) {
      el.checked = pedidas.indexOf(el.dataset.franja) !== -1;
    });
    var horario = f.horarioPorDia && f.horarioPorDia[card.dataset.dia];
    var exacto = card.querySelector("[data-exacto]");
    if (exacto) exacto.checked = !!(horario && horario.inicio && horario.fin);
    ["inicio", "fin", "inicio2", "fin2"].forEach(function (k) {
      var campo = card.querySelector('[data-hora="' + k + '"]');
      if (typeof ponerSelectorHora === "function") ponerSelectorHora(campo, horario && horario[k] ? horario[k] : "");
      else if (campo) campo.value = horario && horario[k] ? horario[k] : "";
    });
    var partida = card.querySelector("[data-partida]");
    if (partida) partida.checked = !!(horario && horario.jornada_partida);
    if (typeof sincronizarTarjetaDia === "function") sincronizarTarjetaDia(card);
  });
  requisitosMarcados = (f.requisitos || []).filter(function (id) { return id !== "carne_c"; });
  podarRequisitosActivos();
  pintarBuscadorVisual();
  if (typeof closeCompanyDashboard === "function") closeCompanyDashboard();
  if (typeof scrollToCompanySection === "function") scrollToCompanySection();
  buscarTalento(true, true);
}

function urlFotoPublica(ruta) {
  if (!ruta) return "";
  if (String(ruta).indexOf("http") === 0) return ruta;
  if (typeof SUPABASE_URL === "undefined") return "";
  return SUPABASE_URL + "/storage/v1/object/public/candidatos-publicos/" + String(ruta).replace(/^\/+/, "");
}
