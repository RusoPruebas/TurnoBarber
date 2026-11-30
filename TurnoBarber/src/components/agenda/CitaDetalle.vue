<!-- Detalle de una cita: datos, recordatorio, mover, anular -->
<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useCitasStore } from '@/stores/citas'
import { useClientesStore } from '@/stores/clientes'
import { useNegocioStore } from '@/stores/negocio'
import { useAvisosStore } from '@/stores/avisos'
import { useDarCitaStore } from '@/stores/darCita'
import { conMayuscula, diaLargo, hora, hoy, minutosAhora } from '@/lib/fechas'
import { fueraDeHorario } from '@/lib/huecos'
import { cadaTexto, diaCortoConAno } from '@/lib/repeticion'
import { tieneTelefono } from '@/lib/whatsapp'
import BotonWhatsApp from '@/components/comunes/BotonWhatsApp.vue'
import {
  MENSAJE_ANULACION,
  MENSAJE_ANULACION_SERIE,
  MENSAJE_RECORDATORIO,
  rellenar,
} from '@/lib/mensajes'
import EnviarMensaje from '@/components/comunes/EnviarMensaje.vue'

const props = defineProps({ citaId: { type: String, required: true } })
const emit = defineEmits(['cerrar'])

const citas = useCitasStore()
const clientes = useClientesStore()
const negocio = useNegocioStore()
const avisos = useAvisosStore()
const darCita = useDarCitaStore()
const router = useRouter()

const cita = computed(() => citas.porId[props.citaId])
const cliente = computed(() =>
  cita.value?.cliente_id ? clientes.porId[cita.value.cliente_id] : null,
)
const siguientes = computed(() => citas.siguientesDeSerie(cita.value))
const futura = computed(() => {
  const c = cita.value
  return c && (c.fecha > hoy() || (c.fecha === hoy() && c.inicio > minutosAhora()))
})
const fuera = computed(() => futura.value && fueraDeHorario(negocio.ajustes, cita.value))
const recordatorio = computed(() => (cita.value ? rellenar(MENSAJE_RECORDATORIO, cita.value) : ''))

const confirmando = ref(false)
const trabajando = ref(false)
const anulada = ref(null) // { cita, mensaje } tras anular

async function confirmar() {
  trabajando.value = true
  try {
    await citas.guardar({ ...cita.value, auto: false })
    avisos.mostrar('Cita confirmada')
  } catch {
    avisos.mostrar('No se ha podido guardar. Vuelve a intentarlo.')
  } finally {
    trabajando.value = false
  }
}

function mover() {
  darCita.abrir({ moverId: props.citaId })
  emit('cerrar')
}

function verFicha() {
  router.push({ name: 'clientes', query: { cliente: cita.value.cliente_id } })
}

async function anular(todas) {
  trabajando.value = true
  const copia = { ...cita.value }
  const ids = [copia.id, ...(todas ? siguientes.value.map((c) => c.id) : [])]
  try {
    await citas.borrar(ids)
    if (copia.fecha > hoy() || (copia.fecha === hoy() && copia.inicio > minutosAhora())) {
      anulada.value = {
        cita: copia,
        mensaje: rellenar(todas ? MENSAJE_ANULACION_SERIE : MENSAJE_ANULACION, copia),
      }
    } else {
      avisos.mostrar('Cita anulada')
      emit('cerrar')
    }
  } catch {
    avisos.mostrar('No se ha podido anular. Vuelve a intentarlo.')
  } finally {
    trabajando.value = false
  }
}
</script>

