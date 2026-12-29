// Acceso con Supabase Auth (correo + contraseña).
// SUPABASE_KEY es la clave PUBLICABLE. Nunca pongas aquí la clave secret / service_role.
// El catálogo oficial está en categorias, puestos y subcategorias.
// Si la base todavía no tiene el nivel puesto, se usa CATALOGO_RESPALDO.

var SUPABASE_URL = "https://aqkulibjdabcvsdtbwsi.supabase.co";
var SUPABASE_KEY = "sb_publishable_Duk97cF1rT_bes6d0nG81Q_mYb4Uoiz";

var supabaseClient = (typeof supabase !== "undefined")
  ? supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "implicit"
      }
    })
  : null;

var currentProfile = null;
var activeCompany = null;
var activeWorkerCandidate = null;
var suspenderRestauracion = false;
var recuperacionEnCurso = false;
var altaRecienConfirmada = false;
var candidatosRealesActivos = false;
var uploadedPhotoFile = null;
var uploadedCvFile = null;
var uploadedPhotoDataUrl = null;
var uploadedCvFileName = null;
var editPhotoDataUrl = null;
var editPhotoFile = null;
var editGalleryItems = [];
var catalogo = [];

var catalogo = (typeof normalizarCatalogo === "function")
  ? normalizarCatalogo(typeof CATALOGO_RESPALDO !== "undefined" ? CATALOGO_RESPALDO : [])
  : (typeof CATALOGO_RESPALDO !== "undefined" ? CATALOGO_RESPALDO : []);
var requisitosCatalogo = (typeof REQUISITOS_RESPALDO !== "undefined") ? REQUISITOS_RESPALDO.slice() : [];
var candidatosPublicos = [];

function escaparHtml(valor) {
  return String(valor == null ? "" : valor).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

function urlImagenSegura(url) {
  if (!url || typeof url !== "string") return "";
  if (url.indexOf("data:image/") === 0) return url;
  try {
    var u = new URL(url, window.location.href);
    if (u.protocol === "https:") return u.href;
  } catch (e) { /* URL no válida */ }
  return "";
}

function urlRetornoAuth() {
  if (!window.location.origin || window.location.origin === "null") return "https://yomeapunto.es/";
  return window.location.origin + "/";
}

function mostrarMensajeAuth(id, texto, tipo) {
  var el = document.getElementById(id);
  if (!el) {
    if (texto) alert(texto);
    return;
  }
  if (!texto) {
    el.style.display = "none";
    el.textContent = "";
    return;
  }
  el.className = "auth-msg " + (tipo === "info" ? "info" : "error");
  el.style.display = "block";
  el.textContent = texto;
}

function mensajeErrorAuth(error) {
  var msg = ((error && (error.message || error.error_description)) || "").toLowerCase();
  if (!msg) return "No se ha podido completar la operación. Inténtalo de nuevo.";
  if (msg.indexOf("invalid login") !== -1 || msg.indexOf("invalid credentials") !== -1) return "Correo o contraseña incorrectos.";
  if (msg.indexOf("email not confirmed") !== -1) return "Primero confirma el correo que te hemos enviado.";
  if (msg.indexOf("already registered") !== -1 || msg.indexOf("already been registered") !== -1 || msg.indexOf("user already") !== -1) {
    return "Ya hay una cuenta con ese correo. Entra o restablece la contraseña.";
  }
  if (msg.indexOf("password") !== -1 && (msg.indexOf("at least") !== -1 || msg.indexOf("short") !== -1 || msg.indexOf("weak") !== -1 || msg.indexOf("6") !== -1)) {
    return "La contraseña es demasiado corta. Usa al menos 8 caracteres.";
  }
  if (msg.indexOf("rate limit") !== -1 || msg.indexOf("too many") !== -1 || msg.indexOf("email rate") !== -1) {
    return "Se han enviado demasiados correos. Espera un poco y vuelve a probar.";
  }
  if (msg.indexOf("signup") !== -1 && msg.indexOf("disabled") !== -1) return "El registro por correo está desactivado.";
  if (msg.indexOf("fetch") !== -1 || msg.indexOf("network") !== -1 || msg.indexOf("failed to fetch") !== -1) {
    return "No hay conexión con el servidor de acceso. Recarga la página.";
  }
  return "No se ha podido completar la operación. Revisa los datos e inténtalo de nuevo.";
}

function mensajeErrorDatos(error) {
  var msg = ((error && error.message) || "").toLowerCase();
  if (msg.indexOf("relation") !== -1 || msg.indexOf("schema cache") !== -1 || msg.indexOf("does not exist") !== -1 || msg.indexOf("could not find") !== -1) {
    return "Todavía no se puede guardar porque falta preparar la base de datos. Si estás configurando la web, aplica la guía de Supabase y recarga.";
  }
  if (msg.indexOf("no hay ficha") !== -1) return "No hemos encontrado tu ficha de candidato.";
  return "No se han podido guardar los datos. Inténtalo de nuevo en unos minutos.";
}

function exigirCliente() {
  if (!supabaseClient) {
    alert("No se ha podido cargar el acceso seguro. Recarga la página.");
    return false;
  }
  return true;
}

function iconoCategoria(id) {
  for (var i = 0; i < (catalogo || []).length; i++) {
    if (catalogo[i].id === id && catalogo[i].icono) return catalogo[i].icono;
  }
  return "•";
}

function nombreCategoria(id) {
  if (!id) return "";
  for (var i = 0; i < catalogo.length; i++) {
    if (catalogo[i].id === id) return catalogo[i].nombre;
  }
  return id;
}

function nombreSubcategoria(id) {
  if (!id) return "";
  if (typeof nombreVisibleOficio === "function") {
    var visible = nombreVisibleOficio(id);
    if (visible && visible !== id) return visible;
  }
  for (var i = 0; i < catalogo.length; i++) {
    var subs = catalogo[i].subcategorias || [];
    for (var j = 0; j < subs.length; j++) {
      if (subs[j].id === id) return subs[j].nombre;
    }
  }
  return id;
}

function idsMarcados(clase) {
  return Array.prototype.map.call(
    document.querySelectorAll("." + clase + ":checked"),
    function (el) { return el.value; }
  );
}

function subcategoriasDe(idsPadre) {
  var set = {};
  (idsPadre || []).forEach(function (id) { set[id] = true; });
  var lista = [];
  catalogo.forEach(function (cat) {
    if (!set[cat.id]) return;
    (cat.subcategorias || []).forEach(function (sub) { lista.push(sub); });
  });
  return lista;
}

function tarjetaCheck(value, texto, clase, marcado, onChange) {
  var label = document.createElement("label");
  label.className = "category-check-card";
  var input = document.createElement("input");
  input.type = "checkbox";
  input.className = clase;
  input.value = value;
  input.checked = !!marcado;
  if (onChange) input.addEventListener("change", onChange);
  label.appendChild(input);
  label.appendChild(document.createTextNode(" " + texto));
  return label;
}

function pintarBloqueCategorias(catGridId, subGridId, hintId, claseCat, claseSub, preset) {
  var catGrid = document.getElementById(catGridId);
  var subGrid = document.getElementById(subGridId);
  var hint = document.getElementById(hintId);
  if (!catGrid || !subGrid) return;

  var catsMarcadas = preset ? preset.cats.slice() : idsMarcados(claseCat);
  var subsMarcadas = {};
  (preset ? preset.subs : idsMarcados(claseSub)).forEach(function (id) { subsMarcadas[id] = true; });
  var catSet = {};
  catsMarcadas.forEach(function (id) { catSet[id] = true; });

  catGrid.textContent = "";
  if (!catalogo.length) {
    var vacio = document.createElement("p");
    vacio.style.cssText = "margin:0;font-size:13px;color:#64748b;";
    vacio.textContent = "No hay categorías disponibles.";
    catGrid.appendChild(vacio);
  }
  catalogo.forEach(function (cat) {
    catGrid.appendChild(tarjetaCheck(
      cat.id,
      iconoCategoria(cat.id) + " " + cat.nombre,
      claseCat,
      !!catSet[cat.id],
      function () {
        pintarBloqueCategorias(catGridId, subGridId, hintId, claseCat, claseSub);
      }
    ));
  });

  var padres = idsMarcados(claseCat);
  if (preset) padres = catsMarcadas;
  var subs = subcategoriasDe(padres);
  subGrid.textContent = "";
  subs.forEach(function (sub) {
    subGrid.appendChild(tarjetaCheck(sub.id, sub.nombre, claseSub, !!subsMarcadas[sub.id]));
  });
  if (hint) {
    if (!padres.length) hint.textContent = "Elige primero una categoría principal.";
    else if (!subs.length) hint.textContent = "Esta categoría todavía no tiene subcategorías.";
    else hint.textContent = "Puedes marcar varias subcategorías.";
  }
}

function pintarFormulariosCategoria() {
  if (document.getElementById("regCatGrid")) {
    pintarBloqueCategorias("regCatGrid", "regSubcatGrid", "regSubcatHint", "reg-cat-check", "reg-sub-check");
  }
  if (document.getElementById("editCatGrid")) {
    pintarBloqueCategorias("editCatGrid", "editSubcatGrid", "editSubcatHint", "edit-cat-check", "edit-sub-check");
  }
  if (typeof pintarAsistenteAlta === "function" && document.getElementById("asistenteAlta")) pintarAsistenteAlta();
  if (typeof pintarEditorOficios === "function" && document.getElementById("asistenteEdicion")) pintarEditorOficios();
  if (typeof pintarBuscadorVisual === "function") pintarBuscadorVisual();
}

function marcarCategoriasEdicion(cand) {
  pintarBloqueCategorias("editCatGrid", "editSubcatGrid", "editSubcatHint", "edit-cat-check", "edit-sub-check", {
    cats: (cand && cand.categories) || [],
    subs: (cand && cand.subcategories) || []
  });
}

function usarCatalogoRespaldo() {
  catalogo = (typeof normalizarCatalogo === "function")
    ? normalizarCatalogo(typeof CATALOGO_RESPALDO !== "undefined" ? CATALOGO_RESPALDO : [])
    : (typeof CATALOGO_RESPALDO !== "undefined" ? CATALOGO_RESPALDO : []);
}

function catalogoDesdeTablas(cats, puestos, subs, porSub) {
  var porPuesto = {};
  (subs || []).forEach(function (s) {
    if (!s.puesto_id || s.id === "friegaplatos" || s.id === "camarera_pisos") return;
    if (!porPuesto[s.puesto_id]) porPuesto[s.puesto_id] = [];
    porPuesto[s.puesto_id].push(s);
  });
  var lista = (cats || []).map(function (cat) {
    var puestosCat = (puestos || []).filter(function (p) { return p.categoria_id === cat.id; }).map(function (p) {
      var hojas = porPuesto[p.id] || [];
      var especialidades = hojas.filter(function (s) { return s.id !== p.id; }).map(function (s) {
        return { id: s.id, nombre: s.nombre, alias: s.alias || "", requisitos: porSub[s.id] || [] };
      });
      var hojaPropia = hojas.filter(function (s) { return s.id === p.id; })[0];
      return {
        id: p.id,
        nombre: p.nombre,
        icono: p.icono || "",
        alias: p.alias || "",
        especialidades: especialidades,
        requisitos: hojaPropia ? (porSub[hojaPropia.id] || []) : []
      };
    });
    return { id: cat.id, nombre: cat.nombre, icono: cat.icono || "", puestos: puestosCat };
  });
  return typeof normalizarCatalogo === "function" ? normalizarCatalogo(lista) : lista;
}

async function cargarCatalogo() {
  if (!supabaseClient) return;
  var catsRes = await supabaseClient.from("categorias").select("id, nombre, orden, icono").eq("activa", true).order("orden");
  if (catsRes.error) {
    console.warn("Catálogo no disponible:", catsRes.error.message);
    return;
  }
  var puestosRes = await supabaseClient.from("puestos").select("id, categoria_id, nombre, icono, alias, orden").eq("activa", true).order("orden");
  var subsRes = await supabaseClient.from("subcategorias").select("id, categoria_id, puesto_id, nombre, orden, alias").eq("activa", true).order("orden");
  var nivelNuevo = !puestosRes.error && (puestosRes.data || []).length > 0 && !subsRes.error
    && (subsRes.data || []).some(function (s) { return !!s.puesto_id; });
  if (!nivelNuevo) {
    usarCatalogoRespaldo();
    pintarFormulariosCategoria();
    if (typeof pintarBuscadorVisual === "function") pintarBuscadorVisual();
    if (typeof pintarAsistenteAlta === "function") pintarAsistenteAlta();
    return;
  }
  var reqs = await supabaseClient.from("requisitos").select("id, nombre");
  var vinculos = await supabaseClient.from("subcategoria_requisitos").select("subcategoria_id, requisito_id");
  if (!reqs.error && reqs.data) requisitosCatalogo = reqs.data;
  var porSub = {};
  if (!vinculos.error && vinculos.data) {
    vinculos.data.forEach(function (v) {
      if (!porSub[v.subcategoria_id]) porSub[v.subcategoria_id] = [];
      porSub[v.subcategoria_id].push(v.requisito_id);
    });
  }
  catalogo = catalogoDesdeTablas(catsRes.data || [], puestosRes.data || [], subsRes.data || [], porSub);
  if (typeof catalogoTieneNivelPuesto === "function" && !catalogoTieneNivelPuesto(catalogo)) usarCatalogoRespaldo();
  pintarFormulariosCategoria();
  if (typeof pintarBuscadorVisual === "function") pintarBuscadorVisual();
  if (typeof pintarAsistenteAlta === "function") pintarAsistenteAlta();
}

function coordsDeMunicipio(city) {
  var key = String(city || "").trim().toLowerCase();
  if (typeof cityCoordinatesMap !== "undefined" && cityCoordinatesMap[key]) return cityCoordinatesMap[key];
  var hash = 0;
  for (var i = 0; i < key.length; i++) hash = (hash * 33 + key.charCodeAt(i)) >>> 0;
  var lat = 36.2 + (hash % 5000) / 5000 * 7.5;
  var lng = -9.2 + ((hash >>> 10) % 5000) / 5000 * 12;
  return [Math.round(lat * 1000) / 1000, Math.round(lng * 1000) / 1000];
}

function extensionSegura(file) {
  var nombre = String((file && file.name) || "").toLowerCase();
  var cruda = nombre.indexOf(".") !== -1 ? nombre.split(".").pop() : "";
  return cruda.replace(/[^a-z0-9]/g, "").slice(0, 8);
}

function mensajeArchivo(file, tipo) {
  if (!file) return "";
  if (file.size > 8 * 1024 * 1024) return "El archivo supera 8 MB.";
  var ext = extensionSegura(file);
  if (tipo === "imagen" && ["jpg", "jpeg", "png", "webp", "gif"].indexOf(ext) === -1) {
    return "La foto tiene que ser JPG, PNG o WEBP.";
  }
  if (tipo === "cv" && ext !== "pdf") {
    return "El currículum tiene que ser un PDF.";
  }
  if (tipo === "carne" && ["pdf", "jpg", "jpeg", "png", "webp"].indexOf(ext) === -1) {
    return "El carné tiene que ser PDF, JPG, PNG o WEBP.";
  }
  return "";
}

async function crearMiniaturaPublica(file) {
  try {
    var bitmap = await createImageBitmap(file);
    var pequeno = document.createElement("canvas");
    pequeno.width = 24;
    pequeno.height = 24;
    pequeno.getContext("2d").drawImage(bitmap, 0, 0, 24, 24);
    var salida = document.createElement("canvas");
    salida.width = 72;
    salida.height = 72;
    var ctx = salida.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(pequeno, 0, 0, 72, 72);
    var blob = await new Promise(function (resolve) { salida.toBlob(resolve, "image/jpeg", 0.55); });
    if (!blob) return null;
    return new File([blob], "perfil-publico.jpg", { type: "image/jpeg" });
  } catch (e) {
    return null;
  }
}

async function subirMiniaturaPublica(userId, file) {
  var mini = await crearMiniaturaPublica(file);
  if (!mini || !supabaseClient) return null;
  var ruta = userId + "/perfil.jpg";
  var subida = await supabaseClient.storage.from("candidatos-publicos").upload(ruta, mini, {
    upsert: true,
    contentType: "image/jpeg"
  });
  if (subida.error) {
    console.warn("Miniatura pública no disponible:", subida.error.message);
    return null;
  }
  return ruta;
}

async function subirArchivoCandidato(userId, file, carpeta) {
  var ext = extensionSegura(file) || "bin";
  var ruta = userId + "/" + carpeta + "/" + Date.now() + "-" + Math.floor(Math.random() * 1000) + "." + ext;
  var subida = await supabaseClient.storage.from("candidatos-archivos").upload(ruta, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type || undefined
  });
  if (subida.error) throw subida.error;
  return ruta;
}

