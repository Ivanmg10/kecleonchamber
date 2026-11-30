import Link from "next/link"
import Logo from "./Logo"
import { nombreJuego, type ClaveJuego } from "@/lib/juegos"
import s from "./NoEncontrado.module.css"

/** La 404. Con juego, sale en su color y vuelve a su portada; sin juego, vuelve a `/`. */
export default function NoEncontrado({ juego }: { juego?: ClaveJuego }) {
  const nombre = juego && nombreJuego(juego)
  return (
    <main className={juego ? s.nf : `${s.nf} ${s.sinBarra}`}>
      <div>
        <Logo className={s.mark} />
        <h1>Esta página no existe</h1>
        <p>
          {nombre
            ? `Puede que la dirección esté mal escrita o que no exista en ${nombre}.`
            : "Puede que la dirección esté mal escrita."}
        </p>
        <Link className={s.go} href={juego ? `/${juego}` : "/"}>
          {nombre ? `Volver a la portada de ${nombre}` : "Volver a la portada"}
        </Link>
      </div>
    </main>
  )
}
