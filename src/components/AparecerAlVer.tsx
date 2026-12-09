"use client"

import { useEffect } from "react"

const PASO = 60
const MAX_ESCALONES = 8

/**
 * Los hijos de las listas con `data-al-ver` que quedan bajo el pliegue esperan ocultos y entran al aparecer en
 * pantalla, uno detrás de otro: los que llegan juntos se escalonan 60 ms (#27). Lo que ya se ve al cargar entra con
 * la cascada normal de `.entra`. Sin JS no se oculta nada.
 */
export default function AparecerAlVer() {
  useEffect(() => {
    const abajo = Array.from(document.querySelectorAll<HTMLElement>("[data-al-ver] > *"))
      .filter((el) => el.getBoundingClientRect().top > window.innerHeight)
    for (const el of abajo) el.dataset.oculto = ""
    const observador = new IntersectionObserver((entradas) => {
      let escalon = 0
      for (const { isIntersecting, target } of entradas) {
        if (!isIntersecting || !(target instanceof HTMLElement)) continue
        observador.unobserve(target)
        target.style.setProperty("--retraso", `${Math.min(escalon++, MAX_ESCALONES) * PASO}ms`)
        delete target.dataset.oculto
        target.dataset.visto = ""
      }
    }, { rootMargin: "0px 0px -40px 0px" })
    for (const el of abajo) observador.observe(el)
    return () => observador.disconnect()
  }, [])
  return null
}
