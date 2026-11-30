import { notFound } from "next/navigation"
import Casilla from "@/components/marcas/Casilla"
import s from "./page.module.css"

// Solo para probar las marcas durante el desarrollo.
export default function PruebaMarcas() {
  if (process.env.NODE_ENV === "production") notFound()
  return (
    <main className={s.main}>
      <h1>Prueba de marcas</h1>
      <Casilla tipo="captura" clave="25" etiqueta="Capturado: Pikachu" />
      <Casilla tipo="recogido" clave="prueba-pocion" etiqueta="Recogido: Poción (prueba)" />
      <Casilla tipo="vencido" clave="prueba-joven" etiqueta="Vencido: Joven (prueba)" />
    </main>
  )
}
