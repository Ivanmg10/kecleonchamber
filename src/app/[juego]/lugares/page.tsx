import { notFound } from "next/navigation"
import { Disponible } from "@/components/Disponible"
import { fichaLugar, indiceLugares } from "@/lib/datos"
import { esClaveJuego, JUEGOS, juego, nombreJuego } from "@/lib/juegos"
import { pestanasLugares, regionPrincipal } from "@/lib/lugar"
import Lugares from "./Lugares"
// ponytail: estilos de lista compartidos con Objetos importando su módulo; si un tercer listado los usa, pasarlos a src/components
import o from "../objetos/page.module.css"

type Props = { params: Promise<{ juego: string }> }

export const dynamicParams = false

export async function generateMetadata({ params }: Props) {
  const { juego: clave } = await params
  if (!esClaveJuego(clave)) return {}
  return { title: `Lugares de ${juego(clave).region}` }
}

export default async function PaginaLugares({ params }: Props) {
  const { juego: clave } = await params
  if (!esClaveJuego(clave)) notFound()
  const indice = indiceLugares()
  const pestanas = pestanasLugares(indice, clave, fichaLugar)
  if (!pestanas.length) notFound()

  const { region, gen } = juego(clave)
  const ediciones = JUEGOS.filter((j) => j.region === region && j.gen === gen)
  const subtitulo = new Intl.ListFormat("es", { type: "conjunction" })
    .format(ediciones.map((j) => nombreJuego(j.clave)))

  return (
    <main className={o.page}>
      <Disponible juegos={[...new Set(indice.flatMap(({ juegos }) => juegos))]} />
      <Lugares juego={clave} nombreJuego={nombreJuego(clave)} region={region} subtitulo={subtitulo}
        principal={regionPrincipal(clave)} pestanas={pestanas} />
    </main>
  )
}
