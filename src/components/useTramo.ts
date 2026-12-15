import { useLayoutEffect, useRef, type RefObject } from "react"

export function useTramo(ref: RefObject<HTMLElement | null>, seguir: boolean): void {
  const ultimoElegido = useRef<HTMLElement | null>(null)

  useLayoutEffect(() => {
    const tablist = ref.current
    if (!tablist) return

    const medir = (porResize = false) => {
      const boton = tablist.querySelector<HTMLElement>(':scope > :is([aria-selected="true"], [aria-pressed="true"], [aria-current="page"])')
      if (!boton?.offsetWidth) return
      const ultimo = tablist.lastElementChild as HTMLElement
      tablist.style.setProperty("--pestana-x", `${boton.offsetLeft}px`)
      tablist.style.setProperty("--pestana-w", `${boton.offsetWidth}px`)
      tablist.style.setProperty("--pestana-total", `${ultimo.offsetLeft + ultimo.offsetWidth}px`)
      if (tablist.dataset.listo === undefined) {
        getComputedStyle(tablist).getPropertyValue("--pestana-x")
        tablist.dataset.listo = ""
      }
      if (seguir && (porResize || boton !== ultimoElegido.current)) {
        const izquierda = boton.offsetLeft
        const derecha = izquierda + boton.offsetWidth - tablist.clientWidth
        tablist.scrollLeft = Math.min(izquierda, Math.max(derecha, tablist.scrollLeft))
      }
      ultimoElegido.current = boton
    }

    medir()
    const alRedimensionar = () => medir(true)
    window.addEventListener("resize", alRedimensionar)
    return () => window.removeEventListener("resize", alRedimensionar)
  })
}
