<!-- Pantalla final tras guardar, mover o anular: el mensaje listo para mandar por WhatsApp -->
<script setup>
import { computed, ref, watch } from 'vue'
import { useAvisosStore } from '@/stores/avisos'
import { conMayuscula, diaLargo, hora } from '@/lib/fechas'
import { tieneTelefono } from '@/lib/whatsapp'
import BotonWhatsApp from '@/components/comunes/BotonWhatsApp.vue'

const props = defineProps({
  cita: { type: Object, required: true },
  mensaje: { type: String, required: true },
  anulada: { type: Boolean, default: false },
  extra: { type: String, default: '' }, // línea adicional, por ejemplo "Y 3 citas repetidas más"
})
const emit = defineEmits(['listo'])
const avisos = useAvisosStore()

const texto = ref(props.mensaje)
watch(
  () => props.mensaje,
  (m) => (texto.value = m),
)
const conTelefono = computed(() => tieneTelefono(props.cita.telefono))
const primerNombre = computed(() => String(props.cita.nombre || '').split(' ')[0])

async function copiar() {
  try {
    await navigator.clipboard.writeText(texto.value)
    avisos.mostrar('Mensaje copiado')
  } catch {
    avisos.mostrar('Mantén pulsado el texto para copiarlo')
  }
}
</script>

<template>
  <div class="enviar">
    <div class="grande" :class="{ tachada: anulada }">{{ hora(cita.inicio) }}</div>
    <p class="mut">{{ conMayuscula(diaLargo(cita.fecha)) }}, {{ cita.nombre }}.</p>
    <p v-if="extra" class="mut">{{ extra }}</p>

    <label class="campo">
      <span>Mensaje para {{ primerNombre }}</span>
      <textarea v-model="texto" rows="5"></textarea>
    </label>

    <div class="botones">
      <BotonWhatsApp v-if="conTelefono" :telefono="cita.telefono" :texto="texto"
        >Enviar por WhatsApp</BotonWhatsApp
      >
      <p v-else class="nota">No tiene teléfono guardado. Copia el mensaje y pégalo en su chat.</p>
      <div class="fila">
        <button class="btn hueco" type="button" @click="copiar">Copiar mensaje</button>
        <button class="btn hueco" type="button" @click="emit('listo')">Listo</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.grande {
  font-stretch: var(--st-titulo);
  font-weight: 800;
  font-size: 44px;
  line-height: 1;
  margin: 4px 0 2px;
  font-variant-numeric: tabular-nums;
}
.tachada {
  text-decoration: line-through;
  color: var(--mut);
}
.mut {
  margin: 2px 0 0;
  color: var(--ink2);
  font-size: 14px;
}
.campo {
  margin-top: 18px;
}
.botones {
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin-top: 12px;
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
.nota {
  margin: 0;
  border-left: 3px solid var(--warn);
  background: var(--warnS);
  padding: 9px 12px;
  font-size: 13.5px;
}
</style>
