# TurnoBarber

Agenda web para barberías: clientes, citas, huecos libres y avisos por WhatsApp. Se usa igual desde el móvil que desde el ordenador y los cambios se ven al momento en los dos.

**En producción:** https://turnobarber.ivdev.workers.dev

## Qué hace

- **Clientes**: ficha con nombre, teléfono, duración habitual del corte, servicio y notas. Avisa si el teléfono ya existe.
- **Agenda**: vista de día en el móvil y de semana en el ordenador, con línea de "ahora" y aviso de citas fuera de horario.
- **Dar cita**: eliges cliente (o lo creas), la app te enseña solo las horas libres según el horario y la duración, y al final te deja mandar la confirmación por WhatsApp.
- **Citas que se repiten**: cada N semanas o meses, hasta la fecha que pongas. Si alguna choca, propone la hora libre más cercana y decides tú.
- **Huecos libres**: botón en la agenda con los próximos días libres para un servicio de la duración que elijas, y un texto listo para pegar en el chat ("Tengo hueco: Hoy: 16:30, 17:30…"). Propone pocas horas y repartidas por el día; tocando una hora se da la cita.
- **Mover y anular** una cita o toda la serie, con su mensaje de WhatsApp.
- **Sincronización en tiempo real** entre dispositivos. Con todo bien no se ve nada; si se corta la conexión sale "Sin conexión, reintentando…" y, al volver, "Conectado" un par de segundos.
- **Ajustes**: nombre, barbería, horario por día (con descanso), paso de la agenda, duración por defecto, plantilla del mensaje y cómo abrir WhatsApp en el ordenador (web o app).
- **Cuentas**: cada barbería ve solo sus datos. No hay registro público: las cuentas las crea el administrador.
- **Panel de administrador** (`/admin`): la cuenta de administrador solo tiene esto, sin agenda ni clientes ni barbería propia. Incluye lista de barberías con estado, pago y recuentos, dar de alta con contraseña provisional, poner otra contraseña provisional, desactivar y reactivar, eliminar una cuenta con todos sus datos, y unos datos solo para el administrador por barbería (teléfono, notas y "pagado hasta"). Nunca muestra datos de clientes.
- **App instalable (PWA)**: se puede instalar en el móvil y abre aunque no haya conexión (los datos sí necesitan internet). En la agenda del móvil sale un aviso para instalarla, y en Ajustes está la explicación.
- **Contraseña provisional**: quien entra con ella tiene que poner una propia antes de usar la app.

## Tecnología

| Parte | Qué se usa |
| --- | --- |
| Interfaz | Vue 3 (`<script setup>`), Vite |
| Estado | Pinia |
| Navegación | Vue Router |
| Datos, login y tiempo real | Supabase (Postgres con RLS, Auth, Realtime) |
| Publicación | Cloudflare Workers (archivos estáticos) |
| Calidad de código | ESLint, Oxlint, Prettier |

## Puesta en marcha

Hace falta Node 22.18 o superior.

```sh
npm install
```

Crea un fichero `.env.local` en la raíz (no se sube a GitHub):

```
VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Solo va la clave **publishable**. La clave secreta (`sb_secret_...`) y la contraseña de la base de datos no se ponen nunca en la app, en GitHub ni en ningún chat.

| Comando | Para qué |
| --- | --- |
| `npm run dev` | Arranca en local con recarga al guardar |
| `npm run build` | Genera la versión final en `dist/` |
| `npm run preview` | Sirve `dist/` para probarla |
| `npm run lint` | Revisa el código y corrige lo que pueda |
| `npm run format` | Da formato a `src/` con Prettier |
| `npm test` | Pasa todos los tests una vez |
| `npm run test:vigilar` | Deja los tests abiertos y los repite cada vez que guardas |

## Estructura

```
src/
  main.js            Arranque: crea la app, Pinia y el router
  App.vue            Marco general: barra lateral, cabecera, panel de dar cita y avisos
  router/            Rutas y guardián de sesión; carga los datos al entrar
  views/             Pantallas: Entrar, Cambiar contraseña, Agenda, Clientes, Ajustes, Admin
  components/        Piezas de la interfaz
    estructura/      Marco de la app: cabecera, barra lateral, menú, navegación, logo
    comunes/         Piezas que se usan en varios sitios: panel, avisos, WhatsApp, duración
    clientes/        Ficha y formulario de cliente
    admin/           Panel de administrador: ficha, alta, datos de acceso, estado
    agenda/          Día, semana, línea del día, detalle de cita
    darcita/         Pasos para dar una cita
  stores/            Datos y llamadas a Supabase (sesión, negocio, clientes, citas, tiempo real…)
  lib/               Lógica pura, sin pantalla: fechas, huecos, repeticiones, mensajes, WhatsApp
  composables/       Utilidades reactivas (hora actual, si es escritorio)
  assets/base.css    Estilos generales y variables de color y letra (todas aquí)
public/              Favicon, manifiesto de la PWA e iconos de la app (iconos/)
pwa/sw.js            Plantilla del service worker (la build la convierte en dist/sw.js)
supabase/
  admin.sql          SQL del panel de administrador
  admin-datos.sql    Tabla de datos del administrador y permisos para eliminar cuentas
  functions/admin/   Función del servidor del panel (la única que usa la clave secreta)
