"use client"

import { useSyncExternalStore } from "react"
import Icono from "./Icono"
import s from "./BotonTema.module.css"

const raiz = () => document.documentElement

function suscribir(aviso: () => void) {
  const observador = new MutationObserver(aviso)
  observador.observe(raiz(), { attributes: true, attributeFilter: ["data-theme"] })
  return () => observador.disconnect()
}

export default function BotonTema() {
  const claro = useSyncExternalStore(
    suscribir,
    () => raiz().dataset.theme === "light",
    () => false,
  )
  function alternar() {
    const tema = claro ? "dark" : "light"
    // Aplica los fondos al instante para mantener el texto legible al cambiar de tema.
    raiz().dataset.sinFundido = ""
    raiz().dataset.theme = tema
    getComputedStyle(raiz()).getPropertyValue("--ground")
    delete raiz().dataset.sinFundido
    try {
      localStorage.setItem("kc:tema", tema)
    } catch {}
  }
  return (
    <button
      type="button"
      className={s.ib}
      onClick={alternar}
      aria-label={claro ? "Cambiar a tema oscuro" : "Cambiar a tema claro"}
    >
      <Icono nombre={claro ? "luna" : "sol"} />
    </button>
  )
}
