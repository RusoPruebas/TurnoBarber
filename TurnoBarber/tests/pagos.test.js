import { describe, expect, it } from 'vitest'
import { estadoPago } from '@/lib/pagos'

const HOY = '2026-12-01'

describe('estadoPago (columna "Pagado hasta" del panel)', () => {
  it('sin fecha apuntada', () => {
    expect(estadoPago(null, HOY).clase).toBe('sin')
    expect(estadoPago('', HOY).clase).toBe('sin')
  })

  it('pagado hasta ayer: vencido', () => {
    expect(estadoPago('2026-11-30', HOY).clase).toBe('vencido')
  })

  it('pagado hasta hoy sigue valiendo hoy, pero vence ya', () => {
    expect(estadoPago('2026-12-01', HOY).clase).toBe('pronto')
  })

  it('vence en una semana o menos: aviso', () => {
    expect(estadoPago('2026-12-08', HOY).clase).toBe('pronto')
  })

  it('más de una semana: al día', () => {
    expect(estadoPago('2026-12-09', HOY).clase).toBe('ok')
    expect(estadoPago('2027-06-01', HOY).clase).toBe('ok')
  })

  it('cuenta bien los días aunque cambie el mes, el año o la hora', () => {
    expect(estadoPago('2027-01-01', '2026-12-25').clase).toBe('pronto')
    expect(estadoPago('2026-03-31', '2026-03-28').clase).toBe('pronto') // cambio de hora el 29
    expect(estadoPago('2026-04-10', '2026-03-28').clase).toBe('ok')
  })

  it('lleva un texto para enseñar', () => {
    expect(estadoPago(null, HOY).texto).toBe('Sin apuntar')
    expect(estadoPago('2026-11-30', HOY).texto).toBe('Vencido')
    expect(estadoPago('2026-12-05', HOY).texto).toBe('Vence pronto')
    expect(estadoPago('2027-01-15', HOY).texto).toBe('Al día')
  })
})
