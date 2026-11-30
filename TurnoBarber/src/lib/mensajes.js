// Textos de WhatsApp. {nombre}, {dia} y {hora} se cambian por los datos de la cita.
import { aFecha, diaLargo, hora } from '@/lib/fechas'

export const MENSAJE_RECORDATORIO =
  'Hola {nombre}, te recuerdo la cita del {dia} a las {hora}. Hasta luego.'
export const MENSAJE_CAMBIO =
  'Hola {nombre}, te he cambiado la cita: ahora es el {dia} a las {hora}. Nos vemos.'
export const MENSAJE_ANULACION =
  'Hola {nombre}, tu cita del {dia} a las {hora} queda anulada. Escríbeme cuando quieras y te busco otro hueco.'
export const MENSAJE_ANULACION_SERIE =
  'Hola {nombre}, te anulo la cita del {dia} a las {hora} y también las siguientes que tenías apuntadas. Escríbeme cuando quieras volver.'

export function rellenar(plantilla, cita) {
  const nombre =
    String(cita.nombre || '')
      .trim()
      .split(/\s+/)[0] || ''
  return String(plantilla)
    .replaceAll('{nombre}', nombre)
    .replaceAll('{dia}', diaLargo(cita.fecha))
    .replaceAll('{hora}', hora(cita.inicio))
}

// Añade al mensaje la lista de las siguientes citas de una serie
export function conSiguientes(mensaje, primera, siguientes) {
  if (!siguientes?.length) return mensaje
  const mismaHora = siguientes.every((c) => c.inicio === primera.inicio)
  const anoPrimera = aFecha(primera.fecha).getFullYear()
  const textos = siguientes.slice(0, 6).map((c) => {
    const d = aFecha(c.fecha)
    let t = d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })
    if (d.getFullYear() !== anoPrimera) t += ' de ' + d.getFullYear()
    if (!mismaHora) t += ' a las ' + hora(c.inicio)
    return t
  })
  const lista =
    textos.length > 1 ? textos.slice(0, -1).join(', ') + ' y ' + textos.at(-1) : textos[0]
  const resto = siguientes.length > 6 ? ', y más adelante te digo el resto' : ''
  return `${mensaje} Te dejo apuntadas también las siguientes${mismaHora ? ', a la misma hora' : ''}: ${lista}${resto}.`
}
