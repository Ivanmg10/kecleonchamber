import { grupoMt } from "@data/enJuego"
import AnotarReciente from "@/components/AnotarReciente"
import Bloque from "@/components/Bloque"
import CabeceraRegistro from "@/components/CabeceraRegistro"
import { Disponible } from "@/components/Disponible"
import Evolucion from "@/components/Evolucion"
import ObtencionObjeto from "@/components/ObtencionObjeto"
import Sprite from "@/components/Sprite"
import { fichaObjeto, fichaPokemon, indicePokemon, indicePorSlug, objetosPorSlug, tablaMt } from "@/lib/datos"
import { esClaveJuego, JUEGOS, nombreJuego } from "@/lib/juegos"
import { BOLSILLOS, codigoEnJuego, esCodigoMaquina, evolucionesDeObjeto, imagenObjeto, precioCabecera } from "@/lib/objeto"
import s from "./page.module.css"

type Props = { params: Promise<{ juego: string; slug: string }> }

export function generateStaticParams() {
  // Next 16.4.6 duplica Location si genera el 308 en la primera visita.
  // Solo se prerenderizan los alias; las fichas se generan bajo demanda.
  const mt = tablaMt()
  return JUEGOS.flatMap(({ clave }) => {
    const grupo = grupoMt(clave)
    return grupo ? mt[grupo].map(([codigo]) => ({ juego: clave, slug: codigo.toLowerCase() })) : []
  })
}

export async function generateMetadata({ params }: Props) {
  const { juego, slug } = await params
  const objeto = objetosPorSlug().get(slug)
  if (!objeto || !esClaveJuego(juego)) return {}
  return { title: `${objeto.nombre} en ${nombreJuego(juego)}` }
}

export default async function PaginaObjeto({ params }: Props) {
  const { juego, slug } = await params
  if (!esClaveJuego(juego) || (esCodigoMaquina(slug) && codigoEnJuego(slug, juego, tablaMt()))) return null
  const indice = objetosPorSlug().get(slug)
  const objeto = fichaObjeto(slug)
  if (!objeto || !indice) return null

  const edicion = nombreJuego(juego)
  const { nombre, sprite, categoria, descripcion, notas } = objeto
  const etiqueta = BOLSILLOS.find(([clave]) => clave === indice.bolsillo)![1]
  const precio = precioCabecera(objeto, juego)
  const datos: { dt: string; dd: string }[] = [{ dt: "Bolsillo", dd: etiqueta }]
  if (precio !== null) datos.push({ dt: "Precio", dd: precio })
  const img = imagenObjeto({ sprite, mt: objeto.mt?.codigo }, juego)
  const evoluciones = sprite
    ? evolucionesDeObjeto(sprite, juego, () => indicePokemon().map((p) => fichaPokemon(p.slug)), indicePorSlug())
    : []

  return (
    <main className={`${s.page} entra-bloques`}>
      <Disponible juegos={indice.juegos} />
      <AnotarReciente reciente={{
        juego, href: `/${juego}/objetos/${slug}`, nombre, icono: img?.src ?? "lugar",
      }} />
      <CabeceraRegistro variante="item" titulo={nombre} secundaria={categoria ?? "Objeto"} datos={datos} datosEnCompanero
        escenario={<Sprite src={img?.src ?? null} respaldo={img?.respaldo} silueta="objeto" alt="" tam={120} />} />
      <Bloque titulo={`Dónde se consigue en ${edicion}`}>
        <ObtencionObjeto objeto={objeto} juego={juego} />
      </Bloque>
      <Bloque titulo="Descripción">
        {descripcion.split(/\r?\n/).filter((texto) => texto.trim()).map((texto, i) => <p key={i} className={s.texto}>{texto}</p>)}
        {notas.length > 0 && <ul className={s.texto}>{notas.map((nota, i) => <li key={i}>{nota}</li>)}</ul>}
      </Bloque>
      {evoluciones.length > 0 && (
        <Bloque titulo="Hace evolucionar">
          <div className={s.evoluciones}>
            {evoluciones.map((vista) => (
              <Evolucion key={vista.etapas.map(([e]) => e.slug).join(">")} vista={vista} juego={juego} actual="" />
            ))}
          </div>
        </Bloque>
      )}
      <p className="foot">Datos: WikiDex (CC BY-SA 3.0). Sprites: PokeAPI.</p>
    </main>
  )
}
