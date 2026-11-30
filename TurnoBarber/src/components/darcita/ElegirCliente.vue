<!-- Paso 1 de dar cita: buscar a quién te ha escrito -->
<script setup>
import { computed, onMounted, ref } from 'vue'
import { useClientesStore } from '@/stores/clientes'
import { useCitasStore } from '@/stores/citas'
import { hoy, hora, diaCorto } from '@/lib/fechas'
import { duracionCorta } from '@/lib/texto'

defineProps({
  fecha: { type: String, default: '' },
  inicio: { type: Number, default: null },
})
const emit = defineEmits(['elegido', 'nuevo'])

const clientes = useClientesStore()
const citas = useCitasStore()
const busqueda = ref('')
const campo = ref(null)
onMounted(() => setTimeout(() => campo.value?.focus(), 250))

// Primero los que vinieron hace menos; luego por nombre
const resultados = computed(() => {
  const ultima = {}
  const hoyTexto = hoy()
  for (const c of citas.lista) {
    if (
      c.cliente_id &&
      c.fecha < hoyTexto &&
      (!ultima[c.cliente_id] || c.fecha > ultima[c.cliente_id])
    ) {
      ultima[c.cliente_id] = c.fecha
    }
  }
  return [...clientes.buscar(busqueda.value)]
    .sort((a, b) => (ultima[b.id] || '').localeCompare(ultima[a.id] || ''))
    .slice(0, 25)
})
</script>

<template>
  <div>
    <p class="mut">
      {{
        fecha && inicio != null
          ? `Para el ${diaCorto(fecha)} a las ${hora(inicio)}.`
          : 'Busca a quien te ha escrito.'
      }}
    </p>
    <label class="oculto" for="dc-buscar">Buscar cliente</label>
    <input
      id="dc-buscar"
      ref="campo"
      v-model="busqueda"
      class="buscar"
      type="search"
      placeholder="Nombre o número del WhatsApp"
      autocomplete="off"
    />
    <div class="lista">
      <button
        v-for="c in resultados"
        :key="c.id"
        type="button"
        class="fila"
        @click="emit('elegido', c)"
      >
        <span class="texto">
          <b>{{ c.nombre }}</b>
          <small>{{ c.telefono || 'Sin teléfono' }}{{ c.servicio ? ', ' + c.servicio : '' }}</small>
        </span>
        <em>{{ duracionCorta(c.duracion) }}</em>
      </button>
      <p v-if="!resultados.length" class="mut vacio">
        {{ clientes.lista.length ? 'No está en tu lista.' : 'Aún no tienes clientes guardados.' }}
      </p>
    </div>
    <button class="btn hueco nuevo" type="button" @click="emit('nuevo', busqueda)">
      Es un cliente nuevo
    </button>
  </div>
</template>

<style scoped>
.mut {
  margin: 0;
  color: var(--ink2);
  font-size: 14px;
}
.oculto {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
.buscar {
  margin-top: 14px;
}
.lista {
  margin-top: 6px;
}
.vacio {
  padding: 14px 0;
}
.fila {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 10px;
  width: 100%;
  border: 0;
  border-bottom: 1px solid var(--line2);
  background: none;
  text-align: left;
  padding: 11px 0;
}
.fila:hover {
  background: var(--tile);
}
.texto {
  min-width: 0;
}
.texto b {
  display: block;
  font-stretch: var(--st-numero);
  font-size: 18px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.texto small {
  display: block;
  color: var(--mut);
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.fila em {
  font-style: normal;
  font-stretch: var(--st-titulo);
  font-size: 22px;
  font-weight: 700;
  color: var(--ink2);
}
.nuevo {
  width: 100%;
  margin-top: 12px;
  background: transparent;
  color: var(--ink);
  box-shadow: inset 0 0 0 1px var(--ink2);
}
</style>