async function urlFirmada(ruta) {
  if (!ruta || !supabaseClient) return "";
  if (String(ruta).indexOf("http") === 0 || String(ruta).indexOf("data:") === 0) return urlImagenSegura(ruta);
  var firmada = await supabaseClient.storage.from("candidatos-archivos").createSignedUrl(ruta, 60 * 60);
  if (firmada.error || !firmada.data) return "";
  return firmada.data.signedUrl || "";
}

async function resolverFotosCandidato(cand) {
  cand.photoUrl = await urlFirmada(cand.photoPath);
  var urls = [];
  var rutas = cand.galleryPaths || [];
  for (var i = 0; i < rutas.length; i++) {
    var url = await urlFirmada(rutas[i]);
    urls.push(url || "");
  }
  cand.galleryUrls = urls;
}

function candidatoDesdeFila(fila, email) {
  var categorias = (fila.candidato_categorias || []).map(function (c) { return c.categoria_id; });
  var subcategorias = (fila.candidato_subcategorias || []).map(function (s) { return s.subcategoria_id; });
  if (!categorias.length && fila.categorias) categorias = fila.categorias;
  if (!subcategorias.length && fila.subcategorias) subcategorias = fila.subcategorias;
  var oficios = {};
  (fila.candidato_subcategorias || []).forEach(function (s) {
    if (!s.subcategoria_id) return;
    oficios[s.subcategoria_id] = {
      experiencia: s.experiencia || "menos_1",
      requisitos: [],
      tarifa: s.tarifa_hora != null ? Number(s.tarifa_hora) : (fila.tarifa_hora != null ? Number(fila.tarifa_hora) : null)
    };
  });
  (fila.candidato_requisitos || []).forEach(function (r) {
    if (!oficios[r.subcategoria_id]) oficios[r.subcategoria_id] = { experiencia: "menos_1", requisitos: [] };
    oficios[r.subcategoria_id].requisitos.push(r.requisito_id);
  });
  return {
    id: fila.user_id || fila.id,
    name: fila.nombre || "",
    email: email || "",
    phone: fila.telefono || "",
    category: categorias[0] || "",
    categories: categorias,
    subcategories: subcategorias,
    prov: fila.provincia || "",
    city: fila.municipio || "",
    lat: fila.latitud != null ? Number(fila.latitud) : null,
    lng: fila.longitud != null ? Number(fila.longitud) : null,
    price: fila.tarifa_hora != null ? Number(fila.tarifa_hora) : "",
    photoPath: fila.foto_ruta || "",
    photoUrl: "",
    galleryPaths: fila.galeria_rutas || [],
    galleryUrls: [],
    cvPath: fila.cv_ruta || "",
    cvFileName: fila.cv_nombre || "",
    startDateRange: fila.fecha_inicio || "",
    endDateRange: fila.fecha_fin || "",
    availability: fila.disponibilidad || {},
    customDates: fila.fechas_concretas || {},
    experience: Array.isArray(fila.experiencia) ? fila.experiencia : [],
    oficios: oficios,
    fotoPublica: fila.foto_publica_ruta || "",
    radio: fila.radio_desplazamiento || [],
    carnetConducir: fila.carnet_conducir === true,
    cochePropio: fila.coche_propio === true,
    idiomas: fila.idiomas || [],
    idiomaOtro: fila.idioma_otro || "",
    visible: fila.visible_en_busqueda !== false,
    disponibilidadEstructurada: fila.disponibilidad_estructurada || {},
    rating: null,
    reviews: []
  };
}

