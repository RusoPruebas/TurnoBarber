// Traduce los mensajes de error de Supabase a algo que entienda el peluquero.
const ERRORES = [
  [/invalid login credentials/i, 'Correo o contraseña incorrectos.'],
  [/email not confirmed/i, 'Tienes que confirmar el correo antes de entrar.'],
  [
    /password should be at least|weak password/i,
    'La contraseña es demasiado corta o sencilla. Usa al menos 8 caracteres.',
  ],
  [/unable to validate email|invalid email/i, 'Ese correo no parece válido.'],
  [/rate limit|too many/i, 'Demasiados intentos. Espera un poco y vuelve a probar.'],
  [/already (been )?registered|already exists/i, 'Ya hay una cuenta con ese correo.'],
  [
    /should be different from the old/i,
    'La contraseña nueva tiene que ser distinta de la provisional.',
  ],
  [/fetch|network/i, 'No hay conexión con el servidor. Revisa internet.'],
]

export function traducirError(error) {
  const mensaje = String(error?.message ?? error)
  const encontrado = ERRORES.find(([patron]) => patron.test(mensaje))
  return encontrado ? encontrado[1] : 'Algo ha fallado: ' + mensaje
}
