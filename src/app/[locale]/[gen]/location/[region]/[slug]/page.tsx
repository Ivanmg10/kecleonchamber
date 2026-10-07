import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getTranslations } from "next-intl/server"
import {
  getLocationByName,
  getLocationAreaByName,
} from "@/lib/api/pokeapi"
import type { LocationAreaData } from "@/lib/api/pokeapi"
import type { LocationDetails } from "@/lib/location-helpers"
import { GEN_LABEL } from "@/lib/generations"
import { LocationContent } from "@/components/location/LocationContent"
import locationDetailsJson from "@/data/location-details.json"
import pokemonSearchJson from "@/data/pokemon-search.json"

interface PageParams {
  locale: string
  gen: string
  region: string
  slug: string
}

export async function generateMetadata({
  params,
}: {
  params: Promise<PageParams>
}): Promise<Metadata> {
  const { locale, slug } = await params
  const t = await getTranslations({ locale, namespace: "location" })
  const location = await getLocationByName(slug)
  if (!location) return { title: t("notFound") }
  return { title: location.names[locale as "es" | "en"] ?? location.names.en }
}

export default async function LocationDetailPage({
  params,
}: {
  params: Promise<PageParams>
}) {
  const { locale, gen: genStr, slug } = await params
  const selectedGen = parseInt(genStr)

  const location = await getLocationByName(slug)
  if (!location) notFound()

  // Fetch all area details (encounters) for this location
  const areaPromises = location.areas.map((a) => getLocationAreaByName(a.slug))
  const areas = (await Promise.all(areaPromises)).filter(
    (a): a is LocationAreaData => a !== null
  )

  const genLabel = GEN_LABEL[selectedGen] ? GEN_LABEL[selectedGen][locale as "es" | "en"] : `Gen ${selectedGen}`

  const locationDetails = (locationDetailsJson as unknown as Record<string, LocationDetails>)[slug] ?? null

  // Resolve national-dex ids for the pokemon shown in encounters server-side,
  // so LocationContent does not need pokemon-search.json (285KB) in its bundle.
  const searchIndex = pokemonSearchJson as unknown as { id: number; slug: string }[]
  const idBySlug = new Map(searchIndex.map((p) => [p.slug, p.id]))
  const pokemonIds: Record<string, number> = {}
  for (const area of areas) {
    for (const pe of area.pokemonEncounters) {
      const id = idBySlug.get(pe.pokemon.slug)
      if (id !== undefined && pokemonIds[pe.pokemon.slug] === undefined) {
        pokemonIds[pe.pokemon.slug] = id
      }
    }
  }

  return (
    <LocationContent
      location={location}
      locationAreas={areas}
      locale={locale}
      selectedGen={selectedGen}
      genLabel={genLabel}
      details={locationDetails}
      pokemonIds={pokemonIds}
    />
  )
}
