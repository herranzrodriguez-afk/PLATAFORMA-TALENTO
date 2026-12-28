import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const auth = req.headers.get("Authorization") || "";
    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: auth } } },
    );
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) {
      return json({ error: "No autenticado" }, 401);
    }
    const { data: perfil } = await userClient.from("perfiles").select("rol, es_admin").eq("id", userData.user.id).maybeSingle();
    if (!perfil || perfil.rol !== "empresa" || perfil.es_admin) {
      return json({ error: perfil && perfil.es_admin ? "La cuenta de administrador no compra créditos" : "Solo una empresa puede comprar" }, 403);
    }
    const body = await req.json();
    const precioId = String(body.precio_id || "");
    const vuelta = String(body.return_url || "");
    if (!/^https?:\/\//.test(vuelta) || vuelta.includes("@")) {
      return json({ error: "URL de vuelta no válida" }, 400);
    }
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: precio } = await admin.from("precios").select("*").eq("id", precioId).eq("activo", true).maybeSingle();
    if (!precio) return json({ error: "Precio no disponible" }, 404);

    const { data: compra, error: altaErr } = await admin.from("compras").insert({
      empresa_id: userData.user.id,
      precio_id: precio.id,
      creditos: precio.creditos,
      importe_centimos: precio.importe_centimos,
      estado: "pendiente",
    }).select("id").single();
    if (altaErr) return json({ error: altaErr.message }, 500);

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) return json({ error: "Stripe no está configurado. Falta STRIPE_SECRET_KEY." }, 503);

    const params = new URLSearchParams();
    params.set("mode", "payment");
    params.set("success_url", vuelta + (vuelta.includes("?") ? "&" : "?") + "cobro=ok");
    params.set("cancel_url", vuelta + (vuelta.includes("?") ? "&" : "?") + "cobro=cancel");
    params.set("client_reference_id", compra.id);
    params.set("metadata[compra_id]", compra.id);
    params.set("metadata[empresa_id]", userData.user.id);
    params.set("metadata[creditos]", String(precio.creditos));
    params.set("line_items[0][quantity]", "1");
    params.set("line_items[0][price_data][currency]", "eur");
    params.set("line_items[0][price_data][unit_amount]", String(precio.importe_centimos));
    params.set("line_items[0][price_data][product_data][name]", precio.nombre);

    const stripe = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: { Authorization: "Bearer " + stripeKey, "Content-Type": "application/x-www-form-urlencoded" },
      body: params,
    });
    const session = await stripe.json();
    if (!stripe.ok) return json({ error: session.error?.message || "Stripe ha rechazado el cobro" }, 502);
    await admin.from("compras").update({ stripe_session_id: session.id }).eq("id", compra.id);
    return json({ url: session.url });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Error" }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
}
