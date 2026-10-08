import { notFound } from "next/navigation"
import { BreedingContent } from "@/components/breeding/BreedingContent"
import eggGroups from "@/data/egg-groups.json"
import type { Metadata } from "next"

const VALID_GROUPS = new Set(Object.keys(eggGroups as Record<string, unknown>))

export async function generateMetadata({
  params,
}: {
  params: Promise<{ eggGroup: string }>
}): Promise<Metadata> {
  const { eggGroup } = await params
  // Título estático por ahora; i18n completo se hace en T6.C.
  return { title: `Cría · ${eggGroup.replace(/-/g, " ")}` }
}

export default async function BreedingPage({
  params,
}: {
  params: Promise<{ locale: string; eggGroup: string; gen: string }>
}) {
  const { locale, eggGroup } = await params
  if (!VALID_GROUPS.has(eggGroup)) {
    notFound()
  }
  return <BreedingContent locale={locale} eggGroup={eggGroup} />
}
