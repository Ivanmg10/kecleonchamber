import { notFound } from "next/navigation"
import { getTranslations } from "next-intl/server"
import MovesContent, { type MoveRow } from "@/components/moves/MovesContent"
import { GENERATIONS } from "@/lib/generations"
import { NATIONAL_MAX } from "@/lib/pokedex-data"
import moveLearners from "@/data/move-learners.json"
import moveData from "@/data/move-data.json"
import pokemonSearch from "@/data/pokemon-search.json"
import type { Metadata } from "next"

interface Lists {
  egg?: string[]
  "level-up"?: string[]
  "level-up-details"?: { slug: string }[]
  machine?: string[]
  tutor?: string[]
}

const LEARNERS = moveLearners as unknown as Record<string, Lists>
const DB = moveData as unknown as Record<string, { type: string; category: string; power: number | null; accuracy: number | null; pp: number | null; nameEs: string }>
const IDS = new Map((pokemonSearch as unknown as { id: number; slug: string }[]).map((p) => [p.slug, p.id]))

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "moves" })
  return { title: t("title") }
}

export default async function MovesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; gen: string }>
  searchParams: Promise<{ q?: string }>
}) {
  const { gen: genStr } = await params
  const { q } = await searchParams
  const gen = parseInt(genStr)
  if (isNaN(gen) || !(GENERATIONS as readonly number[]).includes(gen)) notFound()
  const maxId = NATIONAL_MAX[gen] ?? 721

  const moves: MoveRow[] = []
  for (const [slug, lists] of Object.entries(LEARNERS)) {
    const learners = new Set<string>()
    for (const key of ["egg", "level-up", "machine", "tutor"] as const) {
      for (const s of lists[key] ?? []) {
        const id = IDS.get(s)
        if (id != null && id <= maxId) learners.add(s)
      }
    }
    for (const d of lists["level-up-details"] ?? []) {
      const id = IDS.get(d.slug)
      if (id != null && id <= maxId) learners.add(d.slug)
    }
    if (learners.size === 0) continue
    const info = DB[slug]
    if (!info) continue
    moves.push({
      slug,
      nameEs: info.nameEs ?? slug.replace(/-/g, " "),
      type: info.type,
      category: info.category,
      power: info.power,
      accuracy: info.accuracy,
      pp: info.pp ?? null,
      learners: learners.size,
    })
  }
  moves.sort((a, b) => a.nameEs.localeCompare(b.nameEs, "es"))

  return <MovesContent moves={moves} initialQ={q} />
}
