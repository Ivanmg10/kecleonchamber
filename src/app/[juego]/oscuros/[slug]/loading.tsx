import CargandoRegistro from "@/components/CargandoRegistro"
import s from "./page.module.css"

export default function CargandoOscuro() {
  return (
    <main className={s.page}>
      <CargandoRegistro texto="Cargando ficha" />
    </main>
  )
}
