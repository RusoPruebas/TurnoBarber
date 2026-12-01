import { describe, expect, it } from 'vitest'
import { AJUSTES_POR_DEFECTO, aMinutos, conDefectos, validarHorario } from '@/lib/ajustes'

describe('aMinutos', () => {
  it('pasa "hh:mm" a minutos', () => {
    expect(aMinutos('09:30')).toBe(570)
    expect(aMinutos('20:30')).toBe(1230)
    expect(aMinutos('00:00')).toBe(0)
  })
  it('vacío es "sin hora"', () => {
    expect(aMinutos('')).toBe(null)
    expect(aMinutos(null)).toBe(null)
  })
})

describe('conDefectos', () => {
  it('sin nada guardado da los ajustes por defecto', () => {
    const a = conDefectos(null)
    expect(a.paso).toBe(15)
    expect(a.durDef).toBe(30)
    expect(a.horario['1']).toEqual({ on: true, a: '09:30', c: '20:30', da: '14:00', dc: '16:30' })
    expect(a.horario['0'].on).toBe(false)
  })
  it('lo guardado manda, y lo que falta sale de los valores por defecto', () => {
    const a = conDefectos({ durDef: 45, horario: { 6: { c: '15:00' } } })
    expect(a.durDef).toBe(45)
    expect(a.paso).toBe(15)
    expect(a.horario['6']).toEqual({ on: true, a: '09:30', c: '15:00', da: '', dc: '' })
    expect(a.horario['1'].c).toBe('20:30')
  })
  it('no estropea los valores por defecto al cambiar el resultado', () => {
    const a = conDefectos({})
    a.horario['1'].c = '23:00'
    a.paso = 5
    expect(AJUSTES_POR_DEFECTO.horario['1'].c).toBe('20:30')
    expect(conDefectos({}).horario['1'].c).toBe('20:30')
    expect(conDefectos({}).paso).toBe(15)
  })
})

describe('validarHorario', () => {
  const base = () => structuredClone(AJUSTES_POR_DEFECTO.horario)

  it('el horario por defecto está bien', () => {
    expect(validarHorario(base())).toEqual({})
  })
  it('los días cerrados no se comprueban', () => {
    const h = base()
    h['0'] = { on: false, a: '', c: '', da: '', dc: '' }
    expect(validarHorario(h)).toEqual({})
  })
  it('falta abrir o cerrar', () => {
    const h = base()
    h['2'].c = ''
    expect(validarHorario(h)['2']).toMatch(/martes/)
  })
  it('cerrar antes de abrir, o a la misma hora', () => {
    const h = base()
    h['3'] = { on: true, a: '14:00', c: '09:00', da: '', dc: '' }
    h['4'] = { on: true, a: '10:00', c: '10:00', da: '', dc: '' }
    const e = validarHorario(h)
    expect(e['3']).toMatch(/miércoles/)
    expect(e['4']).toMatch(/jueves/)
  })
  it('descanso a medias', () => {
    const h = base()
    h['5'].dc = ''
    expect(validarHorario(h)['5']).toMatch(/viernes/)
  })
  it('descanso fuera del horario o al revés', () => {
    const h = base()
    h['1'] = { on: true, a: '09:30', c: '20:30', da: '08:00', dc: '10:00' }
    h['2'] = { on: true, a: '09:30', c: '20:30', da: '16:00', dc: '14:00' }
    h['6'] = { on: true, a: '09:30', c: '14:00', da: '13:00', dc: '14:00' } // acaba justo al cerrar
    const e = validarHorario(h)
    expect(e['1']).toBeTruthy()
    expect(e['2']).toBeTruthy()
    expect(e['6']).toBeTruthy()
  })
  it('solo marca los días que están mal', () => {
    const h = base()
    h['2'].c = ''
    expect(Object.keys(validarHorario(h))).toEqual(['2'])
  })
})
