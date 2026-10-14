"use client"

import { useState, useMemo } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { ArrowLeft, MapPin, Navigation, MoveUpRight, ChevronDown } from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { fadeUp, staggerContainer, scaleIn } from "@/lib/animations"
import {
  getLocationEnglishName,
  getLocationSpanishName,
  categorizeLocation,
  LOCATION_CATEGORY_LABELS,
  type LocationDetails,
} from "@/lib/location-helpers"
import type { LocationData, LocationAreaData } from "@/lib/api/pokeapi"
import { VERSION_GEN, VERSION_GRADIENT, getGenSpriteUrl, getHomeSpriteUrl } from "@/lib/generations"

interface LocationContentProps {
  location: LocationData
  locationAreas: LocationAreaData[]
  locale: string
  selectedGen: number
  details: LocationDetails | null
  /**
   * National-dex ids per pokemon slug for the encounters shown in this page.
   * Resolved server-side from pokemon-search.json so the (285KB) index does
   * not have to enter the client bundle of location routes.
   */
  pokemonIds: Record<string, number>
}

function methodColor(method: string): string {
  const m = method.replace(/\s+/g, "-")
  if (m === "gift") return "text-blue-400"
  if (m === "only-one") return "text-yellow-400"
  if (m.includes("rod")) return "text-cyan-400"
  if (m === "surf") return "text-blue-500"
  if (m === "walk" || m.startsWith("tall-grass") || m.startsWith("dark-grass") || m.startsWith("yellow") || m.startsWith("purple") || m.startsWith("red-")) return "text-green-500"
  if (m === "rock-smash") return "text-orange-500"
  if (m === "headbutt") return "text-emerald-500"
  return "text-muted-foreground"
}

const METHOD_LABELS: Record<string, { es: string; en: string }> = {
  walk: { es: "A pie", en: "Walking" },
  "old-rod": { es: "Caña vieja", en: "Old Rod" },
  "good-rod": { es: "Caña buena", en: "Good Rod" },
  "super-rod": { es: "Supercaña", en: "Super Rod" },
  surf: { es: "Surf", en: "Surf" },
  "rock-smash": { es: "Golpe roca", en: "Rock Smash" },
  headbutt: { es: "Golpe cabeza", en: "Headbutt" },
  gift: { es: "Regalo", en: "Gift" },
  "only-one": { es: "Único", en: "Only one" },
  "tall-grass": { es: "Hierba alta", en: "Tall grass" },
  "dark-grass": { es: "Hierba oscura", en: "Dark grass" },
  "yellow-flowers": { es: "Flores amarillas", en: "Yellow flowers" },
  "purple-flowers": { es: "Flores moradas", en: "Purple flowers" },
  "red-flowers": { es: "Flores rojas", en: "Red flowers" },
  "rough-terrain": { es: "Terreno escarpado", en: "Rough terrain" },
  fishing: { es: "Pesca", en: "Fishing" },
}

