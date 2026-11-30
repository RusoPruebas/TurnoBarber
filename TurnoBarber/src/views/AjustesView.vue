<script setup>
import { computed, reactive, ref } from 'vue'
import { useNegocioStore } from '@/stores/negocio'
import { useAvisosStore } from '@/stores/avisos'
import { DIAS, validarHorario } from '@/lib/ajustes'
import InstalarApp from '@/components/comunes/InstalarApp.vue'

const negocio = useNegocioStore()
const avisos = useAvisosStore()

// Copia de trabajo: se edita aquí y solo se guarda al pulsar el botón
const form = reactive({
  titular: negocio.titular,
  nombre: negocio.nombre,
  ...structuredClone(negocio.ajustes),
})

const guardando = ref(false)
const intentado = ref(false) // para no enseñar errores antes de intentar guardar
const errores = computed(() => validarHorario(form.horario))
const hayErrores = computed(() => Object.keys(errores.value).length > 0)

async function guardar() {
  intentado.value = true
  if (hayErrores.value) {
    avisos.mostrar('Revisa el horario: hay algún día mal puesto')
    return
  }
  guardando.value = true
  try {
    const { titular, nombre, ...ajustes } = form
    await negocio.guardar({
      titular: titular.trim(),
      nombre: nombre.trim() || 'Mi barbería',
      ajustes,
    })
    avisos.mostrar('Ajustes guardados')
  } catch (e) {
    console.warn(e)
    avisos.mostrar('No se han podido guardar. Revisa la conexión y vuelve a intentarlo.')
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <div class="ajustes">
    <section>
      <h2>La barbería</h2>
      <label class="campo">
        <span>Tu nombre</span>
        <input v-model="form.titular" type="text" autocomplete="name" placeholder="Dani Martín" />
      </label>
      <label class="campo">
        <span>Nombre de la barbería</span>
        <input v-model="form.nombre" type="text" />
      </label>
      <div class="dos">
        <label class="campo">
          <span>Huecos cada</span>
          <select v-model.number="form.paso">
            <option v-for="n in [5, 10, 15, 20, 30]" :key="n" :value="n">{{ n }} minutos</option>
          </select>
        </label>
        <label class="campo">
          <span>Corte normal</span>
          <select v-model.number="form.durDef">
            <option v-for="n in [15, 20, 30, 45, 60]" :key="n" :value="n">{{ n }} min</option>
          </select>
        </label>
      </div>
    </section>

    <section>
      <h2>Horario</h2>
      <p class="mut">Si no cierras a mediodía, deja el descanso vacío.</p>
      <div class="horario">
        <div
          v-for="dia in DIAS"
          :key="dia.k"
          class="dia"
          :class="{ cerrado: !form.horario[dia.k].on }"
        >
          <div class="dia-cab">
            <span class="dia-nombre">
              {{ dia.nombre }}<small v-if="!form.horario[dia.k].on"> cerrado</small>
            </span>
            <label class="interruptor" :aria-label="`Abierto el ${dia.nombre}`">
              <input v-model="form.horario[dia.k].on" type="checkbox" />
              <i></i>
            </label>
          </div>
          <div v-if="form.horario[dia.k].on" class="horas">
            <label>Abre<input v-model="form.horario[dia.k].a" type="time" /></label>
            <label>Cierra<input v-model="form.horario[dia.k].c" type="time" /></label>
            <label>Descanso<input v-model="form.horario[dia.k].da" type="time" /></label>
            <label>hasta<input v-model="form.horario[dia.k].dc" type="time" /></label>
          </div>
          <p v-if="intentado && errores[dia.k]" class="error" role="alert">{{ errores[dia.k] }}</p>
        </div>
      </div>
    </section>

    <section>
      <h2>WhatsApp en el ordenador</h2>
      <p class="mut">
        En el móvil siempre se abre la app de WhatsApp. En el ordenador, elige qué abrir:
      </p>
      <div class="opciones-wa" role="radiogroup" aria-label="WhatsApp en el ordenador">
        <label class="opcion-wa" :class="{ on: form.whatsappOrdenador === 'web' }">
          <input v-model="form.whatsappOrdenador" type="radio" value="web" />
          <span>
            <b>WhatsApp Web</b>
            <small>Se abre en el navegador, siempre en la misma pestaña.</small>
          </span>
        </label>
        <label class="opcion-wa" :class="{ on: form.whatsappOrdenador === 'app' }">
          <input v-model="form.whatsappOrdenador" type="radio" value="app" />
          <span>
            <b>Aplicación de WhatsApp</b>
            <small>Hay que tenerla instalada en el ordenador. Es la más rápida.</small>
          </span>
        </label>
      </div>
    </section>

    <section>
      <h2>Instalar la app</h2>
      <InstalarApp class="instalar-ajustes" />
    </section>

    <section>
      <h2>Mensaje de confirmación</h2>
      <p class="mut">{nombre}, {dia} y {hora} se cambian solos por los datos de la cita.</p>
      <label class="campo">
        <span class="oculto">Mensaje de confirmación</span>
        <textarea v-model="form.plantilla" rows="4"></textarea>
      </label>
    </section>

    <button class="btn guardar" type="button" :disabled="guardando" @click="guardar">
      {{ guardando ? 'Guardando…' : 'Guardar ajustes' }}
    </button>
  </div>
</template>

<style scoped>
.instalar-ajustes {
  margin-top: 10px;
}
.ajustes {
  max-width: 720px;
  margin: 0 auto;
  padding: 6px 16px 40px;
}
h2 {
  font-stretch: var(--st-titulo);
  font-weight: 800;
  font-size: 24px;
  margin: 22px 0 4px;
}
.mut {
  margin: 0;
  color: var(--ink2);
  font-size: 14px;
}
.campo {
  margin-top: 14px;
}
.oculto {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
.dos {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.horario {
  margin-top: 12px;
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 4px;
}
.dia {
  padding: 11px 14px;
  border-bottom: 1px solid var(--line2);
}
.dia:last-child {
  border-bottom: 0;
}
.dia-cab {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.dia-nombre {
  font-stretch: var(--st-rotulo);
  font-weight: 700;
  font-size: 18px;
  text-transform: capitalize;
}
.dia-nombre small {
  font-stretch: 100%;
  font-weight: 500;
  font-size: 14px;
  color: var(--mut);
  text-transform: none;
}
.cerrado .dia-nombre {
  color: var(--mut);
}
.horas {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px 8px;
  margin-top: 10px;
}
.horas label {
  font-size: 11.5px;
  color: var(--mut);
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.horas input {
  padding: 6px 6px;
  font-size: 14px;
}
.error {
  margin: 8px 0 0;
  color: var(--red);
  font-size: 13.5px;
  font-weight: 600;
}
.interruptor {
  position: relative;
  width: 46px;
  height: 26px;
  flex: none;
}
.interruptor input {
  position: absolute;
  opacity: 0;
  inset: 0;
  margin: 0;
  cursor: pointer;
}
.interruptor i {
  position: absolute;
  inset: 0;
  border-radius: 3px;
  background: var(--line);
  transition: 0.15s;
  pointer-events: none;
}
.interruptor i::after {
  content: '';
  position: absolute;
  left: 3px;
  top: 3px;
  width: 20px;
  height: 20px;
  border-radius: 2px;
  background: var(--white);
  transition: 0.15s;
}
.interruptor input:checked + i {
  background: var(--bb);
}
.interruptor input:checked + i::after {
  transform: translateX(20px);
}
.interruptor input:focus-visible + i {
  outline: 2px solid var(--bb);
  outline-offset: 2px;
}
.opciones-wa {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 12px;
}
.opcion-wa {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 4px;
  padding: 12px;
  cursor: pointer;
}
.opcion-wa.on {
  border-color: var(--bb);
  box-shadow: inset 0 0 0 1px var(--bb);
}
.opcion-wa input {
  margin: 3px 0 0;
  accent-color: var(--bb);
}
.opcion-wa b {
  display: block;
  font-size: 15px;
}
.opcion-wa small {
  display: block;
  color: var(--ink2);
  font-size: 13px;
}
.guardar {
  width: 100%;
  margin-top: 22px;
}
@media (min-width: 900px) {
  .horario {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }
  .dia {
    border-right: 1px solid var(--line2);
  }
}
</style>
