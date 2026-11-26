// Pequeñas utilidades de texto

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
