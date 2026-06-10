"use client"

import { useMemo } from "react"
import { useTranslations } from "next-intl"
import { cn } from "@/lib/utils"
import { getGenFromVersionGroup } from "@/lib/generations"
import { TYPE_COLORS, TYPE_NAMES_ES } from "@/lib/pokemon-types"
import type { RawMove } from "@/lib/api/pokeapi"
import moveData from "@/data/move-data.json"

interface MoveInfo {
  type: string
  category: string
  power: number | null
  accuracy: number | null
}

const MOVES: Record<string, MoveInfo> = moveData

interface Props {
  moves: RawMove[]
  methodLabels: Record<string, { es: string; en: string }>
  locale: string
  selectedGen: number | null
}

const METHOD_ORDER = ["level-up", "machine", "egg", "tutor"]

const TYPE_GRADIENT: Record<string, string> = {
  normal: "from-stone-300/60 to-stone-100/30 dark:from-stone-700/60 dark:to-stone-800/30",
  fire: "from-orange-400/30 to-orange-100/10 dark:from-orange-900/50 dark:to-orange-950/20",
  water: "from-blue-400/30 to-blue-100/10 dark:from-blue-900/50 dark:to-blue-950/20",
  electric: "from-amber-300/40 to-amber-50/10 dark:from-amber-800/40 dark:to-amber-950/20",
  grass: "from-emerald-400/30 to-emerald-100/10 dark:from-emerald-900/50 dark:to-emerald-950/20",
  ice: "from-cyan-300/40 to-cyan-50/10 dark:from-cyan-800/40 dark:to-cyan-950/20",
  fighting: "from-red-500/25 to-red-100/10 dark:from-red-900/40 dark:to-red-950/20",
  poison: "from-purple-400/25 to-purple-100/10 dark:from-purple-900/40 dark:to-purple-950/20",
  ground: "from-yellow-500/30 to-yellow-100/10 dark:from-yellow-900/40 dark:to-yellow-950/20",
  flying: "from-indigo-300/30 to-indigo-100/10 dark:from-indigo-800/40 dark:to-indigo-950/20",
  psychic: "from-pink-400/30 to-pink-100/10 dark:from-pink-900/40 dark:to-pink-950/20",
  bug: "from-lime-400/25 to-lime-100/10 dark:from-lime-900/40 dark:to-lime-950/20",
  rock: "from-orange-400/25 to-orange-100/10 dark:from-orange-900/40 dark:to-orange-950/20",
  ghost: "from-violet-500/25 to-violet-100/10 dark:from-violet-900/40 dark:to-violet-950/20",
  dragon: "from-indigo-400/25 to-indigo-100/10 dark:from-indigo-900/40 dark:to-indigo-950/20",
  dark: "from-neutral-500/25 to-neutral-200/10 dark:from-neutral-800/40 dark:to-neutral-950/20",
  steel: "from-zinc-300/40 to-zinc-100/20 dark:from-zinc-800/40 dark:to-zinc-950/20",
  fairy: "from-pink-300/30 to-pink-100/10 dark:from-pink-800/40 dark:to-pink-950/20",
  shadow: "from-neutral-400/25 to-neutral-200/10 dark:from-neutral-800/40 dark:to-neutral-950/20",
  stellar: "from-cyan-300/30 to-pink-300/10 dark:from-cyan-800/40 dark:to-cyan-950/20",
}

const TYPE_BORDER: Record<string, string> = {
  normal: "border-stone-400 dark:border-stone-400",
  fire: "border-orange-400 dark:border-orange-500",
  water: "border-blue-400 dark:border-blue-500",
  electric: "border-amber-400 dark:border-amber-500",
  grass: "border-emerald-400 dark:border-emerald-500",
  ice: "border-cyan-400 dark:border-cyan-500",
  fighting: "border-red-400 dark:border-red-500",
  poison: "border-purple-400 dark:border-purple-500",
  ground: "border-yellow-400 dark:border-yellow-500",
  flying: "border-indigo-300 dark:border-indigo-400",
  psychic: "border-pink-400 dark:border-pink-500",
  bug: "border-lime-400 dark:border-lime-500",
  rock: "border-orange-400 dark:border-orange-500",
  ghost: "border-violet-400 dark:border-violet-500",
  dragon: "border-indigo-400 dark:border-indigo-500",
  dark: "border-neutral-500 dark:border-neutral-600",
  steel: "border-zinc-400 dark:border-zinc-500",
  fairy: "border-pink-300 dark:border-pink-400",
  shadow: "border-neutral-400 dark:border-neutral-500",
  stellar: "border-cyan-400 dark:border-cyan-400",
}

