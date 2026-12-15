export const ESPERA_HOVER = 700
export const VENTANA_CALIENTE = 300

let ultimoCierre = -Infinity

/** Milisegundos que hay que esperar antes de abrir una vista previa con el ratón. */
export function esperaHover(ahora = performance.now()): number {
  return ahora - ultimoCierre < VENTANA_CALIENTE ? 0 : ESPERA_HOVER
}

/** Llamar al cerrar una vista previa que estaba abierta. */
export function marcarCierreHover(ahora = performance.now()): void {
  ultimoCierre = ahora
}
