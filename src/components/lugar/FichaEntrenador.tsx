import type { Entrenador } from "@data/tipos"
import { indiceObjetos, indicePorSlug } from "@/lib/datos"
import { spriteEntrenador } from "@/lib/entrenadores"
import type { ClaveJuego } from "@/lib/juegos"
import { imagenObjeto } from "@/lib/objeto"
import { spriteGenerico, spriteJuego } from "@/lib/sprites"
import FichaEntrenadorInteractiva from "./FichaEntrenadorInteractiva"

export function FichaEntrenador({ entrenador, clave, juego, nota }: {
  entrenador: Entrenador; clave: string; juego: ClaveJuego; nota?: string
}) {
  const pokemon = indicePorSlug()
  const objetos = indiceObjetos()
  const equipo = entrenador.equipo.map((miembro) => {
    const sprite = miembro.slug ? pokemon.get(miembro.slug)?.sprite : undefined
    return {
      ...miembro,
      sprite: sprite ? { src: spriteJuego(sprite, juego), respaldo: spriteGenerico(sprite) } : null,
      spriteObjeto: imagenObjeto(objetos.find(({ nombre }) => nombre === miembro.objeto), juego),
    }
  })
  return <FichaEntrenadorInteractiva entrenador={entrenador} equipo={equipo} clave={clave} juego={juego} nota={nota}
    sprite={spriteEntrenador(entrenador.clase, juego)} />
}
