import { EstadoCarga, Hueso, Rejilla, Titulo } from "@/components/Esqueleto"
import e from "@/components/Esqueleto.module.css"
import bloque from "@/components/Bloque.module.css"
import s from "./page.module.css"

export default function CargandoMaquinas() {
  return (
    <main className={s.page}>
      <EstadoCarga>
        <Titulo ancho="min(450px, 100%)" />
        <div className={bloque.block}>
          <Hueso ancho={220} className={e.subseccion} />
          <Rejilla n={8} className={s.mtl} forma={e.maquina} />
        </div>
      </EstadoCarga>
    </main>
  )
}
