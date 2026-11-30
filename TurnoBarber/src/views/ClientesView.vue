<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useClientesStore } from '@/stores/clientes'
import { useDarCitaStore } from '@/stores/darCita'
import { normalizar, duracionCorta } from '@/lib/texto'
import PanelDeslizante from '@/components/comunes/PanelDeslizante.vue'
import ClienteFicha from '@/components/clientes/ClienteFicha.vue'
import ClienteFormulario from '@/components/clientes/ClienteFormulario.vue'

const clientes = useClientesStore()
const darCita = useDarCitaStore()
const route = useRoute()
const router = useRouter()
const busqueda = ref('')

// Qué hay abierto en el panel: nada, la ficha de un cliente o el formulario
const panel = ref(null) // null | { tipo: 'ficha' | 'formulario', id?: string }
const clienteAbierto = computed(() => (panel.value?.id ? clientes.porId[panel.value.id] : null))
const tituloPanel = computed(() => {
  if (!panel.value) return ''
  if (panel.value.tipo === 'ficha') return clienteAbierto.value?.nombre ?? ''
  return panel.value.id ? 'Editar cliente' : 'Cliente nuevo'
})

const resultados = computed(() => clientes.buscar(busqueda.value))

// Agrupamos por la primera letra: { A: [...], B: [...] }
const grupos = computed(() => {
  const g = {}
  for (const c of resultados.value) {
    const letra = (normalizar(c.nombre).match(/[a-zñ]/)?.[0] ?? '#').toUpperCase()
    ;(g[letra] ||= []).push(c)
  }
  return g
})

function abrirFicha(id) {
  panel.value = { tipo: 'ficha', id }
}
function abrirNuevo() {
  panel.value = { tipo: 'formulario' }
}
function abrirEditar() {
  panel.value = { tipo: 'formulario', id: panel.value.id }
}
function cerrar() {
  panel.value = null
}
function darleCita() {
  const id = panel.value.id
  panel.value = null
  darCita.abrir({ clienteId: id })
}

// Si llegamos con ?cliente=id (por ejemplo, desde una cita), abrimos su ficha
watch(
  () => route.query.cliente,
  (id) => {
    if (id && clientes.porId[id]) {
      abrirFicha(id)
      router.replace({ query: {} })
    }
  },
  { immediate: true },
)
function alGuardar(cliente) {
  panel.value = { tipo: 'ficha', id: cliente.id }
}
</script>

<template>
  <div class="clientes">
    <div class="buscador">
      <label class="oculto" for="buscar">Buscar cliente</label>
      <input
        id="buscar"
        v-model="busqueda"
        type="search"
        placeholder="Buscar por nombre o teléfono"
        autocomplete="off"
      />
      <button class="btn" type="button" @click="abrirNuevo">Añadir</button>
    </div>

    <div v-if="!clientes.lista.length" class="vacio">
      <b>Todavía no hay clientes</b>
      <p>
        Añade a cada cliente con su teléfono y el tiempo que tardas con él. Cuando te escriba, lo
        encuentras al momento.
      </p>
      <button class="btn" type="button" @click="abrirNuevo">Añadir el primero</button>
    </div>

    <div v-else-if="!resultados.length" class="vacio">
      <p>Nadie coincide con «{{ busqueda }}». Si es nuevo, añádelo.</p>
      <button class="btn" type="button" @click="abrirNuevo">Añadir cliente</button>
    </div>

    <div v-else class="lista">
      <p class="cuenta">
        {{ resultados.length }} cliente{{ resultados.length === 1 ? '' : 's' }}. A la derecha, lo
        que tardas con cada uno.
      </p>
      <div v-for="(lista, letra) in grupos" :key="letra" class="grupo">
        <b class="letra">{{ letra }}</b>
        <div>
          <button
            v-for="c in lista"
            :key="c.id"
            class="fila"
            type="button"
            @click="abrirFicha(c.id)"
          >
            <span class="texto">
              <b>{{ c.nombre }}</b>
              <small
                >{{ c.telefono || 'Sin teléfono' }}{{ c.servicio ? ', ' + c.servicio : '' }}</small
              >
            </span>
            <em>{{ duracionCorta(c.duracion) }}</em>
          </button>
        </div>
      </div>
    </div>

    <PanelDeslizante :abierto="!!panel" :titulo="tituloPanel" @cerrar="cerrar">
      <ClienteFicha
        v-if="panel?.tipo === 'ficha' && clienteAbierto"
        :cliente="clienteAbierto"
        @editar="abrirEditar"
        @dar-cita="darleCita"
      />
      <ClienteFormulario
        v-else-if="panel?.tipo === 'formulario'"
        :key="panel.id || 'nuevo'"
        :cliente="clienteAbierto"
        :sugerencia="panel.id ? '' : busqueda"
        @guardado="alGuardar"
        @borrado="cerrar"
      />
    </PanelDeslizante>
  </div>
</template>

<style scoped>
.clientes {
  max-width: 820px;
  margin: 0 auto;
}
.buscador {
  position: sticky;
  top: var(--alto-cabecera, 0px);
  z-index: 3;
  display: flex;
  gap: 8px;
  padding: 10px 16px 12px;
  background: var(--tile);
}
.buscador .btn {
  padding: 0 16px;
}
.oculto {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
.vacio {
  padding: 30px 20px;
  max-width: 36ch;
}
.vacio b {
  display: block;
  font-stretch: var(--st-rotulo);
  font-weight: 800;
  font-size: 24px;
  margin-bottom: 6px;
}
.vacio p {
  margin: 0 0 16px;
  color: var(--ink2);
}
.lista {
  background: var(--paper);
  border-top: 1px solid var(--line);
  min-height: 50vh;
}
.cuenta {
  margin: 0;
  padding: 10px 16px 8px;
  font-size: 13px;
  color: var(--mut);
}
.grupo {
  display: grid;
  grid-template-columns: 52px 1fr;
  border-bottom: 1px solid var(--line2);
}
.letra {
  font-stretch: var(--st-titulo);
  font-weight: 800;
  font-size: 30px;
  color: var(--bb);
  padding: 6px 0 0 16px;
  line-height: 1.1;
}
.fila {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 10px;
  width: 100%;
  border: 0;
  background: none;
  text-align: left;
  padding: 11px 16px 11px 0;
  border-bottom: 1px solid var(--line2);
}
.grupo .fila:last-child {
  border-bottom: 0;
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
@media (min-width: 900px) {
  .buscador {
    padding: 26px 28px 14px;
  }
  .lista {
    margin: 0 28px;
    border: 1px solid var(--line);
    border-radius: 4px;
  }
  .fila:hover {
    background: var(--tile);
  }
}
</style>
