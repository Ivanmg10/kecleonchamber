import Link from "next/link"
import { notFound } from "next/navigation"
import type { Evento } from "@data/tipos"
import { Disponible } from "@/components/Disponible"
import Sprite from "@/components/Sprite"
import { eventos } from "@/lib/datos"
import { esTextoDeNoReparto, eventosDe, iconosDe, juegosDeEvento, nivelUnico, REGIONES, repartidoEn, textoFecha } from "@/lib/eventos"
import { esClaveJuego, nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { iconoMenu } from "@/lib/sprites"
import ListaEventos from "./ListaEventos"
import s from "./ListaEventos.module.css"

type Props = { params: Promise<{ juego: string }> }

export const dynamicParams = false

export async function generateMetadata({ params }: Props) {
  const { juego } = await params
  if (!esClaveJuego(juego)) return {}
  return { title: `Eventos en ${nombreJuego(juego)}` }
}

function fila(evento: Evento, juego: ClaveJuego) {
  const iconos = iconosDe(evento)
  const nivel = nivelUnico(evento)

  return {
    regiones: REGIONES.filter(({ clave }) => repartidoEn(evento, clave)).map(({ clave }) => clave),
    enlace: (
      <Link key={evento.id} className={s.ev} href={`/${juego}/eventos/${evento.id}`}>
        <span>
          <b>{evento.nombre}</b>
          {evento.año !== null && <span className={s.games}><span className={s.gtag}>{evento.año}</span></span>}
        </span>
        <span className={s.icons}>
          {iconos.slice(0, 8).map(({ slug, nacional }) =>
            <Sprite key={slug} src={iconoMenu(nacional, juego)} alt="" tam={32} />,
          )}
          {iconos.length > 8 && <em>+{iconos.length - 8}</em>}
          {nivel !== null && <em>nv. {nivel}</em>}
        </span>
        <dl className={s.reg}>
          {REGIONES.map(({ clave, corta, nombre }) => {
            const fecha = evento.fechas[clave]
            const texto = textoFecha(fecha)
            const clase = "estado" in fecha || esTextoDeNoReparto(texto) ? s.no : clave === "europa" ? s.eu : undefined
            return (
              <div className={s.fecha} key={clave}>
                <dt aria-label={nombre}>{corta}</dt>
                <dd className={clase} title={texto}>
                  {texto}
                </dd>
              </div>
            )
          })}
        </dl>
      </Link>
    ),
  }
}

export default async function PaginaEventos({ params }: Props) {
  const { juego } = await params
  if (!esClaveJuego(juego)) notFound()

  const todos = eventos()
  const { conJuego, sinJuego } = eventosDe(juego, todos)
  const total = conJuego.length + sinJuego.length
  if (!total) notFound()

  const edicion = nombreJuego(juego)
  return (
    <main className={s.page}>
      <Disponible juegos={[...new Set(todos.flatMap(juegosDeEvento))]} />
      <h1>Eventos en {edicion}</h1>
      <p className={s.sub}>{total} eventos</p>
      <ListaEventos juego={edicion} facetas={REGIONES} conJuego={conJuego.map((evento) => fila(evento, juego))}
        sinJuego={sinJuego.map((evento) => fila(evento, juego))} />
      <p className="foot">Datos: WikiDex (CC BY-SA 3.0). Sprites: PokeAPI.</p>
    </main>
  )
}
