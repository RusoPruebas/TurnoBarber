<!-- Flujo completo de dar o mover una cita. Vive en un panel que se abre desde cualquier pantalla -->
<script setup>
import { computed, ref, watchEffect } from 'vue'
import { useRouter } from 'vue-router'
import { useDarCitaStore } from '@/stores/darCita'
import { useCitasStore, HoraOcupadaError } from '@/stores/citas'
import { useClientesStore } from '@/stores/clientes'
import { useNegocioStore } from '@/stores/negocio'
import { useAvisosStore } from '@/stores/avisos'
import { aFecha, hoy, sumarDias } from '@/lib/fechas'
import { horasLibres } from '@/lib/huecos'
import { alternativas, cadaTexto, fechasSiguientes } from '@/lib/repeticion'
import { MENSAJE_CAMBIO, conSiguientes, rellenar } from '@/lib/mensajes'
import ElegirCliente from '@/components/darcita/ElegirCliente.vue'
import ElegirHora from '@/components/darcita/ElegirHora.vue'
import RevisarRepetidas from '@/components/darcita/RevisarRepetidas.vue'
import ClienteFormulario from '@/components/clientes/ClienteFormulario.vue'
import EnviarMensaje from '@/components/comunes/EnviarMensaje.vue'

const emit = defineEmits(['titulo'])

const darCita = useDarCitaStore()
const citas = useCitasStore()
const clientes = useClientesStore()
const negocio = useNegocioStore()
const avisos = useAvisosStore()
const router = useRouter()

const op = darCita.opciones
const citaMover = op.moverId ? { ...citas.porId[op.moverId] } : null
const clienteId = ref(op.clienteId ?? citaMover?.cliente_id ?? null)
const cliente = computed(() => (clienteId.value ? clientes.porId[clienteId.value] : null))

// Pasos: 'cliente' -> 'nuevo' (cliente nuevo) -> 'hora' -> 'revisar' (si chocan repetidas) -> 'enviar'
const paso = ref(citaMover || clienteId.value ? 'hora' : 'cliente')
const textoNuevo = ref('')
const guardando = ref(false)
const revision = ref(null) // { primera, propuestas, excluir, moviendo, delta }
const final = ref(null) // { cita, mensaje, extra, titulo }

watchEffect(() => {
  const titulos = {
    cliente: 'Dar cita',
    nuevo: 'Cliente nuevo',
    hora: citaMover ? 'Mover la cita' : 'Dar cita',
    revisar: 'Revisa las repetidas',
    enviar: final.value?.titulo ?? '',
  }
  emit('titulo', titulos[paso.value])
})

function elegirCliente(c) {
  clienteId.value = c.id
  paso.value = 'hora'
}
function clienteNuevo(texto) {
  textoNuevo.value = texto
  paso.value = 'nuevo'
}

const diasEntre = (a, b) => Math.round((aFecha(b) - aFecha(a)) / 864e5)

async function guardar({ fecha, inicio, duracion, servicio, regla, moverTodas }) {
  guardando.value = true
  try {
    const datosCliente = cliente.value
      ? {
          cliente_id: cliente.value.id,
          nombre: cliente.value.nombre,
          telefono: cliente.value.telefono,
        }
      : {}
    if (citaMover) {
      const siguientes = citas.siguientesDeSerie(citaMover)
      const cambiada = { ...citaMover, ...datosCliente, fecha, inicio, duracion, servicio }
      if (moverTodas && siguientes.length) {
        // Toda la serie: se guarda junta más adelante, en el orden que evita choques entre ellas
        const delta = diasEntre(citaMover.fecha, fecha)
        const propuestas = siguientes.map((s) => ({
          id: s.id,
          fecha: sumarDias(s.fecha, delta),
          inicio,
          duracion,
        }))
        const excluir = new Set([citaMover.id, ...siguientes.map((s) => s.id)])
        return preparar(cambiada, propuestas, excluir, true, delta)
      }
      return terminar(await citas.guardar(cambiada), MENSAJE_CAMBIO, [], 'Cita movida')
    }
    const nueva = { ...datosCliente, fecha, inicio, duracion, servicio }
    if (regla)
      Object.assign(nueva, {
        serie_id: crypto.randomUUID(),
        serie_cada: regla.cada,
        serie_unidad: regla.unidad,
      })
    const primera = await citas.guardar(nueva)
    if (regla) {
      const propuestas = fechasSiguientes(fecha, regla).map((f) => ({ fecha: f, inicio, duracion }))
      return preparar(primera, propuestas, new Set(), false, 0)
    }
    terminar(primera, null, [], 'Cita guardada')
  } catch (e) {
    console.warn(e)
    avisos.mostrar(
      e instanceof HoraOcupadaError
        ? 'Esa hora acaba de ocuparse, quizá desde otro dispositivo. Elige otra.'
        : 'No se ha podido guardar. Revisa la conexión y vuelve a intentarlo.',
    )
  } finally {
    guardando.value = false
  }
}

// Comprueba qué citas repetidas caben y prepara alternativas para las que chocan
function preparar(primera, propuestas, excluir, moviendo, delta) {
  const disponibles = citas.lista.filter((c) => !excluir.has(c.id))
  for (const p of propuestas) {
    p.ok =
      p.fecha >= hoy() &&
      horasLibres(negocio.ajustes, disponibles, p.fecha, p.duracion).includes(p.inicio)
    if (!p.ok) {
      p.alternativas = alternativas(negocio.ajustes, disponibles, p.fecha, p.inicio, p.duracion)
      p.eleccion = p.alternativas.length ? 0 : -1
    }
  }
  revision.value = { primera, propuestas, excluir, moviendo, delta }
  if (propuestas.every((p) => p.ok)) return guardarSerie()
  paso.value = 'revisar'
}

