<!-- Panel que sale desde abajo en el móvil y desde la derecha en el ordenador.
     Uso: <PanelDeslizante :abierto="x" titulo="..." @cerrar="x = false"> contenido </PanelDeslizante> -->
<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'

const props = defineProps({
  abierto: { type: Boolean, default: false },
  titulo: { type: String, default: '' },
})
const emit = defineEmits(['cerrar'])
const panel = ref(null)

function alTeclear(e) {
  if (e.key === 'Escape') emit('cerrar')
}

watch(
  () => props.abierto,
  async (abierto) => {
    document.body.style.overflow = abierto ? 'hidden' : ''
    if (abierto) {
      document.addEventListener('keydown', alTeclear)
      await nextTick()
      panel.value?.focus()
    } else {
      document.removeEventListener('keydown', alTeclear)
    }
  },
)
onBeforeUnmount(() => {
  document.body.style.overflow = ''
  document.removeEventListener('keydown', alTeclear)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="fondo">
      <div v-if="abierto" class="fondo" @click="emit('cerrar')"></div>
    </Transition>
    <Transition name="panel">
      <section
        v-if="abierto"
        ref="panel"
        class="panel"
        role="dialog"
        aria-modal="true"
        :aria-label="titulo"
        tabindex="-1"
      >
        <div class="arriba">
          <button class="lnk" type="button" @click="emit('cerrar')">Cerrar</button>
        </div>
        <h2 v-if="titulo">{{ titulo }}</h2>
        <slot />
      </section>
    </Transition>
  </Teleport>
</template>

<style scoped>
.fondo {
  position: fixed;
  inset: 0;
  z-index: 40;
  background: rgba(22, 35, 58, 0.45);
}
.panel {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 41;
  max-height: 93dvh;
  overflow-y: auto;
  max-width: 640px;
  margin: 0 auto;
  background: var(--paper);
  border-radius: 8px 8px 0 0;
  padding: 0 18px calc(24px + env(safe-area-inset-bottom, 0px));
  border-top: 5px solid transparent;
  border-image: repeating-linear-gradient(
      -45deg,
      var(--red) 0 5px,
      var(--white) 5px 9px,
      var(--ink) 9px 14px,
      var(--white) 14px 18px
    )
    5;
  outline: none;
}
.arriba {
  position: sticky;
  top: 0;
  z-index: 2;
  display: flex;
  justify-content: flex-end;
  background: var(--paper);
  margin: 0 -18px;
  padding: 8px 10px 0;
}
h2 {
  font-stretch: var(--st-titulo);
  font-weight: 800;
  font-size: 28px;
  line-height: 1.05;
  margin: 0 0 6px;
}
.fondo-enter-active,
.fondo-leave-active {
  transition: opacity 0.2s;
}
.fondo-enter-from,
.fondo-leave-to {
  opacity: 0;
}
.panel-enter-active,
.panel-leave-active {
  transition: transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.panel-enter-from,
.panel-leave-to {
  transform: translateY(104%);
}
@media (min-width: 900px) {
  .fondo {
    background: rgba(22, 35, 58, 0.25);
  }
  .panel {
    left: auto;
    top: 0;
    width: 460px;
    max-width: none;
    max-height: none;
    margin: 0;
    border-radius: 0;
    border-top: 0;
    border-left: 5px solid transparent;
    padding: 0 28px 28px;
  }
  .arriba {
    margin: 0 -28px;
    padding: 14px 18px 0;
  }
  .panel-enter-from,
  .panel-leave-to {
    transform: translateX(104%);
  }
}
@media (prefers-reduced-motion: reduce) {
  .fondo-enter-active,
  .fondo-leave-active,
  .panel-enter-active,
  .panel-leave-active {
    transition: none;
  }
}
</style>
