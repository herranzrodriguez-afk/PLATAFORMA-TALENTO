// Valoraciones privadas. Solo se piden si la sesión es de empresa o admin.
var resumenValoraciones = {};

function esEmpresaLogueada() {
  return typeof currentProfile !== "undefined" && currentProfile && (currentProfile.rol === "empresa" || currentProfile.es_admin);
}

function textoResumenValoracion(candidatoId) {
  if (!esEmpresaLogueada()) return "";
  var r = resumenValoraciones[candidatoId];
  if (!r || !r.total) return "Sin valoraciones";
  return r.media + " · " + r.total + (r.total === 1 ? " valoración" : " valoraciones") + " · " + r.pct_volveria + "% volverían a contratar";
}

async function cargarResumenValoraciones() {
  resumenValoraciones = {};
  actualizarOrdenValoraciones();
  if (!esEmpresaLogueada() || !supabaseClient) return;
  var res = await supabaseClient.rpc("resumen_valoraciones");
  if (res.error || !res.data) return;
  res.data.forEach(function (fila) {
    resumenValoraciones[fila.candidato_id] = fila;
  });
}

function actualizarOrdenValoraciones() {
  var sel = document.getElementById("ordenResultados");
  if (!sel) return;
  var actual = sel.querySelector('option[value="valorados"]');
  if (esEmpresaLogueada() && currentProfile.rol === "empresa") {
    if (!actual) {
      var op = document.createElement("option");
      op.value = "valorados";
      op.textContent = "Mejor valorados";
      sel.appendChild(op);
    }
  } else if (actual) {
    if (sel.value === "valorados") sel.value = "coincidencia";
    actual.remove();
  }
}

function pintarResumenEnTarjeta(cuerpo, candidato) {
  if (!esEmpresaLogueada() || currentProfile.rol !== "empresa") return;
  var linea = document.createElement("p");
  linea.className = "valoracion-resumen";
  linea.textContent = textoResumenValoracion(candidato.id);
  cuerpo.appendChild(linea);
  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "company-dash-close";
  btn.textContent = "Ver valoraciones";
  btn.onclick = function () { abrirDetalleValoraciones(candidato.id); };
  cuerpo.appendChild(btn);
}

function cerrarModalValoracion() {
  var modal = document.getElementById("valoracionModal");
  if (modal) modal.style.display = "none";
}

function abrirModalValoracion(html) {
  var modal = document.getElementById("valoracionModal");
  var cuerpo = document.getElementById("valoracionModalCuerpo");
  if (!modal || !cuerpo) return;
  cuerpo.innerHTML = html;
  modal.style.display = "flex";
}

function estrellasCampo(nombre, valor) {
  var html = '<div class="estrellas" data-campo="' + nombre + '">';
  for (var i = 1; i <= 5; i++) {
    html += '<button type="button" data-valor="' + i + '" aria-label="' + i + ' de 5"' + (valor === i ? ' class="is-on"' : "") + ">" + (i <= (valor || 0) ? "★" : "☆") + "</button>";
  }
  html += "</div>";
  return html;
}

function leerEstrellas(nombre) {
  var caja = document.querySelector('#valoracionModal .estrellas[data-campo="' + nombre + '"]');
  if (!caja) return 0;
  var on = caja.querySelector("button.is-on");
  return on ? Number(on.dataset.valor) : 0;
}

function enlazarEstrellas() {
  document.querySelectorAll("#valoracionModal .estrellas").forEach(function (caja) {
    caja.querySelectorAll("button").forEach(function (btn) {
      btn.onclick = function () {
        var valor = Number(btn.dataset.valor);
        caja.querySelectorAll("button").forEach(function (otro) {
          var n = Number(otro.dataset.valor);
          otro.classList.toggle("is-on", n === valor);
          otro.textContent = n <= valor ? "★" : "☆";
        });
      };
    });
  });
}

