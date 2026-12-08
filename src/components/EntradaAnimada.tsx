"use client"

import Link from "next/link"
import { MotionConfig, motion, useReducedMotion } from "motion/react"
import { button as Boton, div as Bloque, li as Fila } from "motion/react-client"
import { useState, useSyncExternalStore, type ReactNode } from "react"
import type { AtributosEntrada, ElementoEntrada } from "./Entrada"
import s from "./Entrada.module.css"

const EnlaceAnimado = motion.create(Link)
const inicio = { opacity: 0, translate: "0px 6px" }
const fin = { opacity: 1, translate: "0px 0px" }
const curva: [number, number, number, number] = [0.22, 1, 0.36, 1]
const suscribir = () => () => {}
const montajeCliente = () => true
const montajeServidor = () => false

export function ConfiguracionMovimiento({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}

export default function EntradaAnimada({ elemento, indice, ultima }: {
  elemento: ElementoEntrada; indice: number; ultima: boolean
}) {
  const reducir = useReducedMotion()
  const cliente = useSyncExternalStore(suscribir, montajeCliente, montajeServidor)
  // Conserva la decisión del montaje cuando React actualiza el snapshot tras hidratar.
  const [animar] = useState(cliente && !reducir)
  const [pendiente, fijarPendiente] = useState(animar && ultima)
  const { como, ...atributos } = elemento
  const animacion = {
    className: [atributos.className, s.entrada].filter(Boolean).join(" "),
    initial: animar ? inicio : false as const,
    animate: animar ? fin : undefined,
    transition: animar ? { duration: 0.22, delay: indice * 0.02, ease: curva } : undefined,
    "data-entrada-pendiente": (ultima && pendiente) || undefined,
    onAnimationComplete: pendiente ? () => fijarPendiente(false) : undefined,
  }

  switch (como) {
    case "enlace": return <EnlaceAnimado {...atributos as AtributosEntrada<typeof Link>} {...animacion} />
    case "button": return <Boton {...atributos as AtributosEntrada<"button">} {...animacion} />
    case "li": return <Fila {...atributos as AtributosEntrada<"li">} {...animacion} />
    default: return <Bloque {...atributos as AtributosEntrada<"div">} {...animacion} />
  }
}
