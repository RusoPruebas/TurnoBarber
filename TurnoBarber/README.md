# TurnoBarber

Agenda web para barberías: clientes, citas, huecos libres y avisos por WhatsApp. Se usa igual desde el móvil que desde el ordenador y los cambios se ven al momento en los dos.

**En producción:** https://turnobarber.ivdev.workers.dev

## Qué hace

- **Clientes**: ficha con nombre, teléfono, duración habitual del corte, servicio y notas. Avisa si el teléfono ya existe.
- **Agenda**: vista de día en el móvil y de semana en el ordenador, con línea de "ahora" y aviso de citas fuera de horario.
- **Dar cita**: eliges cliente (o lo creas), la app te enseña solo las horas libres según el horario y la duración, y al final te deja mandar la confirmación por WhatsApp.
- **Citas que se repiten**: cada N semanas o meses, hasta la fecha que pongas. Si alguna choca, propone la hora libre más cercana y decides tú.
- **Mover y anular** una cita o toda la serie, con su mensaje de WhatsApp.
- **Sincronización en tiempo real** entre dispositivos.
- **Ajustes**: nombre, barbería, horario por día (con descanso), paso de la agenda, duración por defecto, plantilla del mensaje y cómo abrir WhatsApp en el ordenador (web o app).
- **Cuentas**: cada barbería ve solo sus datos. No hay registro público: las cuentas las crea el administrador.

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

## Estructura

```
src/
  main.js            Arranque: crea la app, Pinia y el router
  App.vue            Marco general: barra lateral, cabecera, panel de dar cita y avisos
  router/            Rutas y guardián de sesión; carga los datos al entrar
  views/             Pantallas: Entrar, Agenda, Clientes, Ajustes
  components/        Piezas de la interfaz
    estructura/      Marco de la app: cabecera, barra lateral, menú, navegación, logo
    comunes/         Piezas que se usan en varios sitios: panel, avisos, WhatsApp, duración
    clientes/        Ficha y formulario de cliente
    agenda/          Día, semana, línea del día, detalle de cita
    darcita/         Pasos para dar una cita
  stores/            Datos y llamadas a Supabase (sesión, negocio, clientes, citas, tiempo real…)
  lib/               Lógica pura, sin pantalla: fechas, huecos, repeticiones, mensajes, WhatsApp
  composables/       Utilidades reactivas (hora actual, si es escritorio)
  assets/base.css    Estilos generales y variables de color y letra (todas aquí)
public/              Favicon (la navaja)
wrangler.jsonc       Configuración de Cloudflare
```

Las reglas:

- Los componentes no hablan con Supabase, lo hacen los stores.
- Lo que se puede calcular sin pantalla va en `lib/`.
- Los colores y anchos de letra se usan siempre con sus variables de `base.css` (`var(--ink)`, `var(--st-titulo)`…), nunca escritos a mano. La única excepción es el logo, que es un dibujo fijo.

## Base de datos (Supabase)

Tres tablas, todas con RLS para que cada usuario solo vea lo suyo:

- **negocios**: una por usuario (`owner_id`). Nombre, titular y `ajustes` (JSON con horario, plantilla, etc.).
- **clientes**: del negocio. Nombre, teléfono, duración (5–480 min), servicio, notas.
- **citas**: del negocio. Fecha, `inicio` (minutos desde las 00:00), duración, datos del cliente copiados, y campos de serie (`serie_id`, `serie_cada`, `serie_unidad`).

Las citas no se pueden solapar: lo impide la propia base de datos con una restricción `exclude using gist` (extensión `btree_gist`). Si se intenta, Postgres devuelve el error `23P01` y la app lo muestra como "hora ocupada".

Las tablas están en la publicación `supabase_realtime` para la sincronización.

En **Authentication** está desactivado "Allow new users to sign up".

## Publicación

Cada push a `main` se publica solo en Cloudflare Workers. En el panel de Cloudflare:

- Carpeta raíz: la carpeta del proyecto dentro del repo.
- Comando de build: `npm run build`.
- Variables **de build** (no de runtime): `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` y `NODE_VERSION=22`.

`wrangler.jsonc` sirve `dist/` y manda cualquier ruta a `index.html` para que funcione el router.

## Privacidad

- El administrador no debe ver datos de clientes de ninguna barbería, solo datos de cuenta y recuentos.
- En las notas no se apuntan datos de salud.
- Hasta que esté el cifrado, usar solo datos de prueba.
- No borrar usuarios en Supabase para resetear contraseñas: se borran en cascada su negocio, clientes y citas.

## Avisos conocidos

- **WhatsApp Web** en el ordenador abre una pestaña nueva cada vez (limitación del navegador). Con la opción "app" va bien.
- **Días de fútbol**: los bloqueos de LaLiga a IPs de Cloudflare pueden dejar la web sin acceso en algunos operadores. Solución rápida: la app 1.1.1.1 (WARP).

## Pendiente

1. Panel de administrador (`/admin`): lista de barberías, alta de cuentas, desactivar, contraseña provisional y recuentos, con una Edge Function que guarde la clave secreta en el servidor.
2. Texto de huecos libres para pegar en WhatsApp.
3. PWA: instalable, con iconos y funcionamiento sin conexión.
4. Retoques: mostrar "Sincronizado" solo si hay problemas; quizá quitar WhatsApp Web.
5. Cifrado de extremo a extremo de los datos de clientes.
6. Correo propio (SMTP): recuperar contraseña, invitaciones y plantillas en español.

Orden del código:

- Tests con Vitest para `lib/` (huecos, repeticiones, fechas).
