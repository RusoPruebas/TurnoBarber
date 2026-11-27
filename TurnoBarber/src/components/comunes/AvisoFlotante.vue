<script setup>
import { useAvisosStore } from '@/stores/avisos'
const avisos = useAvisosStore()
</script>

<template>
  <Transition name="aviso">
    <div v-if="avisos.texto" class="aviso" role="status">{{ avisos.texto }}</div>
  </Transition>
</template>

<style scoped>
.aviso {
  position: fixed;
  left: 12px;
  right: 12px;
  bottom: calc(16px + env(safe-area-inset-bottom, 0px));
  max-width: 520px;
  margin: 0 auto;
  z-index: 50;
  background: var(--ink);
  color: var(--white);
  padding: 12px 14px;
  border-radius: 4px;
  border-left: 5px solid var(--bb);
  font-size: 14px;
  font-weight: 600;
}
.aviso-enter-active,
.aviso-leave-active {
  transition: 0.2s;
}
.aviso-enter-from,
.aviso-leave-to {
  opacity: 0;
  transform: translateY(12px);
}
@media (prefers-reduced-motion: reduce) {
  .aviso-enter-active,
  .aviso-leave-active {
    transition: none;
  }
}
</style>
