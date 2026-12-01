import { describe, expect, it } from 'vitest'
import { AJUSTES_POR_DEFECTO } from '@/lib/ajustes'
import { conSiguientes, rellenar } from '@/lib/mensajes'

const cita = { nombre: 'Luis Pardo García', fecha: '2026-12-01', inicio: 630 }

describe('rellenar', () => {
  it('cambia {nombre}, {dia} y {hora}, con solo el nombre de pila', () => {
    expect(rellenar(AJUSTES_POR_DEFECTO.plantilla, cita)).toBe(
      'Hola Luis, te confirmo la cita el martes 1 de diciembre a las 10:30. Si no puedes venir, avísame. Un saludo.',
    )
  })
  it('cambia todas las veces que aparezcan', () => {
    expect(rellenar('{nombre}, {nombre}: {hora} y {hora}', cita)).toBe('Luis, Luis: 10:30 y 10:30')
  })
  it('deja igual una plantilla sin huecos', () => {
    expect(rellenar('Hasta luego', cita)).toBe('Hasta luego')
  })
})

describe('conSiguientes (citas que se repiten)', () => {
  const primera = { fecha: '2026-12-01', inicio: 630 }
  const sig = (fecha, inicio = 630) => ({ fecha, inicio })

  it('sin siguientes, el mensaje queda igual', () => {
    expect(conSiguientes('Hola.', primera, [])).toBe('Hola.')
  })

  it('una sola', () => {
    expect(conSiguientes('Hola.', primera, [sig('2026-12-15')])).toBe(
      'Hola. Te dejo apuntadas también las siguientes, a la misma hora: 15 de diciembre.',
    )
  })

  it('varias a la misma hora, separadas por comas y "y"', () => {
    expect(
      conSiguientes('Hola.', primera, [sig('2026-12-15'), sig('2026-12-29'), sig('2027-01-12')]),
    ).toBe(
      'Hola. Te dejo apuntadas también las siguientes, a la misma hora: 15 de diciembre, 29 de diciembre y 12 de enero de 2027.',
    )
  })

  it('si alguna cambia de hora, pone la hora de cada una', () => {
    expect(conSiguientes('Hola.', primera, [sig('2026-12-15', 630), sig('2026-12-29', 600)])).toBe(
      'Hola. Te dejo apuntadas también las siguientes: 15 de diciembre a las 10:30 y 29 de diciembre a las 10:00.',
    )
  })

  it('con más de 6, enseña 6 y avisa del resto', () => {
    const muchas = Array.from({ length: 8 }, (_, i) => sig(`2027-0${i + 1}-05`))
    const texto = conSiguientes('Hola.', primera, muchas)
    expect(texto).toMatch(/y 5 de junio de 2027, y más adelante te digo el resto\.$/)
    expect(texto).not.toMatch(/julio/)
  })
})
