export const EVENTO_NAVEGACION = "kc:navegando"

export function empezarNavegacion(): void {
  window.dispatchEvent(new Event(EVENTO_NAVEGACION))
}

type Clic = { boton: number; modificadores: boolean; target: string | null; descarga: boolean }

export function esNavegacionInterna(destino: URL, actual: URL, clic: Clic): boolean {
  return clic.boton === 0 && !clic.modificadores &&
    (!clic.target || clic.target === "_self") && !clic.descarga &&
    destino.origin === actual.origin &&
    (destino.pathname !== actual.pathname || destino.search !== actual.search)
}
