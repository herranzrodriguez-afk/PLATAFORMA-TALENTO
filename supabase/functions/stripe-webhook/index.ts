import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

Deno.serve(async (req) => {
  const raw = await req.text();
  const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET") || "";
  const firma = req.headers.get("stripe-signature") || "";
  if (!secret || !(await firmaValida(raw, firma, secret))) {
    return new Response("Firma no válida", { status: 400 });
  }
  const event = JSON.parse(raw);
  if (event.type !== "checkout.session.completed") {
    return new Response("ok");
  }
  const session = event.data.object;
  const compraId = session.metadata?.compra_id || session.client_reference_id;
  if (!compraId || session.payment_status !== "paid") return new Response("ok");

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: compra } = await admin.from("compras").select("*").eq("id", compraId).maybeSingle();
  if (!compra || compra.estado === "pagada") return new Response("ok");

  await admin.from("compras").update({ estado: "pagada", stripe_session_id: session.id }).eq("id", compra.id);
  const { data: saldo } = await admin.from("creditos_empresa").select("saldo").eq("empresa_id", compra.empresa_id).maybeSingle();
  if (!saldo) {
    await admin.from("creditos_empresa").insert({ empresa_id: compra.empresa_id, saldo: compra.creditos });
  } else {
    await admin.from("creditos_empresa").update({
      saldo: saldo.saldo + compra.creditos,
      updated_at: new Date().toISOString(),
    }).eq("empresa_id", compra.empresa_id);
  }
  return new Response("ok");
});

async function firmaValida(raw: string, header: string, secret: string) {
  const partes: Record<string, string> = {};
  header.split(",").forEach((trozo) => {
    const [k, v] = trozo.split("=");
    if (k && v) partes[k] = v;
  });
  if (!partes.t || !partes.v1) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(partes.t + "." + raw));
  const hex = Array.from(new Uint8Array(mac)).map((b) => b.toString(16).padStart(2, "0")).join("");
  return hex === partes.v1;
}
