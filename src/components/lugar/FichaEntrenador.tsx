import type { Entrenador } from "@data/tipos"
import { indiceObjetos, indicePorSlug } from "@/lib/datos"
import { spriteEntrenador } from "@/lib/entrenadores"
import type { ClaveJuego } from "@/lib/juegos"
import { iconoObjeto, spriteGenerico, spriteJuego } from "@/lib/sprites"
import FichaEntrenadorInteractiva from "./FichaEntrenadorInteractiva"

export function FichaEntrenador({ entrenador, clave, juego, nota }: {
  entrenador: Entrenador; clave: string; juego: ClaveJuego; nota?: string
}) {
  const pokemon = indicePorSlug()
  const objetos = indiceObjetos()
  const equipo = entrenador.equipo.map((miembro) => {
    const sprite = miembro.slug ? pokemon.get(miembro.slug)?.sprite : undefined
    const objeto = miembro.objeto && objetos.find(({ nombre }) => nombre === miembro.objeto)?.sprite
    return {
      ...miembro,
      sprite: sprite ? { src: spriteJuego(sprite, juego), respaldo: spriteGenerico(sprite) } : null,
      spriteObjeto: objeto ? iconoObjeto(objeto) : null,
    }
  })
  return <FichaEntrenadorInteractiva entrenador={entrenador} equipo={equipo} clave={clave} juego={juego} nota={nota}
    sprite={spriteEntrenador(entrenador.clase, juego)} />
}
