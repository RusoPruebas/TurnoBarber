// Service worker de TurnoBarber: guarda la app en el móvil para que abra rápido y sin conexión.
// Es una plantilla: al hacer "npm run build", vite.config.js cambia __VERSION__ y __ARCHIVOS__
// por la versión y la lista de ficheros de esa build, y la guarda como dist/sw.js.
//
// Lo que NO guarda: las peticiones a Supabase (clientes, citas...). Esas van siempre a internet.

const VERSION = '__VERSION__'
const CACHE = 'turnobarber-' + VERSION
const CACHE_FUENTES = 'turnobarber-fuentes'
const ARCHIVOS = '__ARCHIVOS__'
const ESPERA_RED = 4000 // si internet tarda más de 4 s en dar la página, se usa la guardada

// Instalar: guardar todos los ficheros de esta versión
self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ARCHIVOS))
      .then(() => self.skipWaiting()),
  )
})

// Activar: borrar lo guardado de versiones anteriores
self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nombres) =>
        Promise.all(
          nombres
            .filter((n) => n.startsWith('turnobarber-') && n !== CACHE && n !== CACHE_FUENTES)
            .map((n) => caches.delete(n)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (evento) => {
  const peticion = evento.request
  if (peticion.method !== 'GET') return
  const url = new URL(peticion.url)

  // Letra de Google: la guardada si está, y se actualiza por detrás
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    evento.respondWith(guardadaYActualizar(peticion))
    return
  }
  // Supabase y cualquier otra web: siempre a internet, sin tocar
  if (url.origin !== self.location.origin) return

  // Abrir la app (o recargar): primero internet, para tener siempre la última versión
  if (peticion.mode === 'navigate') {
    evento.respondWith(paginaDesdeRed(peticion))
    return
  }
  // El resto (JS, CSS, iconos): lo guardado, y si no está, internet
  evento.respondWith(
    caches.match(peticion, { ignoreVary: true }).then((guardada) => guardada || fetch(peticion)),
  )
})

async function paginaDesdeRed(peticion) {
  const guardada = caches.match('/', { cacheName: CACHE, ignoreVary: true })
  const tiempo = new Promise((resolver) => setTimeout(() => resolver(null), ESPERA_RED))
  try {
    const respuesta = await Promise.race([fetch(peticion), tiempo.then(() => guardada)])
    if (respuesta) return respuesta
  } catch {
    // sin conexión: seguimos abajo
  }
  return (await guardada) || fetch(peticion)
}

async function guardadaYActualizar(peticion) {
  const cache = await caches.open(CACHE_FUENTES)
  const guardada = await cache.match(peticion, { ignoreVary: true })
  const deRed = fetch(peticion)
    .then((respuesta) => {
      if (respuesta.ok || respuesta.type === 'opaque') cache.put(peticion, respuesta.clone())
      return respuesta
    })
    .catch(() => guardada)
  return guardada || deRed
}
