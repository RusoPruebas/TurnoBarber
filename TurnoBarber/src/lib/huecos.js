// Cálculos de la agenda: tramos abiertos, huecos libres y horas disponibles.
import { aMinutos } from '@/lib/ajustes'
import { conMayuscula, diaCorto, diaSemana, hora, hoy, minutosAhora, sumarDias } from '@/lib/fechas'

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
  return citas
    .filter((c) => c.fecha === fecha && c.id !== excepto)
    .sort((a, b) => a.inicio - b.inicio)
}

const seSolapan = (inicio, duracion, cita) =>
  inicio < cita.inicio + cita.duracion && cita.inicio < inicio + duracion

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
  return !tramosDelDia(ajustes, cita.fecha).some(
    ([a, c]) => cita.inicio >= a && cita.inicio + cita.duracion <= c,
  )
}

// Huecos para contestar a "¿tienes hueco?": los próximos días con alguna hora libre.
// Devuelve [{ fecha, libres, separadas, propuestas }]:
//  - libres: todas las horas en las que cabe el servicio
//  - separadas: las libres, pero al menos a una hora (o una duración) unas de otras
//  - propuestas: unas pocas, separadas entre sí, para el mensaje (no 10:00, 10:15, 10:30...)
export function huecosParaContestar(ajustes, citas, desde, duracion, opciones = {}) {
  const { dias = 5, buscarDias = 21, porDia = 4 } = opciones
  const separacion = Math.max(duracion, 60)
  const resultado = []
  for (let i = 0; i < buscarDias && resultado.length < dias; i++) {
    const fecha = sumarDias(desde, i)
    const libres = horasLibres(ajustes, citas, fecha, duracion)
    if (!libres.length) continue
    // Primero, horas separadas entre sí; luego, si sobran, unas repartidas por el día (mañana y tarde)
    const separadas = []
    for (const m of libres) {
      if (!separadas.length || m - separadas.at(-1) >= separacion) separadas.push(m)
    }
    const propuestas =
      separadas.length <= porDia
        ? separadas
        : Array.from(
            { length: porDia },
            (_, k) => separadas[Math.round((k * (separadas.length - 1)) / Math.max(porDia - 1, 1))],
          )
    resultado.push({ fecha, libres, separadas, propuestas })
  }
  return resultado
}

// "Hoy", "Mañana" o "Lunes 30 nov"
export function nombreDelDia(fecha, hoyTexto = hoy()) {
  if (fecha === hoyTexto) return 'Hoy'
  if (fecha === sumarDias(hoyTexto, 1)) return 'Mañana'
  return conMayuscula(diaCorto(fecha))
}

// Texto para pegar en el chat del cliente
export function textoHuecos(dias, hoyTexto = hoy()) {
  if (!dias.length) return ''
  const lineas = dias.map(
    (d) => `${nombreDelDia(d.fecha, hoyTexto)}: ${d.propuestas.map(hora).join(', ')}`,
  )
  return ['Tengo hueco:', ...lineas, '¿Cuál te viene mejor?'].join('\n')
}
