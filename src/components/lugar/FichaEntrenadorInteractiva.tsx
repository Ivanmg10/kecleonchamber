"use client"

import { useEffect, useId, useRef, useState } from "react"
import Link from "next/link"
import type { Entrenador, PokemonDeEntrenador } from "@data/tipos"
import Sprite from "@/components/Sprite"
import Casilla from "@/components/marcas/Casilla"
import { useMarcas } from "@/components/marcas/MarcasProvider"
import { esperaHover, marcarCierreHover } from "@/lib/esperaHover"
import type { ClaveJuego } from "@/lib/juegos"
import { cifra } from "@/lib/nombres"
import s from "./FichaEntrenador.module.css"

type Imagen = { src: string; respaldo?: string }
type Miembro = PokemonDeEntrenador & { sprite: Imagen | null; spriteObjeto: Imagen | null }
const ABRIR_POPOVER = "kc:entrenador-popover"

function SpriteFicha({ sprite }: { sprite: Imagen | null }) {
  return <Sprite src={sprite?.src ?? null} respaldo={sprite?.respaldo} silueta="entrenador" alt="" tam={80} />
}

export default function FichaEntrenadorInteractiva({ entrenador, equipo, clave, juego, nota, sprite }: {
  entrenador: Entrenador; equipo: Miembro[]; clave: string; juego: ClaveJuego; nota?: string; sprite: Imagen | null
}) {
  const id = useId()
  const { clase, nombre, lider, dinero } = entrenador
  const vencido = useMarcas().tiene("vencido", clave)
  const [abierto, setAbierto] = useState<{ indice: number; fijo: boolean } | null>(null)
  const activo = useRef<HTMLDivElement>(null)
  const espera = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const esperaAbrir = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const estabaAbierto = useRef(false)
  const pulsadoConRaton = useRef(false)

  function cancelarApertura() {
    clearTimeout(esperaAbrir.current)
  }

  useEffect(() => {
    function cancelarSiAbreOtro(evento: Event) {
      if ((evento as CustomEvent<string>).detail !== id) cancelarApertura()
    }
    window.addEventListener(ABRIR_POPOVER, cancelarSiAbreOtro)
    return () => {
      window.removeEventListener(ABRIR_POPOVER, cancelarSiAbreOtro)
      cancelarApertura()
    }
  }, [id])

  function abrir(indice: number, modo: "hover" | "normal" | "fijo" = "normal") {
    cancelarApertura()
    if (modo === "hover" && abierto?.fijo) return
    clearTimeout(espera.current)
    const evento = new CustomEvent(ABRIR_POPOVER, { detail: id, cancelable: modo === "hover" })
    if (!window.dispatchEvent(evento)) return
    setAbierto((actual) => actual?.indice === indice && actual.fijo ? actual : { indice, fijo: modo === "fijo" })
  }

  useEffect(() => {
    if (estabaAbierto.current && !abierto) marcarCierreHover()
    estabaAbierto.current = abierto !== null
    if (!abierto) return
    const { fijo } = abierto
    function cerrarOtro(evento: Event) {
      if ((evento as CustomEvent<string>).detail === id) return
      if (fijo && evento.cancelable) evento.preventDefault()
      else setAbierto(null)
    }
    function cerrarFuera(evento: PointerEvent) {
      if (!activo.current?.contains(evento.target as Node)) setAbierto(null)
    }
    function cerrarConEscape(evento: KeyboardEvent) {
      if (evento.key !== "Escape") return
      if (activo.current?.contains(document.activeElement)) {
        activo.current.querySelector("button")?.focus()
        evento.preventDefault()
      }
      setAbierto(null)
    }
    window.addEventListener(ABRIR_POPOVER, cerrarOtro)
    document.addEventListener("pointerdown", cerrarFuera)
    document.addEventListener("keydown", cerrarConEscape)
    return () => {
      window.removeEventListener(ABRIR_POPOVER, cerrarOtro)
      document.removeEventListener("pointerdown", cerrarFuera)
      document.removeEventListener("keydown", cerrarConEscape)
      clearTimeout(espera.current)
    }
  }, [abierto, id])

  return (
    <article className={`${s.tr} ${abierto ? s.abierta : ""} ${vencido ? s.done : ""}`}>
      <span className={s.who}><SpriteFicha sprite={sprite} /></span>
      <div className={s["tr-top"]}>
        <div>
          <span className={nombre ? s.cls : s.t}>{clase}</span>
          {nombre && <span className={s.t}>{nombre}</span>}
          {lider && <span className={s.pill}>Líder</span>}
        </div>
        <span className={s.money}>{dinero !== null && `${cifra(dinero)} ₽`}</span>
        <Casilla tipo="vencido" clave={clave} etiqueta={`Vencido: ${nombre ? `${clase} ${nombre}` : clase}`} />
      </div>
      <div className={s.team}>
        {equipo.map((miembro, i) => {
          const visible = abierto?.indice === i
          const pop = `${id}-${i}`
          const sexo = miembro.sexo === "macho" ? "♂" : miembro.sexo === "hembra" ? "♀" : null
          const nivel = miembro.nivel !== null ? `Nv. ${miembro.nivel}` : null
          return (
            <div key={i} ref={visible ? activo : undefined}
              onPointerEnter={(evento) => {
                if (evento.pointerType !== "mouse" || abierto?.fijo) return
                cancelarApertura()
                esperaAbrir.current = setTimeout(() => abrir(i, "hover"), abierto ? 0 : esperaHover())
              }}
              onPointerLeave={(evento) => {
                if (evento.pointerType !== "mouse") return
                cancelarApertura()
                if (!visible || abierto.fijo) return
                marcarCierreHover()
                espera.current = setTimeout(() => {
                  if (!activo.current?.contains(document.activeElement)) setAbierto(null)
                }, 120)
              }}
              onBlur={(evento) => {
                if (visible && !abierto.fijo && !evento.currentTarget.contains(evento.relatedTarget)
                  && !evento.currentTarget.matches(":hover")) setAbierto(null)
              }}>
              <button type="button" className={s.mon} aria-expanded={visible} aria-controls={pop}
                aria-label={`${miembro.nombre}${miembro.nivel === null ? "" : `, nivel ${miembro.nivel}`}: ver movimientos`}
                onFocus={(evento) => {
                  if (evento.currentTarget.matches(":focus-visible")) abrir(i)
                }}
                onPointerDown={(evento) => {
                  pulsadoConRaton.current = evento.pointerType === "mouse"
                }}
                onClick={(evento) => {
                  cancelarApertura()
                  const raton = evento.detail > 0 && pulsadoConRaton.current
                  if (visible && (!raton || abierto.fijo)) setAbierto(null)
                  else abrir(i, raton ? "fijo" : "normal")
                }}>
                <Sprite src={miembro.sprite?.src ?? null} respaldo={miembro.sprite?.respaldo} alt="" tam={64} />
                <span>{nivel}{sexo && <em>{sexo}</em>}</span>
              </button>
              <div id={pop} className={s.pop} data-abierta={visible || undefined}>
                <b>{miembro.nombre}{sexo && ` ${sexo}`}{nivel && ` · ${nivel}`}</b>
                {miembro.oscuro && <span className={s["tag-shadow"]}>Oscuro</span>}
                {miembro.movimientos.length > 0 && (
                  <ul role="list">
                    {miembro.movimientos.map(({ slug, nombre }, j) => (
                      <li key={j}>{slug ? <Link href={`/${juego}/movimientos/${slug}`}>{nombre}</Link> : nombre}</li>
                    ))}
                  </ul>
                )}
                {miembro.habilidad && <p>Habilidad: {miembro.habilidad}</p>}
                {miembro.objeto && (
                  <p>Lleva: {miembro.objeto}
                    <Sprite src={miembro.spriteObjeto?.src ?? null} respaldo={miembro.spriteObjeto?.respaldo}
                      silueta="objeto" alt="" tam={30} />
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </div>
      {nota && <p className={s.nota}>{nota}</p>}
    </article>
  )
}
