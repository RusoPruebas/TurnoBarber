<!-- Paso 2 de dar cita: duración, día, hora y si se repite -->
<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useNegocioStore } from '@/stores/negocio'
import { useCitasStore } from '@/stores/citas'
import { horasLibres, tramosDelDia } from '@/lib/huecos'
import { aFecha, conMayuscula, diaCorto, hoy, hora, sumarDias } from '@/lib/fechas'
import { duracionLarga } from '@/lib/texto'
import {
  MAXIMO_DIAS,
  cadaTexto,
  diaCortoConAno,
  errorRegla,
  fechasSiguientes,
} from '@/lib/repeticion'
import SegmentosDuracion from '@/components/comunes/SegmentosDuracion.vue'

const props = defineProps({
  cliente: { type: Object, default: null },
  mover: { type: Object, default: null }, // la cita que se mueve (null si es nueva)
  fechaInicial: { type: String, default: '' },
  inicioInicial: { type: Number, default: null },
})
const emit = defineEmits(['cambiar-cliente', 'guardar'])

const negocio = useNegocioStore()
const citas = useCitasStore()
const hoyTexto = hoy()

const nombre = computed(() => props.cliente?.nombre ?? props.mover?.nombre ?? 'Cliente')
const telefono = computed(() => props.cliente?.telefono ?? props.mover?.telefono ?? '')
const excepto = computed(() => props.mover?.id)
const siguientes = computed(() => citas.siguientesDeSerie(props.mover))

const duracion = ref(props.mover?.duracion ?? props.cliente?.duracion ?? negocio.ajustes.durDef)
const fecha = ref(
  [props.fechaInicial, props.mover?.fecha].find((f) => f && f >= hoyTexto) ?? hoyTexto,
)
const inicio = ref(props.mover ? null : props.inicioInicial)
const servicio = ref(props.mover?.servicio ?? props.cliente?.servicio ?? '')
const moverTodas = ref(false)
const nota = ref('')

// Repetición: si el cliente ya tenía una serie, proponemos la misma frecuencia
const serieAnterior = props.cliente
  ? citas.lista
      .filter((c) => c.cliente_id === props.cliente.id && c.serie_id)
      .sort((a, b) => b.fecha.localeCompare(a.fecha))[0]
  : null
const rep = reactive({
  on: false,
  cada: serieAnterior?.serie_cada ?? 1,
  unidad: serieAnterior?.serie_unidad ?? 'mes',
  modo: 'n',
  total: 4,
  hasta: '',
})

// Citas que cuentan como ocupadas. Si mueves toda la serie, sus siguientes citas no cuentan (se moverán también)
const ocupadas = computed(() => {
  if (!moverTodas.value || !siguientes.value.length) return citas.lista
  const ids = new Set(siguientes.value.map((c) => c.id))
  return citas.lista.filter((c) => !ids.has(c.id))
})

const libres = computed(() =>
  horasLibres(negocio.ajustes, ocupadas.value, fecha.value, duracion.value, excepto.value),
)

const dias = computed(() =>
  Array.from({ length: 21 }, (_, i) => {
    const f = sumarDias(hoyTexto, i)
    const abierto = tramosDelDia(negocio.ajustes, f).length > 0
    const n = horasLibres(negocio.ajustes, ocupadas.value, f, duracion.value, excepto.value).length
    const etiqueta =
      i === 0
        ? 'Hoy'
        : i === 1
          ? 'Mañana'
          : conMayuscula(
              aFecha(f).toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', ''),
            )
    return { fecha: f, etiqueta, numero: aFecha(f).getDate(), abierto, n }
  }),
)

// Si la hora elegida deja de caber (cambias la duración o el día), avisamos y la quitamos
watch(
  [libres, () => inicio.value],
  () => {
    if (inicio.value != null && !libres.value.includes(inicio.value)) {
      nota.value = `A las ${hora(inicio.value)} no caben ${duracionLarga(duracion.value)}. Elige otra hora.`
      inicio.value = null
    }
  },
  { immediate: true },
)

function elegirDia(f) {
  fecha.value = f
  inicio.value = null
  nota.value = ''
}
function elegirHora(m) {
  inicio.value = m
  nota.value = ''
}

const regla = computed(() => ({
  cada: Number(rep.cada),
  unidad: rep.unidad,
  modo: rep.modo,
  total: Number(rep.total),
  hasta: rep.hasta,
}))
const errorRep = computed(() => (rep.on ? errorRegla(regla.value, fecha.value) : ''))
const siguientesFechas = computed(() =>
  rep.on && !errorRep.value ? fechasSiguientes(fecha.value, regla.value) : [],
)
const limite = computed(() => sumarDias(fecha.value, MAXIMO_DIAS))
const recortada = computed(
  () =>
    rep.on &&
    !errorRep.value &&
    ((rep.modo === 'fecha' && rep.hasta > limite.value) ||
      (rep.modo === 'n' && siguientesFechas.value.length < regla.value.total - 1)),
)

