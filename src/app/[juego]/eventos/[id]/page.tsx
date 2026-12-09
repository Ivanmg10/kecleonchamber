import Link from "next/link"
import { Fragment } from "react"
import { esMarca } from "@data/enJuego"
import type { Evento, PokemonDeEvento, PokemonIndice } from "@data/tipos"
import AnotarReciente from "@/components/AnotarReciente"
import Bloque from "@/components/Bloque"
import CabeceraRegistro from "@/components/CabeceraRegistro"
import ChipTipo from "@/components/ChipTipo"
import { Disponible } from "@/components/Disponible"
import EnlaceVolver from "@/components/EnlaceVolver"
import Icono from "@/components/Icono"
import Sprite from "@/components/Sprite"
import TextoOriginal from "@/components/TextoOriginal"
import { eventoPorId, indicePorSlug } from "@/lib/datos"
import { existeEn, iconosDe, juegosDeEvento, REGIONES, textoFecha } from "@/lib/eventos"
import { esClaveJuego, nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { numero3 } from "@/lib/nombres"
import { iconoMenu, spriteGenerico, spriteJuego } from "@/lib/sprites"
import { limpiarTexto, urlWikidex } from "@/lib/texto"
import lista from "../ListaEventos.module.css"
import s from "./page.module.css"

type Props = { params: Promise<{ juego: string; id: string }> }
const listaJuegos = new Intl.ListFormat("es-ES")
const SEXO = { macho: "Macho", hembra: "Hembra", ambos: "Macho o hembra" }

export async function generateMetadata({ params }: Props) {
  const { juego, id } = await params
  const evento = eventoPorId(id)
  if (!evento || !esClaveJuego(juego) || !existeEn(evento, juego)) return {}
  return { title: `${evento.nombre} en ${nombreJuego(juego)}` }
}

function datosCabecera(pokemon: PokemonDeEvento) {
  return [
    { dt: "Nivel", dd: pokemon.nivelTexto },
    { dt: "Ball", dd: pokemon.ball },
    { dt: "Naturaleza", dd: pokemon.naturaleza },
    { dt: "Habilidad", dd: pokemon.habilidad.join(" / ") },
  ].filter(({ dd }) => Boolean(dd))
}

function FichaReparto({ pokemon, juego, indice }: {
  pokemon: PokemonDeEvento; juego: ClaveJuego; indice: Map<string, PokemonIndice>
}) {
  const { nombre, slug, regiones, movimientos } = pokemon
  const especie = slug ? indice.get(slug) : undefined
  const datos: [string, string | null][] = [
    ["Nivel", pokemon.nivelTexto],
    ["Sexo", pokemon.sexo && SEXO[pokemon.sexo]],
    ["Variocolor", pokemon.variocolor ? "Sí" : null],
    ["Ball", pokemon.ball],
    ["Objeto", pokemon.objeto],
    ["Naturaleza", pokemon.naturaleza],
    ["Habilidad", pokemon.habilidad.join(" / ")],
    ["Cinta", pokemon.cinta],
    ["EO", pokemon.eo.join(" · ")],
  ]
  const regionesTexto = REGIONES.filter(({ clave }) => regiones.includes(clave)).map(({ nombre }) => nombre).join(" · ")

  return (
    <article className={regiones.includes("europa") ? `${s.fi} ${s.me}` : s.fi}>
      <h3>
        {especie && <Sprite src={iconoMenu(especie.nacional, juego)} alt="" tam={32} />}
        {slug ? <Link href={`/${juego}/pokemon/${slug}`}>{nombre}</Link> : nombre}
      </h3>
      <dl>
        {datos.map(([rotulo, valor]) => valor && (
          <Fragment key={rotulo}><dt>{rotulo}</dt><dd>{valor}</dd></Fragment>
        ))}
        {pokemon.id.length > 0 && <><dt>ID</dt><dd className={s.mono}>{pokemon.id.join(" · ")}</dd></>}
        {movimientos.length > 0 && (
          <>
            <dt>Movimientos</dt>
            <dd>
              {movimientos.map(({ slug, nombre }, i) => (
                <Fragment key={i}>
                  {i > 0 && " · "}
                  {slug ? <Link href={`/${juego}/movimientos/${slug}`}>{nombre}</Link> : nombre}
                </Fragment>
              ))}
            </dd>
          </>
        )}
        {regionesTexto && <><dt>Regiones</dt><dd>{regionesTexto}</dd></>}
      </dl>
    </article>
  )
}

function Reparto({ evento, juego, indice }: {
  evento: Evento; juego: ClaveJuego; indice: Map<string, PokemonIndice>
}) {
  const { pokemon, nombre, paginaDedicada, fuente } = evento
  if (!Array.isArray(pokemon)) {
    return <TextoOriginal texto={pokemon.texto} entidad={nombre} juego={juego} titulo={paginaDedicada ?? fuente.titulo} />
  }
  if (!pokemon.length) {
    return <p className="state"><b>Sin Pokémon en el dato</b>WikiDex no lista Pokémon para este evento; el detalle está en la descripción.</p>
  }
  return (
    <div className={s.fichas}>
      {pokemon.map((p, i) => <FichaReparto key={i} pokemon={p} juego={juego} indice={indice} />)}
    </div>
  )
}

export default async function PaginaEvento({ params }: Props) {
  const { juego, id } = await params
  const evento = eventoPorId(id)
  if (!evento || !esClaveJuego(juego) || !existeEn(evento, juego)) return null

  const indice = indicePorSlug()
  const [primerIcono] = iconosDe(evento)
  const escenario = primerIcono && indice.get(primerIcono.slug)
  const unico = Array.isArray(evento.pokemon) && evento.pokemon.length === 1 ? evento.pokemon[0] : undefined
  const especie = unico?.slug ? indice.get(unico.slug) : undefined
  const datosGen = especie?.porGen[evento.gen]
  const tipos = esMarca(datosGen) ? undefined : datosGen?.tipos
  const ediciones = Array.isArray(evento.juegos) && evento.juegos.length
    ? listaJuegos.format(evento.juegos.map(nombreJuego)) : "Sin juego indicado"
  const secundaria = ["Evento", evento.año, ediciones].filter((parte) => parte !== null).join(" · ")
  const ruta = `/${juego}/eventos`
  const edicion = nombreJuego(juego)

  return (
    <main className={`${lista.page} entra-bloques`}>
      <Disponible juegos={juegosDeEvento(evento)} />
      <AnotarReciente reciente={{ juego, href: `${ruta}/${id}`, nombre: evento.nombre,
        icono: primerIcono ? iconoMenu(primerIcono.nacional, juego) : "lugar" }} />
      <div className={s.volver}><EnlaceVolver href={ruta} texto={`Eventos en ${edicion}`} /></div>
      <CabeceraRegistro
        variante="dex"
        escenario={escenario
          ? <Sprite src={spriteJuego(escenario.sprite, juego)} respaldo={spriteGenerico(escenario.sprite)} alt="" tam={128} />
          : <Icono nombre="lugar" className={s.lugar} />}
        titulo={evento.nombre}
        secundaria={secundaria}
        chips={tipos?.map((tipo) => <ChipTipo key={tipo} tipo={tipo} />)}
        datos={unico ? datosCabecera(unico) : []}
        numero={especie && numero3(especie.nacional)}
        rotuloNumero="Nacional"
        ariaNumero={especie && `Número nacional ${especie.nacional}`}
      />
      <Bloque titulo="Descripción">
        <div className={s.prose}>
          {limpiarTexto(evento.descripcion).map((parrafo, i) => <p key={i}>{parrafo}</p>)}
        </div>
      </Bloque>
      <Bloque titulo="Dónde y cuándo">
        <div className={s.regions}>
          {REGIONES.map(({ clave, nombre }) => (
            <div key={clave} className={clave === "europa" ? s.me : undefined}>
              <b>{nombre}</b>{textoFecha(evento.fechas[clave])}
            </div>
          ))}
        </div>
      </Bloque>
      <Bloque titulo="Lo que se recibía">
        <Reparto evento={evento} juego={juego} indice={indice} />
      </Bloque>
      <p className="foot">
        Datos: <a href={urlWikidex(evento.paginaDedicada ?? evento.fuente.titulo)}>WikiDex</a> (CC BY-SA 3.0). Sprites: PokeAPI.
      </p>
    </main>
  )
}
