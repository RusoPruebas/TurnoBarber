// Conexión única con Supabase. Toda la app importa "supabase" desde aquí.
import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const clave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !clave) {
  throw new Error(
    'Faltan VITE_SUPABASE_URL o VITE_SUPABASE_PUBLISHABLE_KEY en el archivo .env.local',
  )
}

export const supabase = createClient(url, clave)

// Supabase devuelve como mucho 1000 filas por petición: esta función las pide de mil en mil.
// "consulta" es una función que crea la consulta, por ejemplo:
//   todasLasFilas(() => supabase.from('clientes').select('*').eq('negocio_id', id))
export async function todasLasFilas(consulta) {
  const filas = []
  for (let desde = 0; ; desde += 1000) {
    const { data, error } = await consulta()
      .order('id')
      .range(desde, desde + 999)
    if (error) throw error
    filas.push(...data)
    if (data.length < 1000) break
  }
  return filas
}