const textoBoton = computed(() => {
  if (inicio.value == null) return 'Elige una hora'
  const extra = siguientesFechas.value.length ? ` y ${siguientesFechas.value.length} más` : ''
  return `Guardar cita, ${diaCorto(fecha.value)} a las ${hora(inicio.value)}${extra}`
})
const puedeGuardar = computed(() => inicio.value != null && !errorRep.value)

function guardar() {
  if (!puedeGuardar.value) return
  emit('guardar', {
    fecha: fecha.value,
    inicio: inicio.value,
    duracion: duracion.value,
    servicio: servicio.value.trim(),
    regla: rep.on && !props.mover ? regla.value : null,
    moverTodas: moverTodas.value,
  })
}
</script>

<template>
  <div class="elegir-hora">
    <div class="cliente">
      <div>
        <b>{{ nombre }}</b>
        <small
          >{{ telefono || 'Sin teléfono' }}{{ cliente?.notas ? '. ' + cliente.notas : '' }}</small
        >
      </div>
      <button v-if="!mover" class="lnk" type="button" @click="emit('cambiar-cliente')">
        Cambiar
      </button>
    </div>

    <p class="etiqueta">Cuánto vas a tardar</p>
    <SegmentosDuracion v-model="duracion" etiqueta="Cuánto vas a tardar" />

    <p class="etiqueta">Qué día</p>
    <div class="dias">
      <button
        v-for="d in dias"
        :key="d.fecha"
        type="button"
        class="dia"
        :class="{ on: d.fecha === fecha, lleno: !d.n }"
        :aria-pressed="d.fecha === fecha"
        @click="elegirDia(d.fecha)"
      >
        <span>{{ d.etiqueta }}</span>
        <b>{{ d.numero }}</b>
        <small>{{ d.abierto ? (d.n ? d.n + ' horas' : 'Sin hueco') : 'Cerrado' }}</small>
      </button>
    </div>

    <p class="etiqueta">A qué hora, el {{ diaCorto(fecha) }}</p>
    <p v-if="nota" class="nota">{{ nota }}</p>
    <div class="horas">
      <button
        v-for="m in libres"
        :key="m"
        type="button"
        class="hora"
        :class="{ on: m === inicio }"
        :aria-pressed="m === inicio"
        @click="elegirHora(m)"
      >
        {{ hora(m) }}
      </button>
      <p v-if="!libres.length" class="sin-horas">
        {{
          tramosDelDia(negocio.ajustes, fecha).length
            ? 'Ese día ya no queda hueco.'
            : 'Ese día está cerrado. Puedes abrirlo en Ajustes.'
        }}
      </p>
    </div>

    <!-- Mover una cita que se repite -->
    <template v-if="mover && siguientes.length">
      <p class="etiqueta">Qué citas mueves</p>
      <div class="segmentos">
        <button type="button" :class="{ on: !moverTodas }" @click="moverTodas = false">
          Solo esta
        </button>
        <button type="button" :class="{ on: moverTodas }" @click="moverTodas = true">
          Esta y las siguientes
        </button>
      </div>
      <p class="mut">
        {{
          moverTodas
            ? `Las ${siguientes.length} siguientes se moverán los mismos días y pasarán a la hora que elijas.`
            : `Las ${siguientes.length} siguientes se quedan como están.`
        }}
      </p>
    </template>

    <!-- Repetir (solo al crear) -->
    <template v-if="!mover">
      <p class="etiqueta">¿Se repite?</p>
      <div class="segmentos">
        <button type="button" :class="{ on: !rep.on }" @click="rep.on = false">No</button>
        <button type="button" :class="{ on: rep.on }" @click="rep.on = true">
          Sí, viene cada cierto tiempo
        </button>
      </div>
      <div v-if="rep.on" class="repetir">
        <div class="linea">
          <label for="rep-cada">Cada</label>
          <input
            id="rep-cada"
            v-model="rep.cada"
            type="number"
            min="1"
            max="52"
            inputmode="numeric"
          />
          <div class="segmentos crece">
            <button type="button" :class="{ on: rep.unidad === 'sem' }" @click="rep.unidad = 'sem'">
              {{ Number(rep.cada) === 1 ? 'semana' : 'semanas' }}
            </button>
            <button type="button" :class="{ on: rep.unidad === 'mes' }" @click="rep.unidad = 'mes'">
              {{ Number(rep.cada) === 1 ? 'mes' : 'meses' }}
            </button>
          </div>
        </div>
        <p class="etiqueta">Hasta cuándo</p>
        <div class="segmentos">
          <button type="button" :class="{ on: rep.modo === 'n' }" @click="rep.modo = 'n'">
            Número de citas
          </button>
          <button type="button" :class="{ on: rep.modo === 'fecha' }" @click="rep.modo = 'fecha'">
            Hasta una fecha
          </button>
        </div>
        <div v-if="rep.modo === 'n'" class="linea">
          <input
            id="rep-total"
            v-model="rep.total"
            type="number"
            min="2"
            max="52"
            inputmode="numeric"
          />
          <label for="rep-total">citas en total, contando esta</label>
        </div>
        <div v-else class="linea">
          <label class="oculto" for="rep-hasta">Hasta</label>
          <input id="rep-hasta" v-model="rep.hasta" type="date" :min="sumarDias(hoyTexto, 1)" />
        </div>
        <div class="resumen">
          <template v-if="errorRep">{{ errorRep }}</template>
          <template v-else-if="siguientesFechas.length">
            <b>
              {{ siguientesFechas.length }} cita{{ siguientesFechas.length > 1 ? 's' : '' }} más,
              {{ cadaTexto(regla.cada, regla.unidad)
              }}{{ inicio != null ? ' a las ' + hora(inicio) : '' }}:
            </b>
            {{ siguientesFechas.slice(0, 6).map(diaCortoConAno).join(', ')
            }}{{ siguientesFechas.length > 6 ? ` y ${siguientesFechas.length - 6} más` : '' }}.
            <template v-if="recortada"
              ><br />Como máximo se reservan 2 años, hasta el
              {{ diaCortoConAno(limite) }}.</template
            >
          </template>
          <template v-else>Con esa fecha no cabe ninguna cita más.</template>
        </div>
      </div>
    </template>

    <label class="campo">
      <span>Qué se hace</span>
      <input v-model="servicio" type="text" placeholder="Opcional" />
    </label>

    <button class="btn acc guardar" type="button" :disabled="!puedeGuardar" @click="guardar">
      {{ textoBoton }}
    </button>
  </div>
