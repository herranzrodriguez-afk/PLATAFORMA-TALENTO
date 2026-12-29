# Preparar el acceso seguro de Empresa Talento

Hola Javier. Esta guía deja lista la parte de cuentas (candidatos y empresas) y las tablas de la base de datos. Los pasos van en orden. No hace falta tocar código: es entrar en Supabase, en Vercel y en cdmon, copiar y pulsar.

La web sigue siendo la misma a la vista. Lo que cambia es que la contraseña ya no se guarda en nuestras tablas ni se compara en el navegador. La gestiona Supabase Auth.

Proyecto: `https://aqkulibjdabcvsdtbwsi.supabase.co`

Entra siempre con la cuenta de Supabase dueña de ese proyecto.

## Antes de nada: las contraseñas antiguas hay que darlas por perdidas

Hasta ahora la web hacía dos cosas que no se pueden deshacer:

1. Guardaba la contraseña del candidato **en texto plano** en la tabla `candidatos` (columna `password`).
2. Al entrar, el navegador se descargaba las filas y comparaba la contraseña ahí mismo. Quien pudiera leer esa tabla veía correos, teléfonos y contraseñas.

Aunque borremos la columna, esas contraseñas **ya no sirven como secreto**. También pueden seguir en copias de seguridad antiguas de Supabase. No las descargues, no las reenvíes y no las vuelvas a usar.

Qué implica:

- No se pueden “pasar” a Supabase Auth. Auth no acepta una contraseña en claro para copiarla, y no debemos hacerlo.
- Cada persona que ya se hubiera apuntado tiene que **elegir una contraseña nueva**.
- Las cuentas de ejemplo Ana y Lucía con la clave `123` estaban escritas en la propia página. Eran de demostración y ya se han quitado. El problema serio es si en la tabla `candidatos` hay personas reales.

Más abajo, en el paso 4, está cómo avisarlas (invitar por correo para que pongan una clave nueva). El enlace de invitación no usa la contraseña vieja.

Si la tabla estaba vacía, no tienes a quién avisar. Aun así aplica las migraciones: la segunda borra la columna por si más adelante apareciera en un respaldo que alguien importe.

## 1. Crear las tablas (siete consultas)

Abre el editor SQL:

https://supabase.com/dashboard/project/aqkulibjdabcvsdtbwsi/sql/new

Hay siete archivos en la carpeta `supabase/migrations/` del proyecto. Pégalos **enteros**, uno por uno, y pulsa **Run** después de cada uno. Espera a que diga Success antes del siguiente. Si ya ejecutaste hasta el sexto, solo tienes que añadir el séptimo.

1. `20261130160000_acceso_y_perfiles.sql`  
   Crea perfiles, el catálogo de categorías, las reglas de quién puede leer qué, y la vista pública del buscador (sin teléfono ni correo).
2. `20261130161000_retirar_password_texto_plano.sql`  
   Copia los candidatos antiguos **sin** la contraseña a `candidatos_archivo` y borra las columnas que parecen una clave. Cierra la tabla vieja para que la web no pueda leerla.
3. `20261130162000_archivos_privados.sql`  
   Crea el almacén privado de fotos y currículums. Cada persona solo entra en su carpeta.
4. `20261130170000_catalogo_busqueda.sql`  
   Sustituye el catálogo provisional por las familias de oficio (hostelería, promoción, eventos, retail, logística, limpieza, recepción, seguridad e industria), los requisitos (manipulador, TIP, carné C, carretillero), la experiencia por oficio y las búsquedas guardadas.
5. `20261130171000_foto_publica.sql`  
   Crea el almacén `candidatos-publicos` para una miniatura muy pequeña y borrosa que sale en las tarjetas. Si falla, el buscador sigue funcionando sin foto. En Storage → New bucket: nombre `candidatos-publicos`, **público**, límite 500 KB, y vuelve a ejecutar el archivo.
6. `20261201120000_es_demo.sql`  
   Añade `perfiles.es_demo` (si no existe) y lo enseña en `v_candidatos_publicos`. La web pone la etiqueta DEMO en las tarjetas y en el mapa. No añade nombre, teléfono ni correo. Desde la web nadie puede marcarse como demo; se cambia en el editor SQL.