export function LocationContent({
  location,
  locationAreas,
  locale,
  selectedGen,
  details,
  pokemonIds,
}: LocationContentProps) {
  const [selectedArea, setSelectedArea] = useState<string>(locationAreas[0]?.name ?? "")
  // Collapsible state for encounter-method groups. One state object keyed by
  // method; must NOT live inside the .map() callback (Rules of Hooks).
  const [expandedMethods, setExpandedMethods] = useState<Record<string, boolean>>({})

  const category = categorizeLocation(location.slug)
  const categoryLabel = LOCATION_CATEGORY_LABELS[category]?.[locale as "es" | "en"] ?? category
  const regionSlug = location.region?.slug ?? ""
  const isEs = locale === "es"

  // Pick the best image for the selected generation
  const displayImage = (() => {
    if (!details) return null
    const imgs = details.images ?? {}
    const genStr = String(selectedGen)
    if (imgs[genStr]) return imgs[genStr]
    // Fallback: search backwards (gen-1, gen-2...)
    for (let g = selectedGen - 1; g >= 1; g--) {
      if (imgs[String(g)]) return imgs[String(g)]
    }
    // Fallback: search forwards (gen+1, gen+2...)
    for (let g = selectedGen + 1; g <= 6; g++) {
      if (imgs[String(g)]) return imgs[String(g)]
    }
    return details.image
  })()

  const allVersions = useMemo(() => {
    const versions = new Set<string>()
    for (const area of locationAreas) {
      for (const pe of area.pokemonEncounters) {
        for (const v of pe.versions) {
          const gen = VERSION_GEN[v.version]
          if (gen !== selectedGen) continue
          versions.add(v.version)
        }
      }
    }
    return Array.from(versions).sort((a, b) => a.localeCompare(b))
  }, [locationAreas, selectedGen])

  const activeVersion = allVersions[0] ?? ""
  const [selectedVersion, setSelectedVersion] = useState<string>(activeVersion)

  const currentArea = locationAreas.find((a) => a.name === selectedArea)

  // M8: versiones realmente presentes en el AREA actual. selectedVersion solo
  // vale si el area la contiene; al cambiar de area se cae a la primera de la
  // propia area en vez de mostrar "no hay encuentros" falso.
  const areaVersions = useMemo(() => {
    if (!currentArea) return [] as string[]
    const versions = new Set<string>()
    for (const pe of currentArea.pokemonEncounters) {
      for (const v of pe.versions) {
        if (VERSION_GEN[v.version] !== selectedGen) continue
        versions.add(v.version)
      }
    }
    return Array.from(versions).sort((a, b) => a.localeCompare(b))
  }, [currentArea, selectedGen])

  const effectiveVersion = areaVersions.includes(selectedVersion)
    ? selectedVersion
    : areaVersions[0] ?? ""

  // Encounters filtered by selected version
  const filteredEncounters = useMemo(() => {
    if (!currentArea || !effectiveVersion) return []
    return currentArea.pokemonEncounters
      .map((pe) => {
        const filteredVersions = pe.versions.filter((v) => v.version === effectiveVersion)
        if (filteredVersions.length === 0) return null
        return { ...pe, versions: filteredVersions }
      })
      .filter((e): e is NonNullable<typeof e> => e !== null)
  }, [currentArea, effectiveVersion])

  // Group by method
  const encountersByMethod = useMemo(() => {
    const groups: Record<string, { pokemon: string; slug: string; minLevel: number; maxLevel: number; chance: number }[]> = {}
    for (const enc of filteredEncounters) {
      for (const v of enc.versions) {
        for (const d of v.details) {
          if (!groups[d.method]) groups[d.method] = []
          groups[d.method].push({
            pokemon: enc.pokemon.name,
            slug: enc.pokemon.slug,
            minLevel: d.minLevel,
            maxLevel: d.maxLevel,
            chance: d.chance,
          })
        }
      }
    }
    // Sort by method order
    const order = ["walk", "tall-grass", "dark-grass", "rough-terrain", "surf", "old-rod", "good-rod", "super-rod", "rock-smash", "headbutt", "gift", "only-one"]
    return order
      .filter((m) => groups[m])
      .map((m) => ({ method: m, encounters: groups[m] }))
      .concat(
        Object.entries(groups)
          .filter(([m]) => !order.includes(m))
          .map(([method, encounters]) => ({ method, encounters }))
      )
  }, [filteredEncounters])

  return (
    <motion.div
      className="container mx-auto px-4 py-8 max-w-5xl"
      initial="hidden"
      animate="visible"
      variants={staggerContainer}
    >
      <motion.div variants={fadeUp} className="mb-2">
        <Link
          href={`/${locale}/${selectedGen}/location/${regionSlug}`}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          {isEs ? "Volver a la región" : "Back to region"}
        </Link>
      </motion.div>

      <motion.div
        variants={fadeUp}
        className="rounded-2xl border bg-muted/20 backdrop-blur-md p-6 mb-6"
      >
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {isEs ? location.names.es : location.names.en}
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            {location.names.en !== (isEs ? location.names.es : location.names.en) && (
              <span className="text-sm text-muted-foreground">
                {location.names.en}
              </span>
            )}
            <span className={cn(
              "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border",
              "bg-primary/10 border-primary/30 text-primary"
            )}>
              {categoryLabel}
            </span>
            {location.region && (
              <Link
                href={`/${locale}/${selectedGen}/location/${location.region.slug}`}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border bg-muted/50 border-border text-muted-foreground hover:text-foreground transition-colors"
              >
                <MapPin className="h-3 w-3" />
                {location.region.slug.charAt(0).toUpperCase() + location.region.slug.slice(1)}
              </Link>
            )}
          </div>
        </div>

        {/* Two-column layout: image left, info right */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* Left: main image */}
          <div>
            {displayImage ? (
              <motion.div variants={scaleIn}>
                <div className="rounded-xl border bg-muted/5 overflow-hidden">
                  <img
                    src={displayImage}
                    alt={isEs ? location.names.es : location.names.en}
                    className="w-full object-contain"
                    loading="lazy"
                  />
                </div>
              </motion.div>
            ) : (
              <div className="rounded-xl border bg-muted/10 flex items-center justify-center h-48 text-muted-foreground text-sm">
                {isEs ? "Sin imagen" : "No image"}
              </div>
            )}
          </div>

          {/* Right: maps, connections, description */}
          <div className="space-y-4">
            {/* Map + Connections side by side */}
            {(details?.maps.length || details?.connections.length) ? (
              <div className="flex gap-3">
                {/* Maps */}
                {details?.maps && details.maps.length > 0 && (
                  <div className="flex-shrink-0">
                    {details.maps.slice(0, 1).map((mapUrl, i) => (
                      <a
                        key={i}
                        href={mapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group relative block rounded-lg border bg-muted/10 overflow-hidden hover:border-primary/50 transition-colors"
                      >
                        <img
                          src={mapUrl}
                          alt={isEs ? `Mapa de ${location.names.es}` : `Map of ${location.names.en}`}
                          className="h-36 w-auto object-contain p-1"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-foreground/0 group-hover:bg-foreground/5 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                          <div className="bg-background/80 rounded-full p-1.5 shadow-sm">
                            <MoveUpRight className="h-3.5 w-3.5" />
                          </div>
                        </div>
                      </a>
                    ))}
                  </div>
                )}

                {/* Connections */}
                {details?.connections && details.connections.length > 0 && (
                  <div className="flex-1 min-w-0">
                    <h3 className="flex items-center gap-2 text-xs font-semibold mb-2">
                      <Navigation className="h-3.5 w-3.5 text-primary" />
                      {isEs ? "Conexiones" : "Connections"}
                    </h3>
                    <div className="flex flex-col gap-1">
                      {details.connections.map((conn) => (
                        <Link
                          key={`${conn.direction}-${conn.slug}`}
                          href={`/${locale}/${selectedGen}/location/${regionSlug}/${conn.slug}`}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border bg-muted/10 text-xs font-medium hover:bg-muted/30 hover:border-primary/50 transition-colors w-fit"
                        >
                          {conn.direction === "north" && "↑"}
                          {conn.direction === "south" && "↓"}
                          {conn.direction === "east" && "→"}
                          {conn.direction === "west" && "←"}
                          {conn.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : null}

            {/* Description */}
            {details && (details.description || details.text) && (
              <div className="p-3 rounded-xl border bg-muted/10">
                <p className="text-xs leading-relaxed text-foreground/80">
                  {details.description && (
                    <span className="block italic mb-1 text-foreground/70">
                      &ldquo;{details.description}&rdquo;
                    </span>
                  )}
                  {details.text && (
                    <span>{details.text}</span>
                  )}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Area selector */}
        {locationAreas.length > 1 && (
          <div className="mb-4">
            <div className="flex flex-wrap gap-2">
              {locationAreas.map((area) => (
                <button
                  key={area.name}
                  onClick={() => setSelectedArea(area.name)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border",
                    selectedArea === area.name
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-muted/10 border-border hover:border-primary/50"
                  )}
                >
                  {isEs
                    ? getLocationSpanishName(area.name, "es")
                    : getLocationEnglishName(area.name)}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Version filter */}
        {areaVersions.length > 1 && (
          <div className="mb-4">
            <div className="flex flex-wrap gap-1.5">
              {areaVersions.map((v) => {
                const grad = VERSION_GRADIENT[v] ?? "from-muted to-muted"
                const isActive = effectiveVersion === v
                return (
                  <span
                    key={v}
                    className={cn(
                      "inline-flex rounded-xl bg-gradient-to-r p-[2px] transition-all",
                      grad,
                      isActive ? "shadow-sm" : "opacity-50 hover:opacity-100"
                    )}
                  >
                    <button
                      onClick={() => setSelectedVersion(v)}
                      className={cn(
                        "rounded-[10px] px-3 py-1 text-xs font-bold capitalize transition-all cursor-pointer",
                        isActive
                          ? `bg-gradient-to-r ${grad} text-white`
                          : "bg-muted/80 text-muted-foreground hover:bg-accent/60"
                      )}
                    >
                      {v.replace(/-/g, " ")}
                    </button>
                  </span>
                )
              })}
            </div>
          </div>
        )}

        {/* Encounters grouped by method — collapsible */}
        <div>
          <h2 className="text-lg font-semibold mb-3">
            {isEs ? "Pokémon encontrables" : "Encounterable Pokémon"}
          </h2>

          {encountersByMethod.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              {isEs ? "No hay encuentros para esta versión." : "No encounters for this version."}
            </p>
          ) : (
            <div className="space-y-1.5">
              {encountersByMethod.map((group) => {
                const label = METHOD_LABELS[group.method]
                const methodLabel = label?.[locale as "es" | "en"] ?? group.method.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
                const groupKey = group.method

                return (
                  <div
                    key={group.method}
                    className="rounded-lg border bg-card overflow-hidden"
                  >
                    <button
                      onClick={() => setExpandedMethods((s) => ({ ...s, [groupKey]: !s[groupKey] }))}
                      className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-muted/10 transition-colors"
                    >
                      <span className={cn("shrink-0 font-semibold text-sm", methodColor(group.method))}>
                        {methodLabel}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {group.encounters.length}
                      </span>
                      <ChevronDown className={cn(
                        "h-4 w-4 ml-auto text-muted-foreground transition-transform duration-200",
                        !expandedMethods[groupKey] && "-rotate-90"
                      )} />
                    </button>

                    <AnimatePresence initial={false}>
                      {expandedMethods[groupKey] && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2, ease: "easeInOut" }}
                          className="overflow-hidden border-t"
                        >
                        <table className="w-full">
                          <thead>
                            <tr className="border-b text-xs text-muted-foreground">
                              <th className="py-1.5 pl-3 text-left w-14" />
                              <th className="py-1.5 text-left font-medium">
                                {isEs ? "Pokémon" : "Pokémon"}
                              </th>
                              <th className="py-1.5 text-center font-medium w-20">
                                {isEs ? "Nivel" : "Level"}
                              </th>
                              <th className="py-1.5 text-center font-medium pr-3 w-20">
                                {isEs ? "Aparición" : "Rate"}
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {group.encounters.map((enc, i) => {
                              const pokemonId = pokemonIds[enc.slug] ?? null
                              // TD.8: sprite de la generacion activa (antes fijo black-white)
                              const spriteUrl = pokemonId
                                ? getGenSpriteUrl(pokemonId, selectedGen) ?? getHomeSpriteUrl(pokemonId)
                                : ""

                              return (
                                <tr
                                  key={`${enc.slug}-${i}`}
                                  className={cn(
                                    "border-b border-border/30 last:border-0 transition-colors hover:bg-muted/10",
                                    i % 2 === 0 ? "bg-transparent" : "bg-muted/5"
                                  )}
                                >
                                  <td className="py-1.5 pl-3">
                                    {spriteUrl && (
                                      <Link href={`/${locale}/${selectedGen}/pokemon/${enc.slug}`} className="block">
                                        <img
                                          src={spriteUrl}
                                          alt={enc.pokemon}
                                          className="h-10 w-10 object-contain"
                                          loading="lazy"
                                        />
                                      </Link>
                                    )}
                                  </td>
                                  <td className="py-1.5">
                                    <Link
                                      href={`/${locale}/${selectedGen}/pokemon/${enc.slug}`}
                                      className="font-medium capitalize hover:text-primary transition-colors text-sm"
                                    >
                                      {enc.pokemon.replace(/-/g, " ")}
                                    </Link>
                                  </td>
                                  <td className="py-1.5 text-center text-sm tabular-nums text-muted-foreground">
                                    {enc.minLevel === enc.maxLevel ? enc.minLevel : `${enc.minLevel}-${enc.maxLevel}`}
                                  </td>
                                  <td className="py-1.5 text-center text-sm tabular-nums text-muted-foreground pr-3">
                                    {enc.chance}%
                                  </td>
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </motion.div>
                    )}
                    </AnimatePresence>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}
