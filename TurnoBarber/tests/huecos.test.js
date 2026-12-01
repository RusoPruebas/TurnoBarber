// Horario de los tests: el de por defecto.
//   lunes a viernes 09:30–14:00 y 16:30–20:30 · sábado 09:30–14:00 · domingo cerrado · paso 15 min
// "Ahora" es el lunes 30 de noviembre de 2026; cada test fija la hora.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { conDefectos } from '@/lib/ajustes'
import {
  citasDelDia,
  fueraDeHorario,
  horasLibres,
  huecosDelDia,
  huecosParaContestar,
  nombreDelDia,
  textoHuecos,
  tramosDelDia,
} from '@/lib/huecos'

const ajustes = conDefectos({})
const LUNES = '2026-11-30'
const MARTES = '2026-12-01'
const SABADO = '2026-12-05'
const DOMINGO = '2026-12-06'

const ahoraEs = (h, m) => vi.setSystemTime(new Date(2026, 10, 30, h, m))
const cita = (id, fecha, inicio, duracion) => ({
  id,
  fecha,
  inicio,
  duracion,
  nombre: 'Cliente ' + id,
})

beforeEach(() => {
  vi.useFakeTimers()
  ahoraEs(8, 0) // antes de abrir
})
afterEach(() => vi.useRealTimers())

describe('tramosDelDia', () => {
  it('entre semana, mañana y tarde', () => {
    expect(tramosDelDia(ajustes, MARTES)).toEqual([
      [570, 840],
      [990, 1230],
    ])
  })
  it('sábado solo mañana y domingo cerrado', () => {
    expect(tramosDelDia(ajustes, SABADO)).toEqual([[570, 840]])
    expect(tramosDelDia(ajustes, DOMINGO)).toEqual([])
  })
})

describe('citasDelDia', () => {
  it('solo las de ese día, por hora, y sin la que se está moviendo', () => {
    const citas = [
      cita('a', MARTES, 700, 30),
      cita('b', MARTES, 600, 30),
      cita('c', LUNES, 600, 30),
    ]
    expect(citasDelDia(citas, MARTES).map((c) => c.id)).toEqual(['b', 'a'])
    expect(citasDelDia(citas, MARTES, 'b').map((c) => c.id)).toEqual(['a'])
  })
})

describe('horasLibres (las horas que se ofrecen al dar cita)', () => {
  it('día vacío: de la apertura a la última hora en la que cabe el corte', () => {
    const libres = horasLibres(ajustes, [], MARTES, 30)
    expect(libres[0]).toBe(570) // 09:30
    expect(libres).toContain(810) // 13:30, acaba a las 14:00 justas
    expect(libres).not.toContain(825) // 13:45 acabaría a las 14:15, en el descanso
    expect(libres).not.toContain(840) // 14:00 es el descanso
    expect(libres).not.toContain(975) // 16:15, aún cerrado
    expect(libres).toContain(990) // 16:30
    expect(libres.at(-1)).toBe(1200) // 20:00, acaba al cerrar
    expect(libres).toHaveLength(17 + 15)
  })

  it('van de 15 en 15 minutos (el paso de Ajustes)', () => {
    const libres = horasLibres(ajustes, [], MARTES, 30)
    for (const m of libres) expect((m - 570) % 15).toBe(0)
  })

  it('con otro paso, aunque venga guardado como texto', () => {
    const libres = horasLibres({ ...ajustes, paso: '30' }, [], MARTES, 30)
    expect(libres.slice(0, 3)).toEqual([570, 600, 630])
  })

  it('una cita ocupa su hueco, pero se puede pegar justo antes y justo después', () => {
    const libres = horasLibres(ajustes, [cita('a', MARTES, 600, 60)], MARTES, 30) // 10:00–11:00
    expect(libres).toContain(570) // 09:30–10:00
    expect(libres).not.toContain(585) // 09:45–10:15 se mete en la cita
    expect(libres).not.toContain(600)
    expect(libres).not.toContain(645)
    expect(libres).toContain(660) // 11:00
  })

  it('las citas de otros días no molestan', () => {
    expect(horasLibres(ajustes, [cita('a', LUNES, 600, 60)], MARTES, 30)).toContain(600)
  })

  it('al mover una cita, su propio hueco cuenta como libre', () => {
    const citas = [cita('a', MARTES, 600, 60)]
    expect(horasLibres(ajustes, citas, MARTES, 60, 'a')).toContain(600)
  })

  it('un servicio largo solo cabe donde hay sitio para todo él', () => {
    expect(horasLibres(ajustes, [], SABADO, 270)).toEqual([570]) // 4h30 justas: 09:30–14:00
    expect(horasLibres(ajustes, [], SABADO, 285)).toEqual([])
  })

  it('domingo, nada', () => {
    expect(horasLibres(ajustes, [], DOMINGO, 30)).toEqual([])
  })

  it('días pasados, nada', () => {
    expect(horasLibres(ajustes, [], '2026-11-27', 30)).toEqual([])
  })

  it('hoy, solo horas que no hayan pasado', () => {
    ahoraEs(10, 7)
    const libres = horasLibres(ajustes, [], LUNES, 30)
    expect(libres[0]).toBe(615) // 10:15
    expect(libres.every((m) => m >= 607)).toBe(true)
  })

  it('hoy después de cerrar, nada', () => {
    ahoraEs(20, 45)
    expect(horasLibres(ajustes, [], LUNES, 30)).toEqual([])
  })
})

