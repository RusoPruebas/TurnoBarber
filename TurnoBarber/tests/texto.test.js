import { describe, expect, it } from 'vitest'
import {
  duracionCorta,
  duracionLarga,
  iniciales,
  normalizar,
  sinPrefijo,
  soloDigitos,
} from '@/lib/texto'

describe('normalizar (para buscar clientes)', () => {
  it('quita tildes y mayúsculas', () => {
    expect(normalizar('Álvaro PÉREZ')).toBe('alvaro perez')
  })
  it('encuentra igual con o sin tilde y con o sin ñ escrita bien', () => {
    expect(normalizar('Núñez')).toBe(normalizar('nuñez'))
    expect(normalizar('Núñez')).toBe(normalizar('NUNEZ'))
  })
  it('no falla con valores vacíos', () => {
    expect(normalizar(null)).toBe('')
    expect(normalizar(undefined)).toBe('')
  })
})

describe('soloDigitos', () => {
  it('deja solo los números de un teléfono escrito de cualquier forma', () => {
    expect(soloDigitos('+34 612-34.56 78')).toBe('34612345678')
    expect(soloDigitos('(612) 345 678')).toBe('612345678')
  })
})

describe('sinPrefijo (buscar por teléfono con o sin +34)', () => {
  it('quita +34', () => {
    expect(sinPrefijo('+34 612 345 678')).toBe('612345678')
  })
  it('quita 0034', () => {
    expect(sinPrefijo('0034612345678')).toBe('612345678')
  })
  it('quita 34 delante de un número de 9 cifras aunque no lleve +', () => {
    expect(sinPrefijo('34612345678')).toBe('612345678')
  })
  it('deja igual un número español normal', () => {
    expect(sinPrefijo('612 345 678')).toBe('612345678')
    expect(sinPrefijo('912345678')).toBe('912345678')
  })
  it('no corta trozos de búsqueda que empiezan por 34', () => {
    // buscando "345" (parte de un número) no hay que convertirlo en "5"
    expect(sinPrefijo('345')).toBe('345')
  })
})

describe('iniciales', () => {
  it('usa las dos primeras palabras', () => {
    expect(iniciales('Dani Martín')).toBe('DM')
    expect(iniciales('María José García López')).toBe('MJ')
  })
  it('con una sola palabra, una inicial', () => {
    expect(iniciales('dani')).toBe('D')
  })
  it('ignora espacios de sobra y vacíos', () => {
    expect(iniciales('  Luis   Pardo ')).toBe('LP')
    expect(iniciales('')).toBe('')
    expect(iniciales(null)).toBe('')
  })
  it('respeta letras con tilde', () => {
    expect(iniciales('Álvaro Ñúñez')).toBe('ÁÑ')
  })
})

describe('duraciones', () => {
  it('cortas, como se ven en la agenda', () => {
    expect(duracionCorta(15)).toBe("15'")
    expect(duracionCorta(45)).toBe("45'")
    expect(duracionCorta(60)).toBe('1h')
    expect(duracionCorta(65)).toBe('1h05')
    expect(duracionCorta(90)).toBe('1h30')
    expect(duracionCorta(120)).toBe('2h')
  })
  it('largas, para leer', () => {
    expect(duracionLarga(30)).toBe('30 min')
    expect(duracionLarga(60)).toBe('1 h')
    expect(duracionLarga(90)).toBe('1 h 30 min')
  })
})
