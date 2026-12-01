import { afterEach, describe, expect, it, vi } from 'vitest'
import { enlaceCompartir, enlaceWhatsApp, numeroWhatsApp, tieneTelefono } from '@/lib/whatsapp'

const MOVIL =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36'
const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'
const ORDENADOR =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36'
const con = (userAgent) => vi.stubGlobal('navigator', { userAgent })

afterEach(() => vi.unstubAllGlobals())

describe('numeroWhatsApp', () => {
  it('a un número español sin prefijo le pone el 34', () => {
    expect(numeroWhatsApp('612 34 56 78')).toBe('34612345678')
  })
  it('respeta el prefijo si ya lo lleva, escrito como sea', () => {
    expect(numeroWhatsApp('+34 612 345 678')).toBe('34612345678')
    expect(numeroWhatsApp('0034 612 345 678')).toBe('34612345678')
    expect(numeroWhatsApp('34612345678')).toBe('34612345678')
  })
  it('números de otros países, tal cual sin + ni 00', () => {
    expect(numeroWhatsApp('+44 7911 123456')).toBe('447911123456')
    expect(numeroWhatsApp('0033 6 12 34 56 78')).toBe('33612345678')
  })
})

describe('tieneTelefono', () => {
  it('con un teléfono de verdad sí, vacío o con dos números no', () => {
    expect(tieneTelefono('612 345 678')).toBe(true)
    expect(tieneTelefono('')).toBe(false)
    expect(tieneTelefono(null)).toBe(false)
    expect(tieneTelefono('12')).toBe(false)
  })
})

describe('enlaceWhatsApp', () => {
  const texto = 'Hola Luis, ¿te va bien a las 10:30? & gracias'

  it('en el móvil abre la app con wa.me', () => {
    con(MOVIL)
    const e = enlaceWhatsApp('612345678', texto)
    expect(e.href).toBe('https://wa.me/34612345678?text=' + encodeURIComponent(texto))
    expect(e.target).toBe('_blank')
  })

  it('en iPhone también', () => {
    con(IPHONE)
    expect(enlaceWhatsApp('612345678').href).toBe('https://wa.me/34612345678')
  })

  it('en el ordenador, por defecto WhatsApp Web, siempre en la misma pestaña', () => {
    con(ORDENADOR)
    const e = enlaceWhatsApp('612345678', texto)
    expect(e.href).toBe(
      'https://web.whatsapp.com/send?phone=34612345678&text=' + encodeURIComponent(texto),
    )
    expect(e.target).toBe(enlaceWhatsApp('699999999').target) // el mismo nombre de pestaña
    expect(e.target).not.toBe('_blank')
  })

  it('en el ordenador con la app instalada', () => {
    con(ORDENADOR)
    const e = enlaceWhatsApp('612345678', texto, 'app')
    expect(e.href).toBe('whatsapp://send?phone=34612345678&text=' + encodeURIComponent(texto))
    expect(e.target).toBe('_self')
  })

  it('el texto va bien codificado: tildes, &, ? y saltos de línea no rompen el enlace', () => {
    con(MOVIL)
    const e = enlaceWhatsApp('612345678', 'Línea 1\nLínea 2 & más?')
    const url = new URL(e.href)
    expect(url.searchParams.get('text')).toBe('Línea 1\nLínea 2 & más?')
  })
})

describe('enlaceCompartir (elegir el chat)', () => {
  it('móvil, web y app sin número', () => {
    con(MOVIL)
    expect(enlaceCompartir('Hola').href).toBe('https://wa.me/?text=Hola')
    con(ORDENADOR)
    expect(enlaceCompartir('Hola').href).toBe('https://web.whatsapp.com/send?text=Hola')
    expect(enlaceCompartir('Hola', 'app').href).toBe('whatsapp://send?text=Hola')
  })
})
