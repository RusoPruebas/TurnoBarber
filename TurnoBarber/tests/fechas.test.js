import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  aFecha,
  aTexto,
  conMayuscula,
  cuandoFue,
  diaCorto,
  diaLargo,
  diaSemana,
  fechaCorta,
  haceMenosDe,
  hora,
  hoy,
  lunesDe,
  minutosAhora,
  sumarDias,
} from '@/lib/fechas'

afterEach(() => vi.useRealTimers())

describe('aTexto y aFecha', () => {
  it('van y vuelven sin cambiar la fecha', () => {
    expect(aTexto(aFecha('2026-11-30'))).toBe('2026-11-30')
    expect(aTexto(aFecha('2027-01-01'))).toBe('2027-01-01')
  })
  it('usa la fecha local, no la de Londres (a las 00:30 en España sigue siendo ese día)', () => {
    expect(aTexto(new Date(2026, 10, 30, 0, 30))).toBe('2026-11-30')
  })
})

describe('sumarDias', () => {
  it('pasa de mes y de año', () => {
    expect(sumarDias('2026-11-30', 1)).toBe('2026-12-01')
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01')
    expect(sumarDias('2026-12-01', -1)).toBe('2026-11-30')
  })
  it('respeta los años bisiestos', () => {
    expect(sumarDias('2028-02-28', 1)).toBe('2028-02-29')
    expect(sumarDias('2027-02-28', 1)).toBe('2027-03-01')
  })
  it('no se lía con el cambio de hora de marzo ni de octubre', () => {
    expect(sumarDias('2026-03-28', 1)).toBe('2026-03-29')
    expect(sumarDias('2026-03-28', 2)).toBe('2026-03-30')
    expect(sumarDias('2026-10-24', 1)).toBe('2026-10-25')
    expect(sumarDias('2026-10-24', 2)).toBe('2026-10-26')
    expect(sumarDias('2026-03-01', 7 * 5)).toBe('2026-04-05')
  })
})

describe('lunesDe y diaSemana', () => {
  it('el lunes de la semana, también si es domingo (semana española)', () => {
    expect(lunesDe('2026-11-30')).toBe('2026-11-30') // lunes
    expect(lunesDe('2026-12-03')).toBe('2026-11-30') // jueves
    expect(lunesDe('2026-12-06')).toBe('2026-11-30') // domingo
  })
  it('día de la semana como en el horario: "0" domingo ... "6" sábado', () => {
    expect(diaSemana('2026-11-29')).toBe('0')
    expect(diaSemana('2026-11-30')).toBe('1')
    expect(diaSemana('2026-12-05')).toBe('6')
  })
})

describe('hora', () => {
  it('pasa minutos a hh:mm', () => {
    expect(hora(0)).toBe('00:00')
    expect(hora(570)).toBe('09:30')
    expect(hora(630)).toBe('10:30')
    expect(hora(1230)).toBe('20:30')
  })
})

describe('hoy y minutosAhora', () => {
  it('dan la fecha y la hora del momento', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 10, 30, 10, 7))
    expect(hoy()).toBe('2026-11-30')
    expect(minutosAhora()).toBe(607)
  })
})

describe('nombres de días', () => {
  it('largo', () => {
    expect(diaLargo('2026-11-30')).toBe('lunes 30 de noviembre')
  })
  it('corto, sin puntos', () => {
    expect(diaCorto('2026-11-25')).toBe('mié 25 nov')
  })
  it('con mayúscula', () => {
    expect(conMayuscula('lunes')).toBe('Lunes')
  })
})

describe('fechaCorta y cuandoFue (panel de administrador)', () => {
  const ahora = new Date(2026, 10, 30, 18, 0) // lunes 30 nov, 18:00

  it('fecha corta sin puntos', () => {
    expect(fechaCorta('2026-10-12T10:00:00Z')).toBe('12 oct 2026')
  })
  it('sin fecha es que no ha entrado nunca', () => {
    expect(cuandoFue(null, ahora)).toBe('Nunca')
  })
  it('hoy y ayer con la hora', () => {
    expect(cuandoFue(new Date(2026, 10, 30, 9, 14).toISOString(), ahora)).toBe('Hoy, 9:14')
    expect(cuandoFue(new Date(2026, 10, 29, 20, 2).toISOString(), ahora)).toBe('Ayer, 20:02')
  })
  it('"ayer" es por día, no por 24 horas', () => {
    // anoche a las 23:50 es ayer aunque hayan pasado menos de 24 h
    expect(
      cuandoFue(new Date(2026, 10, 29, 23, 50).toISOString(), new Date(2026, 10, 30, 0, 10)),
    ).toBe('Ayer, 23:50')
  })
  it('esta semana en días, y si no, la fecha', () => {
    expect(cuandoFue(new Date(2026, 10, 27, 12, 0).toISOString(), ahora)).toBe('Hace 3 días')
    expect(cuandoFue(new Date(2026, 10, 20, 12, 0).toISOString(), ahora)).toBe('20 nov 2026')
  })
  it('haceMenosDe cuenta días de verdad', () => {
    expect(haceMenosDe(new Date(2026, 10, 25, 12, 0).toISOString(), 7, ahora)).toBe(true)
    expect(haceMenosDe(new Date(2026, 10, 20, 12, 0).toISOString(), 7, ahora)).toBe(false)
    expect(haceMenosDe(null, 7, ahora)).toBe(false)
  })
})
