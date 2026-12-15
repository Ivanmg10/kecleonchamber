import { Fragment, type ReactNode } from "react"
import Link from "next/link"
import { enJuego, esMarca } from "@data/enJuego"
import type { DatosGen, Marca, Pokemon } from "@data/tipos"
import AnotarReciente from "@/components/AnotarReciente"
import CabeceraRegistro from "@/components/CabeceraRegistro"
import Caracteristicas from "@/components/Caracteristicas"
import ChipTipo from "@/components/ChipTipo"
import { Disponible } from "@/components/Disponible"
import EnlaceVolver from "@/components/EnlaceVolver"
import EstadoDato from "@/components/EstadoDato"
import Evolucion from "@/components/Evolucion"
import Facetas from "@/components/Facetas"
import Icono from "@/components/Icono"
import ListaLateral from "@/components/ListaLateral"
import explorador from "@/components/ListaLateral.module.css"
import Obtencion from "@/components/Obtencion"
import AparecerAlVer from "@/components/AparecerAlVer"
import Pestanas from "@/components/Pestanas"
import Sprite from "@/components/Sprite"
import TarjetaMovimiento, { TarjetaMovimientoSinEnlace } from "@/components/TarjetaMovimiento"
import mvd from "@/components/TarjetaMovimiento.module.css"
import TextoOriginal from "@/components/TextoOriginal"
import { fichaPokemon, indiceMovimientos, indicePorSlug, pokedexConFormas } from "@/lib/datos"
import { esClaveJuego, juego, nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { nombreGrupoHuevo, numero3 } from "@/lib/nombres"
import { aprendizajeEn, especialesEn, evolucionEn, juegosDe, type MovFila } from "@/lib/pokemon"
import { iconoMenu, spriteGenerico, spriteJuego } from "@/lib/sprites"
import s from "./page.module.css"

type Props = { params: Promise<{ juego: string; slug: string }> }
type FichaProps = { ficha: Pokemon; clave: ClaveJuego }

const decimal = new Intl.NumberFormat("es", { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const porcentaje = new Intl.NumberFormat("es")

export async function generateMetadata({ params }: Props) {
  const { juego: clave, slug } = await params
  const ficha = fichaPokemon(slug)
  if (!ficha || !esClaveJuego(clave)) return {}
  const nombre = ficha.forma ? `${ficha.nombre} (${ficha.forma})` : ficha.nombre
  return { title: `${nombre} en ${nombreJuego(clave)}` }
}

function atributos(ficha: Pokemon, datos: DatosGen | undefined) {
  const lista = []
  if (datos?.habilidades?.length) {
    lista.push({ dt: "Habilidades", dd: datos.habilidades
      .map(({ nombre, oculta }) => oculta ? `${nombre} (oculta)` : nombre).join(" · ") })
  }
  if (datos?.gruposHuevo?.length) {
    lista.push({ dt: "Grupos huevo", dd: datos.gruposHuevo.map(nombreGrupoHuevo).join(" · ") })
  }
  if (ficha.sexo !== undefined) {
    lista.push({ dt: "Sexo", dd: ficha.sexo === null
      ? "Sin sexo" : `${porcentaje.format(ficha.sexo.macho)} % ♂ / ${porcentaje.format(ficha.sexo.hembra)} % ♀` })
  }
  if (ficha.peso != null) lista.push({ dt: "Peso", dd: `${decimal.format(ficha.peso)} kg` })
  if (ficha.altura != null) lista.push({ dt: "Altura", dd: `${decimal.format(ficha.altura)} m` })
  return lista
}

function DatosPokemon({ ficha, clave, datos }: FichaProps & { datos: DatosGen | undefined }) {
  const evolucion = evolucionEn(ficha.evolucion, clave, indicePorSlug())
  const stats = datos?.stats
  return (
    <>
      <div className={s.evostats}>
        {evolucion && (
          <section className={s.sub}>
            <h2>Evolución</h2>
            <Evolucion vista={evolucion} juego={clave} actual={ficha.slug} />
          </section>
        )}
        {stats && !esMarca(stats) && (
          <section className={s.sub}>
            <h2>Características</h2>
            <Caracteristicas stats={stats} />
          </section>
        )}
      </div>
      {ficha.variantes.length > 0 && (
        <section className={`${s.sub} ${s.variantes}`}>
          <h2>Variantes</h2>
          <div className={s.rejillaVariantes}>
            {ficha.variantes.map(({ nombre, sprite }) => (
              <figure key={sprite}>
                <Sprite src={spriteJuego(sprite, clave)} respaldo={spriteGenerico(sprite)} alt="" tam={64} />
                <figcaption>{nombre}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
    </>
  )
}

function ObtencionPokemon({ ficha, clave }: FichaProps) {
  const edicion = nombreJuego(clave)
  const vias = ficha.obtencion && enJuego(ficha.obtencion, clave)
  const regional = ficha.regional[clave]
  let contenido
  if (!vias || (esMarca(vias) && vias.estado === "sin_datos_en_origen")) {
    contenido = <EstadoDato marca="sin_datos_en_origen" frase={`WikiDex no recoge cómo se consigue ${ficha.nombre} en ${edicion}.`} />
  } else if (esMarca(vias)) {
    contenido = vias.estado === "sin_estructurar"
      ? <TextoOriginal texto={vias.texto} entidad={ficha.nombre} juego={clave} titulo={ficha.fuente.titulo} />
      : <EstadoDato marca={vias.estado} frase={`${ficha.nombre} no se puede conseguir en ${edicion}.`} />
  } else {
    contenido = <Obtencion obtencion={vias} juego={clave} />
  }
  return (
    <>
      <h2>Obtención en {edicion}</h2>
      <div className={s.contenido}>{contenido}</div>
      <p className={s.nota}>Pokédex regional de {edicion}: {regional == null ? "no aparece" : numero3(regional)}</p>
    </>
  )
}

function EstadoMovimientos({ ficha, clave, marca }: FichaProps & { marca: Marca }) {
  if (marca.estado === "sin_estructurar") {
    return <TextoOriginal texto={marca.texto} entidad={ficha.nombre} juego={clave} titulo={ficha.fuente.titulo} />
  }
  const edicion = nombreJuego(clave)
  const frase = marca.estado === "no_disponible"
    ? `${ficha.nombre} no está en ${edicion}.`
    : `WikiDex no recoge los movimientos de ${ficha.nombre} en ${edicion}.`
  return <EstadoDato marca={marca.estado} frase={frase} />
}

type FilaAprendizaje = MovFila & { nivel?: number; codigo?: string }

function MovimientosPokemon({ ficha, clave }: FichaProps) {
  const movs = indiceMovimientos()
  const aprendizaje = aprendizajeEn(ficha, clave, movs)
  const especiales = especialesEn(ficha, clave, movs)
  const partes: { titulo: string; filas: FilaAprendizaje[] | Marca | null }[] = esMarca(aprendizaje) ? [] : [
    { titulo: "Por nivel", filas: aprendizaje.nivel },
    { titulo: "MT y MO", filas: aprendizaje.mt },
    { titulo: "Huevo", filas: aprendizaje.huevo },
    { titulo: "Tutor", filas: aprendizaje.tutor },
  ]
  const bloques = partes.flatMap<{ titulo: string; cantidad?: number; contenido: ReactNode }>(({ titulo, filas }) => {
    if (esMarca(filas)) {
      return [{ titulo, contenido: <EstadoMovimientos ficha={ficha} clave={clave} marca={filas} /> }]
    }
    if (!filas?.length) return []
    return [{
      titulo,
      cantidad: filas.length,
      contenido: (
        <ol className={`${mvd.lista} entra`} role="list" data-al-ver>
          {filas.map((mov, i) => <TarjetaMovimiento key={`${mov.slug}-${i}`} mov={mov} juego={clave}
            izquierda={mov.nivel != null ? { rotulo: "Nv.", valor: String(mov.nivel) }
              : mov.codigo ? { rotulo: "MT", valor: mov.codigo } : undefined} />)}
        </ol>
      ),
    }]
  })
  if (especiales.length > 0) {
    bloques.push({
      titulo: "Especiales",
      cantidad: especiales.length,
      contenido: (
        <ol className={`${mvd.lista} entra`} role="list" data-al-ver>
          {especiales.map(({ mov, nombre, texto }, i) => mov
            ? <TarjetaMovimiento key={i} mov={mov} juego={clave} nota={texto} />
            : <TarjetaMovimientoSinEnlace key={i} nombre={nombre} nota={texto} />)}
        </ol>
      ),
    })
  }
  return (
    <Fragment key={`${clave}/${ficha.slug}`}>
      <AparecerAlVer />
      <h2>Movimientos en {nombreJuego(clave)}</h2>
      {esMarca(aprendizaje) && (
        <div className={s.contenido}><EstadoMovimientos ficha={ficha} clave={clave} marca={aprendizaje} /></div>
      )}
      {bloques.map(({ titulo, cantidad, contenido }, i) => (
        <details className={s.aprendizaje} key={titulo} open={i === 0}>
          <summary className={s.metodo}>
            <h3>{titulo}</h3>
            {cantidad != null && <span className={s.recuento}>{cantidad}</span>}
            <Icono nombre="chevron" className={s.chevron} />
          </summary>
          {contenido}
        </details>
      ))}
    </Fragment>
  )
}

export default async function PaginaPokemon({ params }: Props) {
  const { juego: clave, slug } = await params
  const ficha = fichaPokemon(slug)
  if (!ficha || !esClaveJuego(clave)) return null

  const { gen } = juego(clave)
  const edicion = nombreJuego(clave)
  const porGen = ficha.porGen[gen]
  const datos = esMarca(porGen) ? undefined : porGen
  const numero = numero3(ficha.nacional)
  const ruta = `/${clave}/pokemon`
  return (
    <main className={explorador.explorer}>
      <Disponible juegos={juegosDe(ficha.generacion)} />
      <AnotarReciente reciente={{ juego: clave, href: `${ruta}/${slug}`, nombre: ficha.nombre, icono: iconoMenu(ficha.nacional, clave) }} />
      <ListaLateral etiqueta="Pokédex nacional" juego={clave} actual={ficha.especie}
        filas={pokedexConFormas(clave).map(({ slug, especie, nacional, nombre }) => ({
          clave: especie, href: `/${clave}/pokemon/${slug}`, nombre,
          icono: iconoMenu(nacional, clave), numero: numero3(nacional),
        }))} />
      <article className={`${explorador.record} entra-bloques`}>
        <EnlaceVolver href={`/${clave}/pokedex`} texto="Pokédex nacional" />
        <CabeceraRegistro
          escenario={<Sprite src={spriteJuego(ficha.sprite, clave)} respaldo={spriteGenerico(ficha.sprite)}
            alt={`${ficha.nombre} en ${edicion}`} tam={128} />}
          titulo={ficha.nombre} secundaria={`Pokémon ${ficha.categoria}`}
          chips={datos?.tipos.map((tipo) => <ChipTipo key={tipo} tipo={tipo} />)}
          datos={atributos(ficha, datos)} numero={numero} rotuloNumero="Nacional" ariaNumero={`Número nacional ${numero.slice(1)}`}
        />
        {ficha.formas.length > 1 && (
          <Facetas etiqueta="Formas" className={s.formas}>
            {ficha.formas.map(({ slug: formaSlug, forma }) => (
              <Link key={formaSlug} href={`${ruta}/${formaSlug}`} aria-current={formaSlug === slug ? "page" : undefined}>
                {forma}
              </Link>
            ))}
          </Facetas>
        )}
        <Pestanas inicial="obt" orden={["obt", "mov", "dat"]} paneles={[
          { id: "dat", etiqueta: "Datos", contenido: <DatosPokemon ficha={ficha} clave={clave} datos={datos} /> },
          { id: "obt", etiqueta: "Obtención", contenido: <ObtencionPokemon ficha={ficha} clave={clave} /> },
          { id: "mov", etiqueta: "Movimientos", contenido: <MovimientosPokemon ficha={ficha} clave={clave} /> },
        ]} />
        <p className="foot">
          Datos: WikiDex (CC BY-SA 3.0). Sprites: PokeAPI.
          {" "}Insignias de clase: las de Diamante y Perla, vía Pokémon Showdown.
          {gen <= 3 && " En las tres primeras generaciones la clase física o especial depende del tipo."}
          {(clave === "colosseum" || clave === "xd") && " Sprites de Esmeralda: PokeAPI no tiene los de este juego."}
          {clave === "battle-revolution" && " Sprites de Platino: PokeAPI no tiene los de este juego."}
        </p>
      </article>
    </main>
  )
}
