<script setup>
import { useNegocioStore } from '@/stores/negocio'
import { useSesionStore } from '@/stores/sesion'
import LogoNavaja from '@/components/estructura/LogoNavaja.vue'
import MenuUsuario from '@/components/estructura/MenuUsuario.vue'
import EstadoSync from '@/components/estructura/EstadoSync.vue'

const negocio = useNegocioStore()
const sesion = useSesionStore()
</script>

<template>
  <header class="cabecera">
    <RouterLink to="/" class="marca">
      <LogoNavaja class="logo" />
      <span class="textos">
        <span class="nombre">{{
          sesion.esAdmin ? 'TurnoBarber' : negocio.nombre || 'TurnoBarber'
        }}</span>
        <EstadoSync v-if="!sesion.esAdmin" />
      </span>
    </RouterLink>
    <MenuUsuario />
  </header>
</template>

<style scoped>
.cabecera {
  position: sticky;
  top: 0;
  z-index: 10;
  height: calc(var(--alto-cabecera) + env(safe-area-inset-top, 0px));
  padding: env(safe-area-inset-top, 0px) 16px 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  background: var(--tile);
  border-bottom: 1px solid var(--line);
}
.marca {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  color: inherit;
  text-decoration: none;
}
.logo {
  width: 58px;
  height: 38px;
  flex: none;
  margin-left: -4px;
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
  font-size: 20px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
