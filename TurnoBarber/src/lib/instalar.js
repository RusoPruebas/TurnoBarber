// Instalar la app en el móvil (PWA).
//  - Android y Chrome: el navegador avisa con "beforeinstallprompt" y podemos enseñar un botón "Instalar".
//  - iPhone: no hay botón posible; hay que explicar Compartir > Añadir a pantalla de inicio.
import { reactive } from 'vue'

export const instalacion = reactive({
  aviso: null, // el aviso del navegador, guardado para lanzarlo al pulsar "Instalar"
  instalada: false,
})

const enModoApp = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true

export const esIPhone = () =>
  /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) // iPad que dice ser Mac

// Se llama una vez al arrancar (main.js), antes de que el navegador lance el aviso
export function escucharInstalacion() {
  instalacion.instalada = enModoApp()
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault() // que no salga el aviso del navegador por su cuenta: lo enseñamos nosotros
    instalacion.aviso = e
  })
  window.addEventListener('appinstalled', () => {
    instalacion.instalada = true
    instalacion.aviso = null
  })
}

// ¿Tiene sentido ofrecer instalarla aquí?
export const sePuedeInstalar = () => !instalacion.instalada && (!!instalacion.aviso || esIPhone())

export async function instalar() {
  const aviso = instalacion.aviso
  if (!aviso) return false
  aviso.prompt()
  const { outcome } = await aviso.userChoice
  instalacion.aviso = null
  return outcome === 'accepted'
}

// El aviso de la agenda se puede quitar con "Ahora no", y se recuerda en este navegador
const CLAVE_OCULTO = 'turnobarber-instalar-oculto'
export function avisoOculto() {
  try {
    return localStorage.getItem(CLAVE_OCULTO) === '1'
  } catch {
    return false
  }
}
export function ocultarAviso() {
  try {
    localStorage.setItem(CLAVE_OCULTO, '1')
  } catch {
    // sin almacenamiento (modo privado...): solo se oculta hasta recargar
  }
}
