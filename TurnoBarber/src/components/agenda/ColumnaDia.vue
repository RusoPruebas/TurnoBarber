<!-- Una columna de la agenda: un día con sus citas, huecos libres y horas cerradas -->
<script setup>
import { computed } from 'vue'
import { useNegocioStore } from '@/stores/negocio'
import { useCitasStore } from '@/stores/citas'
import { useAhora } from '@/composables/useAhora'
import { citasDelDia, fueraDeHorario, huecosDelDia, tramosDelDia } from '@/lib/huecos'
import { hoy, hora } from '@/lib/fechas'
import { duracionCorta } from '@/lib/texto'

const props = defineProps({
  fecha: { type: String, required: true },
  inicio: { type: Number, required: true }, // primer minuto que se dibuja
  fin: { type: Number, required: true }, // último minuto que se dibuja
  k: { type: Number, default: 1.6 }, // píxeles por minuto
  compacta: { type: Boolean, default: false }, // en la vista de semana
  seleccionada: { type: Boolean, default: false },
})
const emit = defineEmits(['cita', 'hora'])

const negocio = useNegocioStore()
const citas = useCitasStore()
const ahora = useAhora()

const y = (minutos) => (minutos - props.inicio) * props.k
const alto = computed(() => y(props.fin))
const esHoy = computed(() => props.fecha === hoy())

const lineas = computed(() => {
  const l = []
  for (let m = props.inicio; m <= props.fin; m += 60) l.push(m)
  return l
})

// Zonas cerradas: lo que no está dentro de ningún tramo de apertura
const cerrados = computed(() => {
  const zonas = []
  let cursor = props.inicio
  for (const [a, c] of tramosDelDia(negocio.ajustes, props.fecha)) {
    if (a > cursor) zonas.push([cursor, a])
    cursor = Math.max(cursor, c)
  }
  if (cursor < props.fin) zonas.push([cursor, props.fin])
  return zonas
})

const huecos = computed(() => huecosDelDia(negocio.ajustes, citas.lista, props.fecha))

const bloques = computed(() =>
  citasDelDia(citas.lista, props.fecha).map((c) => {
    const pasada = props.fecha < hoy() || (esHoy.value && c.inicio + c.duracion <= ahora.value)
    return {
      ...c,
      pasada,
      enCurso: esHoy.value && c.inicio <= ahora.value && ahora.value < c.inicio + c.duracion,
      fuera: !pasada && fueraDeHorario(negocio.ajustes, c),
      mini: c.duracion * props.k < 40,
    }
  }),
)

const lineaAhora = computed(() =>
  esHoy.value && ahora.value >= props.inicio && ahora.value <= props.fin ? y(ahora.value) : null,
)

// Al pulsar un sitio vacío o un hueco: calculamos la hora y avisamos
function alPulsar(evento) {
  const caja = evento.currentTarget.getBoundingClientRect()
  const paso = Number(negocio.ajustes.paso) || 15
  let minutos = Math.floor((props.inicio + (evento.clientY - caja.top) / props.k) / paso) * paso
  const hueco = evento.target.closest('.hueco')
  if (hueco) minutos = Math.max(Number(hueco.dataset.inicio), minutos)
  emit('hora', props.fecha, minutos)
}
</script>

<template>
  <div
    class="columna"
    :class="{ seleccionada, compacta }"
    :style="{ height: alto + 'px' }"
    @click="alPulsar"
  >
    <div v-for="m in lineas" :key="m" class="linea" :style="{ top: y(m) + 'px' }"></div>
    <div
      v-for="[a, c] in cerrados"
      :key="'c' + a"
      class="cerrado"
      :style="{ top: y(a) + 'px', height: (c - a) * k + 'px' }"
    ></div>
    <button
      v-for="[a, c] in huecos"
      :key="'h' + a"
      type="button"
      class="hueco"
      :data-inicio="a"
      :style="{ top: y(a) + 1.5 + 'px', height: (c - a) * k - 3 + 'px' }"
      :aria-label="`Libre de ${hora(a)} a ${hora(c)}`"
    >
      <template v-if="(c - a) * k >= 22">
        <span>{{ compacta ? 'Libre' : `Libre de ${hora(a)} a ${hora(c)}` }}</span>
        <em>{{ duracionCorta(c - a) }}</em>
      </template>
    </button>
    <button
      v-for="b in bloques"
      :key="b.id"
      type="button"
      class="cita"
      :class="{
        mini: b.mini,
        pasada: b.pasada,
        encurso: b.enCurso,
        auto: b.auto && !b.pasada,
        fuera: b.fuera,
      }"
      :style="{ top: y(b.inicio) + 1 + 'px', height: Math.max(b.duracion * k - 2, 20) + 'px' }"
      @click.stop="emit('cita', b.id)"
    >
      <b><span v-if="b.serie_id" class="repite" aria-label="Se repite">↻</span>{{ b.nombre }}</b>
      <small>{{
        b.fuera
          ? 'Fuera de horario, muévela'
          : `${hora(b.inicio)} a ${hora(b.inicio + b.duracion)}${b.servicio ? ', ' + b.servicio : ''}`
      }}</small>
      <em>{{ duracionCorta(b.duracion) }}</em>
    </button>
    <div
      v-if="lineaAhora != null"
      class="ahora"
      :style="{ top: lineaAhora + 'px' }"
      aria-label="Ahora"
    ></div>
  </div>