7. `20261201143000_desplazamiento_y_tarifas.sql`  
   Después del archivo 6. Añade el radio de desplazamiento, el carnet, el coche y el precio por oficio. No cambia las filas que ya existen: si un oficio no tiene precio, el buscador sigue usando la tarifa general. No hace falta un update de los candidatos demo.

Si la tercera consulta falla, las dos primeras pueden quedarse hechas. En ese caso crea el almacén a mano:

1. Storage → New bucket.
2. Nombre exacto: `candidatos-archivos`.
3. **Private** (que no esté marcado como público).
4. Límite 10 MB.
5. Vuelve a ejecutar solo el tercer archivo para crear las reglas, o dime el error.

No ejecutes trozos sueltos. Si una consulta falla, no sigas: copia el mensaje rojo.

### Qué queda protegido

- Un candidato solo lee y modifica su ficha.
- Una empresa solo lee y modifica la suya.
- Una empresa **no** puede leer el correo, el teléfono, la foto ni el CV de un candidato. El negocio es pagar para desbloquear el contacto, y eso todavía no está conectado (el pago de la web sigue siendo una simulación).
- Para el mapa y la búsqueda hay una vista, `v_candidatos_publicos`, que solo saca categoría, subcategoría, provincia, municipio, tarifa, disponibilidad y si el perfil es de prueba (`es_demo`). No saca nombre, teléfono ni correo.
- El catálogo de categorías lo puede leer cualquiera (hace falta para el formulario). Solo un administrador puede cambiarlo.
- Nadie puede marcarse a sí mismo como administrador ni como perfil demo desde la web.

## 2. Activar el acceso por correo

1. Authentication → Providers → **Email**: activado.
2. Deja activada la casilla de **confirmación de correo** (Confirm email). Si la quitas, alguien podría registrarse con el correo de otra persona y, al hacerlo, ver datos viejos de ese correo. Tiene que seguir activada.
3. Longitud mínima de contraseña: **8**.
4. Authentication → URL Configuration:
   - **Site URL:** `https://yomeapunto.es`
   - **Redirect URLs**, añade cada una de estas líneas:
     - `https://yomeapunto.es/**`
     - `https://www.yomeapunto.es/**`
     - `http://localhost:5500/**`
     - `http://127.0.0.1:5500/**`
     - La dirección `*.vercel.app` de tu proyecto en Vercel (Settings → Domains). Cópiala y ponle `/**` al final, por ejemplo `https://tu-proyecto.vercel.app/**`.
5. Guarda.

La Site URL tiene que ser exactamente el dominio que abre la web, con `https://` y sin barra al final. Recomendado: `https://yomeapunto.es`.

No hace falta una clave secreta en la página. La clave que ya está en `index.html` es la **publishable** (pública a propósito). La clave **secret** / `service_role` abre todas las tablas saltándose las reglas. No la copies a la web, ni a Vercel, ni a un chat.

Si algún día rotas la clave publishable en Project Settings → API Keys, sustituye la línea `SUPABASE_KEY` de `index.html` por la nueva publishable y vuelve a desplegar. Nada más.

## 3. Textos de los correos (para que el enlace funcione desde el móvil)

Authentication → Email Templates.

El enlace tiene que traer a la persona a yomeapunto.es aunque abra el correo en el móvil. Sustituye el cuerpo de estas tres plantillas. No borres las etiquetas `{{ ... }}`: sin ellas el enlace no sirve.

**Confirm signup** (confirmar el alta):

```html
<h2>Confirma tu cuenta en Empresa Talento</h2>
<p>Pulsa el botón para activar tu acceso. Si no has creado una cuenta, ignora este mensaje.</p>
<p><a href="{{ .SiteURL }}/?token_hash={{ .TokenHash }}&type=signup">Confirmar mi correo</a></p>
```

**Reset password** (contraseña nueva):

