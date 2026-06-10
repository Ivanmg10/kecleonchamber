import { notFound } from "next/navigation"
import { BreedingContent } from "@/components/breeding/BreedingContent"

export default async function BreedingPage({
  params,
}: {
  params: Promise<{ locale: string; eggGroup: string; gen: string }>
}) {
  const { locale, eggGroup } = await params
  return <BreedingContent locale={locale} eggGroup={eggGroup} />
}

export function generateMetadata({
  params,
}: {
  params: Promise<{ eggGroup: string }>
}) {
  return { title: "Cría Pokémon" }
}
