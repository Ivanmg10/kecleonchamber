import type { Entrenador } from "@data/tipos"
import Bloque from "@/components/Bloque"
import { nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { claveMarca } from "@/lib/lugar"
import { FichaEntrenador } from "./FichaEntrenador"
import s from "./FichaEntrenador.module.css"

export default function Entrenadores({ entrenadores, slug, juego }: {
  entrenadores: Entrenador[]; slug: string; juego: ClaveJuego
}) {
  const fichas = entrenadores.map((entrenador, i) => ({
    entrenador,
    clave: claveMarca(slug, i + 1),
  }))
  const normales = fichas.filter(({ entrenador }) => !entrenador.revancha)
  const revanchas = fichas.filter(({ entrenador }) => entrenador.revancha)

  return (
    <Bloque titulo={`Entrenadores en ${nombreJuego(juego)}`}>
      {normales.length > 0 && (
        <div className={s.trs}>
          {normales.map((ficha) => <FichaEntrenador key={ficha.clave} {...ficha} juego={juego} />)}
        </div>
      )}
      {revanchas.length > 0 && (
        <>
          <h3>Revanchas</h3>
          <div className={s.trs}>
            {revanchas.map((ficha) => <FichaEntrenador key={ficha.clave} {...ficha} juego={juego} />)}
          </div>
        </>
      )}
    </Bloque>
  )
}