function candidatoPublicoDesdeFila(fila) {
  var categorias = fila.categorias || [];
  return {
    id: fila.id,
    name: "",
    email: "",
    phone: "",
    category: categorias[0] || "",
    categories: categorias,
    subcategories: fila.subcategorias || [],
    experiencia: fila.experiencia && !Array.isArray(fila.experiencia) ? fila.experiencia : {},
    requisitos: fila.requisitos || [],
    fotoPublica: fila.foto_publica_ruta || "",
    prov: fila.provincia || "",
    city: fila.municipio || "",
    lat: Number(fila.latitud),
    lng: Number(fila.longitud),
    price: Number(fila.tarifa_hora),
    photoUrl: "",
    galleryUrls: [],
    availability: fila.disponibilidad || {},
    customDates: fila.fechas_concretas || {},
    startDateRange: fila.fecha_inicio || "",
    endDateRange: fila.fecha_fin || "",
    experience: [],
    reviews: [],
    esDemo: fila.es_demo === true,
    tarifas: fila.tarifas && typeof fila.tarifas === "object" && !Array.isArray(fila.tarifas) ? fila.tarifas : {},
    radio: fila.radio_desplazamiento || [],
    carnetConducir: fila.carnet_conducir,
    cochePropio: fila.coche_propio,
    idiomas: fila.idiomas || [],
    idiomaOtro: fila.idioma_otro || "",
    disponibilidadEstructurada: fila.disponibilidad_estructurada || {},
    carnesVerificados: fila.carnes_verificados || [],
    verificado: fila.verificado === true
  };
}

async function cargarPerfilUsuario(session) {
  if (!session || !supabaseClient) return null;
  var user = session.user;
  var perfilRes = await supabaseClient
    .from("perfiles")
    .select("id, rol, es_admin, nombre, telefono, email")
    .eq("id", user.id)
    .maybeSingle();
  if (perfilRes.error) throw perfilRes.error;
  if (!perfilRes.data) {
    currentProfile = null;
    return null;
  }
  currentProfile = {
    id: perfilRes.data.id,
    rol: perfilRes.data.rol,
    es_admin: !!perfilRes.data.es_admin,
    nombre: perfilRes.data.nombre || "",
    telefono: perfilRes.data.telefono || "",
    email: perfilRes.data.email || user.email || ""
  };
  if (typeof actualizarVistaPorRol === "function") actualizarVistaPorRol();
  else if (typeof actualizarVisibilidadPanelAdmin === "function") actualizarVisibilidadPanelAdmin();
  if (perfilRes.data.rol === "candidato") {
    var fichaRes = await supabaseClient
      .from("perfiles_candidato")
      .select("*, candidato_categorias(categoria_id), candidato_subcategorias(subcategoria_id, experiencia, tarifa_hora), candidato_requisitos(subcategoria_id, requisito_id)")
      .eq("user_id", user.id)
      .maybeSingle();
    if (fichaRes.error) {
      fichaRes = await supabaseClient.from("perfiles_candidato").select("*").eq("user_id", user.id).maybeSingle();
      if (fichaRes.error) throw fichaRes.error;
      if (fichaRes.data) {
        var cats = await supabaseClient.from("candidato_categorias").select("categoria_id").eq("user_id", user.id);
        var subs = await supabaseClient.from("candidato_subcategorias").select("subcategoria_id").eq("user_id", user.id);
        fichaRes.data.candidato_categorias = cats.data || [];
        fichaRes.data.candidato_subcategorias = subs.data || [];
      }
    }
    if (fichaRes.data) {
      activeWorkerCandidate = candidatoDesdeFila(fichaRes.data, currentProfile.email);
      await resolverFotosCandidato(activeWorkerCandidate);
    }
    activeCompany = null;
  } else if (perfilRes.data.rol === "empresa") {
    var empresaRes = await supabaseClient.from("perfiles_empresa").select("*").eq("user_id", user.id).maybeSingle();
    if (empresaRes.error) throw empresaRes.error;
    activeCompany = empresaRes.data || null;
  }
  return currentProfile;
}

function esAdminPuro() {
  return !!(currentProfile && currentProfile.es_admin === true);
}

function esEmpresaCompradora() {
  return !!(currentProfile && currentProfile.rol === "empresa" && currentProfile.es_admin !== true);
}

function actualizarVisibilidadPanelAdmin() {
  var visible = esAdminPuro();
  ["btnPanelAdminHero", "btnPanelAdminEmpresa", "btnPanelAdminCandidato"].forEach(function (id) {
    var btn = document.getElementById(id);
    if (!btn) return;
    btn.hidden = !visible;
    btn.style.display = visible ? "" : "none";
  });
}

function actualizarVistaPorRol() {
  actualizarVisibilidadPanelAdmin();
  var admin = esAdminPuro();
  var candidato = !!(currentProfile && currentProfile.rol === "candidato" && !admin);
  document.body.classList.toggle("sesion-admin", admin);
  document.body.classList.toggle("sesion-candidato", candidato);

  var barra = document.getElementById("barraAdminPublica");
  if (barra) {
    barra.hidden = !admin;
    barra.style.display = admin ? "flex" : "none";
  }

  var aviso = document.getElementById("avisoAdminSinBusqueda");
  if (aviso && !admin) {
    aviso.hidden = true;
    aviso.style.display = "none";
  }

  var titulo = document.getElementById("heroTituloPublico");
  var tagline = document.getElementById("heroTaglinePublico");
  if (titulo) {
    titulo.innerHTML = admin
      ? "Panel de administración"
      : "Busca el talento que necesitas.<br>Comprueba que existe.";
  }
  if (tagline) {
    tagline.textContent = admin
      ? "Esta cuenta es de dueño. Desde aquí entras en Afluencia y seguimiento. No realiza búsquedas de candidatos."
      : "Explora disponibilidad, experiencia, ubicación y categorías profesionales antes de registrarte. Los datos personales permanecen protegidos.";
  }
}

