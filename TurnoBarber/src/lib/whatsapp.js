// Enlaces de WhatsApp: abren el chat del cliente con el mensaje ya escrito.
//  - En el móvil: wa.me, que abre la app de WhatsApp directamente.
//  - En el ordenador, según Ajustes:
//      'web' -> WhatsApp Web directo (sin la pantalla intermedia de wa.me)
//      'app' -> la aplicación de WhatsApp instalada en el ordenador
import { soloDigitos } from '@/lib/texto'

// Convierte el teléfono al formato que pide WhatsApp: con prefijo de país y sin "+"
export function numeroWhatsApp(telefono) {
  let numero = soloDigitos(telefono)
  if (numero.startsWith('00')) numero = numero.slice(2)
  if (numero.length === 9) numero = '34' + numero // número español sin prefijo
  return numero
}

export function tieneTelefono(telefono) {
  return soloDigitos(telefono).length >= 6
}

export const esMovil = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)

// Nombre fijo de la pestaña de WhatsApp Web: así se reutiliza siempre la misma
const PESTANA_WHATSAPP = 'turnobarber-whatsapp'

// Devuelve { href, target } para el enlace
export function enlaceWhatsApp(telefono, texto = '', modoOrdenador = 'web') {
  const numero = numeroWhatsApp(telefono)
  const conTexto = texto ? '&text=' + encodeURIComponent(texto) : ''
  if (esMovil()) {
    return {
      href: `https://wa.me/${numero}${texto ? '?text=' + encodeURIComponent(texto) : ''}`,
      target: '_blank',
    }
  }
  if (modoOrdenador === 'app') {
    // Protocolo de la aplicación de escritorio: no abre pestañas
    return { href: `whatsapp://send?phone=${numero}${conTexto}`, target: '_self' }
  }
  return {
    href: `https://web.whatsapp.com/send?phone=${numero}${conTexto}`,
    target: PESTANA_WHATSAPP,
  }
}

// Enlace para mandar un texto eligiendo el chat en WhatsApp (sin teléfono fijo)
export function enlaceCompartir(texto, modoOrdenador = 'web') {
  const t = encodeURIComponent(texto)
  if (esMovil()) return { href: `https://wa.me/?text=${t}`, target: '_blank' }
  if (modoOrdenador === 'app') return { href: `whatsapp://send?text=${t}`, target: '_self' }
  return { href: `https://web.whatsapp.com/send?text=${t}`, target: PESTANA_WHATSAPP }
}