wrangler.jsonc       Configuración de Cloudflare
```

Las reglas:

- Los componentes no hablan con Supabase, lo hacen los stores.
- Lo que se puede calcular sin pantalla va en `lib/`.
- Los colores y anchos de letra se usan siempre con sus variables de `base.css` (`var(--ink)`, `var(--st-titulo)`…), nunca escritos a mano. La única excepción es el logo, que es un dibujo fijo.

## Tests

Están en la carpeta `tests/`, aparte del código, y prueban la lógica de `src/lib/` (fechas, huecos, repeticiones, mensajes, WhatsApp, ajustes...). Se lanzan a mano con `npm test`.

- Están escritos a partir de cómo tiene que funcionar la agenda, no copiando lo que devuelve el código. Si uno falla, primero se mira si el fallo está en el código o en el test; nunca se cambia un test solo para que salga en verde.
- Se pasan con la hora de España (`vitest.config.js`), para que den lo mismo en cualquier ordenador y para probar los cambios de hora.
- Los que dependen de "ahora" (huecos de hoy, días pasados) fijan la fecha y la hora con `vi.setSystemTime`.

## Base de datos (Supabase)

Tres tablas, todas con RLS para que cada usuario solo vea lo suyo:

- **negocios**: una por usuario (`owner_id`). Nombre, titular y `ajustes` (JSON con horario, plantilla, etc.).
- **clientes**: del negocio. Nombre, teléfono, duración (5–480 min), servicio, notas.
- **citas**: del negocio. Fecha, `inicio` (minutos desde las 00:00), duración, datos del cliente copiados, y campos de serie (`serie_id`, `serie_cada`, `serie_unidad`).

Las citas no se pueden solapar: lo impide la propia base de datos con una restricción `exclude using gist` (extensión `btree_gist`). Si se intenta, Postgres devuelve el error `23P01` y la app lo muestra como "hora ocupada".

Las tablas están en la publicación `supabase_realtime` para la sincronización.

En **Authentication** está desactivado "Allow new users to sign up".

### Panel de administrador

- Quién es administrador se guarda en `app_metadata.admin` del usuario, que solo se puede cambiar desde el servidor (ver `supabase/admin.sql`).
- La app no usa nunca la clave secreta. Todo lo del panel pasa por la Edge Function `admin`, que comprueba la sesión y que quien llama es administrador antes de hacer nada.
- Los recuentos salen de la función SQL `admin_recuentos()`, que solo puede ejecutar el servidor y solo devuelve números.
- Desactivar una cuenta la bloquea en Supabase Auth; sus datos no se tocan.
- Eliminar una cuenta borra sus citas, sus clientes, su barbería y la cuenta. No se puede deshacer: hay que escribir el correo de la cuenta, y el servidor lo vuelve a comprobar.
- El teléfono, las notas y el "pagado hasta" de cada barbería van en la tabla `admin_datos`, con RLS y sin políticas: solo la puede leer la función del servidor (ver `supabase/admin-datos.sql`).
- Las cuentas nuevas y las contraseñas provisionales llevan `user_metadata.cambiar_clave = true`, y la app manda a `/cambiar-clave` hasta que se pone una propia.

Para montarlo:

1. Ejecutar `supabase/admin.sql` en el SQL Editor, con tu correo en el primer paso, y después `supabase/admin-datos.sql`.
2. En **Edge Functions**, crear la función `admin` con el código de `supabase/functions/admin/index.ts`.
3. En los ajustes de esa función, desactivar la verificación de JWT: la función la hace ella misma.
4. Cerrar sesión y volver a entrar para que la app vea que eres administrador.

## Publicación

Cada push a `main` se publica solo en Cloudflare Workers. En el panel de Cloudflare:

- Carpeta raíz: la carpeta del proyecto dentro del repo.
- Comando de build: `npm run build`.
- Variables **de build** (no de runtime): `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` y `NODE_VERSION=22`.

`wrangler.jsonc` sirve `dist/` y manda cualquier ruta a `index.html` para que funcione el router.

## PWA

- `public/manifest.webmanifest`: nombre, colores e iconos de la app instalada.
- `public/iconos/`: iconos sacados de la navaja (normal, "maskable" para Android y el de iPhone). `icono.svg` es el original.
- `pwa/sw.js`: el service worker. Al hacer `npm run build`, un pequeño plugin de `vite.config.js` le pone la lista de ficheros de esa build y una versión, y lo guarda como `dist/sw.js`. Solo se registra en la versión publicada, no con `npm run dev`.
- Qué guarda en el móvil: la propia app (HTML, JS, CSS, iconos y la letra). Las peticiones a Supabase van siempre a internet.
- Al abrir la app pide primero la versión nueva a internet; si en 4 segundos no llega (sin conexión, bloqueos de los días de fútbol…), abre la guardada.
- Cada build nueva tiene su propia versión: el móvil la descarga sola y la usa la siguiente vez que se abra la app.
- `src/lib/instalar.js` y `InstalarApp.vue`: el botón "Instalar" en Android/Chrome y la explicación de Compartir > Añadir a pantalla de inicio en iPhone.

## Privacidad

- El administrador no debe ver datos de clientes de ninguna barbería, solo datos de cuenta y recuentos.
- En las notas no se apuntan datos de salud.
- Hasta que esté el cifrado, usar solo datos de prueba.
- No borrar usuarios en Supabase para resetear contraseñas: se borran en cascada su negocio, clientes y citas.

## Avisos conocidos

- **WhatsApp Web** en el ordenador abre una pestaña nueva cada vez (limitación del navegador). Con la opción "app" va bien.
- **Días de fútbol**: los bloqueos de LaLiga a IPs de Cloudflare pueden dejar la web sin acceso en algunos operadores. Solución rápida: la app 1.1.1.1 (WARP).

## Pendiente

1. Retoques: mostrar "Sincronizado" solo si hay problemas; quizá quitar WhatsApp Web.
2. Cifrado de extremo a extremo de los datos de clientes.
3. Correo propio (SMTP): recuperar contraseña, invitaciones y plantillas en español.

Orden del código:

