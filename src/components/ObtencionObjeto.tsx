import Link from "next/link"
import { enJuego, esMarca } from "@data/enJuego"
import type { Objeto } from "@data/tipos"
import { lugaresPorSlug } from "@/lib/datos"
import { nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { METODOS_OBJETO, precio } from "@/lib/nombres"
import { viasDeObjeto } from "@/lib/objeto"
import { detalleVia } from "@/lib/via"
import EstadoDato from "./EstadoDato"
import Icono from "./Icono"
import TextoOriginal from "./TextoOriginal"
import s from "./ObtencionObjeto.module.css"

function Lugar({ slug, juego }: { slug: string; juego: ClaveJuego }) {
  const lugar = lugaresPorSlug().get(slug)
  if (!lugar) return slug
  return lugar.juegos.includes(juego) ? <Link href={`/${juego}/lugares/${slug}`}>{lugar.nombre}</Link> : lugar.nombre
}

export default function ObtencionObjeto({ objeto, juego }: { objeto: Objeto; juego: ClaveJuego }) {
  const indice = lugaresPorSlug()
  const vias = viasDeObjeto(objeto, juego)
  const tiendas = enJuego(objeto.tiendas, juego)
  const edicion = nombreJuego(juego)
  return (
    <>
      {esMarca(vias) ? (
        vias.estado === "sin_estructurar"
          ? <TextoOriginal texto={vias.texto} entidad={objeto.nombre} juego={juego} titulo={objeto.fuente.titulo} />
          : <EstadoDato marca={vias.estado} frase={vias.estado === "no_disponible"
            ? `No se consigue en ${edicion}.` : `WikiDex no dice dónde se consigue en ${edicion}.`} />
      ) : (
        <ul className={s["obt-list"]}>
          {vias.map(({ metodo, lugares, condicion, texto, precio: importe, moneda }, i) => {
            const etiqueta = METODOS_OBJETO[metodo]
            const nombres = lugares.map(slug => indice.get(slug)?.nombre ?? slug)
            const detalle = detalleVia(texto, condicion, [...nombres, etiqueta.texto])
            return (
              <li key={i}>
                <span className={s.oi}><Icono nombre={etiqueta.icono} titulo={etiqueta.texto} /></span>
                <div>
                  {lugares.length ? (
                    <span className={s.lugares}>
                      {lugares.map((slug, j) => <Lugar key={j} slug={slug} juego={juego} />)}
                    </span>
                  ) : <b>{etiqueta.texto}</b>}
                  {detalle && <small>{detalle}</small>}
                </div>
                {importe != null && moneda && <span className={s.ov}>{precio(importe, moneda)}</span>}
              </li>
            )
          })}
        </ul>
      )}
      {Array.isArray(tiendas) && tiendas.length > 0 && (
        <>
          <h3>En tiendas</h3>
          <ul className={s["obt-list"]}>
            {tiendas.map(({ lugar, tienda, precio: importe, moneda, precioTexto }, i) => (
              <li key={i}>
                <span className={s.oi}><Icono nombre={METODOS_OBJETO.tienda.icono} titulo={METODOS_OBJETO.tienda.texto} /></span>
                <div><span className={s.lugares}><Lugar slug={lugar} juego={juego} /></span><small>{tienda}</small></div>
                <span className={s.ov}>{importe != null && moneda ? precio(importe, moneda) : precioTexto}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
