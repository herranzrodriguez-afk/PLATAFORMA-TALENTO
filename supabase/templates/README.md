# Plantillas de correo de Supabase Auth · YMA / yomeapunto.es

Plantillas HTML en español de España para los correos de autenticación. Están listas para pegar en **Authentication → Email Templates** del proyecto `aqkulibjdabcvsdtbwsi`, o para aplicar más adelante con la Management API. Este directorio **no** aplica nada en producción.

La web actual (`js/acceso.js`) canjea el enlace `/?token_hash=…&type=…` en yomeapunto.es. Por eso el botón y el enlace en texto plano usan `{{ .SiteURL }}` y `{{ .TokenHash }}`, no `{{ .ConfirmationURL }}`. Así el enlace abre la web (también en el móvil) y un antivirus que visite la URL no gasta el token antes de que la persona pulse. `{{ .ConfirmationURL }}` sigue siendo válido en Supabase si más adelante se prefiere el flujo estándar de redirección.

## Asuntos, archivos y variables

| Plantilla | Asunto | Archivo | Variables usadas |
| --- | --- | --- | --- |
| Confirmación de registro (`confirmation`) | Confirma tu correo en YoMeApunto | `confirmation.html` | `{{ .Email }}`, `{{ .SiteURL }}`, `{{ .TokenHash }}` |
| Recuperar contraseña (`recovery`) | Restablece tu contraseña de YoMeApunto | `recovery.html` | `{{ .Email }}`, `{{ .SiteURL }}`, `{{ .TokenHash }}` |
| Cambio de email (`email_change`) | Confirma tu nuevo correo en YoMeApunto | `email_change.html` | `{{ .Email }}`, `{{ .NewEmail }}`, `{{ .SiteURL }}`, `{{ .TokenHash }}` |
| Enlace mágico (`magic_link`) | Tu enlace para entrar en YoMeApunto | `magic_link.html` | `{{ .Email }}`, `{{ .SiteURL }}`, `{{ .TokenHash }}`, `{{ .Token }}` |
| Invitación (`invite`) | Te invitamos a YoMeApunto | `invite.html` | `{{ .Email }}`, `{{ .SiteURL }}`, `{{ .TokenHash }}` |
| Reautenticación (`reauthentication`) | `{{ .Token }} es tu código de YoMeApunto` | `reauthentication.html` | `{{ .Email }}`, `{{ .Token }}`, `{{ .SiteURL }}` |

`{{ .NewEmail }}` solo existe en la plantilla de cambio de email. `{{ .Token }}` es el código de un solo uso. `{{ .ConfirmationURL }}`, `{{ .RedirectTo }}` y `{{ .Data }}` están disponibles en las plantillas de autenticación, pero estas piezas no las usan.

Tipos del enlace (`type=`), alineados con `verifyOtp` de la web:

- confirmation → `signup`
- recovery → `recovery`
- email_change → `email_change`
- magic_link → `magiclink`
- invite → `invite`

## Logo

Las imágenes del correo tienen que estar en una URL pública. Las plantillas apuntan a:

`https://aqkulibjdabcvsdtbwsi.supabase.co/storage/v1/object/public/branding/yma2-logo-oscuro.png`

Ese PNG es el de **fondo oscuro** (wordmark claro), que encaja con la cabecera `#0f172a`. Súbelo al bucket público `branding` con el nombre exacto `yma2-logo-oscuro.png`. El archivo de origen en este repo es `img/brand/yma2-logo-oscuro.png`.

Si quieres tener también la versión de fondo claro (wordmark oscuro), el archivo es `img/brand/yma2-logo-claro.png` → `branding/yma2-logo-claro.png`. Estas plantillas no lo usan.

El `alt` es `YMA · yomeapunto.es`. Debajo del logo hay un texto de marca en celeste, para que el correo se lea aunque el cliente bloquee imágenes.

Hasta que el bucket exista, esa URL de Storage responde 404. Las previsualizaciones de `preview/` usan la copia local del PNG para poder revisar el diseño.

## Cómo pegarlas en el panel

1. Authentication → Email Templates.
2. Elige cada tipo, pega el **asunto** de la tabla y el HTML completo del archivo.
3. No borres las etiquetas `{{ ... }}`.
4. En plan Free, los proyectos creados a partir del 3 de junio de 2026 no pueden personalizar plantillas con el SMTP por defecto: hace falta SMTP propio, el hook Send Email o un plan de pago.

Los asuntos y las rutas locales también están en `supabase/config.toml` (`[auth.email.template.*]`), para el stack local. Eso no cambia el proyecto alojado.

## Previsualización

Abre `preview/*.html` en el navegador. Tienen las variables sustituidas por valores de ejemplo (`maria.garcia@correo.es`, `https://yomeapunto.es`, etc.).

## Pie

El pie dice «YoMeApunto · yomeapunto.es» y deja el marcador `[RAZÓN SOCIAL]`, igual que las páginas legales. No incluye CIF, domicilio ni correo inventados.
