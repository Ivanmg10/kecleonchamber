"use client"

import { useState, useMemo } from "react"
import { useTranslations } from "next-intl"
import { cn } from "@/lib/utils"
import { VERSION_GEN, VERSION_GRADIENT, GEN_ALL_GAMES, DEFAULT_GEN } from "@/lib/generations"
import type { ObtainMethods } from "@/lib/obtain"
import { formatLocation, ENCOUNTER_METHODS } from "@/lib/obtain"
import { resolveLocationUrl } from "@/lib/location-helpers"
import Link from "next/link"
import { useParams } from "next/navigation"

const EGG_GROUP_LABELS: Record<string, { es: string; en: string }> = {
  monster: { es: "Monstruo", en: "Monster" },
  "water1": { es: "Agua 1", en: "Water 1" },
  bug: { es: "Bicho", en: "Bug" },
  flying: { es: "Volador", en: "Flying" },
  ground: { es: "Campo", en: "Field" },
  fairy: { es: "Hada", en: "Fairy" },
  plant: { es: "Planta", en: "Grass" },
  humanshape: { es: "Humanoide", en: "Human-Like" },
  "water3": { es: "Agua 3", en: "Water 3" },
  mineral: { es: "Mineral", en: "Mineral" },
  indeterminate: { es: "Amorfo", en: "Amorphous" },
  "water2": { es: "Agua 2", en: "Water 2" },
  ditto: { es: "Ditto", en: "Ditto" },
  dragon: { es: "Dragón", en: "Dragon" },
  "no-eggs": { es: "Desconocido", en: "Undiscovered" },
}

interface EncounterData {
  game: string
  location: string
  method: string
  minLevel: number
  maxLevel: number
  chance: number
}

interface Props {
  obtainMethods: ObtainMethods
  selectedGen: number | null
  encounters: EncounterData[]
  locale: string
}

function methodStyles(method: string) {
  const m = method.toLowerCase().replace(/\s+/g, "-")
  if (m === "gift") return "text-blue-400"
  if (m === "only-one") return "text-yellow-400"
  if (m.includes("rod")) return "text-cyan-400"
  if (m === "surf") return "text-blue-500"
  if (m === "walk" || m.startsWith("tall-grass") || m.startsWith("dark-grass") || m.startsWith("yellow") || m.startsWith("purple") || m.startsWith("red-")) return "text-green-500"
  if (m === "rock-smash") return "text-orange-500"
  if (m === "headbutt") return "text-emerald-500"
  return "text-muted-foreground"
}

