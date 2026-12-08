import Link from "next/link"
import type { ComponentPropsWithRef, ElementType } from "react"
import EntradaAnimada from "./EntradaAnimada"

export type AtributosEntrada<T extends ElementType> = Omit<
  ComponentPropsWithRef<T>, "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart"
>

export type ElementoEntrada =
  | ({ como?: "div" } & AtributosEntrada<"div">)
  | ({ como: "li" } & AtributosEntrada<"li">)
  | ({ como: "button" } & AtributosEntrada<"button">)
  | ({ como: "enlace" } & AtributosEntrada<typeof Link>)

const LIMITE = 30

export default function Entrada({ indice, ciclo, ...elemento }: ElementoEntrada & { indice: number; ciclo?: string }) {
  if (indice < LIMITE) {
    return <EntradaAnimada key={ciclo} indice={indice} ultima={indice === LIMITE - 1} elemento={elemento} />
  }

  const { como, ...atributos } = elemento
  switch (como) {
    case "enlace": return <Link {...atributos as AtributosEntrada<typeof Link>} />
    case "button": return <button {...atributos as AtributosEntrada<"button">} />
    case "li": return <li {...atributos as AtributosEntrada<"li">} />
    default: return <div {...atributos as AtributosEntrada<"div">} />
  }
}
