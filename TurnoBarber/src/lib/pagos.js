// Estado del pago de una barbería según hasta cuándo tiene pagado (solo lo ve el administrador)
import { aFecha, hoy } from '@/lib/fechas'

const AVISO_DIAS = 7 // desde una semana antes de vencer, sale "Vence pronto"

// pagadoHasta: "AAAA-MM-DD" (incluido) o vacío
export function estadoPago(pagadoHasta, hoyTexto = hoy()) {
  if (!pagadoHasta) return { clase: 'sin', texto: 'Sin apuntar' }
  const dias = Math.round((aFecha(pagadoHasta) - aFecha(hoyTexto)) / 86400000)
  if (dias < 0) return { clase: 'vencido', texto: 'Vencido' }
  if (dias <= AVISO_DIAS) return { clase: 'pronto', texto: 'Vence pronto' }
  return { clase: 'ok', texto: 'Al día' }
}
