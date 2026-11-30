<!-- Se enseña al entrar con una contraseña provisional: hay que poner una propia para seguir -->
<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useSesionStore } from '@/stores/sesion'
import { traducirError } from '@/lib/errores'
import LogoNavaja from '@/components/estructura/LogoNavaja.vue'

const sesion = useSesionStore()
const router = useRouter()

const nueva = ref('')
const repetida = ref('')
const guardando = ref(false)
const error = ref('')

async function guardar() {
  error.value = ''
  if (nueva.value.length < 8) return (error.value = 'Usa al menos 8 caracteres.')
  if (nueva.value !== repetida.value) return (error.value = 'Las dos contraseñas no coinciden.')
  guardando.value = true
  try {
    await sesion.cambiarClave(nueva.value)
    await router.replace({ name: 'agenda' })
  } catch (e) {
    error.value = traducirError(e)
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <main class="cambiar">
    <form class="caja" novalidate @submit.prevent="guardar">
      <LogoNavaja class="logo" />
      <h1>Pon tu contraseña</h1>
      <p class="sub">Has entrado con una contraseña provisional. Elige una tuya para seguir.</p>

      <label class="campo">
        <span>Contraseña nueva</span>
        <input v-model="nueva" type="password" autocomplete="new-password" />
      </label>
      <label class="campo">
        <span>Repítela</span>
        <input v-model="repetida" type="password" autocomplete="new-password" />
      </label>

      <p v-if="error" class="error" role="alert">{{ error }}</p>

      <button class="btn acc" type="submit" :disabled="guardando">
        {{ guardando ? 'Guardando…' : 'Guardar y entrar' }}
      </button>
      <button class="lnk" type="button" @click="sesion.salir()">Cerrar sesión</button>
    </form>
  </main>
</template>

<style scoped>
.cambiar {
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: 24px 16px;
}
.caja {
  width: 100%;
  max-width: 380px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.logo {
  width: 120px;
  height: 78px;
}
h1 {
  margin: 0;
  font-size: 40px;
  font-weight: 800;
  font-stretch: var(--st-titulo);
  line-height: 1;
}
.sub {
  margin: -8px 0 4px;
  color: var(--ink2);
}
.error {
  margin: 0;
  color: var(--red);
  font-weight: 600;
  font-size: 14px;
}
.lnk {
  align-self: center;
}
</style>
