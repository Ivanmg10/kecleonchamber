import { notFound } from "next/navigation"
import { PokedexContent } from "@/components/pokedex/PokedexContent"
import { GEN_GAMES, GEN_SPRITE_GAME } from "@/lib/generations"
import { GAME_POKEDEX } from "@/lib/pokedex-data"
import { getPokedexByName } from "@/lib/api/pokeapi"
import type { PokedexEntry } from "@/lib/api/pokeapi"
import gameObtainableRaw from "@/data/game-obtainable.json"

const gameObtainableAll = gameObtainableRaw as Record<string, string[]>

export interface RegionalEntry {
  slug: string
  entryNumber: number
}

async function fetchRegionalDexes(gen: number): Promise<Record<string, RegionalEntry[]>> {
  const games = gen >= 1 && gen <= 5
    ? (GEN_GAMES[gen] ?? []).map((g) => g.key)
    : [GEN_SPRITE_GAME[gen]].filter(Boolean)

  const seenDexes = new Set<string>()
  const dexFetches: Promise<{ gameKey: string; entries: RegionalEntry[] }[]>[] = []

  for (const gameKey of games) {
    const mapping = GAME_POKEDEX[gameKey]
    if (!mapping) continue
    const { pokedexNames } = mapping
    const filtered = pokedexNames.filter((n) => !seenDexes.has(n))
    filtered.forEach((n) => seenDexes.add(n))

    dexFetches.push(
      Promise.all(
        pokedexNames.map((name) => getPokedexByName(name))
      ).then((results) => {
        const seen = new Set<string>()
        const entries: RegionalEntry[] = []
        for (const dexEntries of results) {
          for (const e of dexEntries) {
            if (!seen.has(e.slug)) {
              seen.add(e.slug)
              entries.push({ slug: e.slug, entryNumber: e.entryNumber })
            }
          }
        }
        return [{ gameKey, entries }]
      })
    )
  }

  const allResults = await Promise.all(dexFetches)
  const result: Record<string, RegionalEntry[]> = {}
  for (const items of allResults) {
    for (const item of items) {
      result[item.gameKey] = item.entries
    }
  }
  return result
}

export default async function PokedexPage({
  params,
}: {
  params: Promise<{ locale: string; gen: string }>
}) {
  const { locale, gen: genStr } = await params
  const gen = parseInt(genStr)
  if (isNaN(gen) || gen < 1 || gen > 9) {
    notFound()
  }

  const regionalEntries = await fetchRegionalDexes(gen)

  // Slice only the game keys relevant to this gen (Gen 1-5 only)
  const genGameKeys = gen >= 1 && gen <= 5
    ? (GEN_GAMES[gen] ?? []).map(g => g.key)
    : []
  const gameObtainable: Record<string, string[]> = {}
  for (const key of genGameKeys) {
    if (key in gameObtainableAll) gameObtainable[key] = gameObtainableAll[key]
  }

  return (
    <PokedexContent
      locale={locale}
      gen={gen}
      regionalEntries={regionalEntries}
      gameObtainable={gameObtainable}
    />
  )
}

export function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; gen: string }>
}) {
  return {
    title: "Pokédex",
  }
}
