// Utilidades de fechas y horas.
// Las fechas se manejan como texto "AAAA-MM-DD" (igual que en la base de datos)
// y las horas como minutos desde las 00:00 (las 10:30 son 630).

const dosCifras = (n) => String(n).padStart(2, '0')

// Date -> "2026-11-25"
export const aTexto = (d) => `${d.getFullYear()}-${dosCifras(d.getMonth() + 1)}-${dosCifras(d.getDate())}`

// "2026-11-25" -> Date
export function aFecha(texto) {
  const [a, m, d] = texto.split('-').map(Number)
  return new Date(a, m - 1, d)
}

export const hoy = () => aTexto(new Date())

export function sumarDias(texto, dias) {
  const d = aFecha(texto)
  d.setDate(d.getDate() + dias)
  return aTexto(d)
}

// El lunes de la semana de esa fecha
export const lunesDe = (texto) => sumarDias(texto, -((aFecha(texto).getDay() + 6) % 7))

// Día de la semana como en el horario de Ajustes: "0" domingo ... "6" sábado
export const diaSemana = (texto) => String(aFecha(texto).getDay())

export function minutosAhora() {
  const d = new Date()
  return d.getHours() * 60 + d.getMinutes()
}

// 630 -> "10:30"
export const hora = (minutos) => `${dosCifras(Math.floor(minutos / 60))}:${dosCifras(minutos % 60)}`

export const conMayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1)

// "miércoles 25 de noviembre"
export const diaLargo = (texto) =>
  aFecha(texto).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '')

// "mié 25 nov"
export const diaCorto = (texto) =>
  aFecha(texto)
    .toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })
    .replace(',', '')
    .replace(/\./g, '')