describe('huecosDelDia (los huecos que se pintan en la agenda)', () => {
  it('día vacío: mañana y tarde enteras', () => {
    expect(huecosDelDia(ajustes, [], MARTES)).toEqual([
      [570, 840],
      [990, 1230],
    ])
  })

  it('las citas parten los huecos', () => {
    const citas = [cita('a', MARTES, 600, 60), cita('b', MARTES, 720, 10)] // 10:00–11:00 y 12:00–12:10
    expect(huecosDelDia(ajustes, citas, MARTES)).toEqual([
      [570, 600],
      [660, 720],
      [730, 840],
      [990, 1230],
    ])
  })

  it('no pinta huecos de menos de 15 minutos', () => {
    const citas = [cita('a', MARTES, 660, 50), cita('b', MARTES, 720, 30)] // deja 11:50–12:00
    const huecos = huecosDelDia(ajustes, citas, MARTES)
    expect(huecos).not.toContainEqual([710, 720])
    expect(huecos.every(([i, f]) => f - i >= 15)).toBe(true)
  })

  it('una cita que ocupa toda la mañana deja solo la tarde', () => {
    expect(huecosDelDia(ajustes, [cita('a', MARTES, 570, 270)], MARTES)).toEqual([[990, 1230]])
  })

  it('hoy, el hueco empieza en el siguiente cuarto de hora', () => {
    ahoraEs(10, 7)
    expect(huecosDelDia(ajustes, [], LUNES)[0]).toEqual([615, 840])
  })

  it('días pasados, nada', () => {
    expect(huecosDelDia(ajustes, [], '2026-11-27')).toEqual([])
  })
})

describe('fueraDeHorario', () => {
  it('dentro del horario', () => {
    expect(fueraDeHorario(ajustes, cita('a', MARTES, 570, 30))).toBe(false)
    expect(fueraDeHorario(ajustes, cita('a', MARTES, 1200, 30))).toBe(false)
  })
  it('se mete en el descanso o pasa del cierre', () => {
    expect(fueraDeHorario(ajustes, cita('a', MARTES, 825, 30))).toBe(true)
    expect(fueraDeHorario(ajustes, cita('a', MARTES, 1215, 30))).toBe(true)
  })
  it('en un día cerrado', () => {
    expect(fueraDeHorario(ajustes, cita('a', DOMINGO, 600, 30))).toBe(true)
  })
})

