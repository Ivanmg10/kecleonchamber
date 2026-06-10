"use client"

import { useState, useMemo } from "react"
import { useTranslations } from "next-intl"
import { cn } from "@/lib/utils"
import { VERSION_GEN, VERSION_GRADIENT, GEN_ALL_GAMES } from "@/lib/generations"
import type { ObtainMethods } from "@/lib/obtain"
import { formatLocation } from "@/lib/obtain"
import { ArrowRightLeft, Egg, Repeat, MapPin, Gift, Star } from "lucide-react"

interface Props {
  obtainMethods: ObtainMethods
  selectedGen: number | null
  encounters: { game: string; location: string; method: string }[]
}

export function EncounterSection({ obtainMethods, selectedGen, encounters }: Props) {
  const t = useTranslations("pokemon")
  const [selectedGame, setSelectedGame] = useState<string | null>(null)

  const { evolution, breeding, transfer, locations, gameNotes } = obtainMethods

  const noteMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const gn of gameNotes) {
      map.set(gn.game, gn.note)
    }
    return map
  }, [gameNotes])

  const allGames = selectedGen != null ? (GEN_ALL_GAMES[selectedGen] ?? []) : []

  const activeGame = selectedGame ?? allGames[0] ?? null

  const filteredLocations = (() => {
    if (!activeGame) return locations
    return locations.filter((loc) =>
      encounters.some(
        (e) =>
          e.game === activeGame &&
          formatLocation(e.location) === loc.name &&
          VERSION_GEN[e.game] === selectedGen
      )
    )
  })()

  const activeNote = activeGame ? noteMap.get(activeGame) ?? null : null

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
                  onClick={() =>
                    setSelectedGame(selectedGame === game ? null : game)
                  }
                  className={cn(
                    "rounded-[10px] px-3 py-1 text-xs font-bold capitalize transition-all",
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

      {/* Info lines */}
      <div className="space-y-1.5">
        {evolution && (
          <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm">
            <ArrowRightLeft className="size-4 shrink-0 text-emerald-500" />
            <span>{evolution}</span>
          </div>
        )}
        {breeding && (
          <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm">
            <Egg className="size-4 shrink-0 text-pink-400" />
            <span>{breeding}</span>
          </div>
        )}
        {transfer && (
          <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm">
            <Repeat className="size-4 shrink-0 text-amber-500" />
            <span>{transfer}</span>
          </div>
        )}
      </div>

      {(evolution || breeding || transfer) && (filteredLocations.length > 0 || activeNote) && (
        <hr className="border-border/40" />
      )}

      {/* Game note */}
      {activeNote && (
        <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm">
          <Repeat className="size-4 shrink-0 text-amber-500" />
          <span>{activeNote}</span>
        </div>
      )}

      {/* Locations list */}
      {filteredLocations.length > 0 && (
        <div className="space-y-1">
          {filteredLocations.map((loc) => {
            const isGift = loc.method.toLowerCase() === "gift"
            const isStar = loc.method.toLowerCase() === "only-one"
            return (
              <div
                key={loc.name}
                className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm"
              >
                {isGift ? (
                  <Gift className="size-4 shrink-0 text-blue-400" />
                ) : isStar ? (
                  <Star className="size-4 shrink-0 text-yellow-400" />
                ) : (
                  <MapPin className="size-4 shrink-0 text-red-400" />
                )}
                <span>{loc.name}</span>
                <span className="ml-auto shrink-0 text-[10px] capitalize text-muted-foreground">
                  {isGift ? t("gift") : isStar ? t("unique") : ""}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
