// Función "admin" de Supabase (Edge Function).
// Es lo único que usa la clave secreta: vive en el servidor de Supabase,
// nunca en la app ni en GitHub. La app la llama con supabase.functions.invoke('admin', ...).
//
// Antes de hacer nada comprueba que quien llama tiene sesión y es administrador
// (app_metadata.admin = true). Nunca devuelve datos de clientes, solo de cuentas y recuentos.
//
// En el panel de Supabase, en los ajustes de la función, "Enforce JWT verification"
// va DESACTIVADO: la comprobación de la sesión la hacemos aquí con getUser.

import { createClient } from 'npm:@supabase/supabase-js@2'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function responder(datos: unknown, estado = 200) {
  return new Response(JSON.stringify(datos), {
    status: estado,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })
}

// La clave secreta la pone Supabase sola en el entorno de la función
const secretas = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}')
const claveSecreta = secretas.default ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
const admin = createClient(Deno.env.get('SUPABASE_URL')!, claveSecreta, {
  auth: { persistSession: false, autoRefreshToken: false },
})

const DIEZ_ANOS = '87600h' // "desactivar" = bloquear la cuenta durante diez años

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return responder({ error: 'Método no permitido' }, 405)

  // 1. ¿Quién llama?
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data: quien, error: errorQuien } = await admin.auth.getUser(token)
  if (errorQuien || !quien?.user)
    return responder({ error: 'Sesión no válida. Vuelve a entrar.' }, 401)
  if (quien.user.app_metadata?.admin !== true)
    return responder({ error: 'No eres administrador.' }, 403)

  // 2. ¿Qué quiere hacer?
  let cuerpo: Record<string, unknown>
  try {
    cuerpo = await req.json()
  } catch {
    return responder({ error: 'Petición mal formada.' }, 400)
  }

  try {
    switch (cuerpo.accion) {
      case 'listar':
        return responder(await listar())
      case 'crear':
        return responder(await crear(cuerpo))
      case 'clave':
        return responder(await ponerClave(cuerpo))
      case 'desactivar':
        if (cuerpo.id === quien.user.id) throw new Error('No puedes desactivar tu propia cuenta.')
        return responder(await bloquear(String(cuerpo.id), DIEZ_ANOS))
      case 'reactivar':
        return responder(await bloquear(String(cuerpo.id), 'none'))
      case 'datos':
        return responder(await guardarDatos(cuerpo))
      case 'eliminar':
        if (cuerpo.id === quien.user.id) throw new Error('No puedes eliminar tu propia cuenta.')
        return responder(await eliminar(cuerpo))
      default:
        return responder({ error: 'Acción desconocida.' }, 400)
    }
  } catch (e) {
    return responder({ error: e instanceof Error ? e.message : String(e) }, 400)
  }
})

// Todas las cuentas, de mil en mil
async function todosLosUsuarios() {
  const usuarios = []
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 })
    if (error) throw error
    usuarios.push(...data.users)
    if (data.users.length < 1000) break
  }
  return usuarios
}

async function listar() {
  const [usuarios, { data: recuentos, error }, { data: datos, error: errorDatos }] =
    await Promise.all([
      todosLosUsuarios(),
      admin.rpc('admin_recuentos'),
      admin.from('admin_datos').select('owner_id, telefono, notas, pagado_hasta'),
    ])
  if (error) throw error
  if (errorDatos) throw errorDatos
  const porDueno = new Map((recuentos ?? []).map((r: { owner_id: string }) => [r.owner_id, r]))
  const datosDe = new Map((datos ?? []).map((d: { owner_id: string }) => [d.owner_id, d]))
  const ahora = Date.now()
  const cuentas = usuarios.map((u) => {
    const r = porDueno.get(u.id) ?? {}
    const d = datosDe.get(u.id) ?? {}
    return {
      id: u.id,
      email: u.email,
      alta: u.created_at,
      ultimoAcceso: u.last_sign_in_at ?? null,
      desactivada: !!u.banned_until && new Date(u.banned_until).getTime() > ahora,
      esAdmin: u.app_metadata?.admin === true,
      nombre: r.nombre ?? null,
      titular: r.titular ?? null,
      clientes: Number(r.clientes ?? 0),
      citasMes: Number(r.citas_mes ?? 0),
      proximas: Number(r.proximas ?? 0),
      telefono: d.telefono ?? '',
      notas: d.notas ?? '',
      pagadoHasta: d.pagado_hasta ?? null,
    }
  })
  return { cuentas }
}

