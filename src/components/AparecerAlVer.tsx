"use client"

import { useEffect } from "react"

const PASO = 80
const TOPE_ESCALERA = 1200

/**
 * Cada hijo de las listas con `data-al-ver` espera oculto y entra solo al aparecer en pantalla, en escalera: los que
 * llegan a la vez se escalonan 80 ms en orden de lectura, y con muchos el paso se acorta para que la escalera no pase
 * de 1,2 s (#27). Marca `:root[data-al-ver-listo]` mientras está montado; el CSS de TarjetaMovimiento hace el resto.
 */
export default function AparecerAlVer() {
  useEffect(() => {
    const raiz = document.documentElement
    raiz.dataset.alVerListo = ""
    const observador = new IntersectionObserver((entradas) => {
      const nuevas = entradas.filter((e) => e.isIntersecting).map((e) => e.target as HTMLElement)
      if (nuevas.length === 0) return
      const paso = Math.min(PASO, TOPE_ESCALERA / nuevas.length)
      const base = restoDelBloque(nuevas[0])
      nuevas.forEach((el, i) => {
        observador.unobserve(el)
        el.style.setProperty("--retraso", `${Math.round(base + i * paso)}ms`)
        el.dataset.visto = ""
      })
    }, { rootMargin: "0px 0px -40px 0px" })
    for (const el of document.querySelectorAll("ol[data-al-ver] > *")) observador.observe(el)
    return () => {
      observador.disconnect()
      delete raiz.dataset.alVerListo
    }
  }, [])
  return null
}

/**
 * Lo que le queda a la entrada del bloque de la ficha que contiene la lista (`.entra-bloques > *`), menos un solape
 * de 200 ms: si la escalera empezara a la vez, se haría debajo del fundido del bloque y se vería entrar todo junto.
 */
function restoDelBloque(el: HTMLElement): number {
  const bloque = el.closest(".entra-bloques > *")
  const entrada = bloque?.getAnimations().find((a) => a.playState !== "finished")
  if (!entrada?.effect) return 0
  const fin = Number(entrada.effect.getComputedTiming().endTime ?? 0)
  return Math.max(0, fin - Number(entrada.currentTime ?? 0) - 200)
}
