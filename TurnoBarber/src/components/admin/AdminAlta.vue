<!-- Dar de alta una barbería: formulario y, al terminar, los datos de acceso para pasárselos -->
<script setup>
import { reactive, ref } from 'vue'
import { useAdminStore } from '@/stores/admin'
import { generarClave } from '@/lib/claves'
import { traducirError } from '@/lib/errores'
import DatosAcceso from '@/components/admin/DatosAcceso.vue'

const emit = defineEmits(['titulo'])
const admin = useAdminStore()

const vacio = () => ({ email: '', titular: '', nombre: '', telefono: '', clave: generarClave() })
const form = reactive(vacio())
const creando = ref(false)
const error = ref('')
const creada = ref(null) // copia de los datos de la cuenta recién creada

async function crear() {
  error.value = ''
  if (!form.email.trim()) return (error.value = 'Escribe el correo con el que entrará.')
  if (form.clave.length < 8)
    return (error.value = 'La contraseña tiene que tener al menos 8 caracteres.')
  creando.value = true
  try {
    await admin.crear({ ...form, email: form.email.trim() })
    creada.value = { ...form, email: form.email.trim().toLowerCase() }
    emit('titulo', 'Cuenta creada')
  } catch (e) {
    error.value = traducirError(e)
  } finally {
    creando.value = false
  }
}

function otra() {
  Object.assign(form, vacio())
  creada.value = null
  emit('titulo', 'Dar de alta una barbería')
}
</script>

<template>
  <div v-if="creada" class="alta">
    <p class="mut">
      Pásale estos datos a {{ creada.titular || creada.email }}. Es lo único que necesita para
      empezar.
    </p>
    <DatosAcceso
      :email="creada.email"
      :clave="creada.clave"
      :titular="creada.titular"
      :telefono="creada.telefono"
    />
    <button class="lnk" type="button" @click="otra">Dar de alta otra</button>
  </div>

  <form v-else class="alta" novalidate @submit.prevent="crear">
    <label class="campo">
      <span>Correo con el que entrará</span>
      <input v-model="form.email" type="email" autocomplete="off" inputmode="email" />
    </label>
    <label class="campo">
      <span>Nombre del titular</span>
      <input v-model="form.titular" type="text" autocomplete="off" />
    </label>
    <label class="campo">
      <span>Nombre de la barbería</span>
      <input v-model="form.nombre" type="text" autocomplete="off" placeholder="Mi barbería" />
    </label>
    <label class="campo">
      <span>Teléfono del peluquero <small class="mut">(opcional)</small></span>
      <input v-model="form.telefono" type="tel" autocomplete="off" inputmode="tel" />
      <small class="mut">Para mandarle los datos de acceso directamente a su WhatsApp.</small>
    </label>
    <div class="campo">
      <label for="clave-alta"><span>Contraseña provisional</span></label>
      <div class="fila">
        <input
          id="clave-alta"
          v-model="form.clave"
          class="clave"
          type="text"
          autocomplete="off"
          spellcheck="false"
        />
        <button class="btn hueco" type="button" @click="form.clave = generarClave()">
          Generar otra
        </button>
      </div>
      <small class="mut">La primera vez que entre, la app le pedirá que ponga la suya.</small>
    </div>

    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <button class="btn acc" type="submit" :disabled="creando">
      {{ creando ? 'Creando…' : 'Crear cuenta' }}
    </button>
  </form>
</template>

<style scoped>
.alta {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding-top: 8px;
}
.campo > label > span {
  font-size: 13.5px;
  font-weight: 700;
}
.mut {
  margin: 0;
  color: var(--ink2);
  font-size: 14px;
}
small.mut {
  font-size: 13px;
}
.fila {
  display: flex;
  gap: 8px;
}
.clave {
  flex: 1;
  min-width: 0;
  font-stretch: var(--st-numero);
  font-weight: 600;
}
.btn.hueco {
  background: var(--paper);
  color: var(--ink);
  border: 1px solid var(--line);
  padding: 0 14px;
  white-space: nowrap;
}
.error {
  margin: 0;
  color: var(--red);
  font-weight: 600;
  font-size: 14px;
}
.lnk {
  align-self: flex-start;
}
</style>
