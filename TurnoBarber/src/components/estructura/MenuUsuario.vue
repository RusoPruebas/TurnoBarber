<!-- El círculo con las iniciales y su menú desplegable -->
<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useNegocioStore } from '@/stores/negocio'
import { useSesionStore } from '@/stores/sesion'
import { iniciales } from '@/lib/texto'

defineProps({
  lateral: { type: Boolean, default: false }, // en el menú lateral del ordenador
})

const negocio = useNegocioStore()
const sesion = useSesionStore()
const router = useRouter()

const abierto = ref(false)
const raiz = ref(null)
// El administrador no tiene barbería: se le enseña como "Administrador" con su correo
const titulo = computed(() =>
  sesion.esAdmin ? 'Administrador' : negocio.titular || 'Pon tu nombre en Ajustes',
)
const subtitulo = computed(() => (sesion.esAdmin ? sesion.usuario?.email : negocio.nombre))
const textoIniciales = computed(() =>
  sesion.esAdmin ? 'A' : iniciales(negocio.titular || negocio.nombre) || '?',
)

function alternar() {
  abierto.value = !abierto.value
}
function ir(nombreRuta) {
  abierto.value = false
  router.push({ name: nombreRuta })
}
async function salir() {
  abierto.value = false
  await sesion.salir()
}

// Cerrar al pulsar fuera o con la tecla Escape
function alPulsarFuera(e) {
  if (raiz.value && !raiz.value.contains(e.target)) abierto.value = false
}
function alTeclear(e) {
  if (e.key === 'Escape') abierto.value = false
}
onMounted(() => {
  document.addEventListener('click', alPulsarFuera)
  document.addEventListener('keydown', alTeclear)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', alPulsarFuera)
  document.removeEventListener('keydown', alTeclear)
})
</script>

<template>
  <div ref="raiz" class="menu-usuario" :class="{ 'en-lateral': lateral }">
    <button
      class="disparador"
      type="button"
      aria-label="Tu cuenta"
      aria-haspopup="menu"
      :aria-expanded="abierto"
      @click="alternar"
    >
      <span class="avatar">{{ textoIniciales }}</span>
      <span v-if="lateral" class="quien">
        <b>{{ sesion.esAdmin ? titulo : negocio.titular || 'Pon tu nombre' }}</b>
        <small>{{ subtitulo }}</small>
      </span>
    </button>
    <div v-if="abierto" class="desplegable" role="menu">
      <div class="cabeza">
        <span class="avatar">{{ textoIniciales }}</span>
        <div>
          <b>{{ titulo }}</b>
          <small>{{ subtitulo }}</small>
        </div>
      </div>
      <button v-if="!sesion.esAdmin" role="menuitem" type="button" @click="ir('ajustes')">
        Ajustes
      </button>
      <button role="menuitem" type="button" class="salir" @click="salir">Cerrar sesión</button>
    </div>
  </div>
</template>

<style scoped>
.menu-usuario {
  position: relative;
}
.disparador {
  border: 0;
  background: none;
  padding: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  text-align: left;
  border-radius: 6px;
}
.en-lateral .disparador {
  width: 100%;
  padding: 10px 8px;
}
.en-lateral .disparador:hover {
  background: var(--tile);
}
.quien {
  min-width: 0;
  line-height: 1.2;
}
.quien b,
.quien small {
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.quien b {
  font-size: 14.5px;
}
.quien small {
  color: var(--mut);
  font-size: 12.5px;
}
.en-lateral .desplegable {
  top: auto;
  bottom: calc(100% + 6px);
  right: auto;
  left: 0;
}
.avatar {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: 0;
  background: var(--bb);
  color: var(--white);
  display: grid;
  place-items: center;
  flex: none;
  padding: 0;
  font-stretch: var(--st-rotulo);
  font-weight: 800;
  font-size: 16px;
}
.desplegable {
  position: absolute;
  right: 0;
  top: calc(100% + 8px);
  z-index: 30;
  width: 240px;
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 6px;
  box-shadow: 0 14px 34px -12px rgba(22, 35, 58, 0.35);
  padding: 6px;
  display: flex;
  flex-direction: column;
}
.cabeza {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 8px 12px;
  border-bottom: 1px solid var(--line2);
  margin-bottom: 4px;
  min-width: 0;
}
.cabeza > div {
  min-width: 0;
}
.cabeza b,
.cabeza small {
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cabeza b {
  font-size: 14.5px;
}
.cabeza small {
  color: var(--mut);
  font-size: 12.5px;
}
[role='menuitem'] {
  border: 0;
  background: none;
  text-align: left;
  padding: 11px 10px;
  border-radius: 4px;
  font-weight: 600;
  font-size: 14.5px;
}
[role='menuitem']:hover,
[role='menuitem']:focus-visible {
  background: var(--tile);
}
.salir {
  color: var(--red);
  border-top: 1px solid var(--line2);
  border-radius: 0 0 4px 4px;
  margin-top: 4px;
}
</style>
