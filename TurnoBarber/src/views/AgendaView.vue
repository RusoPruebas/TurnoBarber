<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useNegocioStore } from '@/stores/negocio'
import { useCitasStore } from '@/stores/citas'
import { useDarCitaStore } from '@/stores/darCita'
import { useAvisosStore } from '@/stores/avisos'
import { useEsEscritorio } from '@/composables/useEsEscritorio'
import {
  aFecha,
  conMayuscula,
  diaCorto,
  diaLargo,
  hoy,
  hora,
  lunesDe,
  minutosAhora,
  sumarDias,
} from '@/lib/fechas'
import { citasDelDia, fueraDeHorario, horasLibres, tramosDelDia } from '@/lib/huecos'
import { duracionCorta, duracionLarga } from '@/lib/texto'
import SemanaTira from '@/components/agenda/SemanaTira.vue'
import LineaDelDia from '@/components/agenda/LineaDelDia.vue'
import VistaSemana from '@/components/agenda/VistaSemana.vue'
import CitaDetalle from '@/components/agenda/CitaDetalle.vue'
import HuecosLibres from '@/components/agenda/HuecosLibres.vue'
import InstalarApp from '@/components/comunes/InstalarApp.vue'
import PanelDeslizante from '@/components/comunes/PanelDeslizante.vue'

const route = useRoute()
const router = useRouter()
const negocio = useNegocioStore()
const citas = useCitasStore()
const darCita = useDarCitaStore()
const avisos = useAvisosStore()
const esEscritorio = useEsEscritorio()

// El día que se ve va en la dirección (?dia=2026-11-26), así al recargar no se pierde
const dia = computed(() =>
  /^\d{4}-\d{2}-\d{2}$/.test(route.query.dia || '') ? route.query.dia : hoy(),
)
function irA(fecha) {
  router.replace({ query: fecha === hoy() ? {} : { dia: fecha } })
}

const titulo = computed(() => {
  if (esEscritorio.value) {
    const lunes = lunesDe(dia.value)
    const domingo = sumarDias(lunes, 6)
    const a = aFecha(lunes)
    const b = aFecha(domingo)
    const mes = (d) => d.toLocaleDateString('es-ES', { month: 'long' })
    return a.getMonth() === b.getMonth()
      ? `Semana del ${a.getDate()} al ${b.getDate()} de ${mes(b)}`
      : `Semana del ${a.getDate()} de ${mes(a)} al ${b.getDate()} de ${mes(b)}`
  }
  return dia.value === hoy()
    ? 'Hoy, ' + aFecha(dia.value).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })
    : conMayuscula(diaLargo(dia.value))
})

const enHoy = computed(() =>
  esEscritorio.value ? lunesDe(dia.value) === lunesDe(hoy()) : dia.value === hoy(),
)

const resumen = computed(() => {
  const tramos = tramosDelDia(negocio.ajustes, dia.value)
  const delDia = citasDelDia(citas.lista, dia.value)
  const total = delDia.reduce((s, c) => s + c.duracion, 0)
  let texto
  if (!tramos.length)
    texto = delDia.length
      ? `día cerrado, con ${delDia.length} cita${delDia.length > 1 ? 's' : ''}.`
      : 'día cerrado.'
  else {
    texto = delDia.length
      ? `${delDia.length} cita${delDia.length > 1 ? 's' : ''}, ${duracionLarga(total)} ocupado.`
      : 'sin citas todavía.'
    if (dia.value >= hoy()) {
      const libres = horasLibres(negocio.ajustes, citas.lista, dia.value, negocio.ajustes.durDef)
      texto += libres.length ? ` Primer hueco a las ${hora(libres[0])}.` : ' No queda hueco.'
    }
  }
  const quien = dia.value === hoy() ? 'Hoy' : conMayuscula(diaLargo(dia.value))
  return esEscritorio.value ? `${quien}: ${texto}` : conMayuscula(texto)
})

// Citas futuras que se han quedado fuera del horario (por ejemplo, tras cambiarlo)
const fuera = computed(() => {
  const hoyTexto = hoy()
  const ahora = minutosAhora()
  return citas.lista
    .filter(
      (c) =>
        (c.fecha > hoyTexto || (c.fecha === hoyTexto && c.inicio > ahora)) &&
        fueraDeHorario(negocio.ajustes, c),
    )
    .sort((a, b) => (a.fecha + a.inicio).localeCompare(b.fecha + b.inicio))
})

// Paneles
const citaAbierta = ref(null)
const verFuera = ref(false)
const verHuecos = ref(false)
const tituloCita = computed(() => citas.porId[citaAbierta.value]?.nombre ?? '')

function abrirCita(id) {
  verFuera.value = false
  citaAbierta.value = id
}
function alElegirHora(fecha, minutos) {
  const paso = Number(negocio.ajustes.paso) || 15
  if (fecha < hoy() || (fecha === hoy() && minutos + paso < minutosAhora())) {
    avisos.mostrar('Esa hora ya ha pasado')
    return
  }
  if (esEscritorio.value && fecha !== dia.value) irA(fecha)
  darCita.abrir({ fecha, inicio: minutos })
}
function elegirHueco(fecha, minutos) {
  verHuecos.value = false
  alElegirHora(fecha, minutos)
}
</script>

