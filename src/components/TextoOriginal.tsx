import { nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { limpiarTexto, urlWikidex } from "@/lib/texto"
import s from "./TextoOriginal.module.css"

type Props = { texto: string; entidad: string; juego: ClaveJuego; titulo: string }

export default function TextoOriginal({ texto, entidad, juego, titulo }: Props) {
  return (
    <div className={s.raw}>
      <b>Texto original (sin estructurar)</b>
      <blockquote>
        {limpiarTexto(texto).map((linea, i) => <p key={i}>{linea}</p>)}
      </blockquote>
      <p className={s.fuente}>
        {entidad} en {nombreJuego(juego)}, de <a href={urlWikidex(titulo)} target="_blank" rel="noopener">WikiDex</a>
      </p>
    </div>
  )
}
