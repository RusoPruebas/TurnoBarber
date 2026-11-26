// Cálculos de la agenda: tramos abiertos, huecos libres y horas disponibles.
import { aMinutos } from '@/lib/ajustes'
import { diaSemana, hoy, minutosAhora } from '@/lib/fechas'

// Tramos en los que la barbería está abierta ese día: [[570, 840], [990, 1230]]
export function tramosDelDia(ajustes, fecha) {
  const h = ajustes.horario[diaSemana(fecha)]
  if (!h?.on) return []
  const abre = aMinutos(h.a)
  const cierra = aMinutos(h.c)
  if (abre == null || cierra == null || cierra <= abre) return []
  const da = aMinutos(h.da)
  const dc = aMinutos(h.dc)
  if (da != null && dc != null && abre < da && da < dc && dc < cierra) {
    return [
      [abre, da],
      [dc, cierra],
    ]
  }
  return [[abre, cierra]]
}

// Citas de un día, ordenadas por hora. "excepto" sirve para ignorar una cita (al moverla)
export function citasDelDia(citas, fecha, excepto) {
  return citas.filter((c) => c.fecha === fecha && c.id !== excepto).sort((a, b) => a.inicio - b.inicio)
}

const seSolapan = (inicio, duracion, cita) => inicio < cita.inicio + cita.duracion && cita.inicio < inicio + duracion

// Horas en las que cabe una cita de "duracion" minutos (para dar cita)
export function horasLibres(ajustes, citas, fecha, duracion, excepto) {
  const hoyTexto = hoy()
  if (fecha < hoyTexto) return []
  const paso = Number(ajustes.paso) || 15
  const ocupadas = citasDelDia(citas, fecha, excepto)
  const ahora = fecha === hoyTexto ? minutosAhora() : -1
  const libres = []
  for (const [abre, cierra] of tramosDelDia(ajustes, fecha)) {
    for (let m = abre; m + duracion <= cierra; m += paso) {
      if (m < ahora) continue
      if (ocupadas.some((c) => seSolapan(m, duracion, c))) continue
      libres.push(m)
    }
  }
  return libres
}

// Huecos libres de al menos 15 minutos, para dibujarlos en la agenda: [[inicio, fin], ...]
export function huecosDelDia(ajustes, citas, fecha) {
  const hoyTexto = hoy()
  if (fecha < hoyTexto) return []
  const paso = Number(ajustes.paso) || 15
  const desde = fecha === hoyTexto ? Math.ceil(minutosAhora() / paso) * paso : -1
  const delDia = citasDelDia(citas, fecha)
  const huecos = []
  for (const [abre, cierra] of tramosDelDia(ajustes, fecha)) {
    let cursor = abre
    for (const c of delDia) {
      if (c.inicio >= cierra || c.inicio + c.duracion <= abre) continue
      if (c.inicio > cursor) huecos.push([cursor, c.inicio])
      cursor = Math.max(cursor, c.inicio + c.duracion)
    }
    if (cursor < cierra) huecos.push([cursor, cierra])
  }
  return huecos.map(([i, f]) => [Math.max(i, desde), f]).filter(([i, f]) => f - i >= 15)
}

// ¿La cita cae fuera del horario? (por ejemplo, si se cambió el horario después)
export function fueraDeHorario(ajustes, cita) {
  return !tramosDelDia(ajustes, cita.fecha).some(([a, c]) => cita.inicio >= a && cita.inicio + cita.duracion <= c)
}
