import Entrada from "@/components/Entrada"
import { notFound } from "next/navigation"
import { Disponible } from "@/components/Disponible"
import Icono from "@/components/Icono"
import { indiceLugares } from "@/lib/datos"
import { esClaveJuego, JUEGOS, juego, nombreJuego } from "@/lib/juegos"
import { lugaresDe, numeroRuta } from "@/lib/lugar"
import { TIPOS_LUGAR } from "@/lib/nombres"
import s from "./page.module.css"

type Props = { params: Promise<{ juego: string }> }

export const dynamicParams = false

export async function generateMetadata({ params }: Props) {
  const { juego: clave } = await params
  if (!esClaveJuego(clave)) return {}
  return { title: `Lugares de ${juego(clave).region}` }
}

export default async function PaginaLugares({ params }: Props) {
  const { juego: clave } = await params
  if (!esClaveJuego(clave)) notFound()
  const indice = indiceLugares()
  const grupos = lugaresDe(indice, clave)
  if (!grupos.length) notFound()

  const { region, gen } = juego(clave)
  const ediciones = JUEGOS.filter((j) => j.region === region && j.gen === gen)
  const subtitulo = new Intl.ListFormat("es", { type: "conjunction" })
    .format(ediciones.map((j) => nombreJuego(j.clave)))

  return (
    <main className={s.page}>
      <Disponible juegos={[...new Set(indice.flatMap(({ juegos }) => juegos))]} />
      <h1>Lugares de {region}</h1>
      <p className={s.sub}>{subtitulo}</p>
      {grupos.map(({ tipo, lugares }) => (
        <section key={tipo} className={s.placegroup}>
          <h2>{TIPOS_LUGAR[tipo].plural}<span>{lugares.length}</span></h2>
          <div className={tipo === "ruta" ? `${s.places} ${s.routes}` : s.places}>
            {lugares.map(({ slug, nombre }, indice) => {
              const numero = tipo === "ruta" ? numeroRuta(nombre) : null
              return (
                <Entrada como="enlace" indice={indice} key={slug} href={`/${clave}/lugares/${slug}`} prefetch={false}
                  aria-label={numero ? nombre : undefined}>
                  {numero ? <span className={s.rno}>{numero}</span> : <><Icono nombre="lugar" />{nombre}</>}
                </Entrada>
              )
            })}
          </div>
        </section>
      ))}
    </main>
  )
}
