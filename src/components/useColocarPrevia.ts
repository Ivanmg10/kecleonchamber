import { useEffectEvent, useLayoutEffect, type RefObject } from "react"

export function useColocarPrevia(
  ancla: RefObject<HTMLElement | null>,
  previa: RefObject<HTMLElement | null>,
  abierta: boolean,
): void {
  const alAbrir = useEffectEvent(() => {
    const contenedor = ancla.current
    const tarjeta = previa.current
    const img = tarjeta?.querySelector("img")
    if (!contenedor || !tarjeta || !img) return

    const colocar = () => {
      const r = contenedor.getBoundingClientRect()
      const caja = cajaVisible(contenedor)
      const margen = 8
      const css = getComputedStyle(tarjeta)
      // El mismo hueco cambia de margen al invertir el lado.
      const hueco = parseFloat(tarjeta.dataset.lado === "arriba" ? css.marginBottom : css.marginTop)
      const abajo = caja.bottom - r.bottom - margen - hueco
      const arriba = r.top - caja.top - margen - hueco
      const vertical = parseFloat(css.paddingTop) + parseFloat(css.paddingBottom)
        + parseFloat(css.borderTopWidth) + parseFloat(css.borderBottomWidth)
      const horizontal = parseFloat(css.paddingLeft) + parseFloat(css.paddingRight)
        + parseFloat(css.borderLeftWidth) + parseFloat(css.borderRightWidth)
      const ancho = Math.min(img.naturalWidth, parseFloat(css.maxWidth) - horizontal)
      const altoTarjeta = ancho * img.naturalHeight / img.naturalWidth + vertical

      // Dentro de un contenedor que recorta (el cajón de la Pokédex) la tarjeta se desplaza para caber.
      const sobra = r.left + ancho + horizontal - (caja.right - margen)
      const desvio = sobra > 0 ? Math.max(caja.left + margen - r.left, -sobra) : 0
      if (desvio) tarjeta.style.setProperty("left", `${desvio}px`)
      else tarjeta.style.removeProperty("left")

      const encima = altoTarjeta > abajo && arriba > abajo
      if (encima) tarjeta.setAttribute("data-lado", "arriba")
      else tarjeta.removeAttribute("data-lado")

      const espacio = encima ? arriba : abajo
      if (altoTarjeta > espacio) {
        tarjeta.style.setProperty("--alto-img", `${Math.max(0, espacio - vertical)}px`)
      } else {
        tarjeta.style.removeProperty("--alto-img")
      }
    }

    let frame: number | null = null
    const recolocar = () => {
      if (frame !== null || !img.complete || !img.naturalWidth) return
      frame = requestAnimationFrame(() => {
        frame = null
        colocar()
      })
    }

    if (img.complete && img.naturalWidth) colocar()
    else img.addEventListener("load", colocar, { once: true })

    window.addEventListener("resize", recolocar)
    window.addEventListener("scroll", recolocar, { passive: true, capture: true })
    return () => {
      img.removeEventListener("load", colocar)
      window.removeEventListener("resize", recolocar)
      window.removeEventListener("scroll", recolocar, true)
      if (frame !== null) cancelAnimationFrame(frame)
    }
  })

  useLayoutEffect(() => {
    if (abierta) return alAbrir()
  }, [abierta])
}

// La parte de la pantalla que no recorta ningún antecesor con overflow.
function cajaVisible(elemento: HTMLElement) {
  const caja = { top: 0, left: 0, right: window.innerWidth, bottom: window.innerHeight }
  for (let padre = elemento.parentElement; padre && padre !== document.body; padre = padre.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(padre)
    if (overflowX === "visible" && overflowY === "visible") continue
    const r = padre.getBoundingClientRect()
    caja.top = Math.max(caja.top, r.top)
    caja.left = Math.max(caja.left, r.left)
    caja.right = Math.min(caja.right, r.right)
    caja.bottom = Math.min(caja.bottom, r.bottom)
  }
  return caja
}
