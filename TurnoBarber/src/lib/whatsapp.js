// Enlaces de WhatsApp: abren el chat del cliente con el mensaje ya escrito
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

export function enlaceWhatsApp(telefono, texto = '') {
  const base = 'https://wa.me/' + numeroWhatsApp(telefono)
  return texto ? base + '?text=' + encodeURIComponent(texto) : base
}
