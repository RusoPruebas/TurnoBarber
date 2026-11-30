<!-- Botón verde de WhatsApp. Decide solo qué enlace usar (móvil, WhatsApp Web o aplicación de escritorio) -->
<script setup>
import { computed } from 'vue'
import { useNegocioStore } from '@/stores/negocio'
import { enlaceWhatsApp } from '@/lib/whatsapp'

const props = defineProps({
  telefono: { type: String, required: true },
  texto: { type: String, default: '' },
})

const negocio = useNegocioStore()
const enlace = computed(() =>
  enlaceWhatsApp(props.telefono, props.texto, negocio.ajustes.whatsappOrdenador),
)
</script>

<template>
  <a class="btn wa" :href="enlace.href" :target="enlace.target" rel="noopener"
    ><slot>Abrir WhatsApp</slot></a
  >
</template>