const CATEGORY_LABELS: Record<string, { es: string; en: string }> = {
  physical: { es: "Físico", en: "Physical" },
  special: { es: "Especial", en: "Special" },
  status: { es: "Estado", en: "Status" },
}

function CategoryIcon({ category }: { category: string }) {
  switch (category) {
    case "physical": return <img src="/icons/fisico.png" alt="" className="size-6 shrink-0" />
    case "special": return <img src="/icons/especial.png" alt="" className="size-6 shrink-0" />
    default: return <img src="/icons/status.png" alt="" className="size-6 shrink-0" />
  }
}

export function MovesSection({ moves, methodLabels, locale, selectedGen }: Props) {
  const t = useTranslations("pokemon")
  const isEs = locale === "es"

  const filtered = useMemo(() => {
    if (selectedGen == null) return moves
    return moves.filter((m) =>
      m.versionGroups.some((vg) => getGenFromVersionGroup(vg) === selectedGen)
    )
  }, [moves, selectedGen])

  const grouped = useMemo(() => {
    const g: Record<string, typeof filtered> = {}
    for (const m of filtered) {
      const method = m.method
      if (!g[method]) g[method] = []
      g[method].push(m)
    }
    for (const key of Object.keys(g)) {
      g[key].sort((a, b) => {
        if (a.level != null && b.level != null) return a.level - b.level
        return a.name.localeCompare(b.name)
      })
    }
    return g
  }, [filtered])

  const methods = METHOD_ORDER.filter((m) => grouped[m]?.length)

  if (methods.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        {t("noMoves")}
      </p>
    )
  }

  return (
    <div className="space-y-6">
      {methods.map((method) => (
        <div key={method}>
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-muted-foreground">
            {methodLabels[method]?.[locale as "es" | "en"] ?? method}
            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium">
              {grouped[method].length}
            </span>
          </h3>

          <div className="space-y-1.5 overflow-visible">
            {grouped[method].map((move) => {
              const info = MOVES[move.name]
              const type = info?.type ?? "normal"
              const category = info?.category ?? "status"
              const typeColor = TYPE_COLORS[type] ?? ""
              const typeName = isEs
                ? (TYPE_NAMES_ES[type] ?? type)
                : type
              const gradient = TYPE_GRADIENT[type] ?? ""
              const border = TYPE_BORDER[type] ?? "border-muted"

              return (
                <div
                  key={move.name}
                  className={cn(
                    "flex items-center gap-3 rounded-lg border border-border/30 border-l-[4px] bg-gradient-to-r px-3 py-2.5 transition-all duration-150 hover:shadow-md hover:brightness-95 dark:hover:brightness-110",
                    gradient,
                    border
                  )}
                >
                  {/* Level badge */}
                  <span className="inline-flex h-6 w-9 shrink-0 items-center justify-center rounded-md bg-background/80 text-xs font-bold text-muted-foreground ring-1 ring-border/30 tabular-nums shadow-sm">
                    {move.level ?? "—"}
                  </span>

                  {/* Category icon */}
                  <CategoryIcon category={category} />

                  {/* Move name */}
                  <span className="min-w-0 flex-1">
                    <span className="text-sm font-semibold capitalize">
                      {move.name.replace(/-/g, " ")}
                    </span>
                  </span>

                  {/* Power / Accuracy */}
                  <span className="shrink-0 text-xs text-muted-foreground/70 tabular-nums">
                    {info?.power != null ? (
                      <>
                        <span className="font-medium text-foreground/80">{info.power}</span>
                        {info.accuracy != null && (
                          <span> / <span className="font-medium text-foreground/80">{info.accuracy}</span></span>
                        )}
                      </>
                    ) : (
                      <span className="text-muted-foreground/40">—</span>
                    )}
                  </span>

                  {/* Type badge */}
                  <span className={cn(
                    "shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide shadow-sm",
                    typeColor
                  )}>
                    {typeName}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