<template>
  <EnviarMensaje
    v-if="anulada"
    :cita="anulada.cita"
    :mensaje="anulada.mensaje"
    anulada
    @listo="emit('cerrar')"
  />

  <div v-else-if="cita" class="detalle">
    <div class="grande">{{ hora(cita.inicio) }}</div>
    <p class="mut">
      {{ conMayuscula(diaLargo(cita.fecha)) }}, hasta las {{ hora(cita.inicio + cita.duracion) }}.
    </p>

    <p v-if="fuera" class="nota roja">Esta cita queda fuera de tu horario. Muévela a otra hora.</p>
    <p v-if="cita.auto" class="nota">
      La puso la app por adelantado porque se repite. Cuando {{ cita.nombre?.split(' ')[0] }} te la
      confirme, márcala como confirmada.
    </p>

    <dl class="datos">
      <div v-if="cita.serie_id">
        <dt>Se repite</dt>
        <dd>
          {{ conMayuscula(cadaTexto(cita.serie_cada, cita.serie_unidad)) }}.
          {{
            siguientes.length
              ? `Le quedan ${siguientes.length} más, la siguiente el ${diaCortoConAno(siguientes[0].fecha)}.`
              : 'Es la última.'
          }}
        </dd>
      </div>
      <div v-if="cita.servicio">
        <dt>Se hace</dt>
        <dd>{{ cita.servicio }}</dd>
      </div>
      <div v-if="cita.telefono">
        <dt>Teléfono</dt>
        <dd>{{ cita.telefono }}</dd>
      </div>
      <div v-if="cliente?.notas">
        <dt>Notas</dt>
        <dd class="notas">{{ cliente.notas }}</dd>
      </div>
    </dl>

    <div class="botones">
      <button
        v-if="cita.auto && futura"
        class="btn"
        type="button"
        :disabled="trabajando"
        @click="confirmar"
      >
        Marcar como confirmada
      </button>
      <BotonWhatsApp
        v-if="futura && tieneTelefono(cita.telefono)"
        :telefono="cita.telefono"
        :texto="recordatorio"
      >
        Mandar recordatorio
      </BotonWhatsApp>
      <div class="fila">
        <button class="btn hueco" type="button" @click="mover">Mover</button>
        <button v-if="cliente" class="btn hueco" type="button" @click="verFicha">Ficha</button>
      </div>

      <button v-if="!confirmando" class="btn peligro" type="button" @click="confirmando = true">
        Anular cita
      </button>
      <div v-else class="confirmar">
        <template v-if="siguientes.length">
          <b>¿Qué anulas?</b>
          <p>
            Esta cita se repite {{ cadaTexto(cita.serie_cada, cita.serie_unidad) }} y le quedan
            {{ siguientes.length }} más.
          </p>
          <div class="columna">
            <button class="btn rojo" type="button" :disabled="trabajando" @click="anular(false)">
              Solo esta
            </button>
            <button class="btn rojo" type="button" :disabled="trabajando" @click="anular(true)">
              Esta y las {{ siguientes.length }} siguientes
            </button>
            <button class="btn hueco" type="button" @click="confirmando = false">
              No anular nada
            </button>
          </div>
        </template>
        <template v-else>
          <b>¿Anular la cita de las {{ hora(cita.inicio) }}?</b>
          <div class="fila">
            <button class="btn hueco" type="button" @click="confirmando = false">
              No, dejarla
            </button>
            <button class="btn rojo" type="button" :disabled="trabajando" @click="anular(false)">
              Anular
            </button>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.grande {
  font-stretch: var(--st-titulo);
  font-weight: 800;
  font-size: 44px;
  line-height: 1;
  margin: 4px 0 2px;
  font-variant-numeric: tabular-nums;
}
.mut {
  margin: 0;
  color: var(--ink2);
  font-size: 14px;
}
.nota {
  margin: 10px 0 0;
  border-left: 3px solid var(--warn);
  background: var(--warnS);
  padding: 9px 12px;
  font-size: 13.5px;
}
.nota.roja {
  border-color: var(--red);
  background: var(--redS);
}
.datos {
  margin: 14px 0 0;
  border-top: 1px solid var(--line);
}
.datos div {
  display: grid;
  grid-template-columns: 96px 1fr;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid var(--line2);
  font-size: 14.5px;
}
dt {
  color: var(--mut);
}
dd {
  margin: 0;
  font-weight: 600;
}
.notas {
  white-space: pre-line;
}
.botones {
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin-top: 16px;
}
.fila {
  display: flex;
  gap: 8px;
}
.fila > * {
  flex: 1;
}
.columna {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 10px;
}
.hueco {
  background: transparent;
  color: var(--ink);
  box-shadow: inset 0 0 0 1px var(--ink2);
}
.peligro {
  background: transparent;
  color: var(--red);
  box-shadow: inset 0 0 0 1px var(--redL);
}
.rojo {
  background: var(--red);
}
.confirmar {
  border-left: 3px solid var(--red);
  background: var(--redS);
  padding: 12px;
}
.confirmar p {
  margin: 4px 0 0;
  color: var(--ink2);
  font-size: 14px;
}
.confirmar .fila {
  margin-top: 10px;
}
</style>