function comprobarClave(clave: string) {
  if (clave.length < 8) throw new Error('La contraseña tiene que tener al menos 8 caracteres.')
}

async function crear(c: Record<string, unknown>) {
  const email = String(c.email ?? '')
    .trim()
    .toLowerCase()
  const clave = String(c.clave ?? '')
  const nombre = String(c.nombre ?? '').trim() || 'Mi barbería'
  const titular = String(c.titular ?? '').trim() || null
  const telefono = String(c.telefono ?? '').trim()
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Ese correo no parece válido.')
  comprobarClave(clave)

  // cambiar_clave: la app le pedirá una contraseña nueva la primera vez que entre
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: clave,
    email_confirm: true,
    user_metadata: { cambiar_clave: true },
  })
  if (error) throw error

  const { error: errorNegocio } = await admin
    .from('negocios')
    .insert({ owner_id: data.user.id, nombre, titular })
  if (errorNegocio) {
    await admin.auth.admin.deleteUser(data.user.id) // recién creada y vacía: no se pierde nada
    throw errorNegocio
  }
  if (telefono) await admin.from('admin_datos').insert({ owner_id: data.user.id, telefono })
  return { id: data.user.id }
}

async function ponerClave(c: Record<string, unknown>) {
  const clave = String(c.clave ?? '')
  comprobarClave(clave)
  const { error } = await admin.auth.admin.updateUserById(String(c.id), {
    password: clave,
    user_metadata: { cambiar_clave: true },
  })
  if (error) throw error
  return { ok: true }
}

async function bloquear(id: string, duracion: string) {
  const { error } = await admin.auth.admin.updateUserById(id, { ban_duration: duracion })
  if (error) throw error
  return { ok: true }
}

// Teléfono, notas y "pagado hasta" de una barbería (solo para el administrador)
async function guardarDatos(c: Record<string, unknown>) {
  const pagadoHasta = String(c.pagadoHasta ?? '').trim()
  if (pagadoHasta && !/^\d{4}-\d{2}-\d{2}$/.test(pagadoHasta))
    throw new Error('La fecha de pago no es válida.')
  const { error } = await admin.from('admin_datos').upsert({
    owner_id: String(c.id),
    telefono: String(c.telefono ?? '').trim() || null,
    notas: String(c.notas ?? '').trim() || null,
    pagado_hasta: pagadoHasta || null,
    actualizado: new Date().toISOString(),
  })
  if (error) throw error
  return { ok: true }
}

// Eliminar una cuenta del todo: sus citas, sus clientes, su barbería y la cuenta.
// No se puede deshacer. Para confirmar, hay que mandar el correo exacto de la cuenta.
async function eliminar(c: Record<string, unknown>) {
  const id = String(c.id)
  const { data, error } = await admin.auth.admin.getUserById(id)
  if (error || !data?.user) throw new Error('No se ha encontrado esa cuenta.')
  const confirmacion = String(c.confirmacion ?? '')
    .trim()
    .toLowerCase()
  if (confirmacion !== String(data.user.email ?? '').toLowerCase()) {
    throw new Error('El correo escrito no coincide con el de la cuenta.')
  }
  if (data.user.app_metadata?.admin === true)
    throw new Error('No se puede eliminar una cuenta de administrador.')

  const { data: negocios, error: e1 } = await admin.from('negocios').select('id').eq('owner_id', id)
  if (e1) throw e1
  const ids = (negocios ?? []).map((n: { id: string }) => n.id)
  if (ids.length) {
    const { error: e2 } = await admin.from('citas').delete().in('negocio_id', ids)
    if (e2) throw e2
    const { error: e3 } = await admin.from('clientes').delete().in('negocio_id', ids)
    if (e3) throw e3
    const { error: e4 } = await admin.from('negocios').delete().in('id', ids)
    if (e4) throw e4
  }
  const { error: e5 } = await admin.auth.admin.deleteUser(id) // admin_datos se borra sola (cascade)
  if (e5) throw e5
  return { ok: true }
}
