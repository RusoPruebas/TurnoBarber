<!-- Ficha de un cliente: sus datos, sus citas y acciones -->
<script setup>
import { computed } from 'vue'
import { useCitasStore } from '@/stores/citas'
import { duracionLarga } from '@/lib/texto'
import { conMayuscula, hoy, hora } from '@/lib/fechas'
import { cadaTexto, diaCortoConAno } from '@/lib/repeticion'
import { tieneTelefono } from '@/lib/whatsapp'
import BotonWhatsApp from '@/components/comunes/BotonWhatsApp.vue'

const props = defineProps({ cliente: { type: Object, required: true } })
const emit = defineEmits(['editar', 'dar-cita'])
const citas = useCitasStore()

const conTelefono = computed(() => tieneTelefono(props.cliente.telefono))
const suyas = computed(() => citas.delCliente(props.cliente.id))
const hoyTexto = hoy()
const visitas = computed(() => suyas.value.filter((c) => c.fecha < hoyTexto).length)
// Si tiene una serie con citas pendientes, mostramos cada cuánto viene
const serie = computed(() => suyas.value.find((c) => c.serie_id && c.fecha >= hoyTexto))
const pendientesSerie = computed(() =>
  serie.value
    ? suyas.value.filter((c) => c.serie_id === serie.value.serie_id && c.fecha >= hoyTexto).length
    : 0,
)
</script>

<template>
  <div class="ficha">
    <p class="mut">
      {{
        visitas ? `Ha venido ${visitas} ${visitas > 1 ? 'veces' : 'vez'}.` : 'Todavía no ha venido.'
      }}
    </p>
    <dl class="datos">
      <div>
        <dt>Teléfono</dt>
        <dd>{{ cliente.telefono || 'Sin teléfono' }}</dd>
      </div>
      <div>
        <dt>Tardas</dt>
        <dd>{{ duracionLarga(cliente.duracion) }}</dd>
      </div>
      <div v-if="serie">
        <dt>Viene</dt>
        <dd>
          {{ cadaTexto(serie.serie_cada, serie.serie_unidad) }}. Tiene {{ pendientesSerie }} citas
          apuntadas.
        </dd>
      </div>
      <div v-if="cliente.servicio">
        <dt>Se hace</dt>
        <dd>{{ cliente.servicio }}</dd>
      </div>
      <div v-if="cliente.notas">
        <dt>Notas</dt>
        <dd class="notas">{{ cliente.notas }}</dd>
      </div>
    </dl>

    <div class="botones">
      <button class="btn acc" type="button" @click="emit('dar-cita')">Darle cita</button>
      <div class="fila">
        <BotonWhatsApp v-if="conTelefono" :telefono="cliente.telefono">Abrir chat</BotonWhatsApp>
        <button class="btn hueco" type="button" @click="emit('editar')">Editar</button>
      </div>
    </div>

    <template v-if="suyas.length">
      <p class="etiqueta">Sus citas</p>
      <div v-for="c in suyas.slice(0, 15)" :key="c.id" class="cita">
        <b>{{ conMayuscula(diaCortoConAno(c.fecha)) }}, {{ hora(c.inicio) }}</b>
        <span>{{
          c.fecha >= hoyTexto
            ? c.auto
              ? 'Puesta por adelantado'
              : 'Pendiente'
            : duracionLarga(c.duracion)
        }}</span>
      </div>
    </template>
  </div>
</template>

<style scoped>
.mut {
  margin: 0;
  color: var(--ink2);
  font-size: 14px;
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
  margin-top: 18px;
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
.etiqueta {
  font-size: 13.5px;
  font-weight: 700;
  margin: 22px 0 4px;
}
.cita {
  display: grid;
  grid-template-columns: 1fr auto;
  padding: 10px 0;
  border-bottom: 1px solid var(--line2);
  font-size: 14.5px;
}
.cita b {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.cita span {
  color: var(--mut);
}
</style>
