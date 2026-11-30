// Almacén de la sesión: quién ha entrado y las acciones de entrar y salir.
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { supabase } from '@/lib/supabase'

// Promesa que se cumple cuando ya sabemos si hay sesión o no (al arrancar la app)
let avisarListo
const sesionLista = new Promise((resolve) => (avisarListo = resolve))

export const useSesionStore = defineStore('sesion', () => {
  const usuario = ref(null)

  // Solo sirven para enseñar u ocultar cosas. La seguridad de verdad está en el servidor.
  const esAdmin = computed(() => usuario.value?.app_metadata?.admin === true)
  // Cuenta nueva o con contraseña provisional: hay que poner una propia antes de seguir
  const debeCambiarClave = computed(() => usuario.value?.user_metadata?.cambiar_clave === true)

  async function iniciar() {
    const { data } = await supabase.auth.getSession()
    usuario.value = data.session?.user ?? null
    // Cada vez que se entra, se sale o se renueva la sesión, actualizamos "usuario"
    supabase.auth.onAuthStateChange((_evento, session) => {
      usuario.value = session?.user ?? null
    })
    avisarListo()
  }

  const esperarLista = () => sesionLista

  async function entrar(email, password) {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
  }

  async function salir() {
    await supabase.auth.signOut()
  }

  async function cambiarClave(nueva) {
    const { error } = await supabase.auth.updateUser({
      password: nueva,
      data: { cambiar_clave: false },
    })
    if (error) throw error
  }

  return { usuario, esAdmin, debeCambiarClave, iniciar, esperarLista, entrar, salir, cambiarClave }
})
