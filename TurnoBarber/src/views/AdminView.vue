<!-- Panel de administrador: todas las barberías, con su estado y recuentos -->
<script setup>
import { computed, onMounted, ref } from 'vue'
import { useAdminStore } from '@/stores/admin'
import { useSesionStore } from '@/stores/sesion'
import { cuandoFue, haceMenosDe } from '@/lib/fechas'
import { normalizar } from '@/lib/texto'
import { traducirError } from '@/lib/errores'
import PanelDeslizante from '@/components/comunes/PanelDeslizante.vue'
import AdminFicha from '@/components/admin/AdminFicha.vue'
import AdminAlta from '@/components/admin/AdminAlta.vue'
import EstadoCuenta from '@/components/admin/EstadoCuenta.vue'
import { estadoPago } from '@/lib/pagos'

const admin = useAdminStore()
const sesion = useSesionStore()

const cargando = ref(false)
const busqueda = ref('')
const fichaId = ref(null)
const altaAbierta = ref(false)
const tituloAlta = ref('Dar de alta una barbería')
const vezAlta = ref(0) // cambia en cada apertura para empezar el formulario de cero

async function cargar() {
  cargando.value = true
  try {
    await admin.cargar()
  } catch {
    // el error se enseña con admin.error
  } finally {
    cargando.value = false
  }
}
onMounted(cargar)

// Las cuentas de administrador no son barberías: no salen en la lista ni en el resumen
const barberias = computed(() => admin.cuentas.filter((c) => !c.esAdmin))
const ordenadas = computed(() =>
  [...barberias.value].sort((a, b) =>
    (a.nombre || a.email).localeCompare(b.nombre || b.email, 'es'),
  ),
)
const visibles = computed(() => {
  const q = normalizar(busqueda.value)
  if (!q) return ordenadas.value
  return ordenadas.value.filter((c) =>
    normalizar([c.nombre, c.titular, c.email].filter(Boolean).join(' ')).includes(q),
  )
})

const resumen = computed(() => {
  const lista = barberias.value
  const total = lista.length
  const semana = lista.filter((c) => haceMenosDe(c.ultimoAcceso, 7)).length
  const nunca = lista.filter((c) => !c.ultimoAcceso && !c.desactivada).length
  const vencidos = lista.filter(
    (c) => !c.desactivada && estadoPago(c.pagadoHasta).clase === 'vencido',
  ).length
  let texto = `${total} ${total === 1 ? 'barbería' : 'barberías'}. `
  texto += `${semana} ${semana === 1 ? 'ha entrado' : 'han entrado'} esta semana`
  texto += nunca ? `, ${nunca} aún no ${nunca === 1 ? 'ha entrado' : 'han entrado'} nunca.` : '.'
  if (vencidos) texto += ` ${vencidos} con el pago vencido.`
  return texto
})

const fichaTitulo = computed(() => {
  const c = admin.cuentas.find((x) => x.id === fichaId.value)
  return c ? c.nombre || c.email : ''
})

function abrirAlta() {
  tituloAlta.value = 'Dar de alta una barbería'
  vezAlta.value++
  altaAbierta.value = true
}
</script>

<template>
  <div class="admin">
    <header class="cabeza">
      <div>
        <h1>Peluqueros</h1>
        <p v-if="admin.cargadas" class="resumen">{{ resumen }}</p>
      </div>
      <button class="btn acc" type="button" @click="abrirAlta">Dar de alta una barbería</button>
    </header>

    <label class="campo buscar">
      <span>Buscar</span>
      <input v-model="busqueda" type="search" placeholder="Barbería, titular o correo" />
    </label>

    <div v-if="admin.error && !admin.cargadas" class="fallo" role="alert">
      <p>No se ha podido cargar la lista. {{ traducirError(admin.error) }}</p>
      <button class="btn" type="button" :disabled="cargando" @click="cargar">
        {{ cargando ? 'Reintentando…' : 'Reintentar' }}
      </button>
    </div>
    <p v-else-if="!admin.cargadas" class="mut">Cargando…</p>

    <div v-else class="tabla">
      <div class="fila titulos" aria-hidden="true">
        <span>Barbería</span><span>Correo</span><span>Pago</span><span>Último acceso</span>
        <span class="num">Clientes</span><span class="num">Citas este mes</span><span>Estado</span>
      </div>
      <button
        v-for="c in visibles"
        :key="c.id"
        class="fila cuenta"
        :class="{ apagada: c.desactivada }"
        type="button"
        @click="fichaId = c.id"
      >
        <span class="quien">
          <b
            >{{ c.nombre || 'Sin barbería'
            }}<small v-if="c.id === sesion.usuario?.id"> (tú)</small></b
          >
          <small>{{ c.titular || '—' }}</small>
        </span>
        <span class="correo solo-escritorio">{{ c.email }}</span>
        <span class="solo-escritorio"
          ><span class="pago" :class="estadoPago(c.pagadoHasta).clase">{{
            estadoPago(c.pagadoHasta).texto
          }}</span></span
        >
        <span class="solo-escritorio">{{ cuandoFue(c.ultimoAcceso) }}</span>
        <span class="num solo-escritorio">{{ c.clientes }}</span>
        <span class="num solo-escritorio">{{ c.citasMes }}</span>
        <span class="linea solo-movil">
          {{ c.ultimoAcceso ? cuandoFue(c.ultimoAcceso) : 'Aún no ha entrado' }}.
          {{ c.clientes }} clientes, {{ c.citasMes }} citas este mes
          <b
            v-if="['vencido', 'pronto'].includes(estadoPago(c.pagadoHasta).clase)"
            class="aviso-pago"
          >
            {{ estadoPago(c.pagadoHasta).texto }}
          </b>
        </span>
        <span class="estado"><EstadoCuenta :cuenta="c" corta /></span>
      </button>
      <p v-if="!visibles.length" class="vacio">
        {{
          busqueda
            ? 'Ninguna barbería coincide con la búsqueda.'
            : 'Todavía no hay barberías. Da de alta la primera.'
        }}
      </p>
    </div>

    <p class="privacidad">
      Aquí solo ves los datos de cada cuenta y cuántos clientes y citas tiene. Los nombres,
      teléfonos y notas de sus clientes no se muestran en este panel.
    </p>

    <PanelDeslizante :abierto="!!fichaId" :titulo="fichaTitulo" @cerrar="fichaId = null">
      <AdminFicha v-if="fichaId" :id="fichaId" :key="fichaId" @eliminada="fichaId = null" />
    </PanelDeslizante>
    <PanelDeslizante :abierto="altaAbierta" :titulo="tituloAlta" @cerrar="altaAbierta = false">
      <AdminAlta :key="vezAlta" @titulo="(t) => (tituloAlta = t)" />
    </PanelDeslizante>
  </div>
