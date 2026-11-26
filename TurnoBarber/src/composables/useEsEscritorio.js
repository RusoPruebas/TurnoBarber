// true cuando la pantalla es de ordenador (900 px o más). Se actualiza al cambiar el tamaño.
import { onBeforeUnmount, ref } from 'vue'

export function useEsEscritorio() {
  const consulta = window.matchMedia('(min-width: 900px)')
  const esEscritorio = ref(consulta.matches)
  const alCambiar = (e) => (esEscritorio.value = e.matches)
  consulta.addEventListener('change', alCambiar)
  onBeforeUnmount(() => consulta.removeEventListener('change', alCambiar))
  return esEscritorio
}
