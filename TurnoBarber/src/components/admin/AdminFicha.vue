<!-- Ficha de una barbería en el panel: datos de la cuenta, recuentos y acciones -->
<script setup>
import { computed, reactive, ref } from 'vue'
import { useAdminStore } from '@/stores/admin'
import { useSesionStore } from '@/stores/sesion'
import { cuandoFue, fechaCorta } from '@/lib/fechas'
import { generarClave } from '@/lib/claves'
import { AvisoUsuario, traducirError } from '@/lib/errores'
import DatosAcceso from '@/components/admin/DatosAcceso.vue'
import EstadoCuenta from '@/components/admin/EstadoCuenta.vue'
import { estadoPago } from '@/lib/pagos'
import { useAvisosStore } from '@/stores/avisos'

const props = defineProps({
  id: { type: String, required: true },
})
const emit = defineEmits(['eliminada'])

const admin = useAdminStore()
const sesion = useSesionStore()
const avisos = useAvisosStore()

// La cuenta se busca en la lista para que, al desactivar o reactivar, se vea al momento
const cuenta = computed(() => admin.cuentas.find((c) => c.id === props.id))
const esYo = computed(() => props.id === sesion.usuario?.id)

// Datos solo para el administrador: se copian al abrir la ficha y se guardan con su botón
const datos = reactive({
  telefono: cuenta.value?.telefono ?? '',
  pagadoHasta: cuenta.value?.pagadoHasta ?? '',
  notas: cuenta.value?.notas ?? '',
})
const guardandoDatos = ref(false)
const pago = computed(() => estadoPago(cuenta.value?.pagadoHasta))

async function guardarDatos() {
  error.value = ''
  guardandoDatos.value = true
  try {
    await admin.guardarDatos(props.id, datos)
    avisos.mostrar('Datos guardados')
  } catch (e) {
    error.value = traducirError(e)
  } finally {
    guardandoDatos.value = false
  }
}

// Eliminar: hay que escribir el correo de la cuenta para que se active el botón
const confirmacion = ref('')
const correoCoincide = computed(
  () => confirmacion.value.trim().toLowerCase() === (cuenta.value?.email ?? '').toLowerCase(),
)
const eliminar = () =>
  hacer(async () => {
    await admin.eliminar(props.id, confirmacion.value.trim().toLowerCase())
    avisos.mostrar('Cuenta eliminada')
    emit('eliminada')
  })

// paso: '' (normal) | 'clave' (eligiendo contraseña) | 'clave-lista' | 'desactivar' | 'eliminar' (confirmando)
const paso = ref('')
const clave = ref('')
const trabajando = ref(false)
const error = ref('')

function empezarClave() {
  clave.value = generarClave()
  error.value = ''
  paso.value = 'clave'
}

async function hacer(accion) {
  error.value = ''
  trabajando.value = true
  try {
    await accion()
  } catch (e) {
    error.value = traducirError(e)
  } finally {
    trabajando.value = false
  }
}

const guardarClave = () =>
  hacer(async () => {
    if (clave.value.length < 8)
      throw new AvisoUsuario('La contraseña tiene que tener al menos 8 caracteres.')
    await admin.ponerClave(props.id, clave.value)
    paso.value = 'clave-lista'
  })
const desactivar = () =>
  hacer(async () => {
    await admin.desactivar(props.id)
    paso.value = ''
  })
const reactivar = () => hacer(() => admin.reactivar(props.id))
</script>

