// Tests pequeños: contraseñas provisionales y mensajes de error
import { describe, expect, it } from 'vitest'
import { generarClave } from '@/lib/claves'
import { AvisoUsuario, traducirError } from '@/lib/errores'

describe('generarClave (contraseña provisional)', () => {
  it('tres palabras y un número, sin tildes ni mayúsculas (fácil de dictar)', () => {
    for (let i = 0; i < 200; i++) {
      expect(generarClave()).toMatch(/^[a-z]+-[a-z]+-[a-z]+-\d{2}$/)
    }
  })
  it('cumple el mínimo de 8 caracteres', () => {
    for (let i = 0; i < 200; i++) expect(generarClave().length).toBeGreaterThanOrEqual(8)
  })
  it('no se repiten', () => {
    const claves = new Set(Array.from({ length: 200 }, generarClave))
    expect(claves.size).toBeGreaterThan(195)
  })
})

describe('traducirError', () => {
  it('traduce los errores de Supabase que conocemos', () => {
    expect(traducirError(new Error('Invalid login credentials'))).toBe(
      'Correo o contraseña incorrectos.',
    )
    expect(
      traducirError(new Error('A user with this email address has already been registered')),
    ).toBe('Ya hay una cuenta con ese correo.')
    expect(
      traducirError(new Error('New password should be different from the old password.')),
    ).toBe('La contraseña nueva tiene que ser distinta de la provisional.')
    expect(traducirError(new TypeError('Failed to fetch'))).toBe(
      'No hay conexión con el servidor. Revisa internet.',
    )
  })

  it('acepta un texto suelto además de un Error', () => {
    expect(traducirError('Invalid login credentials')).toBe('Correo o contraseña incorrectos.')
  })

  it('lo que no conoce lo dice, con el mensaje original', () => {
    expect(traducirError(new Error('boom'))).toBe('Algo ha fallado: boom')
  })

  it('los mensajes que ya escribimos en español (servidor del panel, formularios) se enseñan tal cual', () => {
    // La app crea nuestros mensajes como AvisoUsuario: así los reconoce sin adivinar el idioma
    expect(traducirError(new AvisoUsuario('No puedes desactivar tu propia cuenta.'))).toBe(
      'No puedes desactivar tu propia cuenta.',
    )
    expect(
      traducirError(new AvisoUsuario('La contraseña tiene que tener al menos 8 caracteres.')),
    ).toBe('La contraseña tiene que tener al menos 8 caracteres.')
  })

  it('un mensaje desconocido en español pero que no es nuestro sigue llevando "Algo ha fallado:"', () => {
    expect(traducirError(new Error('error inesperado de la base de datos'))).toBe(
      'Algo ha fallado: error inesperado de la base de datos',
    )
  })

  it('si el servidor reenvía un error de Supabase en inglés, se traduce aunque venga como aviso', () => {
    expect(
      traducirError(new AvisoUsuario('A user with this email address has already been registered')),
    ).toBe('Ya hay una cuenta con ese correo.')
  })
})