```html
<h2>Elige una contraseña nueva</h2>
<p>Has pedido cambiar la contraseña de Empresa Talento. Si no has sido tú, ignora este mensaje.</p>
<p><a href="{{ .SiteURL }}/?token_hash={{ .TokenHash }}&type=recovery">Crear una contraseña nueva</a></p>
```

**Invite user** (invitar a quien ya estaba apuntado):

```html
<h2>Activa tu acceso a Empresa Talento</h2>
<p>Te hemos preparado la cuenta. Elige una contraseña nueva en este enlace. No uses la contraseña antigua.</p>
<p><a href="{{ .SiteURL }}/?token_hash={{ .TokenHash }}&type=invite">Activar mi cuenta</a></p>
```

El correo de Supabase (el que viene de serie) sirve para probar, pero tiene un límite de envíos. Cuando la web tenga movimiento de verdad, habrá que conectar un correo propio (SMTP). No bloquea estas pruebas.

## 4. Personas que ya estaban en `candidatos`, y tu usuario administrador

### Si había candidatos de verdad

Cuando el paso 1 haya terminado, en el editor SQL:

```sql
select email, nombre, telefono, provincia, municipio, precio
from public.candidatos_archivo
order by email;
```

Para cada correo:

1. Authentication → Users → **Invite user**.
2. Escribe solo el correo. No escribas la contraseña antigua.
3. Le llegará el correo del paso 3. Al abrirlo pondrá una contraseña nueva.
4. Con el mismo correo, la ficha recupera nombre, teléfono, provincia, municipio y tarifa. La contraseña no se recupera. Las categorías las elegirá al editar el perfil, porque antes no se guardaban.

Si ese correo ya existe en Users porque alguien probó a registrarse, no lo invites otra vez. Entra en el usuario y usa **Send password recovery**.

### Tu acceso de administrador

El panel «Afluencia y seguimiento» solo lo ve una cuenta con la marca de administrador. El botón no aparece para visitantes, candidatos ni empresas normales.

1. En la web, entra en **Soy empresa** y regístrate con tu correo (el que quieras usar para administrar). Confirma el correo.
2. En el editor SQL, cambia el correo del ejemplo por el tuyo y ejecuta:

```sql
update public.perfiles
set es_admin = true
where lower(email) = lower('TU_CORREO');
```

3. Comprueba:

```sql
select email, rol, es_admin
from public.perfiles
order by created_at;
```

4. Recarga la web y entra con esa cuenta. Tiene que abrirse el panel **Afluencia y seguimiento**. Esa cuenta no ve el buscador de candidatos, el área de empresa ni los botones de desbloqueo. Con una cuenta normal el panel no debe verse.

Después de las migraciones anteriores, aplica también `supabase/migrations/20261228130000_admin_afluencia_leads.sql`. Crea el registro anónimo de búsquedas, la bandeja de leads B2B y las funciones del panel. Es idempotente: se puede pegar entero otra vez.

Después aplica `supabase/migrations/20261228140000_rol_admin_puro.sql`. Impide que una cuenta con `es_admin = true` desbloquee contactos, registre búsquedas de empresa o valore contrataciones. También es idempotente.

Después aplica `supabase/migrations/20261229140000_disponibilidad_por_dia.sql`. Pasa la disponibilidad al formato por día (mañana, tarde, noche, todo el día y horario exacto opcional) y actualiza los perfiles DEMO.

Después aplica `supabase/migrations/20261229141000_idiomas_candidato.sql`. Añade idiomas e idioma_otro, conserva carnet y coche, y los enseña en la vista pública del buscador.

Después aplica `supabase/migrations/20261229160000_idiomas_lista_corta.sql`. Deja solo castellano, inglés, alemán, francés, italiano, catalán, gallego, euskera y otros. Los idiomas que salen de la lista pasan a «otros».

Esa marca no se puede poner desde el formulario. Si alguien la intenta cambiar desde el navegador, la base de datos lo ignora.

La cuenta administradora es solo de dueño. El listado de candidatos y empresas se consulta en la pestaña **Candidatos y empresas** del panel, no en el buscador comercial. Para probar la experiencia de empresa hay que usar otra cuenta con `rol = empresa` y `es_admin = false`.