function elegirAlternativa(i, j) {
  revision.value.propuestas[i].eleccion = j
}

async function guardarSerie() {
  const { propuestas, moviendo, delta } = revision.value
  let primera = revision.value.primera
  guardando.value = true
  const hechas = []
  let fallidas = 0
  // Al mover una serie, la primera cita aún no está guardada. Si se mueve hacia delante,
  // guardamos de la última a la primera para que ninguna choque con otra que aún no se ha movido.
  const haciaDelante = moviendo && delta > 0
  const orden = haciaDelante ? [...propuestas].reverse() : propuestas
  try {
    if (moviendo && !haciaDelante) primera = await citas.guardar(primera)
    for (const p of orden) {
      const destino = p.ok ? p : p.eleccion >= 0 ? p.alternativas[p.eleccion] : null
      if (!destino) {
        if (moviendo && p.id) await citas.borrar(p.id)
        continue
      }
      try {
        const anterior = p.id ? citas.porId[p.id] : {}
        hechas.push(
          await citas.guardar({
            ...anterior,
            id: p.id,
            cliente_id: primera.cliente_id,
            nombre: primera.nombre,
            telefono: primera.telefono,
            fecha: destino.fecha,
            inicio: destino.inicio,
            duracion: primera.duracion,
            servicio: primera.servicio,
            serie_id: primera.serie_id,
            serie_cada: primera.serie_cada,
            serie_unidad: primera.serie_unidad,
            auto: true,
          }),
        )
      } catch (e) {
        if (!(e instanceof HoraOcupadaError)) throw e
        fallidas++
      }
    }
    if (haciaDelante) primera = await citas.guardar(primera)
    if (fallidas)
      avisos.mostrar(`${fallidas} no se han podido guardar porque el hueco ya estaba ocupado`)
    hechas.sort((a, b) => (a.fecha + a.inicio).localeCompare(b.fecha + b.inicio))
    terminar(
      primera,
      moviendo ? MENSAJE_CAMBIO : null,
      hechas,
      moviendo ? 'Citas movidas' : 'Citas guardadas',
    )
  } catch (e) {
    console.warn(e)
    avisos.mostrar(
      e instanceof HoraOcupadaError
        ? 'Esa hora acaba de ocuparse, quizá desde otro dispositivo. Revisa la agenda.'
        : 'Algunas citas no se han guardado. Revisa la agenda.',
    )
    if (!hechas.length) paso.value = 'hora'
  } finally {
    guardando.value = false
  }
}

async function descartarRepetidas() {
  const { primera, moviendo } = revision.value
  guardando.value = true
  try {
    // Moviendo: solo se mueve la primera. Creando: se queda solo la primera, sin marca de serie
    const guardada = await citas.guardar(
      moviendo ? primera : { ...primera, serie_id: null, serie_cada: null, serie_unidad: null },
    )
    terminar(
      guardada,
      moviendo ? MENSAJE_CAMBIO : null,
      [],
      moviendo ? 'Cita movida' : 'Cita guardada',
    )
  } catch (e) {
    console.warn(e)
    avisos.mostrar('No se ha podido guardar. Vuelve a intentarlo.')
    paso.value = 'hora'
  } finally {
    guardando.value = false
  }
}

function terminar(cita, plantilla, siguientes, titulo) {
  const texto = rellenar(plantilla ?? negocio.ajustes.plantilla, cita)
  final.value = {
    cita,
    titulo,
    mensaje: conSiguientes(texto, cita, siguientes),
    extra: siguientes.length
      ? `Y ${siguientes.length} cita${siguientes.length > 1 ? 's' : ''} repetida${siguientes.length > 1 ? 's' : ''} más, ${cadaTexto(cita.serie_cada, cita.serie_unidad)}.`
      : '',
  }
  paso.value = 'enviar'
  router.push({ name: 'agenda', query: cita.fecha === hoy() ? {} : { dia: cita.fecha } })
}
</script>

<template>
  <ElegirCliente
    v-if="paso === 'cliente'"
    :fecha="op.fecha"
    :inicio="op.inicio"
    @elegido="elegirCliente"
    @nuevo="clienteNuevo"
  />
  <ClienteFormulario
    v-else-if="paso === 'nuevo'"
    :sugerencia="textoNuevo"
    @guardado="elegirCliente"
  />
  <ElegirHora
    v-else-if="paso === 'hora'"
    :class="{ ocupado: guardando }"
    :cliente="cliente"
    :mover="citaMover"
    :fecha-inicial="op.fecha"
    :inicio-inicial="op.inicio"
    @cambiar-cliente="paso = 'cliente'"
    @guardar="guardar"
  />
  <RevisarRepetidas
    v-else-if="paso === 'revisar'"
    :propuestas="revision.propuestas"
    :moviendo="revision.moviendo"
    :guardando="guardando"
    @elegir="elegirAlternativa"
    @guardar="guardarSerie"
    @descartar="descartarRepetidas"
  />
  <EnviarMensaje
    v-else-if="paso === 'enviar'"
    :cita="final.cita"
    :mensaje="final.mensaje"
    :extra="final.extra"
    @listo="darCita.cerrar()"
  />
</template>

<style scoped>
.ocupado {
  opacity: 0.6;
  pointer-events: none;
}
</style>
