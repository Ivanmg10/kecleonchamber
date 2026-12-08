import { EstadoCarga, Hueso, Rejilla, Titulo } from "@/components/Esqueleto"
import e from "@/components/Esqueleto.module.css"
import comun from "../../cria.module.css"
import s from "./page.module.css"

export default function CargandoCriaMovimiento() {
  return (
    <main className={comun.page}>
      <EstadoCarga>
        <Hueso ancho={120} className={e.volver} />
        <Titulo ancho="min(440px, 100%)" />
        <div className={s.resultado}>
          <Hueso className={e.cruce} />
          <div className={e.apartado}>
            <Hueso ancho={160} className={e.subseccion} />
            <Rejilla n={8} className={s.parents} forma={e.padre} />
          </div>
        </div>
      </EstadoCarga>
    </main>
  )
}
