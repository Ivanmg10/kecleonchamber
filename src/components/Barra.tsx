import BarraFija from "./BarraFija"
import BotonTema from "./BotonTema"
import Buscador from "./Buscador"
import ControlJuego from "./ControlJuego"
import MarcaBarra from "./MarcaBarra"
import Pendiente from "./marcas/Pendiente"
import PuntoSesion from "./marcas/PuntoSesion"
import Recientes from "./Recientes"
import type { ClaveJuego } from "@/lib/juegos"
import s from "./Barra.module.css"

/** Sin `juego` (la 404 de una ruta que no es de ningún juego) no hay control de juego. */
export default function Barra({ juego }: { juego?: ClaveJuego }) {
  return (
    <BarraFija>
      <MarcaBarra juego={juego} />
      {juego && <Buscador juego={juego} variante="barra" />}
      <div className={s.right}>
        {juego && <ControlJuego juego={juego} />}
        {juego && <Recientes juego={juego} />}
        {juego && <Pendiente />}
        {juego && <PuntoSesion />}
        <BotonTema />
      </div>
    </BarraFija>
  )
}
