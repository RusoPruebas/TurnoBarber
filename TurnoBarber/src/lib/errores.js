// Traduce los mensajes de error de Supabase a algo que entienda el peluquero.

// Error con un mensaje que hemos escrito nosotros, en español, para enseñarlo tal cual.
// Se usa en los formularios y para los mensajes que devuelve el servidor del panel.
export class AvisoUsuario extends Error {
  constructor(mensaje) {
    super(mensaje)
    this.name = 'AvisoUsuario'
  }
}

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

// 1. Errores conocidos de Supabase (en inglés): traducidos.
// 2. Nuestros avisos: tal cual.
// 3. Cualquier otro: "Algo ha fallado:" y el mensaje original, para saber qué ha pasado.
export function traducirError(error) {
  const mensaje = String(error?.message ?? error)
  const encontrado = ERRORES.find(([patron]) => patron.test(mensaje))
  if (encontrado) return encontrado[1]
  if (error instanceof AvisoUsuario) return mensaje
  return 'Algo ha fallado: ' + mensaje
}