## 5. Catálogo de oficios

El alta y el buscador leen las tablas. La lista de partida (la del archivo 4) cubre hostelería, promoción, eventos, retail, logística, limpieza, recepción, seguridad e industria. Puedes cambiar nombres, desactivar filas o añadir oficios: la web enseña lo que esté con `activa` en true.

Cada subcategoría puede pedir un requisito (`requisitos` y `subcategoria_requisitos`): por ejemplo el carné de manipulador, el TIP, el carné C o el de carretillero. El candidato marca si lo tiene. No sube el documento todavía.

El código `id` no se cambia después (es el enlace con las fichas). El `nombre` y el `alias` sí. El `alias` sirve para que al escribir «cocinero italiano» salga «Cocinero de cocina italiana».

Para editarla: Table Editor.

https://supabase.com/dashboard/project/aqkulibjdabcvsdtbwsi/editor

**Añadir una categoría**

1. Tabla `categorias` → Insert → Insert row.
2. `id`: código corto en minúsculas, sin espacios ni tildes. Ejemplo: `auxiliar_eventos`. Luego no lo cambies, porque los candidatos quedan ligados a ese código.
3. `nombre`: lo que se lee en la web. Ejemplo: `Auxiliar de eventos`. Este sí se puede corregir.
4. `orden`: un número para ordenar (10, 20, 30…).
5. `activa`: true.

**Añadir una subcategoría**

1. Tabla `subcategorias` → Insert row.
2. `id`: por ejemplo `promotor_electronica`.
3. `categoria_id`: el `id` de la categoría padre, exactamente igual.
4. `nombre`, `orden`, `activa`.

**Ocultar una** sin romper fichas ya guardadas: pon `activa` en false. No la borres si alguien ya la eligió; el borrado se niega mientras esté en uso. Al desactivarla deja de salir en los formularios.

El buscador de empresas **todavía no** filtra por subcategoría. Eso es el siguiente bloque. El alta ya guarda las dos cosas.

## 6. El dominio yomeapunto.es (cdmon → Vercel)

La web se publica en Vercel. El dominio lo tienes en cdmon. Hay que decirle a cdmon que apunte a Vercel, y decirle a Vercel que acepte el dominio. El correo del dominio (si lo usas en cdmon) no se toca: no cambies los registros MX.

### En Vercel

1. Abre el proyecto → Settings → Domains.
2. Añade `yomeapunto.es`.
3. Añade `www.yomeapunto.es`.
4. Elige `yomeapunto.es` como dominio principal y la redirección de `www` hacia él (Vercel lo ofrece al añadir el www).
5. Vercel te enseña los registros DNS que pide. **Copia esos valores** si son distintos de los de abajo. Hoy lo habitual es:

| Tipo | Host / nombre | Valor |
| --- | --- | --- |
| A | `@` (a veces el propio dominio, o vacío) | `76.76.21.21` |
| CNAME | `www` | `cname.vercel-dns.com` |

### En cdmon

1. Panel de cdmon → Dominios → `yomeapunto.es` → DNS (zona DNS).
2. No cambies los servidores de nombres (nameservers) a Vercel. La zona se queda en cdmon; solo se añaden estos registros.
3. Quita registros **A** o **CNAME** viejos de `@` y de `www` que apunten al parking u otro hosting. Si dejas dos registros A distintos, el dominio a veces abre y a veces no.
4. Si hay una “redirección web” de cdmon en `www`, quítala. Si no, choca con el CNAME.
5. Crea el registro A y el CNAME con los valores que te haya enseñado Vercel.
6. No toques MX, TXT de correo ni otros registros que no te haya pedido Vercel.

La propagación puede tardar un rato (desde unos minutos hasta unas horas). En Vercel el dominio pasa a válido y el candado HTTPS lo pone Vercel solo. Cuando `https://yomeapunto.es` abra la web, prueba también `https://www.yomeapunto.es`: tiene que llevarte a la dirección principal.

