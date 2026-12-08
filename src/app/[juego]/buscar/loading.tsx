import { EstadoCarga, Hueso, Rejilla } from "@/components/Esqueleto"
import e from "@/components/Esqueleto.module.css"
import s from "./page.module.css"

export default function CargandoBusqueda() {
  return (
    <main className={s.pagina}>
      <EstadoCarga>
        <Hueso className={e.buscador} />
        <Hueso ancho={260} className={`${s.subtitulo} ${e.subtitulo}`} />
        <div className={s.grupo}>
          <Hueso ancho={120} className={e.subseccion} />
          <Rejilla n={3} className={s.filas} forma={e.resultadoPokemon} />
        </div>
        <div className={s.grupo}>
          <Hueso ancho={105} className={e.subseccion} />
          <Rejilla n={3} className={s.filas} forma={e.resultado} />
        </div>
      </EstadoCarga>
    </main>
  )
}
