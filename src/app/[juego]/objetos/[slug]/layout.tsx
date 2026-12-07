import { notFound, permanentRedirect } from "next/navigation"
import { objetosPorSlug, tablaMt } from "@/lib/datos"
import { esClaveJuego } from "@/lib/juegos"
import { codigoEnJuego, esCodigoMaquina } from "@/lib/objeto"

export const dynamicParams = true

export default async function LayoutObjeto({ children, params }: {
  children: React.ReactNode; params: Promise<{ juego: string; slug: string }>
}) {
  const { juego, slug } = await params
  if (!esClaveJuego(juego)) notFound()
  if (esCodigoMaquina(slug) && codigoEnJuego(slug, juego, tablaMt())) {
    permanentRedirect(`/${juego}/mt/${slug}`)
  }
  if (!objetosPorSlug().get(slug)?.juegos.includes(juego)) notFound()
  return children
}