function mostrarAvisoAdminSinBusqueda() {
  if (!esAdminPuro()) return false;
  var adminView = document.getElementById("companyAdminView");
  if (adminView) adminView.style.display = "none";
  var worker = document.getElementById("workerPortalView");
  if (worker) worker.style.display = "none";
  var emp = document.getElementById("companyDashboardOverlay");
  if (emp) emp.style.display = "none";
  var publica = document.getElementById("publicView");
  if (publica) publica.style.display = "block";
  actualizarVistaPorRol();
  var aviso = document.getElementById("avisoAdminSinBusqueda");
  if (aviso) {
    aviso.hidden = false;
    aviso.style.display = "block";
    aviso.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  try { sessionStorage.setItem("et_vista", "admin-aviso"); } catch (e) { /* navegador privado */ }
  return true;
}

function limpiarEstadoSesion() {
  currentProfile = null;
  activeCompany = null;
  if (typeof actualizarVistaPorRol === "function") actualizarVistaPorRol();
  else if (typeof actualizarVisibilidadPanelAdmin === "function") actualizarVisibilidadPanelAdmin();
  if (typeof resumenValoraciones !== "undefined") resumenValoraciones = {};
  if (typeof actualizarOrdenValoraciones === "function") actualizarOrdenValoraciones();
  if (typeof activeWorkerCandidate !== "undefined") activeWorkerCandidate = null;
  uploadedPhotoFile = null;
  uploadedCvFile = null;
  editPhotoFile = null;
  editGalleryItems = [];
}

function volverAInicioPublico() {
  var admin = document.getElementById("companyAdminView");
  if (admin) admin.style.display = "none";
  var emp = document.getElementById("companyDashboardOverlay");
  if (emp) emp.style.display = "none";
  if (typeof showPublicView === "function") showPublicView();
  try { sessionStorage.setItem("et_vista", "public"); } catch (e) { /* navegador privado */ }
}

async function aplicarSesion(session, opciones) {
  if (!session || suspenderRestauracion) return;
  opciones = opciones || {};
  try {
    await cargarPerfilUsuario(session);
  } catch (error) {
    console.warn("No se ha podido leer el perfil:", error.message || error);
    return;
  }
  if (!currentProfile || recuperacionEnCurso) return;
  if (typeof actualizarVistaPorRol === "function") actualizarVistaPorRol();
  if (typeof actualizarOrdenValoraciones === "function") actualizarOrdenValoraciones();
  if (esAdminPuro()) {
    var paramsAdmin = new URLSearchParams(window.location.search);
    var intentaBusqueda = paramsAdmin.get("oficio") || paramsAdmin.get("categoria") || paramsAdmin.get("ciudad") || paramsAdmin.get("provincia") || (window.location.hash || "").indexOf("companySearchSection") !== -1;
    if (intentaBusqueda) mostrarAvisoAdminSinBusqueda();
    else if (opciones.restaurarVista) mostrarPanelAdmin();
    return;
  }
  if (typeof buscarTalento === "function") buscarTalento(false);
  if (!opciones.restaurarVista) return;
  var vista = "";
  try { vista = sessionStorage.getItem("et_vista") || ""; } catch (e) { vista = ""; }
  if (currentProfile.rol === "candidato" && activeWorkerCandidate && (vista === "candidato" || altaRecienConfirmada)) {
    altaRecienConfirmada = false;
    if (typeof showWorkerPortalView === "function") showWorkerPortalView(activeWorkerCandidate);
  } else if (esEmpresaCompradora() && (vista === "empresa" || altaRecienConfirmada)) {
    altaRecienConfirmada = false;
    await abrirDashboardEmpresa();
  }
}

async function canjearTokenHash(token, type) {
  var tipos = { signup: "signup", email: "email", recovery: "recovery", invite: "invite", magiclink: "magiclink", email_change: "email_change" };
  var tipo = tipos[type];
  if (!tipo || !supabaseClient) return;
  if (tipo === "recovery") recuperacionEnCurso = true;
  if (tipo === "signup" || tipo === "invite" || tipo === "email" || tipo === "magiclink") altaRecienConfirmada = true;
  var resultado = await supabaseClient.auth.verifyOtp({ token_hash: token, type: tipo });
  window.history.replaceState({}, document.title, window.location.pathname);
  if (resultado.error) {
    recuperacionEnCurso = false;
    alert("El enlace no es válido o ha caducado. Pide otro desde «He olvidado mi contraseña».");
    return;
  }
  if (tipo === "recovery") abrirModalNuevaContrasena();
}

async function iniciarAuth() {
  try {
    await iniciarAuthInterno();
  } catch (error) {
    console.warn("No se pudo preparar el acceso:", error && error.message ? error.message : error);
    pintarFormulariosCategoria();
  }
}

async function iniciarAuthInterno() {
  if (typeof actualizarVistaPorRol === "function") actualizarVistaPorRol();
  else if (typeof actualizarVisibilidadPanelAdmin === "function") actualizarVisibilidadPanelAdmin();
  if (!supabaseClient) {
    pintarFormulariosCategoria();
    return;
  }
  supabaseClient.auth.onAuthStateChange(function (event, session) {
    if (event === "PASSWORD_RECOVERY") {
      recuperacionEnCurso = true;
      setTimeout(abrirModalNuevaContrasena, 0);
      return;
    }
    if (event === "SIGNED_OUT") {
      setTimeout(function () {
        limpiarEstadoSesion();
        volverAInicioPublico();
      }, 0);
      return;
    }
    if ((event === "SIGNED_IN" || event === "INITIAL_SESSION") && session) {
      setTimeout(function () { aplicarSesion(session, { restaurarVista: true }); }, 0);
    }
  });

  var params = new URLSearchParams(window.location.search);
  if (params.get("error")) {
    alert("No se ha podido validar el enlace. Solicita uno nuevo.");
    window.history.replaceState({}, document.title, window.location.pathname);
  } else if (params.get("token_hash") && params.get("type")) {
    await canjearTokenHash(params.get("token_hash"), params.get("type"));
  }

  await cargarCatalogo();
  await cargarCandidatosPublicos();
  pintarFormulariosCategoria();
  if (typeof aplicarFiltrosDesdeUrl === "function") aplicarFiltrosDesdeUrl();
}

async function cargarCandidatosPublicos() {
  if (!supabaseClient) return;
  var columnasNuevas = "id, categorias, subcategorias, provincia, municipio, latitud, longitud, tarifa_hora, disponibilidad, fechas_concretas, fecha_inicio, fecha_fin, experiencia, requisitos, foto_publica_ruta";
  var columnasBase = "id, categorias, subcategorias, provincia, municipio, latitud, longitud, tarifa_hora, disponibilidad, fechas_concretas, fecha_inicio, fecha_fin";
  var columnasTarifas = columnasNuevas + ", es_demo, radio_desplazamiento, carnet_conducir, coche_propio, tarifas, disponibilidad_estructurada, carnes_verificados, verificado, idiomas, idioma_otro";
  var res = await supabaseClient.from("v_candidatos_publicos").select(columnasTarifas);
  if (res.error) res = await supabaseClient.from("v_candidatos_publicos").select(columnasNuevas + ", es_demo, radio_desplazamiento, carnet_conducir, coche_propio, tarifas, disponibilidad_estructurada, carnes_verificados, verificado");
  if (res.error) res = await supabaseClient.from("v_candidatos_publicos").select(columnasNuevas + ", es_demo, radio_desplazamiento, carnet_conducir, coche_propio, tarifas");
  if (res.error) res = await supabaseClient.from("v_candidatos_publicos").select(columnasNuevas + ", es_demo");
  if (res.error) res = await supabaseClient.from("v_candidatos_publicos").select(columnasNuevas);
  if (res.error) res = await supabaseClient.from("v_candidatos_publicos").select(columnasBase);
  if (res.error) {
    console.warn("Buscador público no disponible:", res.error.message);
    if (typeof buscarTalento === "function") buscarTalento(false);
    return;
  }
  candidatosPublicos = (res.data || []).map(candidatoPublicoDesdeFila);
  if (typeof candidates !== "undefined") {
    candidates.splice(0, candidates.length);
    candidatosPublicos.forEach(function (c) { candidates.push(c); });
  }
  candidatosRealesActivos = candidatosPublicos.length > 0;
  if (typeof buscarTalento === "function") buscarTalento(false);
  else if (typeof applyFilters === "function") applyFilters(false);
}

function leerDisponibilidadRegistro() {
  if (typeof leerDisponibilidadEstructurada === "function" && typeof calendarioDesdeDisponibilidad === "function") {
    return calendarioDesdeDisponibilidad(leerDisponibilidadEstructurada("reg"));
  }
  return {};
}

function leerExperiencias(prefijo) {
  if (!document.getElementById(prefijo + "1Cargo")) return [];
  var lista = [];
  [1, 2].forEach(function (n) {
    var cargo = document.getElementById(prefijo + n + "Cargo").value.trim();
    var local = document.getElementById(prefijo + n + "Local").value.trim();
    var periodo = document.getElementById(prefijo + n + "Periodo").value.trim();
    var desc = document.getElementById(prefijo + n + "Desc").value.trim();
    if (cargo || local || periodo || desc) {
      lista.push({ cargo: cargo, local: local, periodo: periodo, desc: desc });
    }
  });
  return lista;
}

async function guardarFichaCandidato(uid, campos) {
  var perfil = await supabaseClient.from("perfiles").select("id, rol").eq("id", uid).maybeSingle();
  if (perfil.error) throw perfil.error;
  if (!perfil.data) {
    var altaPerfil = await supabaseClient.from("perfiles").insert({
      id: uid,
      rol: "candidato",
      es_admin: false,
      nombre: campos.nombre,
      telefono: campos.telefono,
      email: campos.email
    });
    if (altaPerfil.error) throw altaPerfil.error;
  } else {
    var actPerfil = await supabaseClient.from("perfiles").update({
      nombre: campos.nombre,
      telefono: campos.telefono
    }).eq("id", uid);
    if (actPerfil.error) throw actPerfil.error;
  }

  var fila = {
    nombre: campos.nombre,
    telefono: campos.telefono,
    provincia: campos.provincia,
    municipio: campos.municipio,
    latitud: campos.latitud,
    longitud: campos.longitud,
    tarifa_hora: campos.tarifa_hora,
    disponibilidad: campos.disponibilidad || {},
    fechas_concretas: campos.fechas_concretas || {},
    fecha_inicio: campos.fecha_inicio || null,
    fecha_fin: campos.fecha_fin || null,
    experiencia: campos.experiencia || [],
    foto_ruta: campos.foto_ruta || null,
    galeria_rutas: campos.galeria_rutas || [],
    cv_ruta: campos.cv_ruta || null,
    cv_nombre: campos.cv_nombre || null
  };
  if (campos.foto_publica_ruta) fila.foto_publica_ruta = campos.foto_publica_ruta;
  fila.radio_desplazamiento = campos.radio || [];
  fila.carnet_conducir = !!campos.carnet;
  fila.coche_propio = !!campos.coche;
  fila.idiomas = campos.idiomas || [];
  fila.idioma_otro = campos.idioma_otro || null;
  if (campos.disponibilidad_estructurada) fila.disponibilidad_estructurada = campos.disponibilidad_estructurada;
  if (campos.visible_en_busqueda != null) fila.visible_en_busqueda = !!campos.visible_en_busqueda;
  fila.acepta_terminos = !!campos.acepta_terminos;
  fila.acepta_privacidad = !!campos.acepta_privacidad;
  fila.acepta_terminos_en = campos.acepta_terminos ? new Date().toISOString() : null;
  fila.acepta_privacidad_en = campos.acepta_privacidad ? new Date().toISOString() : null;

  var existe = await supabaseClient.from("perfiles_candidato").select("user_id").eq("user_id", uid).maybeSingle();
  if (existe.error) throw existe.error;
  async function guardarFila() {
    return existe.data
      ? await supabaseClient.from("perfiles_candidato").update(fila).eq("user_id", uid)
      : await supabaseClient.from("perfiles_candidato").insert(Object.assign({ user_id: uid }, fila));
  }
  var guardado = await guardarFila();
  if (guardado.error && fila.foto_publica_ruta && /foto_publica_ruta/.test(guardado.error.message || "")) {
    delete fila.foto_publica_ruta;
    guardado = await guardarFila();
  }
  if (guardado.error && /disponibilidad_estructurada|visible_en_busqueda/.test(guardado.error.message || "")) {
    delete fila.disponibilidad_estructurada;
    delete fila.visible_en_busqueda;
    guardado = await guardarFila();
  }
  if (guardado.error && /idiomas|idioma_otro/.test(guardado.error.message || "")) {
    delete fila.idiomas;
    delete fila.idioma_otro;
    guardado = await guardarFila();
  }
  if (guardado.error && /radio_desplazamiento|carnet_conducir|coche_propio|acepta_/.test(guardado.error.message || "")) {
    delete fila.radio_desplazamiento;
    delete fila.carnet_conducir;
    delete fila.coche_propio;
    delete fila.acepta_terminos;
    delete fila.acepta_privacidad;
    delete fila.acepta_terminos_en;
    delete fila.acepta_privacidad_en;
    guardado = await guardarFila();
  }
  if (guardado.error) throw guardado.error;

  var cats = await supabaseClient.rpc("guardar_seleccion_candidato", {
    p_seleccion: {
      categorias: campos.categorias || [],
      oficios: campos.oficios || (campos.subcategorias || []).map(function (id) { return { id: id, experiencia: "menos_1", requisitos: [] }; })
    }
  });
  if (cats.error && /could not find|schema cache|does not exist|PGRST202/i.test(cats.error.message || "")) {
    cats = await supabaseClient.rpc("guardar_categorias_candidato", {
      p_categorias: campos.categorias || [],
      p_subcategorias: (campos.oficios || []).map(function (o) { return o.id; }).concat(campos.subcategorias || [])
    });
  }
  if (cats.error) throw cats.error;
}

async function handleWorkerRegistration(e) {
  e.preventDefault();
  if (typeof pasoAltaActual === "function" && pasoAltaActual() < 3) {
    if (typeof cambiarPasoAlta === "function") cambiarPasoAlta(1);
    return;
  }
  if (!exigirCliente()) return;
  if (typeof recogerCamposAlta === "function") recogerCamposAlta();
  mostrarMensajeAuth("workerRegisterMsg", "");
  var nombre = document.getElementById("regName").value.trim();
  var telefono = document.getElementById("regPhone").value.trim();
  var email = document.getElementById("regEmail").value.trim();
  var password = document.getElementById("regPassword").value;
  var municipio = document.getElementById("regPoblacion").value.trim();
  var provincia = document.getElementById("regProvincia").value.trim();
  var ciudad = typeof resolverCiudad === "function" ? resolverCiudad(municipio, provincia) : null;
  if (!ciudad) {
    mostrarMensajeAuth("workerRegisterMsg", "Elige una ciudad de la lista.");
    return;
  }
  provincia = ciudad.provincia;
  municipio = ciudad.nombre;
  var seleccion = (typeof leerSeleccionAlta === "function") ? leerSeleccionAlta() : null;
  var categorias = seleccion ? seleccion.categorias : idsMarcados("reg-cat-check");
  var subcategorias = seleccion ? seleccion.oficios.map(function (o) { return o.id; }) : idsMarcados("reg-sub-check");
  var oficios = seleccion ? seleccion.oficios : subcategorias.map(function (id) { return { id: id, experiencia: "menos_1", requisitos: [], tarifa: null }; });
  var tarifa = typeof tarifaRepresentativa === "function"
    ? tarifaRepresentativa(oficios, borradorAlta && borradorAlta.tarifaComun)
    : null;
  if (!tarifa) {
    mostrarMensajeAuth("workerRegisterMsg", "Indica cuánto quieres cobrar por hora en el paso de experiencia.");
    return;
  }
  if (password.length < 8) {
    mostrarMensajeAuth("workerRegisterMsg", "La contraseña debe tener al menos 8 caracteres.");
    return;
  }
  if (!categorias.length) {
    mostrarMensajeAuth("workerRegisterMsg", "Elige al menos una categoría principal.");
    return;
  }
  var aceptaTerminos = document.getElementById("regTerms") && document.getElementById("regTerms").checked;
  var aceptaPrivacidad = document.getElementById("regPrivacy") && document.getElementById("regPrivacy").checked;
  if (!aceptaTerminos || !aceptaPrivacidad) {
    mostrarMensajeAuth("workerRegisterMsg", "Acepta las condiciones de uso y la política de privacidad.");
    return;
  }
  var avisoFoto = mensajeArchivo(uploadedPhotoFile, "imagen");
  var avisoCv = mensajeArchivo(uploadedCvFile, "cv");
  if (avisoFoto || avisoCv) {
    mostrarMensajeAuth("workerRegisterMsg", avisoFoto || avisoCv);
    return;
  }
  var coords = coordsDeMunicipio(municipio);
  var metadatos = {
    rol: "candidato",
    nombre: nombre,
    telefono: telefono,
    provincia: provincia,
    municipio: municipio,
    latitud: coords[0],
    longitud: coords[1],
    tarifa_hora: tarifa,
    radio_desplazamiento: (borradorAlta && borradorAlta.radio) || [],
    carnet_conducir: !!(borradorAlta && borradorAlta.carnet),
    coche_propio: !!(borradorAlta && borradorAlta.coche),
    idiomas: (borradorAlta && borradorAlta.idiomas) || [],
    idioma_otro: (borradorAlta && borradorAlta.idiomaOtro) || "",
    acepta_terminos: true,
    acepta_privacidad: true,
    categorias: categorias,
    subcategorias: subcategorias,
    oficios: oficios,
    disponibilidad: leerDisponibilidadRegistro(),
    disponibilidad_estructurada: typeof leerDisponibilidadEstructurada === "function" ? leerDisponibilidadEstructurada("reg") : {},
    fecha_inicio: document.getElementById("regStartDate").value,
    fecha_fin: document.getElementById("regEndDate").value,
    experiencia: leerExperiencias("regExp")
  };
  var boton = e.submitter;
  if (boton) boton.disabled = true;
  suspenderRestauracion = true;
  try {
    var alta = await supabaseClient.auth.signUp({
      email: email,
      password: password,
      options: { emailRedirectTo: urlRetornoAuth(), data: metadatos }
    });
    if (alta.error) {
      mostrarMensajeAuth("workerRegisterMsg", mensajeErrorAuth(alta.error));
      return;
    }
    var identidades = alta.data.user && alta.data.user.identities;
    if (alta.data.user && Array.isArray(identidades) && identidades.length === 0) {
      mostrarMensajeAuth("workerRegisterMsg", "Ya hay una cuenta con ese correo. Entra o restablece la contraseña.");
      return;
    }
    document.getElementById("regPassword").value = "";
    if (!alta.data.session) {
      document.getElementById("registerWorkerForm").reset();
      uploadedPhotoFile = null;
      uploadedCvFile = null;
      if (typeof olvidarBorradorAlta === "function") olvidarBorradorAlta();
      closeRegisterModal();
      openLoginModal();
      mostrarMensajeAuth("workerLoginMsg", "Cuenta creada. Revisa tu correo, pulsa el enlace de confirmación y después entra. La foto y el CV podrás subirlos al entrar, si no se han guardado ahora.", "info");
      return;
    }
    var campos = {
      nombre: nombre,
      telefono: telefono,
      email: email,
      provincia: provincia,
      municipio: municipio,
      latitud: coords[0],
      longitud: coords[1],
      tarifa_hora: tarifa,
      radio: metadatos.radio_desplazamiento,
      carnet: metadatos.carnet_conducir,
      coche: metadatos.coche_propio,
      idiomas: metadatos.idiomas,
      idioma_otro: metadatos.idioma_otro,
      acepta_terminos: true,
      acepta_privacidad: true,
      categorias: categorias,
      subcategorias: subcategorias,
      oficios: oficios,
      disponibilidad: metadatos.disponibilidad,
      disponibilidad_estructurada: metadatos.disponibilidad_estructurada,
      visible_en_busqueda: true,
      fecha_inicio: metadatos.fecha_inicio,
      fecha_fin: metadatos.fecha_fin,
      experiencia: metadatos.experiencia,
      foto_ruta: null,
      cv_ruta: null,
      cv_nombre: null,
      galeria_rutas: []
    };
    if (uploadedPhotoFile) {
      campos.foto_ruta = await subirArchivoCandidato(alta.data.session.user.id, uploadedPhotoFile, "foto");
      campos.foto_publica_ruta = await subirMiniaturaPublica(alta.data.session.user.id, uploadedPhotoFile);
    }
    if (uploadedCvFile) {
      campos.cv_ruta = await subirArchivoCandidato(alta.data.session.user.id, uploadedCvFile, "cv");
      campos.cv_nombre = uploadedCvFile.name;
    }
    await guardarFichaCandidato(alta.data.session.user.id, campos);
    await cargarPerfilUsuario(alta.data.session);
    if (campos.cv_ruta && typeof guardarFilaDocumento === "function") {
      try { await guardarFilaDocumento("cv", campos.cv_ruta, campos.cv_nombre); } catch (errDoc) { console.warn(errDoc); }
    }
    document.getElementById("registerWorkerForm").reset();
    uploadedPhotoFile = null;
    uploadedCvFile = null;
    if (typeof olvidarBorradorAlta === "function") olvidarBorradorAlta();
    closeRegisterModal();
    try { sessionStorage.setItem("et_vista", "candidato"); } catch (err) { /* ignore */ }
    if (activeWorkerCandidate && typeof showWorkerPortalView === "function") showWorkerPortalView(activeWorkerCandidate);
  } catch (error) {
    mostrarMensajeAuth("workerRegisterMsg", mensajeErrorDatos(error));
  } finally {
    suspenderRestauracion = false;
    if (boton) boton.disabled = false;
  }
}

async function handleWorkerLogin(e) {
  e.preventDefault();
  if (!exigirCliente()) return;
  mostrarMensajeAuth("workerLoginMsg", "");
  var email = document.getElementById("loginId").value.trim();
  var password = document.getElementById("loginPassword").value;
  var boton = e.submitter;
  if (boton) boton.disabled = true;
  suspenderRestauracion = true;
  try {
    var entrada = await supabaseClient.auth.signInWithPassword({ email: email, password: password });
    if (entrada.error) {
      mostrarMensajeAuth("workerLoginMsg", mensajeErrorAuth(entrada.error));
      return;
    }
    await cargarPerfilUsuario(entrada.data.session);
    if (currentProfile && currentProfile.es_admin) {
      document.getElementById("loginPassword").value = "";
      closeLoginModal();
      mostrarPanelAdmin();
      return;
    }
    if (!currentProfile || currentProfile.rol !== "candidato") {
      await supabaseClient.auth.signOut();
      mostrarMensajeAuth("workerLoginMsg", "Esta cuenta no es de candidato. Entra desde «Soy empresa».");
      return;
    }
    document.getElementById("loginPassword").value = "";
    closeLoginModal();
    try { sessionStorage.setItem("et_vista", "candidato"); } catch (err) { /* ignore */ }
    if (activeWorkerCandidate && typeof showWorkerPortalView === "function") showWorkerPortalView(activeWorkerCandidate);
    else mostrarMensajeAuth("workerLoginMsg", "Has entrado, pero no encontramos la ficha. Escríbenos si sigue igual.");
  } catch (error) {
    mostrarMensajeAuth("workerLoginMsg", mensajeErrorDatos(error));
  } finally {
    suspenderRestauracion = false;
    if (boton) boton.disabled = false;
  }
}

async function enviarRecuperacion(inputId, mensajeId) {
  if (!exigirCliente()) return;
  var email = document.getElementById(inputId).value.trim();
  if (!email || email.indexOf("@") === -1) {
    mostrarMensajeAuth(mensajeId, "Escribe tu correo para enviarte el enlace.");
    return;
  }
  var envio = await supabaseClient.auth.resetPasswordForEmail(email, { redirectTo: urlRetornoAuth() });
  if (envio.error) {
    mostrarMensajeAuth(mensajeId, mensajeErrorAuth(envio.error));
    return;
  }
  mostrarMensajeAuth(mensajeId, "Si hay una cuenta con ese correo, te llegará un enlace para crear una contraseña nueva. No uses la contraseña antigua.", "info");
}

function abrirModalNuevaContrasena() {
  var modal = document.getElementById("newPasswordModal");
  if (modal) modal.style.display = "flex";
  mostrarMensajeAuth("newPasswordMsg", "");
}

function cerrarModalNuevaContrasena() {
  var modal = document.getElementById("newPasswordModal");
  if (modal) modal.style.display = "none";
}

async function guardarNuevaContrasena(e) {
  e.preventDefault();
  if (!exigirCliente()) return;
  var a = document.getElementById("newPassword").value;
  var b = document.getElementById("newPassword2").value;
  if (a.length < 8) {
    mostrarMensajeAuth("newPasswordMsg", "La contraseña debe tener al menos 8 caracteres.");
    return;
  }
  if (a !== b) {
    mostrarMensajeAuth("newPasswordMsg", "Las dos contraseñas no coinciden.");
    return;
  }
  var cambio = await supabaseClient.auth.updateUser({ password: a });
  if (cambio.error) {
    mostrarMensajeAuth("newPasswordMsg", mensajeErrorAuth(cambio.error));
    return;
  }
  document.getElementById("newPassword").value = "";
  document.getElementById("newPassword2").value = "";
  recuperacionEnCurso = false;
  cerrarModalNuevaContrasena();
  alert("Contraseña actualizada. Ya puedes usar la nueva.");
  var sesion = await supabaseClient.auth.getSession();
  if (sesion.data.session) await cargarPerfilUsuario(sesion.data.session);
  if (currentProfile && currentProfile.es_admin) {
    mostrarPanelAdmin();
  } else if (currentProfile && currentProfile.rol === "candidato" && activeWorkerCandidate) {
    try { sessionStorage.setItem("et_vista", "candidato"); } catch (err) { /* ignore */ }
    if (typeof showWorkerPortalView === "function") showWorkerPortalView(activeWorkerCandidate);
  } else if (esEmpresaCompradora()) {
    await abrirDashboardEmpresa();
  }
}

async function cerrarSesion() {
  try { sessionStorage.removeItem("et_vista"); } catch (e) { /* ignore */ }
  recuperacionEnCurso = false;
  if (supabaseClient) {
    try { await supabaseClient.auth.signOut(); } catch (e) { /* seguimos limpiando */ }
  }
  limpiarEstadoSesion();
  volverAInicioPublico();
  alert("Has cerrado sesión.");
}

function logoutWorker() {
  cerrarSesion();
}

function logoutCompany() {
  cerrarSesion();
}

function openCandidateAccessModal() {
  if (esAdminPuro()) {
    mostrarAvisoAdminSinBusqueda();
    return;
  }
  if (currentProfile && currentProfile.rol === "candidato" && activeWorkerCandidate && typeof showWorkerPortalView === "function") {
    showWorkerPortalView(activeWorkerCandidate);
    return;
  }
  if (typeof closeCandidateAccessModal === "function") closeCandidateAccessModal();
  if (typeof openLoginModal === "function") openLoginModal();
}

function openCompanyAccessModal() {
  openCompanyLoginModal();
}

function openCompanyLoginModal() {
  if (typeof closeCompanyAccessModal === "function") closeCompanyAccessModal();
  if (esAdminPuro()) {
    mostrarPanelAdmin();
    return;
  }
  if (esEmpresaCompradora()) {
    abrirDashboardEmpresa();
    return;
  }
  mostrarMensajeAuth("companyLoginMsg", "");
  document.getElementById("companyLoginModal").style.display = "flex";
}

function closeCompanyLoginModal() {
  document.getElementById("companyLoginModal").style.display = "none";
}

function pintarEmpresa(empresa) {
  var nombre = (empresa && (empresa.nombre_comercial || empresa.razon_social)) || "tu empresa";
  var hola = document.getElementById("companyDashHello");
  if (hola) hola.textContent = "Hola, " + nombre + " 👋";
  function set(id, texto) {
    var el = document.getElementById(id);
    if (el) el.textContent = texto || "—";
  }
  var responsable = "";
  if (empresa) responsable = [empresa.responsable_nombre, empresa.responsable_apellidos].filter(Boolean).join(" ");
  set("cpRazonSocial", empresa && empresa.razon_social);
  set("cpCif", empresa && empresa.cif_nif);
  set("cpResponsable", responsable);
  set("cpEmail", (empresa && empresa.email_acceso) || (currentProfile && currentProfile.email));
  set("cpEmailFacturacion", empresa && empresa.email_facturacion);
  set("cpMetodoPago", empresa && empresa.metodo_pago);
}

async function abrirDashboardEmpresa() {
  if (esAdminPuro()) {
    mostrarPanelAdmin();
    return;
  }
  if (!esEmpresaCompradora()) {
    openCompanyLoginModal();
    return;
  }
  if (!activeCompany && supabaseClient) {
    var sesion = await supabaseClient.auth.getSession();
    if (sesion.data.session) await cargarPerfilUsuario(sesion.data.session);
  }
  pintarEmpresa(activeCompany);
  try { sessionStorage.setItem("et_vista", "empresa"); } catch (e) { /* ignore */ }
  var acceso = document.getElementById("companyAccessModal");
  if (acceso) acceso.style.display = "none";
  closeCompanyLoginModal();
  var admin = document.getElementById("companyAdminView");
  if (admin) admin.style.display = "none";
  document.getElementById("publicView").style.display = "none";
  document.getElementById("companyDashboardOverlay").style.display = "block";
  if (typeof companyDashGo === "function") companyDashGo("inicio");
  if (typeof cargarBusquedasGuardadas === "function") cargarBusquedasGuardadas();
  window.scrollTo(0, 0);
}

function openCompanyDashboard() {
  if (esAdminPuro()) {
    mostrarPanelAdmin();
    return;
  }
  if (esEmpresaCompradora()) {
    abrirDashboardEmpresa();
    return;
  }
  openCompanyLoginModal();
}

function closeCompanyDashboard() {
  var ov = document.getElementById("companyDashboardOverlay");
  if (ov) ov.style.display = "none";
  try {
    if (sessionStorage.getItem("et_vista") === "empresa") sessionStorage.setItem("et_vista", "public");
  } catch (e) { /* ignore */ }
  if (typeof showPublicView === "function") showPublicView();
}

async function handleCompanyLogin(e) {
  e.preventDefault();
  if (!exigirCliente()) return;
  mostrarMensajeAuth("companyLoginMsg", "");
  var email = document.getElementById("companyLoginEmail").value.trim();
  var password = document.getElementById("companyLoginPassword").value;
  var boton = e.submitter;
  if (boton) boton.disabled = true;
  suspenderRestauracion = true;
  try {
    var entrada = await supabaseClient.auth.signInWithPassword({ email: email, password: password });
    if (entrada.error) {
      mostrarMensajeAuth("companyLoginMsg", mensajeErrorAuth(entrada.error));
      return;
    }
    await cargarPerfilUsuario(entrada.data.session);
    if (currentProfile && currentProfile.es_admin) {
      document.getElementById("companyLoginPassword").value = "";
      closeCompanyLoginModal();
      mostrarPanelAdmin();
      return;
    }
    if (!esEmpresaCompradora()) {
      await supabaseClient.auth.signOut();
      mostrarMensajeAuth("companyLoginMsg", "Esta cuenta no es de empresa. Entra desde «Soy candidato».");
      return;
    }
    document.getElementById("companyLoginPassword").value = "";
    await abrirDashboardEmpresa();
  } catch (error) {
    mostrarMensajeAuth("companyLoginMsg", mensajeErrorDatos(error));
  } finally {
    suspenderRestauracion = false;
    if (boton) boton.disabled = false;
  }
}

function datosEmpresaFormulario() {
  var misma = true;
  var marcada = document.querySelector('input[name="sameBilling"]:checked');
  if (marcada) misma = marcada.value !== "no";
  var metodoEl = document.querySelector('input[name="paymentMethod"]:checked');
  return {
    rol: "empresa",
    nombre: document.getElementById("companyLegalName").value.trim(),
    telefono: document.getElementById("companyContactPhone").value.trim(),
    razon_social: document.getElementById("companyLegalName").value.trim(),
    nombre_comercial: document.getElementById("companyTradeName").value.trim(),
    cif_nif: document.getElementById("companyTaxId").value.trim().toUpperCase(),
    tipo_empresa: document.getElementById("companyType").value,
    direccion_fiscal: document.getElementById("companyFiscalAddress").value.trim(),
    codigo_postal: document.getElementById("companyPostalCode").value.trim(),
    ciudad: document.getElementById("companyCity").value.trim(),
    provincia: document.getElementById("companyProvince").value.trim(),
    pais: document.getElementById("companyCountry").value.trim() || "España",
    email_facturacion: document.getElementById("billingEmail").value.trim(),
    contacto_facturacion: document.getElementById("billingContact").value.trim(),
    telefono_facturacion: document.getElementById("billingPhone").value.trim(),
    referencia_interna: document.getElementById("billingReference").value.trim(),
    misma_direccion_facturacion: misma,
    direccion_facturacion: misma ? "" : document.getElementById("companyBillingAddress").value.trim(),
    responsable_nombre: document.getElementById("companyContactName").value.trim(),
    responsable_apellidos: document.getElementById("companyContactSurname").value.trim(),
    responsable_cargo: document.getElementById("companyContactRole").value.trim(),
    responsable_telefono: document.getElementById("companyContactPhone").value.trim(),
    area_gestion: document.getElementById("companyManagerArea").value,
    metodo_pago: metodoEl ? metodoEl.value : "Por definir",
    acepta_terminos: document.getElementById("companyTerms").checked,
    acepta_privacidad: document.getElementById("companyPrivacy").checked,
    acepta_comercial: document.getElementById("companyCommercial").checked,
    acepta_sin_desistimiento: document.getElementById("companyNoWithdrawal").checked
  };
}

async function guardarFichaEmpresa(uid, datos, email) {
  var perfil = await supabaseClient.from("perfiles").select("id").eq("id", uid).maybeSingle();
  if (perfil.error) throw perfil.error;
  if (!perfil.data) {
    var alta = await supabaseClient.from("perfiles").insert({
      id: uid,
      rol: "empresa",
      es_admin: false,
      nombre: datos.razon_social,
      telefono: datos.telefono,
      email: email
    });
    if (alta.error) throw alta.error;
  }
  var fila = {
    razon_social: datos.razon_social,
    nombre_comercial: datos.nombre_comercial,
    cif_nif: datos.cif_nif,
    tipo_empresa: datos.tipo_empresa,
    direccion_fiscal: datos.direccion_fiscal,
    codigo_postal: datos.codigo_postal,
    ciudad: datos.ciudad,
    provincia: datos.provincia,
    pais: datos.pais,
    email_facturacion: datos.email_facturacion,
    contacto_facturacion: datos.contacto_facturacion,
    telefono_facturacion: datos.telefono_facturacion,
    referencia_interna: datos.referencia_interna,
    misma_direccion_facturacion: datos.misma_direccion_facturacion,
    direccion_facturacion: datos.direccion_facturacion,
    responsable_nombre: datos.responsable_nombre,
    responsable_apellidos: datos.responsable_apellidos,
    responsable_cargo: datos.responsable_cargo,
    responsable_telefono: datos.responsable_telefono,
    email_acceso: email,
    area_gestion: datos.area_gestion,
    metodo_pago: datos.metodo_pago,
    acepta_terminos: datos.acepta_terminos,
    acepta_privacidad: datos.acepta_privacidad,
    acepta_comercial: datos.acepta_comercial,
    acepta_terminos_en: datos.acepta_terminos ? new Date().toISOString() : null,
    acepta_privacidad_en: datos.acepta_privacidad ? new Date().toISOString() : null,
    acepta_sin_desistimiento: !!datos.acepta_sin_desistimiento,
    acepta_sin_desistimiento_en: datos.acepta_sin_desistimiento ? new Date().toISOString() : null
  };
  var existe = await supabaseClient.from("perfiles_empresa").select("user_id").eq("user_id", uid).maybeSingle();
  if (existe.error) throw existe.error;
  var guardado = existe.data
    ? await supabaseClient.from("perfiles_empresa").update(fila).eq("user_id", uid)
    : await supabaseClient.from("perfiles_empresa").insert(Object.assign({ user_id: uid }, fila));
  if (guardado.error && /acepta_/.test(guardado.error.message || "")) {
    delete fila.acepta_terminos_en;
    delete fila.acepta_privacidad_en;
    delete fila.acepta_sin_desistimiento;
    delete fila.acepta_sin_desistimiento_en;
    guardado = existe.data
      ? await supabaseClient.from("perfiles_empresa").update(fila).eq("user_id", uid)
      : await supabaseClient.from("perfiles_empresa").insert(Object.assign({ user_id: uid }, fila));
  }
  if (guardado.error) throw guardado.error;
}

async function handleCompanyRegistration(event) {
  event.preventDefault();
  if (!exigirCliente()) return;
  mostrarMensajeAuth("companyRegisterMsg", "");
  if (typeof validateCompanyStep === "function" && !validateCompanyStep()) return;
  var email = document.getElementById("companyContactEmail").value.trim();
  var password = document.getElementById("companyPassword").value;
  if (password.length < 8) {
    mostrarMensajeAuth("companyRegisterMsg", "La contraseña debe tener al menos 8 caracteres.");
    return;
  }
  var datos = datosEmpresaFormulario();
  var boton = document.getElementById("companyNextBtn");
  if (boton) boton.disabled = true;
  suspenderRestauracion = true;
  try {
    var alta = await supabaseClient.auth.signUp({
      email: email,
      password: password,
      options: { emailRedirectTo: urlRetornoAuth(), data: datos }
    });
    if (alta.error) {
      mostrarMensajeAuth("companyRegisterMsg", mensajeErrorAuth(alta.error));
      return;
    }
    var identidades = alta.data.user && alta.data.user.identities;
    if (alta.data.user && Array.isArray(identidades) && identidades.length === 0) {
      mostrarMensajeAuth("companyRegisterMsg", "Ya hay una cuenta con ese correo. Entra o restablece la contraseña.");
      return;
    }
    document.getElementById("companyPassword").value = "";
    if (alta.data.session) {
      await guardarFichaEmpresa(alta.data.session.user.id, datos, email);
      await cargarPerfilUsuario(alta.data.session);
      if (typeof closeCompanyRegisterModal === "function") closeCompanyRegisterModal();
      await abrirDashboardEmpresa();
      return;
    }
    var nav = document.getElementById("companyRegisterNav");
    if (nav) nav.style.display = "none";
    document.querySelectorAll(".company-reg-step").forEach(function (el) { el.style.display = "none"; });
    var ok = document.getElementById("companyRegisterSuccess");
    var parrafo = ok ? ok.querySelector("p") : null;
    if (parrafo) {
      parrafo.textContent = "Te hemos enviado un correo para confirmar la cuenta. Cuando lo abras, entra en «Ya estoy inscrito». La contraseña no se guarda en nuestras tablas.";
    }
    if (ok) ok.style.display = "block";
  } catch (error) {
    mostrarMensajeAuth("companyRegisterMsg", mensajeErrorDatos(error));
  } finally {
    suspenderRestauracion = false;
    if (boton) boton.disabled = false;
  }
}

function mostrarPanelAdmin() {
  if (!esAdminPuro()) return;
  try { sessionStorage.setItem("et_vista", "admin"); } catch (e) { /* ignore */ }
  var aviso = document.getElementById("avisoAdminSinBusqueda");
  if (aviso) {
    aviso.hidden = true;
    aviso.style.display = "none";
  }
  document.getElementById("publicView").style.display = "none";
  document.getElementById("workerPortalView").style.display = "none";
  var emp = document.getElementById("companyDashboardOverlay");
  if (emp) emp.style.display = "none";
  document.getElementById("companyAdminView").style.display = "block";
  var modal = document.getElementById("adminLoginModal");
  if (modal) modal.style.display = "none";
  if (typeof iniciarPanelAdmin === "function") iniciarPanelAdmin();
  if (typeof cargarPanelAdmin === "function") cargarPanelAdmin();
  else if (typeof cargarRevisionAdmin === "function") cargarRevisionAdmin();
  window.scrollTo(0, 0);
}

function openCompanyAdminDashboard() {
  if (currentProfile && currentProfile.es_admin) {
    mostrarPanelAdmin();
  }
}

function closeCompanyAdminDashboard() {
  try {
    if (sessionStorage.getItem("et_vista") === "admin") sessionStorage.setItem("et_vista", "public");
  } catch (e) { /* ignore */ }
  document.getElementById("companyAdminView").style.display = "none";
  document.getElementById("publicView").style.display = "block";
  if (typeof actualizarVistaPorRol === "function") actualizarVistaPorRol();
  window.scrollTo(0, 0);
}

function closeAdminLoginModal() {
  document.getElementById("adminLoginModal").style.display = "none";
}

async function handleAdminLogin(e) {
  e.preventDefault();
  if (!exigirCliente()) return;
  mostrarMensajeAuth("adminLoginMsg", "");
  var email = document.getElementById("adminLoginEmail").value.trim();
  var password = document.getElementById("adminLoginPassword").value;
  suspenderRestauracion = true;
  try {
    var entrada = await supabaseClient.auth.signInWithPassword({ email: email, password: password });
    if (entrada.error) {
      mostrarMensajeAuth("adminLoginMsg", mensajeErrorAuth(entrada.error));
      return;
    }
    await cargarPerfilUsuario(entrada.data.session);
    if (!currentProfile || !currentProfile.es_admin) {
      await supabaseClient.auth.signOut();
      mostrarMensajeAuth("adminLoginMsg", "Esta cuenta no tiene acceso al panel interno.");
      return;
    }
    document.getElementById("adminLoginPassword").value = "";
    mostrarPanelAdmin();
  } catch (error) {
    mostrarMensajeAuth("adminLoginMsg", mensajeErrorDatos(error));
  } finally {
    suspenderRestauracion = false;
  }
}

function handlePhotoPreview(input) {
  if (!(input.files && input.files[0])) return;
  var file = input.files[0];
  var aviso = mensajeArchivo(file, "imagen");
  if (aviso) {
    mostrarMensajeAuth("workerRegisterMsg", aviso);
    input.value = "";
    return;
  }
  uploadedPhotoFile = file;
  var reader = new FileReader();
  reader.onload = function (ev) {
    uploadedPhotoDataUrl = ev.target.result;
    document.getElementById("regPhotoLabel").textContent = "Foto cargada: " + file.name;
  };
  reader.readAsDataURL(file);
}

function handleCvSelect(input) {
  if (!(input.files && input.files[0])) return;
  var file = input.files[0];
  var aviso = mensajeArchivo(file, "cv");
  if (aviso) {
    mostrarMensajeAuth("workerRegisterMsg", aviso);
    input.value = "";
    return;
  }
  uploadedCvFile = file;
  uploadedCvFileName = file.name;
  document.getElementById("regCvLabel").textContent = "CV adjunto: " + file.name;
}

function handleEditPhotoPreview(input) {
  if (!(input.files && input.files[0])) return;
  var file = input.files[0];
  var aviso = mensajeArchivo(file, "imagen");
  if (aviso) {
    alert(aviso);
    input.value = "";
    return;
  }
  editPhotoFile = file;
  var reader = new FileReader();
  reader.onload = function (ev) {
    editPhotoDataUrl = ev.target.result;
    document.getElementById("editPhotoLabel").textContent = "Nueva foto cargada: " + file.name;
  };
  reader.readAsDataURL(file);
}

function renderGalleryGrid() {
  var grid = document.getElementById("editGalleryGrid");
  if (!grid) return;
  grid.textContent = "";
  editGalleryItems.forEach(function (item, i) {
    var img = document.createElement("img");
    var src = urlImagenSegura(item.preview);
    if (src) img.src = src;
    img.className = "photo-thumb";
    img.alt = "Foto del book";
    img.title = "Clic para eliminar foto";
    img.onclick = function () {
      editGalleryItems.splice(i, 1);
      renderGalleryGrid();
    };
    grid.appendChild(img);
  });
}

function handleEditGalleryPreview(input) {
  if (!input.files) return;
  Array.prototype.forEach.call(input.files, function (file) {
    if (editGalleryItems.length >= 8) {
      alert("Puedes guardar hasta 8 fotos en el book.");
      return;
    }
    var aviso = mensajeArchivo(file, "imagen");
    if (aviso) {
      alert(aviso);
      return;
    }
    var reader = new FileReader();
    reader.onload = function (ev) {
      editGalleryItems.push({ ruta: null, preview: ev.target.result, file: file });
      renderGalleryGrid();
    };
    reader.readAsDataURL(file);
  });
  input.value = "";
}

function populateEditProfileForm(cand) {
  if (!cand) return;
  document.getElementById("editName").value = cand.name || "";
  document.getElementById("editPhone").value = cand.phone || "";
  document.getElementById("editEmail").value = cand.email || "";
  document.getElementById("editPassword").value = "";
  document.getElementById("editProvincia").value = cand.prov || "";
  document.getElementById("editPoblacion").value = cand.city || "";
  marcarCategoriasEdicion(cand);
  var exp1 = cand.experience && cand.experience[0] ? cand.experience[0] : {};
  var exp2 = cand.experience && cand.experience[1] ? cand.experience[1] : {};
  [["editExp1Cargo", exp1.cargo], ["editExp1Local", exp1.local], ["editExp1Periodo", exp1.periodo], ["editExp1Desc", exp1.desc],
    ["editExp2Cargo", exp2.cargo], ["editExp2Local", exp2.local], ["editExp2Periodo", exp2.periodo], ["editExp2Desc", exp2.desc]
  ].forEach(function (par) {
    var campo = document.getElementById(par[0]);
    if (campo) campo.value = par[1] || "";
  });
  editPhotoFile = null;
  editPhotoDataUrl = cand.photoUrl || null;
  editGalleryItems = (cand.galleryPaths || []).map(function (ruta, i) {
    return { ruta: ruta, preview: (cand.galleryUrls || [])[i] || "", file: null };
  });
  renderGalleryGrid();
  var fotoLabel = document.getElementById("editPhotoLabel");
  if (fotoLabel) fotoLabel.textContent = cand.photoPath ? "Hay una foto guardada. Pulsa para cambiarla." : "Haz clic para cambiar tu foto de perfil";
  try {
    if (typeof cargarEditorOficios === "function") cargarEditorOficios(cand);
  } catch (error) {
    console.error(error);
  }
  try {
    if (typeof prepararEdicionPerfil === "function") prepararEdicionPerfil(cand);
  } catch (error) {
    console.error(error);
  }
}

async function saveWorkerProfileChanges(e) {
  e.preventDefault();
  if (!activeWorkerCandidate || !currentProfile) return;
  if (!exigirCliente()) return;
  var nombre = document.getElementById("editName").value.trim();
  var telefono = document.getElementById("editPhone").value.trim();
  var email = document.getElementById("editEmail").value.trim();
  var nuevaClave = document.getElementById("editPassword").value;
  var municipio = document.getElementById("editPoblacion").value.trim();
  var provincia = document.getElementById("editProvincia").value.trim();
  var ciudad = typeof resolverCiudad === "function" ? resolverCiudad(municipio, provincia) : null;
  if (!ciudad) {
    alert("Elige una ciudad de la lista.");
    return;
  }
  provincia = ciudad.provincia;
  municipio = ciudad.nombre;
  var seleccion = (typeof leerSeleccionEdicion === "function") ? leerSeleccionEdicion() : null;
  var categorias = seleccion ? seleccion.categorias : idsMarcados("edit-cat-check");
  var subcategorias = seleccion ? seleccion.oficios.map(function (o) { return o.id; }) : idsMarcados("edit-sub-check");
  var oficios = seleccion ? seleccion.oficios : [];
  var tarifa = typeof tarifaRepresentativa === "function" ? tarifaRepresentativa(oficios, null) : null;
  if (!tarifa) {
    alert("Indica una tarifa entre 6 y 50 €/hora en tus oficios.");
    return;
  }
  if (!(borradorEdicion.radio || []).length) {
    alert("Indica hasta dónde te desplazas.");
    return;
  }
  if (!categorias.length) {
    alert("Elige al menos una categoría principal.");
    return;
  }
  if (nuevaClave && nuevaClave.length < 8) {
    alert("La contraseña nueva debe tener al menos 8 caracteres, o déjala en blanco.");
    return;
  }
  if (editPhotoFile) {
    var avisoFoto = mensajeArchivo(editPhotoFile, "imagen");
    if (avisoFoto) { alert(avisoFoto); return; }
  }
  var boton = e.submitter;
  if (boton) boton.disabled = true;
  try {
    var foto = activeWorkerCandidate.photoPath || null;
    var galeria = [];
    for (var i = 0; i < editGalleryItems.length; i++) {
      var item = editGalleryItems[i];
      if (item.file) galeria.push(await subirArchivoCandidato(currentProfile.id, item.file, "galeria"));
      else if (item.ruta) galeria.push(item.ruta);
    }
    var publica = activeWorkerCandidate.fotoPublica || null;
    if (editPhotoFile) {
      foto = await subirArchivoCandidato(currentProfile.id, editPhotoFile, "foto");
      publica = await subirMiniaturaPublica(currentProfile.id, editPhotoFile) || publica;
    }
    var coords = coordsDeMunicipio(municipio);
    var payloadPerfil = {
      nombre: nombre,
      telefono: telefono,
      provincia: provincia,
      municipio: municipio,
      latitud: coords[0],
      longitud: coords[1],
      tarifa_hora: tarifa,
      radio_desplazamiento: (borradorEdicion && borradorEdicion.radio) || [],
      carnet_conducir: document.getElementById("editCarnet") ? document.getElementById("editCarnet").checked : false,
      coche_propio: document.getElementById("editCoche") ? document.getElementById("editCoche").checked : false,
      idiomas: (typeof borradorEdicion !== "undefined" && borradorEdicion.idiomas) ? borradorEdicion.idiomas : [],
      idioma_otro: (typeof borradorEdicion !== "undefined" && borradorEdicion.idiomaOtro) ? borradorEdicion.idiomaOtro : null,
      visible_en_busqueda: document.getElementById("editVisible") ? document.getElementById("editVisible").checked : true,
      disponibilidad_estructurada: typeof leerDisponibilidadEstructurada === "function" ? leerDisponibilidadEstructurada("edit") : {},
      disponibilidad: typeof calendarioDesdeDisponibilidad === "function" && typeof leerDisponibilidadEstructurada === "function"
        ? calendarioDesdeDisponibilidad(leerDisponibilidadEstructurada("edit"))
        : (activeWorkerCandidate.availability || {}),
      experiencia: document.getElementById("editExp1Cargo") ? leerExperiencias("editExp") : (activeWorkerCandidate.experience || []),
      foto_ruta: foto,
      galeria_rutas: galeria
    };
    if (publica) payloadPerfil.foto_publica_ruta = publica;
    if (typeof recogerIdiomas === "function" && typeof borradorEdicion !== "undefined") {
      recogerIdiomas("editIdiomas", borradorEdicion);
      payloadPerfil.idiomas = borradorEdicion.idiomas || [];
      payloadPerfil.idioma_otro = borradorEdicion.idiomaOtro || null;
    }
    var update = await supabaseClient.from("perfiles_candidato").update(payloadPerfil).eq("user_id", currentProfile.id);
    if (update.error && payloadPerfil.foto_publica_ruta && /foto_publica_ruta/.test(update.error.message || "")) {
      delete payloadPerfil.foto_publica_ruta;
      update = await supabaseClient.from("perfiles_candidato").update(payloadPerfil).eq("user_id", currentProfile.id);
    }
    if (update.error && /disponibilidad_estructurada|visible_en_busqueda/.test(update.error.message || "")) {
      delete payloadPerfil.disponibilidad_estructurada;
      delete payloadPerfil.visible_en_busqueda;
      update = await supabaseClient.from("perfiles_candidato").update(payloadPerfil).eq("user_id", currentProfile.id);
    }
    if (update.error && /idiomas|idioma_otro/.test(update.error.message || "")) {
      delete payloadPerfil.idiomas;
      delete payloadPerfil.idioma_otro;
      update = await supabaseClient.from("perfiles_candidato").update(payloadPerfil).eq("user_id", currentProfile.id);
    }
    if (update.error && /radio_desplazamiento|carnet_conducir|coche_propio/.test(update.error.message || "")) {
      delete payloadPerfil.radio_desplazamiento;
      delete payloadPerfil.carnet_conducir;
      delete payloadPerfil.coche_propio;
      update = await supabaseClient.from("perfiles_candidato").update(payloadPerfil).eq("user_id", currentProfile.id);
    }
    if (update.error) throw update.error;
    var perfil = await supabaseClient.from("perfiles").update({
      nombre: nombre,
      telefono: telefono
    }).eq("id", currentProfile.id);
    if (perfil.error) throw perfil.error;
    var cats = await supabaseClient.rpc("guardar_seleccion_candidato", {
      p_seleccion: { categorias: categorias, oficios: oficios }
    });
    if (cats.error && /could not find|schema cache|does not exist|PGRST202/i.test(cats.error.message || "")) {
      cats = await supabaseClient.rpc("guardar_categorias_candidato", {
        p_categorias: categorias,
        p_subcategorias: subcategorias
      });
    }
    if (cats.error) throw cats.error;
    var avisoCorreo = false;
    if (email && email !== currentProfile.email) {
      var cambio = await supabaseClient.auth.updateUser({ email: email }, { emailRedirectTo: urlRetornoAuth() });
      if (cambio.error) throw cambio.error;
      avisoCorreo = true;
      document.getElementById("editEmail").value = currentProfile.email || "";
    }
    if (nuevaClave) {
      var clave = await supabaseClient.auth.updateUser({ password: nuevaClave });
      if (clave.error) throw clave.error;
      document.getElementById("editPassword").value = "";
    }
    var sesion = await supabaseClient.auth.getSession();
    if (sesion.data.session) await cargarPerfilUsuario(sesion.data.session);
    if (typeof applyFilters === "function") applyFilters(false);
    if (activeWorkerCandidate && typeof renderWorkerDashboard === "function") renderWorkerDashboard(activeWorkerCandidate);
    if (typeof switchWorkerTab === "function") switchWorkerTab("dashboard");
    alert(avisoCorreo
      ? "Perfil guardado. Te hemos enviado un correo para confirmar el cambio de dirección. Hasta que lo confirmes, sigues entrando con el correo actual."
      : "Tus datos personales y tu perfil profesional se han guardado.");
  } catch (error) {
    alert(mensajeErrorDatos(error));
  } finally {
    if (boton) boton.disabled = false;
  }
}

async function persistirCalendarioCandidato() {
  if (!supabaseClient || !currentProfile || currentProfile.rol !== "candidato" || !activeWorkerCandidate) {
    alert("Inicia sesión para guardar la disponibilidad.");
    return false;
  }
  var guardado = await supabaseClient.from("perfiles_candidato").update({
    disponibilidad: activeWorkerCandidate.availability || {},
    fechas_concretas: activeWorkerCandidate.customDates || {},
    fecha_inicio: activeWorkerCandidate.startDateRange || null,
    fecha_fin: activeWorkerCandidate.endDateRange || null
  }).eq("user_id", currentProfile.id);
  if (guardado.error) {
    alert(mensajeErrorDatos(guardado.error));
    return false;
  }
  return true;
}