async function abrirEncuestaValoracion(candidatoId) {
  if (!currentProfile || currentProfile.rol !== "empresa") return;
  var previa = await supabaseClient.rpc("mi_valoracion", { p_candidato: candidatoId });
  var v = previa.data && previa.data[0] ? previa.data[0] : {};
  abrirModalValoracion(
    "<h3>Valorar contratación</h3>"
    + "<p class=\"valoracion-ayuda\">Un minuto como mucho. Las notas las ven otras empresas, no el candidato.</p>"
    + "<label>Nota general</label>" + estrellasCampo("nota", v.nota || 0)
    + "<label>Puntualidad</label>" + estrellasCampo("puntualidad", v.puntualidad || 0)
    + "<label>Profesionalidad y trato</label>" + estrellasCampo("profesionalidad", v.profesionalidad || 0)
    + "<label>Calidad del trabajo</label>" + estrellasCampo("calidad", v.calidad || 0)
    + "<p class=\"valoracion-pregunta\">¿Volverías a contratarle?</p>"
    + "<div class=\"valoracion-si-no\">"
    + "<label><input type=\"radio\" name=\"volveria\" value=\"si\"" + (v.volveria === true ? " checked" : "") + "> Sí</label>"
    + "<label><input type=\"radio\" name=\"volveria\" value=\"no\"" + (v.volveria === false ? " checked" : "") + "> No</label>"
    + "</div>"
    + "<label for=\"valoracionComentario\">Comentario breve para otras empresas (opcional)</label>"
    + "<textarea id=\"valoracionComentario\" maxlength=\"300\" rows=\"3\" placeholder=\"Objetivo y profesional. Sin datos personales.\"></textarea>"
    + "<p id=\"valoracionCuenta\" class=\"valoracion-ayuda\">0 / 300</p>"
    + "<p id=\"valoracionError\" class=\"valoracion-error\" hidden></p>"
    + "<div class=\"valoracion-acciones\"><button type=\"button\" class=\"company-dash-close\" onclick=\"cerrarModalValoracion()\">Cancelar</button>"
    + "<button type=\"button\" class=\"company-dash-primary\" id=\"valoracionGuardar\">Guardar valoración</button></div>"
  );
  enlazarEstrellas();
  var area = document.getElementById("valoracionComentario");
  var cuenta = document.getElementById("valoracionCuenta");
  if (area) {
    area.value = v.comentario || "";
    if (cuenta) cuenta.textContent = area.value.length + " / 300";
    area.oninput = function () { if (cuenta) cuenta.textContent = area.value.length + " / 300"; };
  }
  var guardar = document.getElementById("valoracionGuardar");
  if (guardar) guardar.onclick = function () { enviarValoracion(candidatoId); };
}

async function enviarValoracion(candidatoId) {
  var error = document.getElementById("valoracionError");
  var nota = leerEstrellas("nota");
  var puntualidad = leerEstrellas("puntualidad");
  var profesionalidad = leerEstrellas("profesionalidad");
  var calidad = leerEstrellas("calidad");
  var volver = document.querySelector('#valoracionModal input[name="volveria"]:checked');
  if (!nota || !puntualidad || !profesionalidad || !calidad || !volver) {
    if (error) { error.hidden = false; error.textContent = "Marca las cuatro notas y si volverías a contratarle."; }
    return;
  }
  var comentario = document.getElementById("valoracionComentario");
  var res = await supabaseClient.rpc("guardar_valoracion", {
    p_candidato: candidatoId,
    p_nota: nota,
    p_puntualidad: puntualidad,
    p_profesionalidad: profesionalidad,
    p_calidad: calidad,
    p_volveria: volver.value === "si",
    p_comentario: comentario ? comentario.value : null
  });
  if (res.error) {
    if (error) { error.hidden = false; error.textContent = res.error.message || "No se ha podido guardar."; }
    return;
  }
  cerrarModalValoracion();
  await cargarResumenValoraciones();
  if (typeof cargarPanelEmpresa === "function") cargarPanelEmpresa("preseleccion");
  if (typeof buscarTalento === "function") buscarTalento(false);
}