Hasta que el dominio responda, la dirección `.vercel.app` del proyecto sigue sirviendo para probar. Tiene que estar en las Redirect URLs del paso 2.

## 7. Variables de entorno en Vercel

Esta versión **no lee variables de entorno**. La página es un HTML y la clave publishable va en el código, que es lo correcto para esa clave.

No añadas `SUPABASE_SERVICE_ROLE_KEY`, ni la clave secret, ni ninguna clave “service role” en Vercel. No hace falta para esta web y, si se cuela en el navegador, anula toda la protección.

Tampoco hace falta `SUPABASE_URL`: ya está en `index.html`.

## 8. Cómo comprobar que ha quedado bien

Hazlo en una ventana de incógnito, en `https://yomeapunto.es` cuando el dominio ya apunte, o en la dirección de Vercel mientras tanto.

1. **Soy candidato → Aún no estoy registrado.** El alta va por pasos: familias grandes, oficios en pastillas, experiencia y carnés, zona y calendario, y al final la foto y el contacto. «Guardar y seguir después» recuerda el avance en ese móvil o ordenador.
2. Completa el alta. Tiene que pedirte confirmar el correo. La contraseña no aparece en ninguna tabla tuya: en Table Editor, `perfiles_candidato` no tiene columna de contraseña.
3. Abre el enlace del correo y entra. Recarga la página con F5: tienes que seguir dentro.
4. Cambia la tarifa o una subcategoría, guarda, cierra sesión y vuelve a entrar. El cambio tiene que seguir ahí.
5. **Soy empresa → Ya estoy inscrito** tiene que pedir correo y contraseña. No debe abrir el panel de golpe.
6. Registra una empresa de prueba. En “Mi empresa” tienen que salir la razón social y el CIF que has escrito, no “Empresa Demo”.
7. Con una cuenta de empresa normal no debe verse **Afluencia y seguimiento**. Con la cuenta administradora, sí. El botón permanece oculto para visitantes, candidatos y empresas.
8. En el navegador, pestaña Red, no tiene que haber una petición que descargue `password` ni la tabla entera `candidatos`.

En el buscador, escribe `cocinero italiano`: tiene que sugerir Cocinero de cocina italiana. El mapa, sin filtros, agrupa cuántos candidatos reales hay por municipio. No enseña teléfonos. «Desbloquear contacto» sigue siendo un pago simulado: después del aviso, el contacto continúa oculto. Una empresa con sesión puede pulsar «Guardar búsqueda»; el aviso automático cuando entre alguien nuevo todavía no se envía.

Para probar la preview de Vercel de esta rama: abre el enlace de despliegue del pull request (o `https://project-ob5e5.vercel.app` cuando esté publicada), en el móvil, en una ventana de incógnito.

## 9. Qué sigue siendo de demostración

- El pago con tarjeta: no se cobra y no enseña el teléfono ni el correo.
- El aviso por email cuando un candidato nuevo encaja con una búsqueda guardada.
- Preseleccionados, contrataciones y facturas del área de empresa.
- Métricas del candidato (apariciones, visitas) y el texto de “perfil verificado”.
- Editar la ficha de empresa después del alta (se guarda al registrarse y se muestra; el formulario de edición vendrá después).
- Correo SMTP propio, si el de Supabase se queda corto.

## Si algo sale mal

- **“relation does not exist” o “schema cache”** al registrarte: no se han aplicado las consultas del paso 1, o falta recargar el proyecto un minuto. Vuelve a mirar que las cinco digan Success.
- **El enlace del correo dice que ha caducado o no abre la web:** revisa la Site URL, las Redirect URLs y que las plantillas del paso 3 sigan teniendo `token_hash` y `{{ .SiteURL }}`.
- **El alta dice que el correo ya existe:** entra, o usa “He olvidado mi contraseña”. No crees otra cuenta con otra clave vieja.
- **No ves categorías nuevas:** recarga la web. Salen las filas con `activa` en true.
- **No se abre el panel interno:** el `update` de `es_admin` tiene que usar el mismo correo con el que entras, y luego recarga.

Si una consulta SQL falla, no la reescribas a mano. Copia el error completo.
