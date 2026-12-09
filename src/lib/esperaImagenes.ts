/** Tope de espera: si las imágenes no han llegado, la página sale igual y las que falten entran con su fundido. */
export const TOPE_ESPERA_IMAGENES = 3000

/**
 * Una página no sale hasta que han llegado las imágenes que se ven al cargarla (#27): mientras tanto `<main>` está
 * oculto y con las animaciones en pausa (`:root[data-esperando]` en globals.css), así que la entrada empieza con todo
 * pintado y ningún sprite aparece después.
 *
 * Autocontenida (sin imports ni variables de fuera) porque el script de inicio la incrusta con `toString()`.
 */
export function esperarImagenes(tope: number, alTerminar?: () => void): void {
  const raiz = document.documentElement
  const pagina = document.querySelector("main")
  const pendientes = pagina
    ? Array.from(pagina.querySelectorAll("img")).filter((img) => {
      if (img.complete) return false
      const caja = img.getBoundingClientRect()
      return caja.width > 0 && caja.bottom > 0 && caja.top < window.innerHeight
    })
    : []
  let hecho = false
  const fin = () => {
    if (hecho) return
    hecho = true
    delete raiz.dataset.esperando
    if (alTerminar) alTerminar()
  }
  if (pendientes.length === 0) return fin()
  raiz.dataset.esperando = ""
  Promise.all(pendientes.map((img) => img.decode().catch(() => undefined))).then(fin)
  window.setTimeout(fin, tope)
}
