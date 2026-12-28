// Panel privado de administración. Solo se carga la vista si es_admin.
var adminEstado = {
  pestana: "resumen",
  ocultarDemo: true,
  dias: 30,
  resumen: null,
  afluencia: null,
  cobertura: null,
  leads: [],
  directorio: []
};

function exigirAdminUi() {
  return typeof currentProfile !== "undefined" && currentProfile && currentProfile.es_admin === true;
}

function escAdmin(valor) {
  return String(valor == null ? "" : valor)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function eurosDesdeCentimos(n) {
  var v = Number(n || 0) / 100;
  return v.toLocaleString("es-ES", { style: "currency", currency: "EUR" });
}

function textoModalidad(id) {
  return {
    autoservicio: "Autoservicio",
    seleccion_exito: "Selección a éxito",
    outsourcing: "Outsourcing",
    otro: "Otro"
  }[id] || id || "—";
}

function textoEstadoLead(id) {
  return {
    nuevo: "Nuevo",
    contactado: "Contactado",
    en_negociacion: "En negociación",
    cerrado: "Cerrado",
    descartado: "Descartado"
  }[id] || id;
}

function cambiarPestanaAdmin(id) {
  adminEstado.pestana = id;
  document.querySelectorAll("#adminTabs button").forEach(function (btn) {
    btn.classList.toggle("is-on", btn.getAttribute("data-tab") === id);
  });
  document.querySelectorAll("[data-admin-panel]").forEach(function (panel) {
    panel.hidden = panel.getAttribute("data-admin-panel") !== id;
  });
  if (id === "documentos" && typeof cargarRevisionAdmin === "function") cargarRevisionAdmin();
  if (id === "leads") cargarLeadsAdmin();
  if (id === "directorio") cargarDirectorioAdmin();
  if (id === "zonas") cargarCoberturaAdmin();
}

function pintarKpi(id, valor, sub) {
  var caja = document.getElementById(id);
  if (!caja) return;
  var v = caja.querySelector(".et-kpi-value");
  var s = caja.querySelector(".et-kpi-sub");
  if (v) v.textContent = valor;
  if (s) s.textContent = sub || "";
}

function svgBarras(serie, claves, colores) {
  var w = 640;
  var h = 180;
  var pad = 24;
  var n = Math.max(serie.length, 1);
  var max = 1;
  serie.forEach(function (d) {
    claves.forEach(function (k) { max = Math.max(max, Number(d[k] || 0)); });
  });
  var grupo = (w - pad * 2) / n;
  var barra = Math.max(2, (grupo - 4) / claves.length);
  var svg = '<svg class="et-chart" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="Evolución de los últimos días">';
  svg += '<line x1="' + pad + '" y1="' + (h - pad) + '" x2="' + (w - pad) + '" y2="' + (h - pad) + '" stroke="#e2e8f0"/>';
  serie.forEach(function (d, i) {
    claves.forEach(function (k, j) {
      var val = Number(d[k] || 0);
      var bh = Math.round(((h - pad * 2) * val) / max);
      var x = pad + i * grupo + j * barra;
      var y = h - pad - bh;
      svg += '<rect x="' + x.toFixed(1) + '" y="' + y + '" width="' + Math.max(barra - 1, 1).toFixed(1) + '" height="' + bh + '" fill="' + colores[j] + '" rx="1"></rect>';
    });
  });
  svg += "</svg>";
  return svg;
}

function svgEmbudo(embudo) {
  var pasos = [
    ["Registrados", embudo.registrados || 0],
    ["Perfil completo", embudo.completos || 0],
    ["Verificados", embudo.verificados || 0],
    ["Desbloqueados", embudo.desbloqueados || 0],
    ["Contratados", embudo.contratados || 0]
  ];
  var max = 1;
  pasos.forEach(function (p) { max = Math.max(max, Number(p[1] || 0)); });
  return pasos.map(function (p) {
    var pct = Math.round((Number(p[1] || 0) / max) * 100);
    return '<div class="et-funnel-row"><span>' + p[0] + '</span><strong>' + p[1] + '</strong></div>' +
      '<div class="et-bar-track" style="margin:-4px 0 8px;"><div class="et-bar-fill" style="width:' + pct + '%"></div></div>';
  }).join("");
}

function briefRedesYma(prioridades) {
  var lineas = [
    "Brief para Redes YMA · Empresa Talento (yomeapunto.es)",
    "Objetivo: captar candidatos reales en zonas y oficios con poca cobertura.",
    ""
  ];
  (prioridades || []).forEach(function (p, i) {
    lineas.push((i + 1) + ". " + (p.tipo === "zona" ? "Zona" : "Oficio") + ": " + p.titulo);
    lineas.push("   Motivo: " + p.motivo);
    lineas.push("   Candidatos: " + (p.candidatos || 0) + " · Búsquedas: " + (p.busquedas || 0) + " · Sin cobertura: " + (p.sin_cobertura || 0));
  });
  lineas.push("");
  lineas.push("Mensaje sugerido: si trabajas de esto en esa zona, apúntate gratis en yomeapunto.es. Las empresas ven tu disponibilidad y tarifa; el teléfono solo se muestra si desbloquean el contacto.");
  return lineas.join("\n");
}

function csvPrioridades(prioridades) {
  var filas = [["tipo", "titulo", "candidatos", "busquedas", "sin_cobertura", "motivo"]];
  (prioridades || []).forEach(function (p) {
    filas.push([p.tipo, p.titulo, p.candidatos, p.busquedas, p.sin_cobertura, p.motivo]);
  });
  return filas.map(function (f) {
    return f.map(function (c) {
      var t = String(c == null ? "" : c).replace(/"/g, '""');
      return '"' + t + '"';
    }).join(",");
  }).join("\n");
}

function descargarTexto(nombre, texto, tipo) {
  var blob = new Blob([texto], { type: tipo || "text/plain;charset=utf-8" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nombre;
  a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 500);
}

async function copiarBriefYma() {
  var texto = briefRedesYma((adminEstado.cobertura && adminEstado.cobertura.prioridades) || []);
  try {
    await navigator.clipboard.writeText(texto);
    alert("Brief copiado. Ya puedes pegarlo en el chat de Redes YMA.");
  } catch (e) {
    prompt("Copia este brief:", texto);
  }
}

function exportarCsvYma() {
  descargarTexto("prioridades-redes-yma.csv", csvPrioridades((adminEstado.cobertura && adminEstado.cobertura.prioridades) || []), "text/csv;charset=utf-8");
}

function pintarResumenAdmin() {
  var r = adminEstado.resumen || {};
  var a = adminEstado.afluencia || {};
  pintarKpi("kpiCandidatos", String(r.candidatos || 0), (r.candidatos_reales || 0) + " reales · " + (r.candidatos_demo || 0) + " DEMO");
  pintarKpi("kpiCompletos", String(r.perfiles_completos || 0), (r.perfiles_completos_reales || 0) + " reales con perfil completo");
  pintarKpi("kpiDocs", String(r.documentos_verificados || 0), (r.documentos_pendientes || 0) + " pendientes de validar");
  pintarKpi("kpiEmpresas", String(r.empresas || 0), (r.empresas_activas || 0) + " con búsquedas o desbloqueos");
  pintarKpi("kpiBusquedas", String(r.busquedas_log || 0), (r.busquedas_sin_cobertura || 0) + " sin cobertura real");
  pintarKpi("kpiDesbloqueos", String(r.desbloqueos || 0), (r.contrataciones || 0) + " contrataciones · " + (r.valoraciones || 0) + " valoraciones");
  pintarKpi("kpiIngresos", eurosDesdeCentimos(r.ingresos_centimos), (r.compras_pagadas || 0) + " compras pagadas");
  pintarKpi("kpiLeads", String(r.leads_nuevos || 0), (r.leads_total || 0) + " leads B2B en total");

  var cmp = document.getElementById("adminComparativa");
  if (cmp) {
    cmp.innerHTML = "<span>Candidatos reales: " + (r.candidatos_reales || 0) + "</span>" +
      "<span>Candidatos DEMO: " + (r.candidatos_demo || 0) + "</span>" +
      "<span>Empresas reales: " + (r.empresas_reales || 0) + "</span>" +
      "<span>Leads nuevos: " + (r.leads_nuevos || 0) + "</span>";
  }

  var chart = document.getElementById("adminChart");
  if (chart) {
    chart.innerHTML = svgBarras(a.serie || [], ["candidatos", "empresas", "busquedas", "desbloqueos"], ["#4f46e5", "#0ea5e9", "#f59e0b", "#16a34a"]);
  }
  var funnel = document.getElementById("adminEmbudo");
  if (funnel) funnel.innerHTML = svgEmbudo(a.embudo || {});
}

function pintarCoberturaAdmin() {
  var c = adminEstado.cobertura || {};
  function tabla(id, filas, cols) {
    var el = document.getElementById(id);
    if (!el) return;
    if (!filas || !filas.length) {
      el.innerHTML = '<p class="et-empty">Todavía no hay datos suficientes.</p>';
      return;
    }
    var html = '<table class="et-table"><thead><tr>' + cols.map(function (c) { return "<th>" + c[0] + "</th>"; }).join("") + "</tr></thead><tbody>";
    filas.slice(0, 12).forEach(function (f) {
      html += "<tr>" + cols.map(function (c) { return "<td>" + escAdmin(f[c[1]] == null ? "—" : f[c[1]]) + "</td>"; }).join("") + "</tr>";
    });
    html += "</tbody></table>";
    el.innerHTML = html;
  }
  tabla("adminProvincias", c.provincias, [["Provincia", "provincia"], ["Candidatos", "candidatos"]]);
  tabla("adminCiudades", c.ciudades, [["Provincia", "provincia"], ["Ciudad", "ciudad"], ["Candidatos", "candidatos"]]);
  tabla("adminCategorias", c.categorias, [["Categoría", "nombre"], ["Candidatos", "candidatos"]]);
  tabla("adminOficios", (c.oficios || []).slice().sort(function (a, b) { return (a.candidatos || 0) - (b.candidatos || 0); }), [["Oficio", "nombre"], ["Candidatos", "candidatos"]]);
  tabla("adminHuecos", c.huecos, [["Provincia", "provincia"], ["Ciudad", "ciudad"], ["Oficio", "subcategoria"], ["Búsquedas", "busquedas"], ["A 0", "sin_resultados"]]);

  var prio = document.getElementById("adminPrioridades");
  if (!prio) return;
  var lista = c.prioridades || [];
  if (!lista.length) {
    prio.innerHTML = '<p class="et-empty">Cuando haya búsquedas o candidatos, aquí saldrán las prioridades.</p>';
    return;
  }
  prio.innerHTML = lista.map(function (p) {
    return '<div class="et-prio-item"><div><strong>' + (p.tipo === "zona" ? "Zona · " : "Oficio · ") + escAdmin(p.titulo) +
      "</strong><p>" + escAdmin(p.motivo) + "</p></div><span class=\"et-status warn\">" + escAdmin(p.candidatos || 0) + " cand.</span></div>";
  }).join("");
}

function pintarLeadsAdmin() {
  var cont = document.getElementById("adminLeadsLista");
  if (!cont) return;
  var filas = adminEstado.leads || [];
  if (!filas.length) {
    cont.innerHTML = '<p class="et-empty">No hay leads con este filtro.</p>';
    return;
  }
  cont.textContent = "";
  filas.forEach(function (lead) {
    var caja = document.createElement("article");
    caja.className = "et-lead";
    var cuando = lead.created_at ? new Date(lead.created_at).toLocaleString("es-ES") : "";
    caja.innerHTML = '<div class="et-lead-head"><div><strong></strong><div class="et-note"></div></div><span class="et-status info"></span></div>' +
      '<p class="et-note" style="margin-top:0;"></p>' +
      '<div class="et-lead-actions"><select></select></div>' +
      '<label class="et-note">Notas internas<textarea rows="2"></textarea></label>';
    caja.querySelector("strong").textContent = lead.empresa + " · " + lead.contacto;
    caja.querySelector(".et-lead-head .et-note").textContent = (lead.email || "") + (lead.telefono ? " · " + lead.telefono : "") + " · " + cuando;
    caja.querySelector(".et-status").textContent = textoEstadoLead(lead.estado);
    caja.querySelector("p.et-note").textContent = [textoModalidad(lead.modalidad_interes), lead.sector, lead.oficios_interes, lead.volumen_estimado, lead.mensaje].filter(Boolean).join(" · ");
    var sel = caja.querySelector("select");
    ["nuevo", "contactado", "en_negociacion", "cerrado", "descartado"].forEach(function (est) {
      var op = document.createElement("option");
      op.value = est;
      op.textContent = textoEstadoLead(est);
      if (est === lead.estado) op.selected = true;
      sel.appendChild(op);
    });
    var notas = caja.querySelector("textarea");
    notas.value = lead.notas_admin || "";
    sel.onchange = function () { guardarLeadAdmin(lead.id, sel.value, notas.value); };
    notas.onchange = function () { guardarLeadAdmin(lead.id, sel.value, notas.value); };
    cont.appendChild(caja);
  });
}

function pintarDirectorioAdmin() {
  var cont = document.getElementById("adminDirectorioLista");
  if (!cont) return;
  var filas = adminEstado.directorio || [];
  if (!filas.length) {
    cont.innerHTML = '<p class="et-empty">No hay resultados.</p>';
    return;
  }
  var html = '<table class="et-table"><thead><tr><th>Nombre</th><th>Contacto</th><th>Zona</th><th>Estado</th></tr></thead><tbody>';
  filas.forEach(function (f) {
    var estado = f.es_demo ? "DEMO" : (f.completo === false ? "Incompleto" : (f.verificado ? "Verificado" : "Activo"));
    if (f.desbloqueos != null) estado = (f.desbloqueos || 0) + " desbloqueos · " + (f.busquedas || 0) + " búsquedas";
    html += "<tr><td><strong>" + escAdmin(f.nombre || "—") + "</strong></td><td>" + escAdmin(f.email || "—") + (f.telefono ? "<br>" + escAdmin(f.telefono) : "") +
      "</td><td>" + escAdmin([f.ciudad, f.provincia].filter(Boolean).join(", ")) + "</td><td>" + escAdmin(estado) + "</td></tr>";
  });
  html += "</tbody></table>";
  cont.innerHTML = html;
}

async function cargarPanelAdmin() {
  if (!exigirAdminUi() || !supabaseClient) return;
  var aviso = document.getElementById("adminAviso");
  if (aviso) aviso.textContent = "Cargando datos reales…";
  try {
    var ocultar = adminEstado.ocultarDemo;
    var res = await supabaseClient.rpc("admin_resumen", { p_ocultar_demo: ocultar });
    if (res.error) throw res.error;
    adminEstado.resumen = res.data || {};
    var afl = await supabaseClient.rpc("admin_afluencia", { p_dias: adminEstado.dias, p_ocultar_demo: ocultar });
    if (afl.error) throw afl.error;
    adminEstado.afluencia = afl.data || {};
    pintarResumenAdmin();
    if (aviso) aviso.textContent = "";
    if (adminEstado.pestana === "zonas") await cargarCoberturaAdmin();
    if (adminEstado.pestana === "leads") await cargarLeadsAdmin();
    if (adminEstado.pestana === "directorio") await cargarDirectorioAdmin();
    if (adminEstado.pestana === "documentos" && typeof cargarRevisionAdmin === "function") cargarRevisionAdmin();
  } catch (error) {
    if (aviso) aviso.textContent = (error && error.message) ? error.message : "No se ha podido cargar el panel. Aplica la migración de administración en Supabase.";
  }
}

async function cargarCoberturaAdmin() {
  if (!exigirAdminUi() || !supabaseClient) return;
  var res = await supabaseClient.rpc("admin_cobertura", { p_ocultar_demo: adminEstado.ocultarDemo });
  if (res.error) {
    var aviso = document.getElementById("adminAviso");
    if (aviso) aviso.textContent = res.error.message;
    return;
  }
  adminEstado.cobertura = res.data || {};
  pintarCoberturaAdmin();
}

async function cargarLeadsAdmin() {
  if (!exigirAdminUi() || !supabaseClient) return;
  var filtro = document.getElementById("adminLeadsFiltro");
  var estado = filtro && filtro.value ? filtro.value : null;
  var res = await supabaseClient.rpc("admin_listar_leads", { p_estado: estado });
  if (res.error) {
    var aviso = document.getElementById("adminAviso");
    if (aviso) aviso.textContent = res.error.message;
    return;
  }
  adminEstado.leads = res.data || [];
  pintarLeadsAdmin();
}

async function guardarLeadAdmin(id, estado, notas) {
  if (!exigirAdminUi() || !supabaseClient) return;
  var res = await supabaseClient.rpc("admin_actualizar_lead", { p_id: id, p_estado: estado, p_notas: notas });
  if (res.error) {
    alert(res.error.message || "No se ha podido guardar el lead.");
    return;
  }
  cargarLeadsAdmin();
  if (typeof cargarPanelAdmin === "function") {
    var r = await supabaseClient.rpc("admin_resumen", { p_ocultar_demo: adminEstado.ocultarDemo });
    if (!r.error) {
      adminEstado.resumen = r.data || {};
      pintarKpi("kpiLeads", String((adminEstado.resumen.leads_nuevos) || 0), (adminEstado.resumen.leads_total || 0) + " leads B2B en total");
    }
  }
}

async function cargarDirectorioAdmin() {
  if (!exigirAdminUi() || !supabaseClient) return;
  var tipo = document.getElementById("adminDirTipo");
  var q = document.getElementById("adminDirQ");
  var res = await supabaseClient.rpc("admin_directorio", {
    p_tipo: tipo ? tipo.value : "candidatos",
    p_q: q ? q.value : "",
    p_ocultar_demo: adminEstado.ocultarDemo
  });
  if (res.error) {
    var aviso = document.getElementById("adminAviso");
    if (aviso) aviso.textContent = res.error.message;
    return;
  }
  adminEstado.directorio = res.data || [];
  pintarDirectorioAdmin();
}

function iniciarPanelAdmin() {
  var toggle = document.getElementById("adminOcultarDemo");
  if (toggle && !toggle.dataset.listo) {
    toggle.dataset.listo = "1";
    toggle.checked = true;
    toggle.onchange = function () {
      adminEstado.ocultarDemo = !!toggle.checked;
      cargarPanelAdmin();
    };
  }
  document.querySelectorAll("#adminTabs button").forEach(function (btn) {
    btn.onclick = function () { cambiarPestanaAdmin(btn.getAttribute("data-tab")); };
  });
  document.querySelectorAll("#adminPeriodo button").forEach(function (btn) {
    btn.onclick = function () {
      adminEstado.dias = Number(btn.getAttribute("data-dias") || 30);
      document.querySelectorAll("#adminPeriodo button").forEach(function (b) { b.classList.toggle("active", b === btn); });
      cargarPanelAdmin();
    };
  });
  var filtro = document.getElementById("adminLeadsFiltro");
  if (filtro) filtro.onchange = cargarLeadsAdmin;
  var tipo = document.getElementById("adminDirTipo");
  if (tipo) tipo.onchange = cargarDirectorioAdmin;
  var q = document.getElementById("adminDirQ");
  if (q) q.oninput = function () { cargarDirectorioAdmin(); };
  cambiarPestanaAdmin(adminEstado.pestana || "resumen");
}
