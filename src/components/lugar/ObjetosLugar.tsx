"use client"

import Entrada from "@/components/Entrada"
import { useEffect, useId, useRef, useState } from "react"
import Link from "next/link"
import type { ObjetoEnLugar } from "@data/tipos"
import Bloque from "@/components/Bloque"
import Sprite from "@/components/Sprite"
import Casilla from "@/components/marcas/Casilla"
import { useMarcas } from "@/components/marcas/MarcasProvider"
import { nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { claveMarca, enlaceObjeto } from "@/lib/lugar"
import s from "./ObjetosLugar.module.css"

type Objeto = Omit<ObjetoEnLugar, "sprite"> & { sprite: { src: string; respaldo: string } | null }

function Tarjeta({ objeto, marca, juego, indice }: { objeto: Objeto; marca: string; juego: ClaveJuego; indice: number }) {
  const { nombre, cantidad, descripcion, slug, sprite: img, oculto, recurrente, movimientoMt } = objeto
  const id = useId()
  const titulo = cantidad !== null && cantidad !== 1 ? `${nombre} ×${cantidad}` : nombre
  const href = enlaceObjeto(slug, juego)
  const recogido = useMarcas().tiene("recogido", marca)
  const tarjeta = useRef<HTMLDivElement>(null)
  const textoTitulo = useRef<HTMLSpanElement>(null)
  const textoDescripcion = useRef<HTMLSpanElement>(null)
  const [recortado, setRecortado] = useState(false)

  useEffect(() => {
    const it = tarjeta.current
    function medir() {
      const t = textoTitulo.current
      const w = textoDescripcion.current
      if (!t?.clientWidth || !w) return
      setRecortado(t.scrollWidth > t.clientWidth + 1 || w.scrollHeight > w.clientHeight + 1)
    }

    if (!it) return
    const observador = new ResizeObserver(medir)
    observador.observe(it)
    document.fonts.addEventListener("loadingdone", medir)
    return () => {
      observador.disconnect()
      document.fonts.removeEventListener("loadingdone", medir)
    }
  }, [titulo, descripcion])

  return (
    <Entrada indice={indice} ref={tarjeta} className={`${s.it} ${recortado ? s.clamped : ""} ${recogido ? s.done : ""}`}
      tabIndex={recortado ? 0 : undefined} aria-describedby={recortado ? id : undefined}>
      <span className={s.sprite}>
        <Sprite src={img?.src ?? null} respaldo={img?.respaldo} silueta="objeto" alt="" tam={30} />
      </span>
      <div className={s.texto}>
        <span className={s.t} ref={textoTitulo}>{href ? <Link href={href}>{titulo}</Link> : titulo}</span>
        <span className={s.w} ref={textoDescripcion}>{descripcion}</span>
        {(oculto || recurrente || movimientoMt) && (
          <div className={s.pildoras}>
            {oculto && <span className={s.pill}>Oculto</span>}
            {recurrente && <span className={s.pill}>Recurrente</span>}
            {movimientoMt && <span className={s.pill}>MT: {movimientoMt}</span>}
          </div>
        )}
      </div>
      <Casilla tipo="recogido" clave={marca} etiqueta={`Recogido: ${nombre}`} />
      {recortado && <span className={s.tip} role="tooltip" id={id}><b>{titulo}</b><br />{descripcion}</span>}
    </Entrada>
  )
}

export default function ObjetosLugar({ objetos, slug, juego }: { objetos: Objeto[]; slug: string; juego: ClaveJuego }) {
  return (
    <Bloque titulo={`Objetos en ${nombreJuego(juego)}`}>
      <div className={s.items}>
        {objetos.map((objeto, i) => {
          const marca = claveMarca(slug, i + 1)
          return <Tarjeta key={marca} objeto={objeto} marca={marca} juego={juego} indice={i} />
        })}
      </div>
    </Bloque>
  )
}
