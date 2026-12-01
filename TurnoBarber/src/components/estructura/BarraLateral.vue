<!-- Menú lateral del ordenador -->
<script setup>
import { useNegocioStore } from '@/stores/negocio'
import { useDarCitaStore } from '@/stores/darCita'
import { useSesionStore } from '@/stores/sesion'
import LogoNavaja from '@/components/estructura/LogoNavaja.vue'
import MenuUsuario from '@/components/estructura/MenuUsuario.vue'
import EstadoSync from '@/components/estructura/EstadoSync.vue'

const negocio = useNegocioStore()
const darCita = useDarCitaStore()
const sesion = useSesionStore()
</script>

<template>
  <aside class="barra-lateral">
    <RouterLink to="/" class="marca">
      <LogoNavaja class="logo" />
      <span class="textos">
        <span class="nombre">{{
          sesion.esAdmin ? 'TurnoBarber' : negocio.nombre || 'TurnoBarber'
        }}</span>
        <EstadoSync v-if="!sesion.esAdmin" />
      </span>
    </RouterLink>
    <button v-if="!sesion.esAdmin" class="dar-cita" type="button" @click="darCita.abrir()">
      <span aria-hidden="true">+</span>Dar cita
    </button>
    <nav aria-label="Secciones">
      <RouterLink v-if="sesion.esAdmin" to="/admin" class="enlace" active-class="activo"
        >Peluqueros</RouterLink
      >
      <template v-else>
        <RouterLink to="/" class="enlace" exact-active-class="activo">Agenda</RouterLink>
        <RouterLink to="/clientes" class="enlace" active-class="activo">Clientes</RouterLink>
      </template>
    </nav>
    <div class="abajo">
      <MenuUsuario lateral />
    </div>
  </aside>
</template>

<style scoped>
.barra-lateral {
  position: fixed;
  left: 0;
  top: 0;
  bottom: 0;
  width: var(--ancho-lateral);
  background: var(--paper);
  border-right: 1px solid var(--line);
  display: flex;
  flex-direction: column;
  padding: 18px 12px 14px;
  z-index: 20;
}
.marca {
  display: flex;
  align-items: center;
  gap: 10px;
  color: inherit;
  text-decoration: none;
  padding: 0 6px 18px;
  min-width: 0;
}
.logo {
  width: 52px;
  height: 34px;
  flex: none;
}
.textos {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.15;
}
.nombre {
  font-stretch: var(--st-rotulo);
  font-weight: 800;
  font-size: 19px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dar-cita {
  border: 0;
  background: var(--bb);
  color: var(--white);
  height: 48px;
  border-radius: 4px;
  margin: 0 2px 16px;
  font-stretch: var(--st-rotulo);
  font-weight: 800;
  font-size: 19px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}
.dar-cita:hover {
  background: var(--bbD);
}
.dar-cita span {
  font-size: 24px;
  font-weight: 600;
  line-height: 1;
  margin-top: -2px;
}
nav {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.enlace {
  position: relative;
  padding: 11px 14px;
  border-radius: 4px;
  color: var(--mut);
  font-weight: 600;
  text-decoration: none;
}
.enlace:hover {
  background: var(--tile);
}
.enlace.activo {
  background: var(--tile);
  color: var(--ink);
}
.enlace.activo::before {
  content: '';
  position: absolute;
  left: 0;
  top: 8px;
  bottom: 8px;
  width: 3px;
  background: var(--ink);
}
.abajo {
  margin-top: auto;
  border-top: 1px solid var(--line2);
  padding-top: 8px;
}
</style>
