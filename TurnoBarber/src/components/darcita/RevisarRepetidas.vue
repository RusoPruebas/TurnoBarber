<!-- Cuando alguna cita repetida choca: proponemos la hora libre más próxima y decide el peluquero -->
<script setup>
import { computed } from 'vue'
import { conMayuscula, hora } from '@/lib/fechas'
import { tramosDelDia } from '@/lib/huecos'
import { useNegocioStore } from '@/stores/negocio'
import { diaCortoConAno } from '@/lib/repeticion'

const props = defineProps({
  propuestas: { type: Array, required: true }, // [{ fecha, inicio, ok, alternativas, eleccion }]
  moviendo: { type: Boolean, default: false },
  guardando: { type: Boolean, default: false },
})
const emit = defineEmits(['elegir', 'guardar', 'descartar'])
const negocio = useNegocioStore()

const choques = computed(() => props.propuestas.map((p, i) => ({ ...p, i })).filter((p) => !p.ok))
const caben = computed(() => props.propuestas.length - choques.value.length)
const finales = computed(() => props.propuestas.filter((p) => p.ok || p.eleccion >= 0).length)

const motivo = (p) =>
  tramosDelDia(negocio.ajustes, p.fecha).length
    ? `El ${diaCortoConAno(p.fecha)} a las ${hora(p.inicio)} está ocupado`
    : `El ${diaCortoConAno(p.fecha)} está cerrado`
const textoAlternativa = (p, a) =>
  a.fecha === p.fecha
    ? hora(a.inicio)
    : `${conMayuscula(diaCortoConAno(a.fecha))}, ${hora(a.inicio)}`
</script>

<template>
  <div>
    <p class="mut">
      {{ caben ? `${caben} cita${caben > 1 ? 's caben' : ' cabe'} a la misma hora. ` : ''
      }}{{ choques.length === 1 ? 'Una choca' : `${choques.length} chocan` }}
      con otra cita o con el horario. Te propongo la hora libre más próxima; cámbiala si prefieres
      otra.
    </p>
    <div v-for="p in choques" :key="p.i" class="choque">
      <b>{{ motivo(p) }}</b>
      <div class="opciones">
        <button
          v-for="(a, j) in p.alternativas"
          :key="j"
          type="button"
          class="opcion"
          :class="{ on: p.eleccion === j }"
          :aria-pressed="p.eleccion === j"
          @click="emit('elegir', p.i, j)"
        >
          {{ textoAlternativa(p, a) }}<small v-if="j === 0">la más próxima</small>
        </button>
        <button
          type="button"
          class="opcion saltar"
          :class="{ on: p.eleccion === -1 }"
          :aria-pressed="p.eleccion === -1"
          @click="emit('elegir', p.i, -1)"
        >
          {{ moviendo ? 'Anular esta' : 'Saltar esta' }}
        </button>
      </div>
      <p v-if="!p.alternativas.length" class="mut">No hay hueco esa semana.</p>
    </div>
    <div class="botones">
      <button class="btn acc" type="button" :disabled="guardando" @click="emit('guardar')">
        {{
          guardando
            ? 'Guardando…'
            : `Guardar ${finales} cita${finales !== 1 ? 's' : ''} repetida${finales !== 1 ? 's' : ''}`
        }}
      </button>
      <button class="btn hueco" type="button" :disabled="guardando" @click="emit('descartar')">
        {{ moviendo ? 'Dejar las siguientes como estaban' : 'Guardar solo la primera' }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.mut {
  margin: 0;
  color: var(--ink2);
  font-size: 14px;
}
.choque {
  padding: 12px 0;
  border-bottom: 1px solid var(--line2);
}
.choque > b {
  display: block;
  font-weight: 600;
  margin-bottom: 8px;
}
.opciones {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.opcion {
  border: 1px solid var(--line);
  background: var(--paper);
  border-radius: 3px;
  padding: 7px 10px;
  font-stretch: var(--st-numero);
  font-weight: 700;
  font-size: 15px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  line-height: 1.15;
}
.opcion small {
  font-stretch: 100%;
  font-weight: 500;
  font-size: 11px;
  color: var(--bbD);
}
.opcion.on {
  background: var(--bb);
  border-color: var(--bb);
  color: var(--white);
}
.opcion.on small {
  color: var(--bbS);
}
.opcion.saltar {
  color: var(--ink2);
}
.opcion.saltar.on {
  background: var(--ink2);
  border-color: var(--ink2);
  color: var(--white);
}
.botones {
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin-top: 18px;
}
.hueco {
  background: transparent;
  color: var(--ink);
  box-shadow: inset 0 0 0 1px var(--ink2);
}
</style>