</template>

<style scoped>
.cliente {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 10px;
  padding: 12px 0;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
  margin-top: 8px;
}
.cliente b {
  display: block;
  font-stretch: var(--st-numero);
  font-size: 20px;
  font-weight: 800;
}
.cliente small {
  display: block;
  color: var(--ink2);
  font-size: 13px;
}
.etiqueta {
  font-size: 13.5px;
  font-weight: 700;
  margin: 20px 0 8px;
}
.mut {
  margin: 6px 0 0;
  color: var(--ink2);
  font-size: 13.5px;
}
.nota {
  margin: 0 0 10px;
  border-left: 3px solid var(--warn);
  background: var(--warnS);
  padding: 9px 12px;
  font-size: 13.5px;
}
.dias {
  display: flex;
  overflow-x: auto;
  margin: 0 -18px;
  padding: 0 18px 2px;
  scrollbar-width: none;
}
.dias::-webkit-scrollbar {
  display: none;
}
.dia {
  flex: none;
  border: 0;
  border-right: 1px solid var(--line2);
  background: none;
  padding: 6px 12px 8px;
  min-width: 70px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  text-align: left;
}
.dia span {
  font-size: 12px;
  color: var(--mut);
}
.dia b {
  font-stretch: var(--st-titulo);
  font-size: 24px;
  font-weight: 700;
  line-height: 1.1;
}
.dia small {
  font-size: 11.5px;
  color: var(--bbD);
  font-weight: 600;
  white-space: nowrap;
}
.dia.lleno b,
.dia.lleno small {
  color: var(--mut);
}
.dia.on {
  background: var(--ink);
  color: var(--white);
  border-radius: 3px;
}
.dia.on span,
.dia.on small {
  color: var(--inkT2);
}
.horas {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  border-top: 1px solid var(--line);
  border-left: 1px solid var(--line);
}
.hora {
  border: 0;
  border-right: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
  background: none;
  padding: 11px 0;
  font-stretch: var(--st-rotulo);
  font-weight: 700;
  font-size: 19px;
  font-variant-numeric: tabular-nums;
}
.hora.on {
  background: var(--bb);
  color: var(--white);
}
.sin-horas {
  grid-column: 1 / -1;
  margin: 0;
  padding: 14px 12px;
  border-right: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
  color: var(--ink2);
}
.segmentos {
  display: flex;
  border: 1px solid var(--ink2);
  border-radius: 4px;
  overflow: hidden;
}
.segmentos button {
  flex: 1;
  border: 0;
  border-left: 1px solid var(--line);
  background: var(--paper);
  padding: 9px 6px;
  font-weight: 600;
  font-size: 14px;
  color: var(--ink2);
}
.segmentos button:first-child {
  border-left: 0;
}
.segmentos button.on {
  background: var(--ink);
  color: var(--white);
}
.repetir .linea {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 10px;
  color: var(--ink2);
  font-size: 14px;
}
.repetir input[type='number'] {
  width: 74px;
  flex: none;
  text-align: center;
  font-stretch: var(--st-rotulo);
  font-weight: 700;
  font-size: 18px;
  padding: 8px;
}
.repetir input[type='date'] {
  max-width: 220px;
}
.crece {
  flex: 1;
}
.resumen {
  margin-top: 12px;
  font-size: 13.5px;
  color: var(--ink2);
  border-left: 3px solid var(--bb);
  padding: 2px 0 2px 10px;
}
.resumen b {
  color: var(--ink);
  font-weight: 600;
}
.oculto {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
.campo {
  margin-top: 18px;
}
.guardar {
  width: 100%;
  margin-top: 18px;
}
@media (min-width: 900px) {
  .horas {
    grid-template-columns: repeat(5, 1fr);
  }
  .dias {
    margin: 0 -28px;
    padding: 0 28px 2px;
  }
}
</style>