export function EncounterSection({ obtainMethods, selectedGen, encounters, locale }: Props) {
  const [selectedGame, setSelectedGame] = useState<string | null>(null)
  const params = useParams()
  const currentLocale = typeof params?.locale === "string" ? params.locale : locale
  const currentGen = typeof params?.gen === "string" ? parseInt(params.gen) : DEFAULT_GEN

  const { evolution, breeding, transfer, locations, gameNotes, giftDescriptions, eggGroups, hatchCounter, genderRate, genderName } = obtainMethods

  const noteMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const gn of gameNotes) {
      map.set(gn.game, gn.note)
    }
    return map
  }, [gameNotes])

  const allGames = selectedGen != null ? (GEN_ALL_GAMES[selectedGen] ?? []) : []
  const activeGame = selectedGame ?? allGames[0] ?? null

  const filteredLocations = useMemo(() => {
    if (!activeGame) return locations
    return locations
      .map((group) => {
        const filteredDetails = group.details.filter((d) =>
          encounters.some(
            (e) =>
              e.game === activeGame &&
              formatLocation(e.location) === d.area &&
              e.method.toLowerCase().replace(/\s+/g, "-") === group.method
          )
        )
        if (filteredDetails.length === 0) return null
        return {
          method: group.method,
          areas: filteredDetails.map((d) => d.area),
          details: filteredDetails,
        }
      })
      .filter((g): g is { method: string; areas: string[]; details: { area: string; minLevel: number; maxLevel: number; chance: number }[] } => g != null)
  }, [activeGame, locations, encounters])

  const activeNote = activeGame ? noteMap.get(activeGame) ?? null : null
  const specialNote = activeGame ? (giftDescriptions[activeGame] ?? null) : null

  const hasAny = evolution || breeding || transfer || locations.length > 0 || gameNotes.length > 0
  if (!hasAny) return null

  return (
    <div className="space-y-3">
      {/* Game filter */}
      {allGames.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {allGames.map((game) => {
            const grad = VERSION_GRADIENT[game] ?? "from-muted to-muted"
            const isActive = selectedGame === game || (!selectedGame && game === allGames[0])

            return (
              <span
                key={game}
                className={cn(
                  "inline-flex rounded-xl bg-gradient-to-r p-[2px] transition-all",
                  grad,
                  isActive ? "shadow-sm" : "opacity-50 hover:opacity-100"
                )}
              >
                <button
                  onClick={() => setSelectedGame(selectedGame === game ? null : game)}
                  className={cn(
                    "rounded-[10px] px-3 py-1 text-xs font-bold capitalize transition-all cursor-pointer",
                    isActive
                      ? `bg-gradient-to-r ${grad} text-white`
                      : "bg-muted/80 text-muted-foreground hover:bg-accent/60"
                  )}
                >
                  {game.replace(/-/g, " ")}
                </button>
              </span>
            )
          })}
        </div>
      )}

      {(evolution || breeding) && (
        <hr className="border-border/40" />
      )}

      {/* Evolution / Breeding */}
      <div className="space-y-1.5">
        {evolution && (
          <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-sm text-muted-foreground">
            {evolution}
          </div>
        )}
        {breeding && (
          <div className="rounded-lg border border-pink-400/20 bg-pink-400/5 px-3 py-2 text-sm">
            <p className="text-muted-foreground">{breeding}</p>
            {eggGroups.length > 0 && !eggGroups.includes("no-eggs") && (
              <div className="mt-2 space-y-1 border-t border-pink-400/10 pt-2">
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                  <Link
                    href={`/${currentLocale}/${typeof params?.gen === "string" ? params.gen : String(DEFAULT_GEN)}/breeding`}
                    className="font-medium text-foreground/70 transition-colors hover:text-pink-400"
                  >
                    {locale === "es" ? "Grupo" : "Group"}:
                  </Link>
                  {eggGroups.map((g) => {
                    const label = EGG_GROUP_LABELS[g]?.[locale as "es" | "en"] ?? g
                    return (
                      <Link
                        key={g}
                        href={`/${currentLocale}/${typeof params?.gen === "string" ? params.gen : String(DEFAULT_GEN)}/breeding/${g}`}
                        className="rounded-md border border-border/50 bg-muted/30 px-1.5 py-0.5 transition-colors hover:border-pink-400/40 hover:bg-pink-400/5"
                      >
                        {label}
                      </Link>
                    )
                  })}
                </div>
                {hatchCounter != null && (
                  <p className="text-xs text-muted-foreground/70">
                    {locale === "es" ? "Eclosión" : "Hatch"}: {hatchCounter} {locale === "es" ? "ciclos" : "cycles"} (~{hatchCounter * 257} {locale === "es" ? "pasos" : "steps"})
                  </p>
                )}
                <p className="text-xs text-muted-foreground/70">
                  {locale === "es" ? "Sexo" : "Gender"}:{" "}
                  {genderName === "genderless" ? (locale === "es" ? "Sin sexo" : "Genderless") :
                   genderName === "male-only" ? (locale === "es" ? "100% ♂" : "100% ♂") :
                   genderName === "female-only" ? (locale === "es" ? "100% ♀" : "100% ♀") :
                   `${((1 - genderRate / 8) * 100).toFixed(1)}% ♂ / ${((genderRate / 8) * 100).toFixed(1)}% ♀`}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {(((evolution || breeding) && (transfer || (!specialNote && filteredLocations.length > 0) || activeNote || specialNote)) || transfer || activeNote || specialNote || (!specialNote && filteredLocations.length > 0)) && (
        <hr className="border-border/40" />
      )}

      {/* Transfer */}
      {transfer && (
        <div className="rounded-lg border border-purple-500/20 bg-purple-500/5 px-3 py-2 text-sm text-muted-foreground">
          {transfer}
        </div>
      )}

      {/* Special note */}
      {specialNote && (
        <div className="rounded-lg border border-blue-400/30 bg-blue-400/5 px-3 py-2 text-sm text-muted-foreground">
          {specialNote}
        </div>
      )}

      {/* Game note */}
      {activeNote && (
        <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-sm text-muted-foreground">
          {activeNote}
        </div>
      )}

      {/* Locations grouped by method — always open */}
      {!specialNote && filteredLocations.length > 0 && (
        <div className="space-y-1.5">
          {filteredLocations.map((group) => {
            const rawMethod = group.method
            const methodLabel = ENCOUNTER_METHODS[rawMethod]
              ? (ENCOUNTER_METHODS[rawMethod][locale as "es" | "en"] ?? rawMethod)
              : rawMethod.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
            const isGift = rawMethod === "gift" || rawMethod === "only-one"

            return (
              <div key={group.method} className="rounded-lg border bg-card overflow-hidden">
                <div className="flex items-center gap-3 px-3 py-2.5">
                  <span className={cn("shrink-0 font-semibold text-sm", methodStyles(rawMethod))}>
                    {methodLabel}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {group.areas.length}
                  </span>
                </div>

                {isGift ? (
                  <div className="border-t px-3 py-2 text-sm text-muted-foreground">
                    {group.areas.map((area, i) => {
                      const url = resolveLocationUrl(area, currentLocale, currentGen)
                      return (
                        <span key={area}>
                          {i > 0 && ", "}
                          {url ? (
                            <Link href={url} className="hover:text-primary underline-offset-2 hover:underline transition-colors">
                              {area}
                            </Link>
                          ) : area}
                        </span>
                      )
                    })}
                  </div>
                ) : (
                  <div className="border-t">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b text-xs text-muted-foreground">
                          <th className="py-1.5 pl-3 text-left font-medium">
                            {locale === "es" ? "Lugar" : "Location"}
                          </th>
                          <th className="py-1.5 text-center font-medium w-20">
                            {locale === "es" ? "Nivel" : "Level"}
                          </th>
                          <th className="py-1.5 text-center font-medium pr-3 w-20">
                            {locale === "es" ? "Aparición" : "Rate"}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {group.details.map((d, i) => {
                          const url = resolveLocationUrl(d.area, currentLocale, currentGen)
                          return (
                            <tr
                              key={d.area}
                              className={cn(
                                "border-b border-border/30 last:border-0 transition-colors hover:bg-muted/10",
                                i % 2 === 0 ? "bg-transparent" : "bg-muted/5"
                              )}
                            >
                              <td className="py-1.5 pl-3">
                                {url ? (
                                  <Link href={url} className="font-medium capitalize hover:text-primary transition-colors text-sm">
                                    {d.area}
                                  </Link>
                                ) : (
                                  <span className="font-medium capitalize text-sm">{d.area}</span>
                                )}
                              </td>
                              <td className="py-1.5 text-center text-sm tabular-nums text-muted-foreground">
                                {d.minLevel}{d.maxLevel !== d.minLevel ? `-${d.maxLevel}` : ""}
                              </td>
                              <td className="py-1.5 text-center text-sm tabular-nums text-muted-foreground pr-3">
                                {d.chance}%
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
