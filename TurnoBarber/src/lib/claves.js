// Contraseñas provisionales fáciles de dictar: "tijera-ancla-peine-74".
// Solo valen para la primera vez: al entrar, la app pide poner una propia.
const PALABRAS = [
  'tijera',
  'navaja',
  'peine',
  'brocha',
  'espuma',
  'sillon',
  'espejo',
  'toalla',
  'cepillo',
  'barba',
  'bigote',
  'patilla',
  'tupe',
  'flequillo',
  'degradado',
  'cuchilla',
  'ancla',
  'faro',
  'puerto',
  'velero',
  'olivo',
  'pino',
  'roble',
  'cedro',
  'trigo',
  'limon',
  'naranja',
  'canela',
  'menta',
  'romero',
  'tigre',
  'lince',
  'halcon',
  'zorro',
  'lobo',
  'buho',
  'delfin',
  'gaviota',
  'cometa',
  'tambor',
  'guitarra',
  'farol',
  'brujula',
  'mapa',
  'tren',
  'barco',
  'nube',
  'rayo',
]

// Número aleatorio seguro entre 0 y max-1
function azar(max) {
  const caja = new Uint32Array(1)
  crypto.getRandomValues(caja)
  return caja[0] % max
}

export function generarClave() {
  const palabras = [0, 1, 2].map(() => PALABRAS[azar(PALABRAS.length)])
  return `${palabras.join('-')}-${10 + azar(90)}`
}
