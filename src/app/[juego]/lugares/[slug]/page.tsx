import { Fragment, type ReactNode } from "react"
import Link from "next/link"
import { enJuego, esMarca, genDe } from "@data/enJuego"
import type { Lugar, ObjetoEnLugar, PorJuego } from "@data/tipos"
import AnotarReciente from "@/components/AnotarReciente"
import Bloque from "@/components/Bloque"
import CabeceraRegistro from "@/components/CabeceraRegistro"
import { Disponible } from "@/components/Disponible"
import EnlaceVolver from "@/components/EnlaceVolver"
import EstadoDato from "@/components/EstadoDato"
import Icono from "@/components/Icono"
import ListaLateral from "@/components/ListaLateral"
import explorador from "@/components/ListaLateral.module.css"
import Pestanas from "@/components/Pestanas"
import Sprite from "@/components/Sprite"
import TextoOriginal from "@/components/TextoOriginal"
import VisorImagen from "@/components/VisorImagen"
import Encuentros from "@/components/lugar/Encuentros"
import Entrenadores from "@/components/lugar/Entrenadores"
import ObjetosLugar from "@/components/lugar/ObjetosLugar"
import OscurosLugar from "@/components/lugar/OscurosLugar"
import Tiendas from "@/components/lugar/Tiendas"
import { fichaLugar, indiceLugares, indiceMovimientos, lugaresPorSlug, objetosPorSlug } from "@/lib/datos"
import { esClaveJuego, juego, nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { edificiosDe, hayTiendas, imagenCabecera, lugaresDe, nombreMovimientoLugar, numeroRuta, pestanaInicial } from "@/lib/lugar"
import { TIPOS_LUGAR } from "@/lib/nombres"
import { imagenObjeto } from "@/lib/objeto"
import { catalogoOscuros, esJuegoOscuros } from "@/lib/oscuros"
import s from "./page.module.css"

type Props = { params: Promise<{ juego: string; slug: string }> }
type FichaProps = { ficha: Lugar; clave: ClaveJuego }

export async function generateMetadata({ params }: Props) {
  const { juego: clave, slug } = await params
  const lugar = lugaresPorSlug().get(slug)
  if (!esClaveJuego(clave) || !lugar?.juegos.includes(clave)) return {}
  return { title: `${lugar.nombre} en ${nombreJuego(clave)}` }
}

function CabeceraLugar({ ficha, clave }: FichaProps) {
  const m = ficha.mapas?.[clave]
  const imagen = imagenCabecera(ficha, clave)
  const galeria = m?.plantas.map(p => ({ src: p.ruta, nombre: p.planta ?? ficha.nombre }))
  const cantidad = galeria && galeria.length > 1 ? ` · ${galeria.length} plantas` : ""
  const lugares = lugaresPorSlug()
  const edicion = nombreJuego(clave)
  const datos: { dt: string; dd: ReactNode }[] = []
  const ciudad = lugares.get(ficha.slug)
  const edificios = ciudad ? edificiosDe(ciudad, clave) : []
  if (edificios.length) {
    datos.push({
      dt: "Dentro de la ciudad",
      dd: edificios.map(({ slug, nombre }, i) => (
        <Fragment key={slug}>
          {i > 0 && " · "}
          <Link href={`/${clave}/lugares/${slug}`}>{nombre}</Link>
        </Fragment>
      )),
    })
  }
  if (ficha.conexiones.length) {
    datos.push({
      dt: "Conecta con",
      dd: ficha.conexiones.map(({ slug, nombre }, i) => (
        <Fragment key={i}>
          {i > 0 && " · "}
          {slug && lugares.get(slug)?.juegos.includes(clave)
            ? <Link href={`/${clave}/lugares/${slug}`}>{nombre}</Link>
            : nombre}
        </Fragment>
      )),
    })
  }
  if (ficha.mapa) {
    datos.push({
      dt: "Mapa",
      dd: <VisorImagen src={ficha.mapa} nombre={`Mapa de ${ficha.nombre}`} className={s.enMapa}>Ver en el mapa</VisorImagen>,
    })
  }
  const escenario = typeof imagen === "string" && imagen ? (
    <>
      <VisorImagen className={s.imagen} src={imagen} nombre={ficha.nombre} galeria={galeria}
        etiqueta={`Ver completa: ${ficha.nombre} en ${edicion}${cantidad}`}>
        <Sprite src={imagen} alt="" tam={320} />
        <span>Ver completa{cantidad}</span>
      </VisorImagen>
      {m?.origen === "otro_juego" && <p className={s.origen}>Mapa de {juego(m.juego).nombre}</p>}
    </>
  ) : (
    <div className={s.mapaVacio}><Icono nombre="lugar" /></div>
  )

  return (
    <CabeceraRegistro variante="map" escenario={escenario} titulo={ficha.nombre}
      secundaria={`${TIPOS_LUGAR[ficha.tipo].singular} de ${juego(clave).region}`}
      companero={<>
        {imagen && <VisorImagen className={s.enMapa} src={imagen} nombre={ficha.nombre} galeria={galeria}>Ver completa</VisorImagen>}
        {ficha.mapa && <VisorImagen className={s.enMapa} src={ficha.mapa} nombre={`Mapa de ${ficha.nombre}`}>Ver en el mapa</VisorImagen>}
      </>}
      descripcion={ficha.descripcion} datos={datos}
      numero={numeroRuta(ficha.nombre) ?? undefined} rotuloNumero="Ruta" />
  )
}

function tieneDatos(valor: unknown) {
  return Array.isArray(valor) && valor.length > 0
}

function panel<T>({ ficha, clave }: FichaProps, etiqueta: string, datos: PorJuego<T[]>, render: (filas: T[]) => ReactNode) {
  const enEdicion = enJuego(datos, clave)
  if (enEdicion && !esMarca(enEdicion) && enEdicion.length) return render(enEdicion)
  const edicion = nombreJuego(clave)
  const marca = esMarca(enEdicion) ? enEdicion : { estado: "sin_datos_en_origen" } as const
  return (
    <Bloque titulo={`${etiqueta} en ${edicion}`}>
      {marca.estado === "sin_estructurar"
        ? <TextoOriginal texto={marca.texto} entidad={ficha.nombre} titulo={ficha.fuente.titulo} juego={clave} />
        : <EstadoDato marca={marca.estado} frase={marca.estado === "no_disponible"
          ? `No está en ${edicion}.`
          : `WikiDex no recoge ${etiqueta.toLowerCase()} de este lugar en ${edicion}.`} />}
    </Bloque>
  )
}

function objetosConSprite(filas: ObjetoEnLugar[], clave: ClaveJuego) {
  const objetos = objetosPorSlug()
  const movimientos = indiceMovimientos()
  const gen = genDe(clave)
  return filas.map((fila) => {
    const objeto = fila.slug ? objetos.get(fila.slug) : { sprite: fila.sprite }
    return {
      ...fila,
      sprite: imagenObjeto(objeto, clave),
      movimientoMt: fila.movimientoMt && nombreMovimientoLugar(fila.movimientoMt, gen, movimientos),
    }
  })
}

export default async function PaginaLugar({ params }: Props) {
  const { juego: clave, slug } = await params
  const indice = lugaresPorSlug().get(slug)
  const ficha = fichaLugar(slug)
  if (!esClaveJuego(clave) || !indice?.juegos.includes(clave) || !ficha) return null

  const ruta = `/${clave}/lugares`
  const etiqueta = `Lugares de ${juego(clave).region}`
  const filas = lugaresDe(indiceLugares(), clave).flatMap(({ tipo, lugares }) => lugares.map(({ slug, nombre }) => {
    const numero = numeroRuta(nombre) ?? undefined
    return { clave: slug, href: `${ruta}/${slug}`, nombre, grupo: TIPOS_LUGAR[tipo].plural,
      numero, icono: numero ? undefined : "lugar" }
  }))
  const props = { ficha, clave }
  const orre = esJuegoOscuros(clave) ? clave : null
  const oscuros = orre ? catalogoOscuros(orre).flatMap(({ slug: pokemon, nombre, nacional, apariciones }) =>
    apariciones.filter(({ lugar }) => lugar === slug)
      .map((aparicion) => ({ slug: pokemon, nombre, nacional, aparicion }))) : []
  const encuentros = enJuego(ficha.encuentros, clave)
  const conDatos = {
    osc: oscuros.length > 0,
    enc: tieneDatos(encuentros),
    ent: tieneDatos(enJuego(ficha.entrenadores, clave)),
    obj: tieneDatos(enJuego(ficha.objetos, clave)),
    tie: tieneDatos(enJuego(ficha.tiendas, clave)),
  }
  const mostrarEncuentros = (indice.tipo !== "edificio" || conDatos.enc)
    && (!orre || !esMarca(encuentros) || encuentros.estado !== "sin_datos_en_origen")
  const paneles = [
    ...(orre && oscuros.length ? [{ id: "osc", etiqueta: "Pokémon oscuros",
      contenido: <OscurosLugar filas={oscuros} juego={orre} nombreLugar={ficha.nombre} /> }] : []),
    ...(mostrarEncuentros ? [{ id: "enc", etiqueta: "Encuentros",
      contenido: panel(props, "Encuentros", ficha.encuentros,
        (filas) => <Encuentros encuentros={filas} juego={clave} nombreLugar={ficha.nombre} imagenesZona={ficha.imagenesZona}
          encuentrosDelLugar={Object.values(ficha.encuentros).flatMap((entrada) => Array.isArray(entrada) ? entrada : [])} />) }] : []),
    { id: "ent", etiqueta: "Entrenadores", contenido: panel(props, "Entrenadores", ficha.entrenadores,
      (filas) => <Entrenadores entrenadores={filas} slug={slug} juego={clave} />) },
    { id: "obj", etiqueta: "Objetos", contenido: panel(props, "Objetos", ficha.objetos,
      (filas) => <ObjetosLugar objetos={objetosConSprite(filas, clave)} slug={slug} juego={clave} />) },
    ...(hayTiendas(ficha, clave) ? [{ id: "tie", etiqueta: "Tiendas", contenido: panel(props, "Tiendas", ficha.tiendas,
      (filas) => <Tiendas tiendas={filas} juego={clave} />) }] : []),
  ]
  const orden = paneles.map(panel => panel.id)

  return (
    <main className={explorador.explorer}>
      <Disponible juegos={indice.juegos} />
      <AnotarReciente reciente={{ juego: clave, href: `${ruta}/${slug}`, nombre: ficha.nombre, icono: "lugar" }} />
      <ListaLateral etiqueta={etiqueta} juego={clave} actual={slug} filas={filas} />
      <article id="ficha" tabIndex={-1} className={`${explorador.record} entra-bloques`}>
        <EnlaceVolver href={ruta} texto={etiqueta} />
        <CabeceraLugar {...props} />
        <div className={s.paneles}>
          <Pestanas inicial={pestanaInicial(orden, conDatos)} orden={orden} paneles={paneles} />
        </div>
        <p className="foot">Datos: WikiDex (CC BY-SA 3.0). Sprites: PokeAPI.
          {" "}Entrenadores: Pokémon Showdown.</p>
      </article>
    </main>
  )
}