describe('huecosParaContestar ("¿tienes hueco?")', () => {
  it('da 5 días, saltando el domingo', () => {
    const dias = huecosParaContestar(ajustes, [], SABADO, 30)
    expect(dias.map((d) => d.fecha)).toEqual([
      '2026-12-05',
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
    ])
  })

  it('salta los días que están llenos', () => {
    const llenoMartes = [cita('a', MARTES, 570, 270), cita('b', MARTES, 990, 240)]
    const dias = huecosParaContestar(ajustes, llenoMartes, LUNES, 30)
    expect(dias.map((d) => d.fecha)).not.toContain(MARTES)
  })

  it('como mucho 4 horas por día, en orden, libres y separadas al menos una hora', () => {
    const citas = [cita('a', MARTES, 600, 60), cita('b', MARTES, 1080, 30)]
    for (const d of huecosParaContestar(ajustes, citas, LUNES, 30)) {
      expect(d.propuestas.length).toBeGreaterThan(0)
      expect(d.propuestas.length).toBeLessThanOrEqual(4)
      for (const m of d.propuestas) expect(d.libres).toContain(m)
      for (let i = 1; i < d.propuestas.length; i++) {
        expect(d.propuestas[i] - d.propuestas[i - 1]).toBeGreaterThanOrEqual(60)
      }
    }
  })

  it('con servicios largos, separadas al menos lo que dura el servicio', () => {
    for (const d of huecosParaContestar(ajustes, [], LUNES, 90)) {
      for (let i = 1; i < d.propuestas.length; i++) {
        expect(d.propuestas[i] - d.propuestas[i - 1]).toBeGreaterThanOrEqual(90)
      }
    }
  })

  it('en un día entero libre propone de mañana y de tarde', () => {
    const martes = huecosParaContestar(ajustes, [], MARTES, 30)[0]
    expect(martes.propuestas.some((m) => m < 840)).toBe(true)
    expect(martes.propuestas.some((m) => m >= 990)).toBe(true)
  })

  it('hoy, solo horas que no han pasado', () => {
    ahoraEs(17, 20)
    const hoy = huecosParaContestar(ajustes, [], LUNES, 30)[0]
    expect(hoy.fecha).toBe(LUNES)
    expect(hoy.propuestas.every((m) => m >= 17 * 60 + 20)).toBe(true)
  })

  it('se le puede pedir una sola hora por día', () => {
    const dias = huecosParaContestar(ajustes, [], LUNES, 30, { porDia: 1 })
    for (const d of dias) {
      expect(d.propuestas).toHaveLength(1)
      expect(d.libres).toContain(d.propuestas[0])
    }
  })

  it('si no abre nunca, no hay huecos', () => {
    const cerrado = conDefectos({})
    for (const k of Object.keys(cerrado.horario)) cerrado.horario[k].on = false
    expect(huecosParaContestar(cerrado, [], LUNES, 30)).toEqual([])
  })
})

describe('textoHuecos', () => {
  it('escribe el mensaje con Hoy, Mañana y el resto por su nombre', () => {
    const dias = [
      { fecha: LUNES, propuestas: [990, 1050] },
      { fecha: MARTES, propuestas: [570] },
      { fecha: '2026-12-03', propuestas: [600, 1080] },
    ]
    expect(textoHuecos(dias, LUNES)).toBe(
      'Tengo hueco:\nHoy: 16:30, 17:30\nMañana: 09:30\nJue 3 dic: 10:00, 18:00\n¿Cuál te viene mejor?',
    )
  })
  it('sin huecos, sin texto', () => {
    expect(textoHuecos([], LUNES)).toBe('')
  })
  it('nombreDelDia', () => {
    expect(nombreDelDia(LUNES, LUNES)).toBe('Hoy')
    expect(nombreDelDia(MARTES, LUNES)).toBe('Mañana')
    expect(nombreDelDia(SABADO, LUNES)).toBe('Sáb 5 dic')
  })
})
