"use client"

import Link from "next/link"
import { useId, useRef, useState } from "react"
import type { MetodoObjeto } from "@data/tipos"
import Bloque from "@/components/Bloque"
import ChipTipo from "@/components/ChipTipo"
import Icono from "@/components/Icono"
import Leyenda from "@/components/Leyenda"
import Pestanas from "@/components/Pestanas"
import Sprite from "@/components/Sprite"
import type { ClaveJuego } from "@/lib/juegos"
import { coincideConsulta, gruposPorCategoria, type BolsilloObjetos, type FilaMaquina, type FilaObjeto, type LugarFila } from "@/lib/listaObjetos"
import { cifra, METODOS_OBJETO, precio as formatearPrecio } from "@/lib/nombres"
import MasLugares, { LugarEnlazado } from "./MasLugares"
import s from "./page.module.css"

type Props = { juego: ClaveJuego; nombreJuego: string; bolsillos: BolsilloObjetos[] }

function Lugares({ lugares }: { lugares: LugarFila[] }) {
  if (!lugares.length) return null
  return (
    <>
      <LugarEnlazado {...lugares[0]} />
      {lugares.length > 1 && <MasLugares lugares={lugares.slice(1)} />}
    </>
  )
}

function IconosMetodos({ metodos }: { metodos: MetodoObjeto[] }) {
  const visibles = metodos.length > 4 ? metodos.slice(0, 3) : metodos
  const ocultos = metodos.slice(visibles.length).map(m => METODOS_OBJETO[m].texto)
  return (
    <span className={s.iconos}>
      {visibles.map(m => <Icono key={m} nombre={METODOS_OBJETO[m].icono} titulo={METODOS_OBJETO[m].texto} />)}
      {ocultos.length > 0 && (
        <span className={s.mas} title={ocultos.join(", ")}>
          <span aria-hidden="true">+{ocultos.length}</span>
          <span className="vh">y también {ocultos.slice(0, -1).join(", ")} y {ocultos.at(-1)}</span>
        </span>
      )}
    </span>
  )
}

function ListaObjetos({ juego, filas, filtrado }: { juego: ClaveJuego; filas: FilaObjeto[]; filtrado: boolean }) {
  return (
    <ul className={`${s.filas} entra`} role="list" data-filtrado={filtrado || undefined}>
      {filas.map(({ slug, nombre, imagen, resumen }) => {
        const precio = resumen.tipo === "vias" ? resumen.precio : null
        return (
          <li className={s.fila} key={slug}>
            <Link className={s.objeto} href={`/${juego}/objetos/${slug}`}>
              <Sprite src={imagen?.src ?? null} respaldo={imagen?.respaldo} silueta="objeto" alt="" tam={32} />
              <span className={s.nombre}>{nombre}</span>
            </Link>
            <span className={s.via}>
              {resumen.tipo === "vias" ? (
                <>
                  <IconosMetodos metodos={resumen.metodos} />
                  <span className={s.lugar}><Lugares lugares={resumen.lugares} /></span>
                </>
              ) : (
                <span className={s.nd}>{resumen.tipo === "sin_datos" ? "Sin datos en origen" : "Detalle en la ficha"}</span>
              )}
            </span>
            <span className={s.precio}>{precio ? formatearPrecio(precio.cantidad, precio.moneda) : ""}</span>
          </li>
        )
      })}
    </ul>
  )
}

function ListaMaquinas({ juego, filas, filtrado, ocultas }: {
  juego: ClaveJuego; filas: FilaMaquina[]; filtrado: boolean; ocultas?: boolean
}) {
  if (!filas.length) return null
  return (
    <Bloque titulo={ocultas ? "Máquinas ocultas" : "Máquinas técnicas"} cuenta={cifra(filas.length)}>
      <ul className={`${s.filas} ${s.maquinasLista}${ocultas ? ` ${s.mo}` : ""} entra`}
        role="list" data-filtrado={filtrado || undefined}>
        {filas.map(({ codigo, slug, movimiento, tipo, lugares, precio, medalla }) => (
          <li className={s.fila} key={codigo}>
            <Link className={s.codigo} href={`/${juego}/mt/${slug}`}>{codigo}</Link>
            <span className={s.mov}>
              {movimiento.nombre
                ? <Link href={`/${juego}/movimientos/${movimiento.slug}`}>{movimiento.nombre}</Link>
                : <b>{movimiento.slug}</b>}
              {tipo && <ChipTipo tipo={tipo} pequeno />}
            </span>
            <span className={s.lugar}>
              {lugares === null ? <span className={s.nd}>Sin datos en origen</span> : <Lugares lugares={lugares} />}
            </span>
            {ocultas
              ? <span className={s.medalla}>{medalla ?? ""}</span>
              : <span className={s.precio}>{precio ? formatearPrecio(precio.cantidad, precio.moneda) : ""}</span>}
          </li>
        ))}
      </ul>
    </Bloque>
  )
}

