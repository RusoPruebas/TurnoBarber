// Citas repetidas: calcular las fechas de la serie y proponer alternativas cuando chocan.
import { aFecha, aTexto, diaCorto, hoy, sumarDias } from '@/lib/fechas'
import { horasLibres } from '@/lib/huecos'

export const MAXIMO_DIAS = 730 // como mucho se reservan 2 años

const UNIDADES = { sem: ['semana', 'semanas'], mes: ['mes', 'meses'] }

// { cada: 6, unidad: 'mes' } -> "cada 6 meses"
export function cadaTexto(cada, unidad) {
  if (!cada || !unidad) return ''
  return `cada ${cada > 1 ? cada + ' ' : ''}${UNIDADES[unidad][cada > 1 ? 1 : 0]}`
}

// Suma meses cayendo el mismo día de la semana (si viene los martes, sigue en martes),
// lo más cerca posible del mismo día del mes y siempre dentro del mes que toca
export function sumarMesesMismoDiaSemana(fecha, meses) {
  const d = aFecha(fecha)
  const diaSem = d.getDay()
  const destino = new Date(d.getFullYear(), d.getMonth() + meses, 1)
  const mesDestino = destino.getMonth()
  const ultimoDia = new Date(destino.getFullYear(), destino.getMonth() + 1, 0).getDate()
  destino.setDate(Math.min(d.getDate(), ultimoDia))
  let diferencia = diaSem - destino.getDay()
  if (diferencia > 3) diferencia -= 7
  if (diferencia < -3) diferencia += 7
  destino.setDate(destino.getDate() + diferencia)
  // Si al buscar el día de la semana se ha salido del mes, una semana hacia el otro lado
  if (destino.getMonth() !== mesDestino) {
    destino.setDate(destino.getDate() + (diferencia < 0 ? 7 : -7))
  }
  return aTexto(destino)
}

function fechaN(primera, regla, n) {
  return regla.unidad === 'sem'
    ? sumarDias(primera, 7 * regla.cada * n)
    : sumarMesesMismoDiaSemana(primera, regla.cada * n)
}

// Fechas de las citas siguientes (sin contar la primera)
// regla: { cada, unidad: 'sem'|'mes', modo: 'n'|'fecha', total, hasta }
export function fechasSiguientes(primera, regla) {
  const fechas = []
  const limite = sumarDias(primera, MAXIMO_DIAS)
  for (let n = 1; n < 120; n++) {
    if (regla.modo === 'n' && n >= regla.total) break
    const f = fechaN(primera, regla, n)
    if (f > limite) break
    if (regla.modo === 'fecha' && f > regla.hasta) break
    fechas.push(f)
  }
  return fechas
}

// Comprueba que la regla tiene sentido. Devuelve el mensaje de error o '' si está bien
export function errorRegla(regla, primera) {
  const cada = Number(regla.cada)
  if (!Number.isInteger(cada) || cada < 1 || cada > 52)
    return 'Pon cada cuánto se repite, de 1 a 52.'
  if (regla.modo === 'n') {
    const t = Number(regla.total)
    if (!Number.isInteger(t) || t < 2 || t > 52)
      return 'El número de citas tiene que ser de 2 a 52.'
  } else if (!regla.hasta || regla.hasta <= primera) {
    return 'Elige la fecha hasta la que se repite.'
  }
  return ''
}

// Horas alternativas para una cita que choca: primero ese día, luego días cercanos
export function alternativas(ajustes, citas, fecha, minutos, duracion) {
  const hoyTexto = hoy()
  const opciones = []
  const cercanas = (dia) =>
    horasLibres(ajustes, citas, dia, duracion).sort(
      (a, b) => Math.abs(a - minutos) - Math.abs(b - minutos),
    )
  for (const m of cercanas(fecha).slice(0, 3)) opciones.push({ fecha, inicio: m })
  for (let i = 1; i <= 7 && opciones.length < 6; i++) {
    for (const s of [i, -i]) {
      const dia = sumarDias(fecha, s)
      if (dia < hoyTexto || opciones.length >= 6) continue
      const m = cercanas(dia)[0]
      if (m != null) opciones.push({ fecha: dia, inicio: m })
    }
  }
  return opciones
}

// "mar 25 may" o "mar 25 may 2027" si no es de este año
export function diaCortoConAno(fecha) {
  const ano = aFecha(fecha).getFullYear()
  return diaCorto(fecha) + (ano !== new Date().getFullYear() ? ' ' + ano : '')
}
