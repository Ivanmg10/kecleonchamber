import { notFound } from "next/navigation"
import { catalogoOscuros, esJuegoOscuros } from "@/lib/oscuros"

export const dynamicParams = true

export function generateStaticParams() {
  return []
}

export default async function LayoutOscuro({ children, params }: {
  children: React.ReactNode; params: Promise<{ juego: string; slug: string }>
}) {
  const { juego, slug } = await params
  if (!esJuegoOscuros(juego) || !catalogoOscuros(juego).some((oscuro) => oscuro.slug === slug)) notFound()
  return children
}