</template>

<style scoped>
.columna {
  position: relative;
  cursor: pointer;
}
.compacta {
  border-left: 1px solid var(--line2);
}
.seleccionada {
  background: rgba(29, 130, 130, 0.04);
}
.linea {
  position: absolute;
  left: 0;
  right: 0;
  border-top: 1px solid var(--line2);
}
.cerrado {
  position: absolute;
  left: 0;
  right: 0;
  background: repeating-linear-gradient(-45deg, transparent 0 7px, var(--line2) 7px 8px);
}
.hueco,
.cita {
  position: absolute;
  left: 8px;
  right: 0;
  border-radius: 3px;
  text-align: left;
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: start;
  column-gap: 10px;
  overflow: hidden;
}
.compacta .hueco,
.compacta .cita {
  left: 4px;
  right: 4px;
  column-gap: 4px;
}
.hueco {
  z-index: 1;
  background: transparent;
  border: 1.5px dashed var(--bb);
  color: var(--bbD);
  padding: 0 10px;
  align-items: center;
  font-size: 12.5px;
  font-weight: 600;
}
.compacta .hueco {
  border-width: 1px;
  padding: 0 7px;
  font-size: 12px;
}
.hueco:hover {
  background: var(--bbS);
}
.hueco em {
  font-style: normal;
  font-stretch: var(--st-titulo);
  font-size: 17px;
  font-weight: 700;
}
.cita {
  z-index: 2;
  border: 0;
  background: var(--ink);
  color: var(--white);
  padding: 6px 10px;
}
.compacta .cita {
  padding: 5px 7px;
}
.cita b {
  font-stretch: var(--st-rotulo);
  font-size: 17px;
  font-weight: 700;
  line-height: 1.15;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.compacta .cita b {
  font-size: 15px;
}
.cita small {
  grid-column: 1;
  font-size: 12px;
  color: var(--inkT);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cita em {
  grid-row: 1 / 3;
  grid-column: 2;
  font-style: normal;
  font-stretch: var(--st-titulo);
  font-size: 22px;
  font-weight: 700;
  line-height: 1;
}
.compacta .cita em {
  font-size: 17px;
}
.cita.mini {
  align-items: center;
  padding-top: 0;
  padding-bottom: 0;
}
.cita.mini small {
  display: none;
}
.cita.mini em {
  font-size: 17px;
  grid-row: 1;
}
.repite {
  margin-right: 4px;
  opacity: 0.85;
}
.cita.encurso {
  background: var(--bb);
}
.cita.pasada {
  background: var(--past);
}
.cita.auto {
  background: var(--paper);
  color: var(--ink);
  box-shadow: inset 0 0 0 1.5px var(--ink);
  background-image: repeating-linear-gradient(
    -45deg,
    transparent 0 6px,
    rgba(22, 35, 58, 0.05) 6px 8px
  );
}
.cita.auto small {
  color: var(--ink2);
}
.cita.fuera {
  box-shadow: inset 0 0 0 2px var(--red);
}
.cita.fuera small {
  color: var(--redT);
}
.cita.auto.fuera small {
  color: var(--red);
}
.cita:hover {
  filter: brightness(1.12);
}
.ahora {
  position: absolute;
  left: -10px;
  right: 0;
  height: 6px;
  margin-top: -3px;
  z-index: 3;
  pointer-events: none;
  border-radius: 1px;
  box-shadow: 0 0 0 1px var(--paper);
  background: repeating-linear-gradient(
    -45deg,
    var(--red) 0 5px,
    var(--white) 5px 9px,
    var(--ink) 9px 14px,
    var(--white) 14px 18px
  );
}
.compacta .ahora {
  left: 0;
}
</style>
