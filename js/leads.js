// Formulario público de leads B2B. Inserta solo por la RPC validada.
(function () {
  var SUPABASE_URL_LEADS = typeof SUPABASE_URL !== "undefined" ? SUPABASE_URL : "https://aqkulibjdabcvsdtbwsi.supabase.co";
  var SUPABASE_KEY_LEADS = typeof SUPABASE_KEY !== "undefined" ? SUPABASE_KEY : "sb_publishable_Duk97cF1rT_bes6d0nG81Q_mYb4Uoiz";

  function clienteLeads() {
    if (typeof supabaseClient !== "undefined" && supabaseClient) return supabaseClient;
    if (typeof supabase === "undefined") return null;
    return supabase.createClient(SUPABASE_URL_LEADS, SUPABASE_KEY_LEADS);
  }

  function valor(id) {
    var el = document.getElementById(id);
    return el ? String(el.value || "").trim() : "";
  }

  async function enviarLeadB2b(ev) {
    ev.preventDefault();
    var msg = document.getElementById("leadB2bMsg");
    var btn = document.getElementById("leadB2bBtn");
    if (msg) {
      msg.textContent = "";
      msg.className = "lead-msg";
    }
    var client = clienteLeads();
    if (!client) {
      if (msg) {
        msg.textContent = "No se ha podido enviar ahora. Inténtalo de nuevo en un momento.";
        msg.className = "lead-msg err";
      }
      return;
    }
    if (btn) btn.disabled = true;
    try {
      var res = await client.rpc("crear_lead_b2b", {
        p_empresa: valor("leadEmpresa"),
        p_contacto: valor("leadContacto"),
        p_email: valor("leadEmail"),
        p_telefono: valor("leadTelefono") || null,
        p_sector: valor("leadSector") || null,
        p_oficios_interes: valor("leadOficios") || null,
        p_volumen_estimado: valor("leadVolumen") || null,
        p_modalidad_interes: valor("leadModalidad") || "otro",
        p_mensaje: valor("leadMensaje") || null,
        p_origen: document.body && document.body.dataset.origenLead ? document.body.dataset.origenLead : "empresas.html",
        p_web: valor("leadWeb") || null
      });
      if (res.error) throw res.error;
      ev.target.reset();
      if (msg) {
        msg.textContent = "Solicitud enviada. Te contactaremos para ver volumen, oficios y modalidad.";
        msg.className = "lead-msg ok";
      }
    } catch (error) {
      if (msg) {
        var texto = (error && error.message) ? String(error.message) : "";
        if (/schema cache|could not find the function|crear_lead_b2b/i.test(texto)) {
          texto = "No se ha podido enviar ahora. Inténtalo de nuevo en unos minutos.";
        }
        msg.textContent = texto || "No se ha podido enviar la solicitud.";
        msg.className = "lead-msg err";
      }
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    var form = document.getElementById("formLeadB2b");
    if (form) form.addEventListener("submit", enviarLeadB2b);
  });
})();
