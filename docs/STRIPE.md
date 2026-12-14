# Cobro con Stripe (modo test)

La web no guarda la clave secreta. Vive solo en Supabase, dentro de las funciones `stripe-checkout` y `stripe-webhook`.

## 1. Cuenta de Stripe

1. Crea la cuenta en https://dashboard.stripe.com/register y déjala en **modo test** (interruptor «Test mode»).
2. Developers → API keys → copia la **Secret key** (`sk_test_...`). No la pegues en el código ni en Vercel.

No hace falta crear productos a mano: el checkout usa el importe de la tabla `precios` (`contacto` = 4,99 € y 1 crédito; `paquete_10` = 39,90 € y 10 créditos). Si quieres cambiar el precio, edita esa tabla en el editor SQL.

## 2. Secretos en Supabase

Proyecto `aqkulibjdabcvsdtbwsi`. En el ordenador, con la CLI ya vinculada:

```bash
supabase secrets set STRIPE_SECRET_KEY=sk_test_... --project-ref aqkulibjdabcvsdtbwsi
```

El webhook se configura en el paso 4, cuando ya exista la URL.

## 3. Publicar las funciones

```bash
supabase functions deploy stripe-checkout --project-ref aqkulibjdabcvsdtbwsi
supabase functions deploy stripe-webhook --project-ref aqkulibjdabcvsdtbwsi --no-verify-jwt
```

`stripe-webhook` no lleva JWT de usuario: la llama Stripe. La firma se comprueba con `STRIPE_WEBHOOK_SECRET`.

URL del webhook:

`https://aqkulibjdabcvsdtbwsi.supabase.co/functions/v1/stripe-webhook`

## 4. Webhook en Stripe

1. Developers → Webhooks → Add endpoint.
2. URL de arriba.
3. Evento: `checkout.session.completed`.
4. Copia el **Signing secret** (`whsec_...`).
5. `supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_... --project-ref aqkulibjdabcvsdtbwsi`
6. Vuelve a desplegar `stripe-webhook` si el secreto se añadió después.

## 5. Probar

Tarjeta de prueba `4242 4242 4242 4242`, cualquier fecha futura y cualquier CVC. Al volver a la web, el saldo de créditos sube. «Desbloquear contacto» gasta 1 crédito y enseña correo y teléfono. Un perfil con `es_demo = true` se abre sin gastar créditos.
