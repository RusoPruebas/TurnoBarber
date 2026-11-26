// La hora actual en minutos, actualizada cada minuto (para la línea de "ahora")
import { onBeforeUnmount, ref } from 'vue'
import { minutosAhora } from '@/lib/fechas'

export function useAhora() {
  const ahora = ref(minutosAhora())
  const temporizador = setInterval(() => (ahora.value = minutosAhora()), 60000)
  onBeforeUnmount(() => clearInterval(temporizador))
  return ahora
}
