// Valores por defecto de los ajustes y utilidades para el horario.

export const DIAS = [
  { k: '1', nombre: 'lunes' },
  { k: '2', nombre: 'martes' },
  { k: '3', nombre: 'miércoles' },
  { k: '4', nombre: 'jueves' },
  { k: '5', nombre: 'viernes' },
  { k: '6', nombre: 'sábado' },
  { k: '0', nombre: 'domingo' },
]

const conDescanso = { on: true, a: '09:30', c: '20:30', da: '14:00', dc: '16:30' }

export const AJUSTES_POR_DEFECTO = {
  paso: 15, // cada cuántos minutos empieza un hueco
  durDef: 30, // lo que dura un corte normal
  whatsappOrdenador: 'web', // en el ordenador: 'web' (WhatsApp Web) o 'app' (aplicación instalada)
  plantilla:
    'Hola {nombre}, te confirmo la cita el {dia} a las {hora}. Si no puedes venir, avísame. Un saludo.',
  horario: {
    1: { ...conDescanso },
    2: { ...conDescanso },
    3: { ...conDescanso },
    4: { ...conDescanso },
    5: { ...conDescanso },
    6: { on: true, a: '09:30', c: '14:00', da: '', dc: '' },
    0: { on: false, a: '10:00', c: '14:00', da: '', dc: '' },
  },
}

// Junta lo guardado en la base de datos con los valores por defecto
export function conDefectos(guardado = {}) {
  const base = structuredClone(AJUSTES_POR_DEFECTO)
  const g = guardado || {}
  const horario = {}
  for (const { k } of DIAS) horario[k] = { ...base.horario[k], ...(g.horario?.[k] || {}) }
  return { ...base, ...g, horario }
}

// "09:30" -> 570
export function aMinutos(hora) {
  if (!hora) return null
  const [h, m] = hora.split(':').map(Number)
  return h * 60 + (m || 0)
}

// Comprueba el horario y devuelve los errores por día: { '1': 'mensaje', ... }
export function validarHorario(horario) {
  const errores = {}
  for (const { k, nombre } of DIAS) {
    const d = horario[k]
    if (!d?.on) continue
    const a = aMinutos(d.a)
    const c = aMinutos(d.c)
    const da = aMinutos(d.da)
    const dc = aMinutos(d.dc)
    if (a == null || c == null) errores[k] = `Pon la hora de abrir y de cerrar del ${nombre}.`
    else if (a >= c)
      errores[k] = `El ${nombre} la hora de cerrar tiene que ser después de la de abrir.`
    else if ((da == null) !== (dc == null))
      errores[k] = `El ${nombre} pon las dos horas del descanso o ninguna.`
    else if (da != null && !(a < da && da < dc && dc < c))
      errores[k] = `El ${nombre} el descanso tiene que quedar dentro del horario.`
  }
  return errores
}