<template>
  <div v-if="cuenta" class="ficha">
    <p class="titular">
      {{ cuenta.titular || 'Sin nombre de titular' }}<span v-if="esYo"> (tú)</span>
    </p>

    <dl class="datos">
      <div class="ancho">
        <dt>Correo</dt>
        <dd>{{ cuenta.email }}</dd>
      </div>
      <div>
        <dt>Alta</dt>
        <dd>{{ fechaCorta(cuenta.alta) }}</dd>
      </div>
      <div>
        <dt>Último acceso</dt>
        <dd>{{ cuandoFue(cuenta.ultimoAcceso) }}</dd>
      </div>
      <div>
        <dt>Estado</dt>
        <dd><EstadoCuenta :cuenta="cuenta" /></dd>
      </div>
    </dl>

    <div class="numeros">
      <div>
        <b>{{ cuenta.clientes }}</b
        ><span>clientes</span>
      </div>
      <div>
        <b>{{ cuenta.citasMes }}</b
        ><span>citas este mes</span>
      </div>
      <div>
        <b>{{ cuenta.proximas }}</b
        ><span>próximas citas</span>
      </div>
    </div>

    <!-- Datos solo para el administrador -->
    <section class="bloque mis-datos" aria-label="Datos para ti">
      <div class="cabeza-bloque">
        <h3>Solo para ti</h3>
        <span class="pago" :class="pago.clase">{{ pago.texto }}</span>
      </div>
      <div class="dos">
        <label class="campo">
          <span>Teléfono</span>
          <input v-model="datos.telefono" type="tel" inputmode="tel" autocomplete="off" />
        </label>
        <label class="campo">
          <span>Pagado hasta</span>
          <input v-model="datos.pagadoHasta" type="date" />
        </label>
      </div>
      <label class="campo">
        <span>Notas</span>
        <textarea
          v-model="datos.notas"
          rows="3"
          placeholder="Cuándo le cobras, cómo prefiere que le avises…"
        ></textarea>
      </label>
      <button class="btn hueco" type="button" :disabled="guardandoDatos" @click="guardarDatos">
        {{ guardandoDatos ? 'Guardando…' : 'Guardar datos' }}
      </button>
    </section>

    <!-- Contraseña provisional -->
    <section v-if="paso === 'clave'" class="bloque">
      <label class="campo">
        <span>Contraseña provisional nueva</span>
        <input v-model="clave" class="clave" type="text" autocomplete="off" spellcheck="false" />
      </label>
      <div class="fila">
        <button class="btn" type="button" :disabled="trabajando" @click="guardarClave">
          {{ trabajando ? 'Guardando…' : 'Guardar contraseña' }}
        </button>
        <button class="btn hueco" type="button" @click="clave = generarClave()">
          Generar otra
        </button>
      </div>
      <button class="lnk" type="button" @click="paso = ''">Cancelar</button>
    </section>
    <section v-else-if="paso === 'clave-lista'" class="bloque">
      <p class="ok">Contraseña cambiada. Al entrar le pedirá que ponga la suya.</p>
      <DatosAcceso
        :email="cuenta.email"
        :clave="clave"
        :titular="cuenta.titular || ''"
        :nueva="false"
        :telefono="cuenta.telefono || ''"
      />
      <button class="lnk" type="button" @click="paso = ''">Listo</button>
    </section>

    <!-- Desactivar: pide confirmación -->
    <section v-else-if="paso === 'desactivar'" class="bloque peligro">
      <p>
        ¿Desactivar {{ cuenta.nombre || cuenta.email }}? No podrá entrar, pero sus clientes y citas
        se guardan.
      </p>
      <div class="fila">
        <button class="btn rojo" type="button" :disabled="trabajando" @click="desactivar">
          {{ trabajando ? 'Desactivando…' : 'Sí, desactivar' }}
        </button>
        <button class="btn hueco" type="button" @click="paso = ''">No</button>
      </div>
    </section>

    <!-- Eliminar: no se puede deshacer -->
    <section v-else-if="paso === 'eliminar'" class="bloque peligro">
      <p>
        Se borrarán para siempre la cuenta, la barbería, todos sus clientes y todas sus citas. No se
        puede deshacer.
      </p>
      <label class="campo">
        <span>Para confirmar, escribe el correo de la cuenta: {{ cuenta.email }}</span>
        <input
          v-model="confirmacion"
          type="email"
          autocomplete="off"
          inputmode="email"
          spellcheck="false"
        />
      </label>
      <div class="fila">
        <button
          class="btn rojo"
          type="button"
          :disabled="!correoCoincide || trabajando"
          @click="eliminar"
        >
          {{ trabajando ? 'Eliminando…' : 'Eliminar definitivamente' }}
        </button>
        <button class="btn hueco" type="button" @click="((paso = ''), (confirmacion = ''))">
          No
        </button>
      </div>
    </section>

    <section v-else class="acciones">
      <button class="btn" type="button" @click="empezarClave">
        Poner una contraseña provisional
      </button>
      <p class="nota">
        Para cuando se le olvide. Al entrar con ella, la app le pide que la cambie.
      </p>
      <template v-if="!esYo">
        <button
          v-if="cuenta.desactivada"
          class="btn acc"
          type="button"
          :disabled="trabajando"
          @click="reactivar"
        >
          {{ trabajando ? 'Reactivando…' : 'Reactivar la cuenta' }}
        </button>
        <button v-else class="btn borde-rojo" type="button" @click="paso = 'desactivar'">
          Desactivar la cuenta
        </button>
        <p class="nota">
          {{
            cuenta.desactivada
              ? 'Volverá a poder entrar con su contraseña de siempre.'
              : 'No podrá entrar, pero sus datos se guardan. Puedes reactivarla cuando quieras.'
          }}
        </p>
        <button class="lnk eliminar" type="button" @click="paso = 'eliminar'">
          Eliminar la cuenta y todos sus datos
        </button>
      </template>
    </section>

    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <p class="privacidad">Por privacidad no ves sus clientes ni sus citas, solo cuántos hay.</p>
  </div>
