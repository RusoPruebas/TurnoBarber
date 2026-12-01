<!-- Mensaje con la web, el correo y la contraseña provisional, listo para copiar o mandar por WhatsApp -->
<script setup>
import { computed } from 'vue'
import { useNegocioStore } from '@/stores/negocio'
import { useAvisosStore } from '@/stores/avisos'
import { enlaceCompartir, enlaceWhatsApp, tieneTelefono } from '@/lib/whatsapp'

const props = defineProps({
  email: { type: String, required: true },
  clave: { type: String, required: true },
  titular: { type: String, default: '' },
  nueva: { type: Boolean, default: true }, // cuenta nueva o contraseña cambiada
  telefono: { type: String, default: '' }, // si lo tenemos, WhatsApp va directo a su chat
})

const negocio = useNegocioStore()
const avisos = useAvisosStore()

const texto = computed(() => {
  const nombre = props.titular ? ' ' + props.titular.split(' ')[0] : ''
  const inicio = props.nueva
    ? `Hola${nombre}, ya tienes tu agenda de TurnoBarber.`
    : `Hola${nombre}, te he puesto una contraseña nueva para TurnoBarber.`
  return [
    inicio,
    `Entra en ${location.origin}`,
    `Correo: ${props.email}`,
    `Contraseña: ${props.clave}`,
    'Al entrar te pedirá que la cambies.',
  ].join('\n')
})
const enlace = computed(() =>
  tieneTelefono(props.telefono)
    ? enlaceWhatsApp(props.telefono, texto.value, negocio.ajustes.whatsappOrdenador)
    : enlaceCompartir(texto.value, negocio.ajustes.whatsappOrdenador),
)

async function copiar() {
  try {
    await navigator.clipboard.writeText(texto.value)
    avisos.mostrar('Datos copiados')
  } catch {
    avisos.mostrar('Mantén pulsado el texto para copiarlo')
  }
}
</script>

<template>
  <div class="datos">
    <pre class="texto">{{ texto }}</pre>
    <div class="botones">
      <button class="btn" type="button" @click="copiar">Copiar datos</button>
      <a class="btn wa" :href="enlace.href" :target="enlace.target" rel="noopener"
        >Enviar por WhatsApp</a
      >
    </div>
    <p class="nota">
      Esta contraseña no se vuelve a mostrar. Si se pierde, pon otra desde su ficha.
    </p>
  </div>
</template>

<style scoped>
.datos {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.texto {
  margin: 0;
  background: var(--tile);
  border-radius: 4px;
  padding: 14px 16px;
  font: inherit;
  font-size: 15px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}
.botones {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.botones .btn {
  flex: 1 1 160px;
}
.nota {
  margin: 0;
  font-size: 13px;
  color: var(--ink2);
}
</style>