function barraCriterio(nombre, valor) {
  var pct = Math.max(0, Math.min(100, (Number(valor) || 0) / 5 * 100));
  return '<div class="barra-criterio"><span>' + nombre + '</span><div><i style="width:' + pct + '%"></i></div><strong>' + (valor || "—") + "</strong></div>";
}

async function abrirDetalleValoraciones(candidatoId) {
  if (!esEmpresaLogueada()) return;
  var res = await supabaseClient.rpc("detalle_valoraciones", { p_candidato: candidatoId });
  if (res.error) {
    abrirModalValoracion("<h3>Valoraciones</h3><p>No se han podido leer las valoraciones.</p>");
    return;
  }
  var d = res.data && res.data[0];
  if (!d || !d.total) {
    abrirModalValoracion("<h3>Valoraciones</h3><p>Sin valoraciones todavía.</p><button type=\"button\" class=\"company-dash-close\" onclick=\"cerrarModalValoracion()\">Cerrar</button>");
    return;
  }
  var comentarios = d.comentarios || [];
  var lista = comentarios.length
    ? comentarios.map(function (c) {
      var fecha = c.fecha ? new Date(c.fecha).toLocaleDateString("es-ES") : "";
      return "<li><strong>Empresa verificada</strong> · " + fecha + "<p></p></li>";
    }).join("")
    : "<li>No hay comentarios escritos.</li>";
  abrirModalValoracion(
    "<h3>Valoraciones</h3>"
    + "<p class=\"valoracion-media\">" + d.media + " de media · " + d.total + (d.total === 1 ? " valoración" : " valoraciones") + " · " + d.pct_volveria + "% volverían a contratar</p>"
    + barraCriterio("Puntualidad", d.media_puntualidad)
    + barraCriterio("Profesionalidad y trato", d.media_profesionalidad)
    + barraCriterio("Calidad del trabajo", d.media_calidad)
    + "<ul class=\"valoracion-comentarios\">" + lista + "</ul>"
    + "<button type=\"button\" class=\"company-dash-close\" onclick=\"cerrarModalValoracion()\">Cerrar</button>"
  );
  var items = document.querySelectorAll("#valoracionModal .valoracion-comentarios p");
  comentarios.forEach(function (c, i) {
    if (items[i]) items[i].textContent = c.comentario || "";
  });
}

async function marcarContratado(candidatoId) {
  var res = await supabaseClient.rpc("marcar_contratado", { p_candidato: candidatoId });
  if (res.error) {
    alert(res.error.message || "No se ha podido marcar la contratación.");
    return;
  }
  if (typeof cargarPanelEmpresa === "function") cargarPanelEmpresa("preseleccion");
}

async function completarBotonesContacto(cont) {
  if (!cont || !supabaseClient || !currentProfile || currentProfile.rol !== "empresa") return;
  var res = await supabaseClient.rpc("estado_contactos");
  var mapa = {};
  (res.data || []).forEach(function (fila) { mapa[fila.candidato_id] = fila; });
  cont.querySelectorAll("[data-candidato]").forEach(function (item) {
    var id = item.getAttribute("data-candidato");
    var estado = mapa[id] || {};
    var acciones = item.querySelector(".contacto-acciones");
    if (!acciones) return;
    if (!estado.contratado) {
      var marcar = document.createElement("button");
      marcar.type = "button";
      marcar.className = "company-dash-close";
      marcar.textContent = "Marcar como contratado";
      marcar.onclick = function () { marcarContratado(id); };
      acciones.appendChild(marcar);
    } else {
      var valorar = document.createElement("button");
      valorar.type = "button";
      valorar.className = "company-dash-primary";
      valorar.textContent = estado.valorada ? "Actualizar valoración" : "Valorar contratación";
      valorar.onclick = function () { abrirEncuestaValoracion(id); };
      acciones.appendChild(valorar);
    }
  });
}
