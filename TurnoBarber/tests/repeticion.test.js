import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { conDefectos } from '@/lib/ajustes'
import { aFecha, aTexto, sumarDias } from '@/lib/fechas'
import {
  MAXIMO_DIAS,
  alternativas,
  cadaTexto,
  diaCortoConAno,
  errorRegla,
  fechasSiguientes,
  sumarMesesMismoDiaSemana,
} from '@/lib/repeticion'

const ajustes = conDefectos({})
const cita = (id, fecha, inicio, duracion) => ({ id, fecha, inicio, duracion })
const diaSem = (f) => aFecha(f).getDay()
const mes = (f) => f.slice(0, 7)

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 10, 30, 8, 0)) // lunes 30 nov 2026, 08:00
})
afterEach(() => vi.useRealTimers())

describe('cadaTexto', () => {
  it('singular y plural', () => {
    expect(cadaTexto(1, 'sem')).toBe('cada semana')
    expect(cadaTexto(2, 'sem')).toBe('cada 2 semanas')
    expect(cadaTexto(1, 'mes')).toBe('cada mes')
    expect(cadaTexto(6, 'mes')).toBe('cada 6 meses')
  })
  it('sin regla, sin texto', () => {
    expect(cadaTexto(0, 'mes')).toBe('')
    expect(cadaTexto(2, '')).toBe('')
  })
})

describe('sumarMesesMismoDiaSemana (citas cada N meses)', () => {
  it('cae el mismo día de la semana, lo más cerca posible del mismo día del mes', () => {
    // martes 3 nov 2026 + 1 mes: el 3 dic es jueves; el martes más cercano es el 1 dic
    expect(sumarMesesMismoDiaSemana('2026-11-03', 1)).toBe('2026-12-01')
  })

  it('siempre cae en el mes que toca, el mismo día de la semana y cerca de la fecha', () => {
    // Se prueba con todos los días de 2026 y 2027
    const problemas = []
    for (let f = '2026-01-01'; f <= '2027-12-31'; f = sumarDias(f, 1)) {
      for (const meses of [1, 2, 3, 6, 12]) {
        const r = sumarMesesMismoDiaSemana(f, meses)
        const d = aFecha(f)
        const mesQueToca = aTexto(new Date(d.getFullYear(), d.getMonth() + meses, 1)).slice(0, 7)
        const ultimo = new Date(d.getFullYear(), d.getMonth() + meses + 1, 0).getDate()
        const mismoDia = aTexto(
          new Date(d.getFullYear(), d.getMonth() + meses, Math.min(d.getDate(), ultimo)),
        )
        const distancia = Math.abs((aFecha(r) - aFecha(mismoDia)) / 86400000)
        if (diaSem(r) !== diaSem(f) || mes(r) !== mesQueToca || distancia > 6) {
          problemas.push(`${f} +${meses} -> ${r}`)
        }
      }
    }
    expect(problemas.slice(0, 5)).toEqual([])
  })
})

describe('fechasSiguientes', () => {
  it('cada 2 semanas, 4 citas en total (la primera y 3 más)', () => {
    expect(fechasSiguientes('2026-11-30', { cada: 2, unidad: 'sem', modo: 'n', total: 4 })).toEqual(
      ['2026-12-14', '2026-12-28', '2027-01-11'],
    )
  })

  it('hasta una fecha, incluida', () => {
    expect(
      fechasSiguientes('2026-11-30', {
        cada: 1,
        unidad: 'sem',
        modo: 'fecha',
        hasta: '2026-12-28',
      }),
    ).toEqual(['2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28'])
  })

  it('cada semana sigue cayendo en lunes aunque cambie la hora', () => {
    const fechas = fechasSiguientes('2026-11-30', {
      cada: 1,
      unidad: 'sem',
      modo: 'fecha',
      hasta: '2027-11-30',
    })
    expect(fechas.every((f) => diaSem(f) === 1)).toBe(true)
  })

  it('cada 6 meses, siempre el mismo día de la semana y en su mes', () => {
    const fechas = fechasSiguientes('2026-12-01', { cada: 6, unidad: 'mes', modo: 'n', total: 4 })
    expect(fechas).toHaveLength(3)
    expect(fechas.map(mes)).toEqual(['2027-06', '2027-12', '2028-06'])
    expect(fechas.every((f) => diaSem(f) === 2)).toBe(true) // martes
  })

  it('cada mes, sin repetir mes ni saltarse ninguno', () => {
    const fechas = fechasSiguientes('2026-12-01', { cada: 1, unidad: 'mes', modo: 'n', total: 13 })
    expect(fechas.map(mes)).toEqual([
      '2027-01',
      '2027-02',
      '2027-03',
      '2027-04',
      '2027-05',
      '2027-06',
      '2027-07',
      '2027-08',
      '2027-09',
      '2027-10',
      '2027-11',
      '2027-12',
    ])
  })

  it('como mucho dos años', () => {
    const fechas = fechasSiguientes('2026-11-30', {
      cada: 1,
      unidad: 'sem',
      modo: 'fecha',
      hasta: '2035-01-01',
    })
    expect(fechas.at(-1) <= sumarDias('2026-11-30', MAXIMO_DIAS)).toBe(true)
    expect(fechas).toHaveLength(104)
  })
})

