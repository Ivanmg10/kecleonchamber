"use client"

import { useMemo } from "react"
import { useTranslations } from "next-intl"
import { getGenFromVersionGroup } from "@/lib/generations"
import type { RawMove } from "@/lib/api/pokeapi"

interface Props {
  moves: RawMove[]
  methodLabels: Record<string, { es: string; en: string }>
  locale: string
  selectedGen: number | null
}

const METHOD_ORDER = ["level-up", "machine", "egg", "tutor"]

export function MovesSection({ moves, methodLabels, locale, selectedGen }: Props) {
  const t = useTranslations("pokemon")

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
    <div className="space-y-4">
      {methods.map((method) => (
        <div key={method}>
          <h3 className="mb-2 text-sm font-semibold text-muted-foreground">
            {methodLabels[method]?.[locale as "es" | "en"] ?? method}{" "}
            <span className="font-normal text-xs">
              ({grouped[method].length})
            </span>
          </h3>
          <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-3">
            {grouped[method].map((move) => (
              <div
                key={move.name}
                className="flex items-center gap-2 rounded-lg border bg-card px-2.5 py-1.5 text-sm capitalize transition-colors hover:border-ring"
              >
                {move.level != null && (
                  <span className="flex h-5 w-7 shrink-0 items-center justify-center rounded bg-muted text-[10px] font-semibold text-muted-foreground">
                    {move.level}
                  </span>
                )}
                <span className="truncate">{move.name.replace("-", " ")}</span>
              </div>
            ))}
          </div>
        </div>
      ))}

      {filtered.length === 0 && selectedGen != null && (
        <p className="py-6 text-center text-sm text-muted-foreground">
          {t("noMoves")}
        </p>
      )}
    </div>
  )
}
