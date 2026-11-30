<!-- Barra de abajo en el móvil -->
<script setup>
import { useDarCitaStore } from '@/stores/darCita'
const darCita = useDarCitaStore()
</script>

<template>
  <nav class="barra" aria-label="Secciones">
    <RouterLink to="/" class="enlace" exact-active-class="activo">Agenda</RouterLink>
    <RouterLink to="/clientes" class="enlace" active-class="activo">Clientes</RouterLink>
    <button class="dar-cita" type="button" @click="darCita.abrir()">
      <span aria-hidden="true">+</span>Dar cita
    </button>
  </nav>
</template>

<style scoped>
.barra {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 20;
  height: calc(var(--alto-barra) + env(safe-area-inset-bottom, 0px));
  padding-bottom: env(safe-area-inset-bottom, 0px);
  background: var(--paper);
  border-top: 1px solid var(--line);
  display: grid;
  grid-template-columns: 1fr 1fr 1.3fr;
}
.enlace {
  position: relative;
  display: grid;
  place-items: center;
  font-weight: 600;
  font-size: 14px;
  color: var(--mut);
  text-decoration: none;
}
.enlace.activo {
  color: var(--ink);
}
.enlace.activo::before {
  content: '';
  position: absolute;
  left: 22%;
  right: 22%;
  top: -1px;
  height: 3px;
  background: var(--ink);
}
.dar-cita {
  border: 0;
  background: var(--bb);
  color: var(--white);
  font-stretch: var(--st-rotulo);
  font-weight: 800;
  font-size: 19px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}
.dar-cita:active {
  background: var(--bbD);
}
.dar-cita span {
  font-size: 24px;
  font-weight: 600;
  line-height: 1;
  margin-top: -2px;
}
</style>
