<!-- Formulario para crear o editar un cliente -->
<script setup>
import { computed, reactive, ref } from 'vue'
import { useClientesStore } from '@/stores/clientes'
import { useNegocioStore } from '@/stores/negocio'
import { useAvisosStore } from '@/stores/avisos'
import SegmentosDuracion from '@/components/comunes/SegmentosDuracion.vue'

const props = defineProps({
  cliente: { type: Object, default: null }, // null = cliente nuevo
  sugerencia: { type: String, default: '' }, // lo que había escrito en el buscador
})
const emit = defineEmits(['guardado', 'borrado'])

const clientes = useClientesStore()
const negocio = useNegocioStore()
const avisos = useAvisosStore()

const esNuevo = !props.cliente
const pareceTelefono = /\d{6,}/.test(props.sugerencia.replace(/\s/g, ''))

const form = reactive({
  id: props.cliente?.id,
  nombre: props.cliente?.nombre ?? (pareceTelefono ? '' : props.sugerencia),
  telefono: props.cliente?.telefono ?? (pareceTelefono ? props.sugerencia : ''),
  duracion: props.cliente?.duracion ?? negocio.ajustes.durDef,
  servicio: props.cliente?.servicio ?? '',
  notas: props.cliente?.notas ?? '',
})

const duplicado = computed(() => clientes.conMismoTelefono(form.telefono, form.id))

const guardando = ref(false)
const error = ref('')
const confirmandoBorrar = ref(false)

async function guardar() {
  error.value = ''
  if (!form.nombre.trim()) {
    error.value = 'Falta el nombre.'
    return
  }
  guardando.value = true
  try {
    const guardado = await clientes.guardar(form)
    avisos.mostrar(esNuevo ? 'Cliente añadido' : 'Cliente guardado')
    emit('guardado', guardado)
  } catch (e) {
    console.warn(e)
    error.value = 'No se ha podido guardar. Revisa la conexión y vuelve a intentarlo.'
  } finally {
    guardando.value = false
  }
}

async function borrar() {
  guardando.value = true
  try {
    await clientes.borrar(form.id)
    avisos.mostrar('Cliente borrado')
    emit('borrado')
  } catch (e) {
    console.warn(e)
    error.value = 'No se ha podido borrar. Vuelve a intentarlo.'
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <form class="formulario" novalidate @submit.prevent="guardar">
    <label class="campo">
      <span>Nombre</span>
      <input v-model="form.nombre" type="text" autocomplete="off" placeholder="Juan Pérez" />
    </label>
    <label class="campo">
      <span>Teléfono del WhatsApp</span>
      <input v-model="form.telefono" type="tel" placeholder="612 345 678" />
    </label>
    <p v-if="duplicado" class="nota">Ya tienes a {{ duplicado.nombre }} con este teléfono.</p>

    <div class="campo">
      <span>Lo que tardas con él</span>
      <SegmentosDuracion v-model="form.duracion" etiqueta="Lo que tardas con él" />
    </div>

    <label class="campo">
      <span>Qué se hace normalmente</span>
      <input v-model="form.servicio" type="text" placeholder="Degradado y barba" />
    </label>
    <label class="campo">
      <span>Notas</span>
      <textarea
        v-model="form.notas"
        rows="3"
        placeholder="Del 2 por los lados, no le gusta corto arriba…"
      ></textarea>
      <small class="ayuda">No apuntes datos de salud, como alergias o enfermedades.</small>
    </label>

    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <div class="botones">
      <button class="btn" type="submit" :disabled="guardando">
        {{ guardando ? 'Guardando…' : 'Guardar cliente' }}
      </button>
      <template v-if="!esNuevo">
        <button
          v-if="!confirmandoBorrar"
          class="btn peligro"
          type="button"
          @click="confirmandoBorrar = true"
        >
          Borrar cliente
        </button>
        <div v-else class="confirmar">
          <b>¿Borrar a {{ form.nombre }}?</b>
          <p>Sus citas se quedarán en la agenda.</p>
          <div class="fila">
            <button class="btn hueco" type="button" @click="confirmandoBorrar = false">
              No, dejarlo
            </button>
            <button class="btn rojo" type="button" :disabled="guardando" @click="borrar">
              Borrar
            </button>
          </div>
        </div>
      </template>
    </div>
  </form>
</template>

<style scoped>
.campo {
  margin-top: 14px;
}
.ayuda {
  color: var(--mut);
  font-size: 12.5px;
}
.nota {
  margin: 8px 0 0;
  border-left: 3px solid var(--warn);
  background: var(--warnS);
  padding: 8px 12px;
  font-size: 13.5px;
}
.error {
  margin: 12px 0 0;
  color: var(--red);
  font-weight: 600;
  font-size: 14px;
}
.botones {
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin-top: 20px;
}
.peligro {
  background: transparent;
  color: var(--red);
  box-shadow: inset 0 0 0 1px var(--redL);
}
.confirmar {
  border-left: 3px solid var(--red);
  background: var(--redS);
  padding: 12px;
}
.confirmar p {
  margin: 4px 0 10px;
  color: var(--ink2);
  font-size: 14px;
}
.fila {
  display: flex;
  gap: 8px;
}
.fila > * {
  flex: 1;
}
.hueco {
  background: transparent;
  color: var(--ink);
  box-shadow: inset 0 0 0 1px var(--ink2);
}
.rojo {
  background: var(--red);
}
</style>