</template>

<style scoped>
.mis-datos {
  border: 1px solid var(--line);
  border-radius: 4px;
  padding: 14px;
  background: var(--paper);
}
.cabeza-bloque {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.cabeza-bloque h3 {
  margin: 0;
  font-size: 16px;
}
.dos {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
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
  border: 1px dashed var(--line);
  padding: 2px 7px;
}
.eliminar {
  align-self: flex-start;
  margin-top: 8px;
  color: var(--red);
}
.ficha {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.titular {
  margin: 0;
  color: var(--ink2);
}
.datos {
  margin: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 18px;
}
.datos .ancho {
  grid-column: span 2;
}
dt {
  font-size: 13px;
  color: var(--ink2);
}
dd {
  margin: 2px 0 0;
  font-size: 15.5px;
  overflow-wrap: anywhere;
}
.numeros {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border: 1px solid var(--line);
  border-radius: 4px;
}
.numeros > div {
  padding: 12px 14px;
  border-right: 1px solid var(--line2);
}
.numeros > div:last-child {
  border-right: 0;
}
.numeros b {
  display: block;
  font-size: 32px;
  font-weight: 800;
  font-stretch: var(--st-titulo);
  line-height: 1;
}
.numeros span {
  display: block;
  font-size: 13px;
  color: var(--ink2);
  margin-top: 4px;
}
.acciones,
.bloque {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.acciones .btn {
  justify-content: flex-start;
}
.nota {
  margin: -2px 0 6px;
  font-size: 13px;
  color: var(--ink2);
}
.fila {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.fila .btn {
  flex: 1 1 140px;
}
.clave {
  font-stretch: var(--st-numero);
  font-weight: 600;
}
.btn.hueco {
  background: var(--paper);
  color: var(--ink);
  border: 1px solid var(--line);
}
.btn.rojo {
  background: var(--red);
}
.btn.borde-rojo {
  background: var(--paper);
  color: var(--red);
  border: 1px solid var(--red);
}
.peligro p {
  margin: 0;
  padding: 12px 14px;
  background: var(--redS);
  border: 1px solid var(--redL);
  border-radius: 4px;
}
.ok {
  margin: 0;
  font-weight: 600;
  color: var(--bbD);
}
.lnk {
  align-self: flex-start;
}
.error {
  margin: 0;
  color: var(--red);
  font-weight: 600;
  font-size: 14px;
}
.privacidad {
  margin: 0;
  padding: 12px 14px;
  background: var(--tile);
  border-radius: 4px;
  font-size: 14px;
  color: var(--ink2);
}
</style>
