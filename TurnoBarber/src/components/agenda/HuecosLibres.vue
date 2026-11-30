<!-- Huecos libres de los próximos días, con el texto listo para pegar en el chat del cliente -->
<script setup>
import { computed, ref, watch } from 'vue'
import { useNegocioStore } from '@/stores/negocio'
import { useCitasStore } from '@/stores/citas'
import { useAvisosStore } from '@/stores/avisos'
import { hora, hoy } from '@/lib/fechas'
import { huecosParaContestar, nombreDelDia, textoHuecos } from '@/lib/huecos'
import { enlaceCompartir } from '@/lib/whatsapp'
import SegmentosDuracion from '@/components/comunes/SegmentosDuracion.vue'

const emit = defineEmits(['hora']) // (fecha, minutos): dar cita a esa hora
const negocio = useNegocioStore()
const citas = useCitasStore()
const avisos = useAvisosStore()

const duracion = ref(Number(negocio.ajustes.durDef) || 30)

const dias = computed(() =>
  huecosParaContestar(negocio.ajustes, citas.lista, hoy(), duracion.value),
)

// El texto se puede retocar a mano; si cambian los huecos o la duración, se vuelve a generar
const texto = ref('')
watch(
  dias,
  (d) => {
    texto.value = textoHuecos(d)
  },
  { immediate: true },
)

const enlace = computed(() => enlaceCompartir(texto.value, negocio.ajustes.whatsappOrdenador))

async function copiar() {
  try {
    await navigator.clipboard.writeText(texto.value)
    avisos.mostrar('Texto copiado')
  } catch {
    avisos.mostrar('Mantén pulsado el texto para copiarlo')
  }
}
</script>

<template>
  <div class="huecos">
    <p class="mut">Para contestar cuando te pregunten si tienes hueco.</p>

    <div class="bloque">
      <span class="etiqueta">Para un servicio de</span>
      <SegmentosDuracion v-model="duracion" etiqueta="Duración del servicio" />
    </div>

    <template v-if="dias.length">
      <label class="campo">
        <span>Texto para pegar en el chat</span>
        <textarea v-model="texto" rows="7"></textarea>
      </label>
      <div class="botones">
        <button class="btn" type="button" @click="copiar">Copiar texto</button>
        <a class="btn wa" :href="enlace.href" :target="enlace.target" rel="noopener"
          >Enviar por WhatsApp</a
        >
      </div>
    </template>
    <p v-if="dias.length" class="mut separador">
      Horas libres. Las marcadas son las del texto; toca cualquiera para dar la cita.
    </p>
    <div v-for="d in dias" :key="d.fecha" class="dia">
      <span class="etiqueta">{{ nombreDelDia(d.fecha) }}</span>
      <div class="horas">
        <button
          v-for="m in d.separadas.slice(0, 10)"
          :key="m"
          type="button"
          class="hora"
          :class="{ propuesta: d.propuestas.includes(m) }"
          @click="emit('hora', d.fecha, m)"
        >
          {{ hora(m) }}
        </button>
        <span v-if="d.separadas.length > 10" class="mas">y más</span>
      </div>
    </div>
    <p v-if="!dias.length" class="mut">No hay huecos en las próximas tres semanas.</p>
  </div>
</template>

<style scoped>
.huecos {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-top: 4px;
}
.mut {
  margin: 0;
  color: var(--ink2);
  font-size: 14px;
}
.bloque,
.dia {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.etiqueta {
  font-size: 13.5px;
  font-weight: 700;
}
.horas {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.hora {
  min-width: 64px;
  height: 40px;
  border: 1px solid var(--line);
  border-radius: 4px;
  background: var(--paper);
  font-stretch: var(--st-numero);
  font-weight: 700;
  font-size: 16px;
}
.hora:hover {
  border-color: var(--ink);
}
.hora.propuesta {
  border-color: var(--bb);
  background: var(--bbS);
  color: var(--bbD);
}
.mas {
  font-size: 13px;
  color: var(--ink2);
}
.separador {
  margin-top: 6px;
  padding-top: 14px;
  border-top: 1px solid var(--line2);
}
.botones {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.botones .btn {
  flex: 1 1 160px;
}
</style>
