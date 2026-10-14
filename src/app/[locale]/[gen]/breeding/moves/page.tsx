import EggMoveChain from "@/components/breeding/EggMoveChain"
import { GENERATIONS, DEFAULT_GEN } from "@/lib/generations"
import type { Metadata } from "next"

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  return { title: locale === "es" ? "Cadena de cría" : "Breeding chain" }
}

export default async function BreedingMovesPage({
  params,
}: {
  params: Promise<{ locale: string; gen: string }>
}) {
  const { locale, gen: genStr } = await params
  const gen = parseInt(genStr)
  const safeGen = (GENERATIONS as readonly number[]).includes(gen) ? gen : DEFAULT_GEN
  return <EggMoveChain locale={locale} gen={safeGen} />
}
