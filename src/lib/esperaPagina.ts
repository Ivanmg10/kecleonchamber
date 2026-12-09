/** Tope de espera: si algo no ha llegado, la página sale igual y lo que falte aparece después. */
export const TOPE_ESPERA_PAGINA = 3000

/**
 * Una página no sale hasta que tiene todo lo que se ve al cargarla (#27): las imágenes en pantalla y, con clave, las
 * capturas del juego (`:root[data-marcas]`, que pone MarcasProvider mientras las pide). Mientras tanto `<main>` está
 * oculto y con las animaciones en pausa (`:root[data-esperando]` en globals.css), así que la entrada empieza con todo
 * pintado: ni sprites que llegan tarde ni pokéballs que cambian de color.
 *
 * Mira en cada fotograma, no una sola vez, porque lo pendiente cambia: un sprite que falla se cambia por su respaldo y
 * MarcasProvider marca las capturas en el mismo commit que la página nueva.
 *
 * Autocontenida (sin imports ni variables de fuera) porque el script de inicio la incrusta con `toString()`.
 */
export function esperarPagina(tope: number, alTerminar?: () => void): void {
  const raiz = document.documentElement
  const inicio = Date.now()
  raiz.dataset.esperando = ""
  const falta = () => {
    if (raiz.dataset.marcas !== undefined) return true
    const pagina = document.querySelector("main")
    if (!pagina) return false
    return Array.from(pagina.querySelectorAll("img")).some((img) => {
      if (img.complete && img.naturalWidth > 0) return false
      const caja = img.getBoundingClientRect()
      return caja.width > 0 && caja.bottom > 0 && caja.top < window.innerHeight
    })
  }
  const mirar = () => {
    if (falta() && Date.now() - inicio < tope) {
      window.requestAnimationFrame(mirar)
      return
    }
    delete raiz.dataset.esperando
    if (alTerminar) alTerminar()
  }
  window.requestAnimationFrame(mirar)
}