describe('errorRegla', () => {
  const primera = '2026-11-30'
  it('cada cuánto: de 1 a 52, número entero', () => {
    expect(errorRegla({ cada: 0, modo: 'n', total: 3 }, primera)).not.toBe('')
    expect(errorRegla({ cada: 53, modo: 'n', total: 3 }, primera)).not.toBe('')
    expect(errorRegla({ cada: 1.5, modo: 'n', total: 3 }, primera)).not.toBe('')
    expect(errorRegla({ cada: '2', modo: 'n', total: 3 }, primera)).toBe('')
  })
  it('número de citas: de 2 a 52', () => {
    expect(errorRegla({ cada: 1, modo: 'n', total: 1 }, primera)).not.toBe('')
    expect(errorRegla({ cada: 1, modo: 'n', total: 2 }, primera)).toBe('')
    expect(errorRegla({ cada: 1, modo: 'n', total: 52 }, primera)).toBe('')
    expect(errorRegla({ cada: 1, modo: 'n', total: 53 }, primera)).not.toBe('')
  })
  it('hasta una fecha: tiene que ser después de la primera cita', () => {
    expect(errorRegla({ cada: 1, modo: 'fecha', hasta: '' }, primera)).not.toBe('')
    expect(errorRegla({ cada: 1, modo: 'fecha', hasta: primera }, primera)).not.toBe('')
    expect(errorRegla({ cada: 1, modo: 'fecha', hasta: '2027-01-01' }, primera)).toBe('')
  })
})

describe('alternativas (cuando una cita de la serie choca)', () => {
  const ocupado = [cita('x', '2026-12-01', 600, 30)] // martes 1 dic 10:00–10:30

  it('primero horas cercanas del mismo día, ordenadas por cercanía', () => {
    const op = alternativas(ajustes, ocupado, '2026-12-01', 600, 30)
    expect(op[0].fecha).toBe('2026-12-01')
    const mismoDia = op.filter((o) => o.fecha === '2026-12-01').map((o) => Math.abs(o.inicio - 600))
    expect(mismoDia).toEqual([...mismoDia].sort((a, b) => a - b))
  })

  it('ninguna choca con otra cita', () => {
    const citas = [...ocupado, cita('y', '2026-12-01', 570, 30), cita('z', '2026-12-02', 600, 60)]
    for (const o of alternativas(ajustes, citas, '2026-12-01', 600, 30)) {
      const choca = citas.some(
        (c) => c.fecha === o.fecha && o.inicio < c.inicio + c.duracion && c.inicio < o.inicio + 30,
      )
      expect(choca).toBe(false)
    }
  })

  it('como mucho 6, sin días pasados ni cerrados', () => {
    const op = alternativas(ajustes, [], '2026-11-30', 600, 30) // es hoy: no puede proponer días anteriores
    expect(op.length).toBeLessThanOrEqual(6)
    expect(op.every((o) => o.fecha >= '2026-11-30')).toBe(true)
    expect(op.every((o) => diaSem(o.fecha) !== 0)).toBe(true)
  })

  it('si el día está cerrado, busca en los de alrededor', () => {
    const op = alternativas(ajustes, [], '2026-12-06', 600, 30) // domingo
    expect(op.length).toBeGreaterThan(0)
    expect(op.some((o) => o.fecha === '2026-12-06')).toBe(false)
  })
})

describe('diaCortoConAno', () => {
  it('pone el año solo si no es el de ahora', () => {
    expect(diaCortoConAno('2026-12-01')).toBe('mar 1 dic')
    expect(diaCortoConAno('2027-01-05')).toBe('mar 5 ene 2027')
  })
})
