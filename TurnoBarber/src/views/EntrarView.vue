<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useSesionStore } from '@/stores/sesion'
import { traducirError } from '@/lib/errores'
import LogoNavaja from '@/components/estructura/LogoNavaja.vue'

const sesion = useSesionStore()
const router = useRouter()

// Estado del formulario: cada "ref" es un dato que, al cambiar, actualiza la pantalla
const email = ref('')
const password = ref('')
const enviando = ref(false)
const error = ref('')
const aviso = ref('')

async function enviar() {
  error.value = ''
  aviso.value = ''
  if (!email.value.trim() || !password.value) {
    error.value = 'Escribe el correo y la contraseña.'
    return
  }
  enviando.value = true
  try {
    await sesion.entrar(email.value.trim(), password.value)
    await router.replace({ name: 'agenda' }) // espera a que cargue el negocio
  } catch (e) {
    error.value = traducirError(e)
  } finally {
    enviando.value = false
  }
}

</script>

<template>
  <main class="entrar">
    <form class="caja" novalidate @submit.prevent="enviar">
      <LogoNavaja class="logo" />
      <h1>TurnoBarber</h1>
      <p class="sub">Entra para ver tu agenda.</p>

      <label class="campo">
        <span>Correo</span>
        <input v-model="email" type="email" autocomplete="email" inputmode="email" />
      </label>
      <label class="campo">
        <span>Contraseña</span>
        <input v-model="password" type="password" autocomplete="current-password" />
      </label>

      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p v-if="aviso" class="aviso" role="status">{{ aviso }}</p>

      <button class="btn acc" type="submit" :disabled="enviando">
        {{ enviando ? 'Entrando…' : 'Entrar' }}
      </button>
    </form>
  </main>
</template>

<style scoped>
.entrar {
  min-height: 100dvh;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: calc(48px + env(safe-area-inset-top, 0px)) 22px 40px;
}
.caja {
  width: 100%;
  max-width: 360px;
  display: flex;
  flex-direction: column;
}
.logo {
  width: 120px;
  height: 78px;
  margin: 0 0 6px -8px;
}
h1 {
  font-stretch: var(--st-titulo);
  font-weight: 800;
  font-size: 40px;
  line-height: 1;
  margin: 0 0 6px;
}
.sub {
  margin: 0;
  color: var(--ink2);
}
.campo {
  margin-top: 16px;
}
.btn {
  margin-top: 18px;
}
.error,
.aviso {
  margin: 14px 0 0;
  font-size: 14px;
  font-weight: 600;
}
.error {
  color: var(--red);
}
.aviso {
  color: var(--bbD);
}
@media (min-width: 900px) {
  .entrar {
    align-items: center;
    padding-top: 0;
  }
}
</style>