</template>

<style scoped>
.admin {
  max-width: 1180px;
  margin: 0 auto;
  padding: 14px 16px 40px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.cabeza {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px;
}
h1 {
  margin: 0;
  font-size: 40px;
  font-weight: 800;
  font-stretch: var(--st-titulo);
  line-height: 1;
}
.resumen,
.mut {
  margin: 6px 0 0;
  color: var(--ink2);
}
.buscar {
  max-width: 380px;
}
.tabla {
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 4px;
  border-top: 0;
  overflow-x: auto;
}
.tabla::before {
  content: '';
  display: block;
  height: 5px;
  background: repeating-linear-gradient(
    -45deg,
    var(--red) 0 5px,
    var(--white) 5px 9px,
    var(--ink) 9px 14px,
    var(--white) 14px 18px
  );
}
.titulos {
  display: none;
}
/* Móvil: cada cuenta es un bloque con nombre y estado arriba */
.cuenta {
  width: 100%;
  border: 0;
  border-bottom: 1px solid var(--line2);
  background: none;
  text-align: left;
  padding: 13px 14px;
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 2px 10px;
  color: inherit;
}
.cuenta:last-of-type {
  border-bottom: 0;
}
.cuenta:hover {
  background: var(--tile);
}
.cuenta > span {
  grid-column: 1;
  font-size: 13.5px;
  color: var(--ink2);
}
.cuenta .quien {
  font-size: inherit;
  color: var(--ink);
}
.cuenta .estado {
  grid-column: 2;
  grid-row: 1;
  align-self: start;
}
.quien b,
.quien small {
  display: block;
}
.quien b small {
  display: inline;
  font-weight: 500;
  color: var(--ink2);
}
.quien > small {
  font-size: 13px;
  color: var(--ink2);
}
.apagada {
  color: var(--ink2);
}
.vacio {
  margin: 0;
  padding: 18px 14px;
  color: var(--ink2);
}
.fallo {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
}
.fallo p {
  margin: 0;
}
.privacidad {
  margin: 0;
  max-width: 680px;
  font-size: 14px;
  color: var(--ink2);
}
.pago {
  display: inline-block;
  padding: 3px 8px;
  border-radius: 3px;
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;
}
.pago.ok {
  background: var(--bbS);
  color: var(--bbD);
}
.pago.pronto {
  background: var(--warnS);
  color: var(--ink);
  border: 1px solid var(--warn);
  padding: 2px 7px;
}
.pago.vencido {
  background: var(--redS);
  color: var(--red);
}
.pago.sin {
  color: var(--ink2);
  font-weight: 500;
  padding: 0;
}
.aviso-pago {
  color: var(--red);
  font-weight: 600;
}
/* Ordenador: tabla de verdad, una columna por dato */
@media (min-width: 900px) {
  .admin {
    padding: 34px 40px 48px;
  }
  h1 {
    font-size: 46px;
  }
  .fila {
    display: grid;
    grid-template-columns: minmax(140px, 1.3fr) minmax(150px, 1.4fr) 100px 110px 70px 100px 110px;
    align-items: center;
    gap: 0 16px;
    padding: 13px 18px;
  }
  .titulos {
    background: var(--tile);
    border-bottom: 1px solid var(--line);
    font-size: 13px;
    font-weight: 600;
    color: var(--ink2);
  }
  .cuenta > span,
  .cuenta .estado {
    grid-column: auto;
    grid-row: auto;
    align-self: center;
    font-size: 15px;
    color: inherit;
  }
  .cuenta .correo {
    color: var(--ink2);
  }
  .num {
    text-align: right;
  }
  .cuenta .num {
    font-size: 19px;
    font-weight: 700;
    font-stretch: var(--st-numero);
  }
  .cuenta .correo {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .apagada > span {
    color: var(--ink2);
  }
}
</style>
