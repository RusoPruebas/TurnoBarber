// Utilidades de texto: búsquedas sin tildes, iniciales, minutos...

// "Álvaro" -> "alvaro"  (para buscar sin preocuparse de tildes ni mayúsculas)
export function normalizar(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}

// "+34 612 34 56 78" -> "34612345678"
export function soloDigitos(texto) {
  return String(texto || '').replace(/\D/g, '')
}

// Quita el prefijo de España si lo lleva: "+34 612..." o "0034 612..." -> "612..."
export function sinPrefijo(texto) {
  const d = soloDigitos(texto)
  if (d.startsWith('0034')) return d.slice(4)
  if (d.startsWith('34') && (String(texto).trim().startsWith('+') || d.length > 9))
    return d.slice(2)
  return d
}

// "Dani Martín" -> "DM"
export function iniciales(texto) {
  return String(texto || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((palabra) => palabra[0])
    .join('')
    .toUpperCase()
}

// 45 -> "45'"   90 -> "1h30"
export function duracionCorta(minutos) {
  if (minutos < 60) return minutos + "'"
  const resto = minutos % 60
  return Math.floor(minutos / 60) + 'h' + (resto ? String(resto).padStart(2, '0') : '')
}

// 45 -> "45 min"   90 -> "1 h 30 min"
export function duracionLarga(minutos) {
  if (minutos < 60) return minutos + ' min'
  const resto = minutos % 60
  return Math.floor(minutos / 60) + ' h' + (resto ? ' ' + resto + ' min' : '')
}
