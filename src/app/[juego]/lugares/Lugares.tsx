"use client"

import Link from "next/link"
import { useId, useRef, useState } from "react"
import type { Region } from "@data/tipos"
import ChipTipo from "@/components/ChipTipo"
import EnlaceLugar from "@/components/EnlaceLugar"
import Icono from "@/components/Icono"
import Leyenda from "@/components/Leyenda"
import Pestanas from "@/components/Pestanas"
import type { ClaveJuego } from "@/lib/juegos"
import {
  coincideLugar, gruposPorRegion, nombreRegion, type FilaLugar, type PestanaLugares, type ResumenLugar,
} from "@/lib/listaLugares"
import { cifra } from "@/lib/nombres"
// ponytail: estilos de lista compartidos con Objetos importando su módulo; si un tercer listado los usa, pasarlos a src/components
import o from "../objetos/page.module.css"
import s from "./page.module.css"

type Props = {
  juego: ClaveJuego
  nombreJuego: string
  region: string | null
  subtitulo: string
  principal: Region | null
  pestanas: PestanaLugares[]
}

const indicadores = [
  { campo: "especies", icono: "hierba", texto: "Especies" },
  { campo: "objetos", icono: "suelo", texto: "Objetos" },
  { campo: "entrenadores", icono: "entrenador", texto: "Entrenadores" },
  { campo: "tienda", icono: "tienda", texto: "Tienda" },
] as const

function Dato({ icono, n, singular, plural }: {
  icono: "hierba" | "suelo" | "entrenador"; n: number; singular: string; plural: string
}) {
  if (!n) return null
  return (
    <span className={s.dato}>
      <Icono nombre={icono} />
      <span className="vh">{cifra(n)} {n === 1 ? singular : plural}</span>
      <span aria-hidden="true">{cifra(n)}</span>
    </span>
  )
}

function Resumen({ resumen }: { resumen: ResumenLugar }) {
  switch (resumen.tipo) {
    case "datos":
      return (
        <span className={s.datos}>
          <Dato icono="hierba" n={resumen.especies} singular="Pokémon salvaje" plural="Pokémon salvajes" />
          <Dato icono="suelo" n={resumen.objetos} singular="objeto" plural="objetos" />
          <Dato icono="entrenador" n={resumen.entrenadores} singular="entrenador" plural="entrenadores" />
          {resumen.tienda && <span className={s.dato}><Icono nombre="tienda" /><span className="vh">Tienda</span></span>}
        </span>
      )
    case "lider":
      return (
        <span className={s.lider}>
          <small>Líder</small><b>{resumen.nombre}</b>
          {resumen.tipoLider && <ChipTipo tipo={resumen.tipoLider} pequeno />}
        </span>
      )
    case "sin_datos":
      return <span className={o.nd}>Sin datos en origen</span>
    case "sin_estructurar":
      return <span className={o.nd}>Detalle en la ficha</span>
    case "vacio":
      return null
  }
}

function ListaLugares({ juego, filas, filtrado }: { juego: ClaveJuego; filas: FilaLugar[]; filtrado: boolean }) {
  return (
    <ul className={`${o.filas} ${s.columnas} entra`} role="list" data-filtrado={filtrado || undefined}>
      {filas.map(({ slug, nombre, imagen, resumen }) => {
        const href = `/${juego}/lugares/${slug}`
        return (
          <li className={s.fila} key={slug}>
            <span className={s.nombre}>
              {imagen
                ? <EnlaceLugar href={href} nombre={nombre} imagen={imagen} prefetch={false} />
                : <Link href={href} prefetch={false}>{nombre}</Link>}
            </span>
            <Resumen resumen={resumen} />
          </li>
        )
      })}
    </ul>
  )
}

export default function Lugares({ juego, nombreJuego, region, subtitulo, principal, pestanas }: Props) {
  const id = useId()
  const campo = useRef<HTMLInputElement>(null)
  const [consulta, setConsulta] = useState("")
  const [filtrado, setFiltrado] = useState(false)

  function filtrar(texto: string) {
    setConsulta(texto)
    setFiltrado(true)
  }

  const paneles = pestanas.map(({ id, etiqueta, filas }) => {
    const visibles = filas.filter(f => coincideLugar(f, consulta))
    const items = indicadores.filter(({ campo }) =>
      visibles.some(({ resumen }) => resumen.tipo === "datos" && resumen[campo]))
    const grupos = gruposPorRegion(filas, visibles, principal)
    return {
      id, etiqueta, cuenta: cifra(visibles.length), desactivada: visibles.length === 0,
      contenido: (
        <>
          <Leyenda items={items} />
          {grupos ? grupos.map(({ region, filas }) => (
            <section className={o.grupo} key={region}>
              <h2>{nombreRegion(region)}<span className={o.n}>{cifra(filas.length)}</span></h2>
              <ListaLugares juego={juego} filas={filas} filtrado={filtrado} />
            </section>
          )) : <ListaLugares juego={juego} filas={visibles} filtrado={filtrado} />}
        </>
      ),
    }
  })

  return (
    <>
      <div className={o.cabecera}>
        <div className={s.titulo}><h1>Lugares de {region}</h1><p className={s.sub}>{subtitulo}</p></div>
        <div className={o.filtro}>
          <Icono nombre="filtro" />
          <label htmlFor={id}>Filtrar</label>
          <input ref={campo} id={id} type="search" autoComplete="off" spellCheck={false}
            aria-label={`Filtrar lugares de ${nombreJuego} por nombre`} value={consulta}
            onChange={(evento) => filtrar(evento.target.value)} />
          {consulta && (
            <button type="button" className={o.borrar} aria-label="Borrar filtro"
              onClick={() => { filtrar(""); campo.current?.focus() }}>
              <Icono nombre="cerrar" />
            </button>
          )}
        </div>
      </div>
      <Pestanas paneles={paneles} inicial={pestanas[0].id} siempre />
      {paneles.every(({ desactivada }) => desactivada) && (
        <div className="state" role="status">
          <b>Sin resultados</b>
          Ningún lugar se llama así en {nombreJuego}.
        </div>
      )}
    </>
  )
}