<template>
  <div class="agenda">
    <div class="cabeza">
      <h1>{{ titulo }}</h1>
      <div class="controles">
        <button v-if="!enHoy" class="lnk" type="button" @click="irA(hoy())">Volver a hoy</button>
        <template v-if="esEscritorio">
          <button
            class="flecha"
            type="button"
            aria-label="Semana anterior"
            @click="irA(sumarDias(dia, -7))"
          >
            ‹
          </button>
          <button
            class="flecha"
            type="button"
            aria-label="Semana siguiente"
            @click="irA(sumarDias(dia, 7))"
          >
            ›
          </button>
        </template>
      </div>
    </div>
    <div class="linea-resumen">
      <p class="resumen">{{ resumen }}</p>
      <button class="btn-huecos" type="button" @click="verHuecos = true">Huecos libres</button>
    </div>
    <button v-if="fuera.length" class="alerta" type="button" @click="verFuera = true">
      {{ fuera.length === 1 ? 'Una cita queda' : `${fuera.length} citas quedan` }} fuera de tu
      horario. Revisar
    </button>

    <InstalarApp aviso class="solo-movil" />

    <VistaSemana
      v-if="esEscritorio"
      :fecha="dia"
      @elegir="irA"
      @cita="abrirCita"
      @hora="alElegirHora"
    />
    <template v-else>
      <SemanaTira :fecha="dia" @elegir="irA" />
      <LineaDelDia :fecha="dia" @cita="abrirCita" @hora="alElegirHora" />
    </template>

    <PanelDeslizante :abierto="!!citaAbierta" :titulo="tituloCita" @cerrar="citaAbierta = null">
      <CitaDetalle
        v-if="citaAbierta"
        :key="citaAbierta"
        :cita-id="citaAbierta"
        @cerrar="citaAbierta = null"
      />
    </PanelDeslizante>

    <PanelDeslizante :abierto="verHuecos" titulo="Huecos libres" @cerrar="verHuecos = false">
      <HuecosLibres v-if="verHuecos" @hora="elegirHueco" />
    </PanelDeslizante>

    <PanelDeslizante :abierto="verFuera" titulo="Citas fuera de horario" @cerrar="verFuera = false">
      <p class="mut">
        Caen en un día cerrado o fuera de tus horas, normalmente porque has cambiado el horario.
        Toca cada una para moverla.
      </p>
      <button
        v-for="c in fuera"
        :key="c.id"
        type="button"
        class="fila-fuera"
        @click="abrirCita(c.id)"
      >
        <span>
          <b>{{ c.nombre }}</b>
          <small
            >{{ conMayuscula(diaCorto(c.fecha)) }}, {{ hora(c.inicio)
            }}{{ c.serie_id ? ', se repite' : '' }}</small
          >
        </span>
        <em>{{ duracionCorta(c.duracion) }}</em>
      </button>
      <p v-if="!fuera.length" class="mut">No queda ninguna.</p>
    </PanelDeslizante>
  </div>
</template>

<style scoped>
.agenda {
  display: flex;
  flex-direction: column;
  height: calc(
    100dvh - var(--alto-cabecera) - env(safe-area-inset-top, 0px) - var(--alto-barra) -
      env(safe-area-inset-bottom, 0px)
  );
}
.cabeza {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 16px 0;
}
h1 {
  font-stretch: var(--st-titulo);
  font-weight: 800;
  font-size: 32px;
  line-height: 1.02;
  margin: 0;
}
.controles {
  display: flex;
  align-items: center;
  gap: 2px;
  flex: none;
}
.flecha {
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: 4px;
  background: none;
  font-size: 26px;
  color: var(--ink2);
}
.flecha:hover {
  background: var(--paper);
}
.linea-resumen {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin: 4px 16px 0;
}
.resumen {
  margin: 0;
  color: var(--ink2);
  font-size: 13.5px;
}
.btn-huecos {
  flex: none;
  border: 1px solid var(--line);
  background: var(--paper);
  border-radius: 4px;
  padding: 7px 11px;
  min-height: 36px;
  font-weight: 700;
  font-size: 13.5px;
  color: var(--ink);
}
.btn-huecos:hover {
  border-color: var(--ink);
}
.alerta {
  align-self: flex-start;
  margin: 10px 16px 0;
  border: 0;
  border-left: 3px solid var(--red);
  background: var(--redS);
  color: var(--ink);
  text-align: left;
  padding: 9px 12px;
  font-weight: 600;
  font-size: 13.5px;
  text-decoration: underline;
  text-decoration-color: var(--redL);
  text-underline-offset: 3px;
}
.mut {
  margin: 0 0 8px;
  color: var(--ink2);
  font-size: 14px;
}
.fila-fuera {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 10px;
  width: 100%;
  border: 0;
  border-bottom: 1px solid var(--line2);
  background: none;
  text-align: left;
  padding: 11px 0;
}
.fila-fuera b {
  display: block;
  font-stretch: var(--st-numero);
  font-size: 18px;
}
.fila-fuera small {
  color: var(--mut);
  font-size: 13px;
}
.fila-fuera em {
  font-style: normal;
  font-stretch: var(--st-titulo);
  font-size: 22px;
  font-weight: 700;
  color: var(--ink2);
}
@media (min-width: 900px) {
  .agenda {
    height: 100dvh;
  }
  .cabeza {
    padding: 26px 28px 0;
  }
  h1 {
    font-size: 36px;
  }
  .resumen {
    margin: 6px 28px 14px;
    font-size: 14.5px;
  }
  .alerta {
    margin: -4px 28px 14px;
  }
}
</style>