export default function Objetos({ juego, nombreJuego, bolsillos }: Props) {
  const id = useId()
  const campo = useRef<HTMLInputElement>(null)
  const [consulta, setConsulta] = useState("")
  const [filtrado, setFiltrado] = useState(false)

  function filtrar(texto: string) {
    setConsulta(texto)
    setFiltrado(true)
  }

  function coincideMaquina({ codigo, movimiento }: FilaMaquina) {
    return coincideConsulta([codigo, movimiento.nombre ?? movimiento.slug], consulta)
  }

  const paneles = bolsillos.map((bolsillo) => {
    const { id, etiqueta } = bolsillo
    if (bolsillo.tipo === "maquinas") {
      const ocultas = bolsillo.ocultas.filter(coincideMaquina)
      const tecnicas = bolsillo.tecnicas.filter(coincideMaquina)
      const n = ocultas.length + tecnicas.length
      return {
        id, etiqueta, cuenta: cifra(n), desactivada: n === 0,
        contenido: (
          <div className={s.maquinas}>
            <ListaMaquinas juego={juego} filas={ocultas} filtrado={filtrado} ocultas />
            <ListaMaquinas juego={juego} filas={tecnicas} filtrado={filtrado} />
          </div>
        ),
      }
    }

    const visibles = bolsillo.objetos.filter(({ nombre }) => coincideConsulta([nombre], consulta))
    const presentes = new Set(visibles.flatMap(({ resumen }) => resumen.tipo === "vias" ? resumen.metodos : []))
    const items = (Object.keys(METODOS_OBJETO) as MetodoObjeto[]).filter(m => presentes.has(m)).map(m => METODOS_OBJETO[m])
    const grupos = gruposPorCategoria(bolsillo.objetos, visibles)
    return {
      id, etiqueta, cuenta: cifra(visibles.length), desactivada: visibles.length === 0,
      contenido: (
        <>
          <Leyenda items={items} />
          {grupos ? grupos.map(({ categoria, filas }) => (
            <section className={s.grupo} key={categoria}>
              <h2>{categoria}<span className={s.n}>{cifra(filas.length)}</span></h2>
              <ListaObjetos juego={juego} filas={filas} filtrado={filtrado} />
            </section>
          )) : <ListaObjetos juego={juego} filas={visibles} filtrado={filtrado} />}
        </>
      ),
    }
  })

  return (
    <>
      <div className={s.cabecera}>
        <h1>Objetos en {nombreJuego}</h1>
        <div className={s.filtro}>
          <Icono nombre="filtro" />
          <label htmlFor={id}>Filtrar</label>
          <input ref={campo} id={id} type="search" autoComplete="off" spellCheck={false}
            aria-label={`Filtrar objetos de ${nombreJuego} por nombre`} value={consulta}
            onChange={(evento) => filtrar(evento.target.value)} />
          {consulta && (
            <button type="button" className={s.borrar} aria-label="Borrar filtro"
              onClick={() => { filtrar(""); campo.current?.focus() }}>
              <Icono nombre="cerrar" />
            </button>
          )}
        </div>
      </div>
      <Pestanas paneles={paneles} inicial={bolsillos[0].id} siempre />
      {paneles.every(({ desactivada }) => desactivada) && (
        <div className="state" role="status">
          <b>Sin resultados</b>
          Ningún objeto se llama así en {nombreJuego}.
        </div>
      )}
    </>
  )
}
