/** Tope de espera: si algo no ha llegado, la página sale igual y lo que falte aparece después. */
export const TOPE_ESPERA_PAGINA = 3000

/**
 * Una página no sale hasta que tiene todo lo que se ve al cargarla (#27): las imágenes en pantalla y, con clave
 * y si la página enseña marcas (`[data-marca]` en `<main>`), las marcas del juego (`:root[data-marcas]`, que pone
 * MarcasProvider mientras las pide). La portada y las páginas sin casillas no esperan a `/api/marcas` (#65).
 * Mientras tanto `<main>` está oculto y con las animaciones en pausa (`:root[data-esperando]` en globals.css), así que
 * la entrada empieza con todo pintado: ni sprites que llegan tarde ni pokéballs que cambian de color.
 * También espera a que se carguen las fuentes para evitar que el texto cambie de tamaño tras la entrada.
 *
 * Mira en cada fotograma, no una sola vez, porque lo pendiente cambia: un sprite que falla se cambia por su respaldo y
 * MarcasProvider marca las capturas en el mismo commit que la página nueva. Además sale tras dos fotogramas seguidos
 * de menos de 24 ms: pintar la página nueva cuesta un par de fotogramas largos (render de React, estilos y layout) y,
 * si la entrada empezaba en ellos, se comía su principio y arrancaba a saltos.
 *
 * Autocontenida (sin imports ni variables de fuera) porque el script de inicio la incrusta con `toString()`.
 */
export function esperarPagina(tope: number, alTerminar?: () => void): void {
  const raiz = document.documentElement
  const inicio = Date.now()
  raiz.dataset.esperando = ""
  const falta = () => {
    if (document.fonts && document.fonts.status !== "loaded") return true
    const pagina = document.querySelector("main")
    if (!pagina) return false
    if (raiz.dataset.marcas !== undefined && pagina.querySelector("[data-marca]")) return true
    return Array.from(pagina.querySelectorAll("img")).some((img) => {
      if (img.complete && img.naturalWidth > 0) return false
      const caja = img.getBoundingClientRect()
      return caja.width > 0 && caja.bottom > 0 && caja.top < window.innerHeight
    })
  }
  let anterior = 0
  let estables = 0
  const mirar = (ahora: number) => {
    estables = anterior > 0 && ahora - anterior < 24 ? estables + 1 : 0
    anterior = ahora
    if ((falta() || estables < 2) && Date.now() - inicio < tope) {
      window.requestAnimationFrame(mirar)
      return
    }
    delete raiz.dataset.esperando
    if (alTerminar) alTerminar()
  }
  window.requestAnimationFrame(mirar)
}
