import Entrada from "@/components/Entrada"
import Link from "next/link"
import { notFound } from "next/navigation"
import Buscador from "@/components/Buscador"
import ChipTipo from "@/components/ChipTipo"
import { etiquetaResultado, MiniaturaResultado, numeroResultado } from "@/components/ResultadoBusqueda"
import { aResultado, buscar, MAX_CONSULTA, type Resultado, type TipoResultado } from "@/lib/buscar"
import { esClaveJuego, nombreJuego } from "@/lib/juegos"
import { consultaValida } from "@/lib/texto"
import s from "./page.module.css"

type Props = {
  params: Promise<{ juego: string }>
  searchParams: Promise<{ q?: string | string[] }>
}

const GRUPOS: { titulo: string; tipos: TipoResultado[] }[] = [
  { titulo: "Pokémon", tipos: ["pokemon"] },
  { titulo: "Lugares", tipos: ["lugar"] },
  { titulo: "Objetos y MT/MO", tipos: ["objeto", "mt"] },
  { titulo: "Movimientos", tipos: ["movimiento"] },
  { titulo: "Eventos", tipos: ["evento"] },
  { titulo: "Oscuros", tipos: ["oscuro"] },
]

export const dynamicParams = false

export async function generateMetadata({ params }: Props) {
  const { juego } = await params
  if (!esClaveJuego(juego)) return {}
  return { title: "Buscar" }
}

function Fila({ resultado }: { resultado: Resultado }) {
  const { tipo, nombre, numero, resumen, tipos, href } = resultado
  const pokemon = tipo === "pokemon" || tipo === "oscuro"

  return (
    <Link href={href} prefetch={false} className={pokemon ? `${s.fila} ${s.pokemon}` : s.fila}>
      <MiniaturaResultado resultado={resultado} tam={pokemon ? 64 : 40} className={s.miniatura} />
      <span className={s.nombre}>
        <b>{nombre}</b>
        {numero !== undefined && <> <small>{numeroResultado(numero)}</small></>}
        {pokemon
          ? <span className={s.vias}>{resumen.map((linea, i) => <span key={i}>{linea}</span>)}</span>
          : <span className={s.resumen}>{resumen.join(" / ")}</span>}
      </span>
      {pokemon
        ? !!tipos?.length && <span className={s.tipos}>{tipos.map((tipo) => <ChipTipo key={tipo} tipo={tipo} pequeno />)}</span>
        : <span className={s.etiqueta}>{etiquetaResultado(resultado)}</span>}
    </Link>
  )
}

export default async function PaginaBuscar({ params, searchParams }: Props) {
  const { juego } = await params
  if (!esClaveJuego(juego)) notFound()
  const { q: valor } = await searchParams
  const q = ((Array.isArray(valor) ? valor[0] : valor) ?? "").slice(0, MAX_CONSULTA).trim()
  const lista = consultaValida(q) ? buscar(juego, q).map((entrada) => aResultado(juego, entrada)) : null

  return (
    <main className={s.pagina}>
      <h1 className="vh">Resultados de búsqueda</h1>
      <Buscador key={q} juego={juego} variante="pagina" inicial={q} />
      {lista && (
        <>
          <p className={s.subtitulo} aria-live="polite">
            {lista.length === 1 ? "1 resultado" : `${lista.length} resultados`} para «{q}» en {nombreJuego(juego)}
          </p>
          {lista.length === 0 && <div className="state"><b>Sin resultados</b>Prueba con otro nombre.</div>}
          {GRUPOS.map(({ titulo, tipos }) => {
            const filas = lista.filter(({ tipo }) => tipos.includes(tipo))
            if (!filas.length) return null
            const id = `resultados-${tipos[0]}`
            return (
              <section key={id} className={s.grupo} aria-labelledby={id}>
                <h2 id={id}>{titulo}<small>{filas.length}</small></h2>
                <ul className={s.filas}>
                  {filas.map((resultado, indice) => (
                    <Entrada como="li" indice={indice} ciclo={q} key={resultado.href}><Fila resultado={resultado} /></Entrada>
                  ))}
                </ul>
              </section>
            )
          })}
        </>
      )}
    </main>
  )
}
