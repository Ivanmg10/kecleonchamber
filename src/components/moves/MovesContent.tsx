"use client"

import { useMemo, useState } from "react"
import { useLocale, useTranslations } from "next-intl"
import { Search } from "lucide-react"
import { cn } from "@/lib/utils"
import { TYPE_COLORS, TYPE_NAMES_ES } from "@/lib/pokemon-types"
import { MOVE_CATEGORY_LABEL } from "@/lib/item-labels"
import { motion } from "framer-motion"
import { fadeUp } from "@/lib/animations"

export interface MoveRow {
  slug: string
  nameEs: string
  type: string
  category: string
  power: number | null
  accuracy: number | null
  pp: number | null
  learners: number
}

const CATS = ["physical", "special", "status"] as const

export default function MovesContent({ moves, initialQ }: { moves: MoveRow[]; initialQ?: string }) {
  const t = useTranslations("moves")
  const locale = useLocale()
  const isEs = locale === "es"
  const [q, setQ] = useState(initialQ ?? "")
  const [type, setType] = useState<string | null>(null)
  const [cat, setCat] = useState<string | null>(null)

  const types = useMemo(() => {
    const s = new Set(moves.map((m) => m.type))
    return [...s].sort()
  }, [moves])

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return moves.filter((m) => {
      if (type && m.type !== type) return false
      if (cat && m.category !== cat) return false
      if (!needle) return true
      return m.slug.includes(needle.replace(/\s+/g, "-")) || m.nameEs.toLowerCase().includes(needle)
    })
  }, [moves, q, type, cat])

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <motion.div variants={fadeUp} initial="hidden" animate="visible">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      </motion.div>

      <div className="mt-6 space-y-3">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("search")}
            className="h-10 w-full rounded-xl border border-border bg-card pl-9 pr-4 text-sm outline-none transition-all placeholder:text-muted-foreground/60 focus:border-ring focus:ring-2 focus:ring-ring/20"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CATS.map((c) => (
            <button
              key={c}
              onClick={() => setCat(cat === c ? null : c)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                cat === c ? "border-primary/50 bg-primary/10 text-primary" : "border-border/50 bg-muted/10 text-muted-foreground hover:text-foreground"
              )}
            >
              {MOVE_CATEGORY_LABEL[c][locale as "es" | "en"]}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setType(null)}
            className={cn("rounded-full border px-3 py-1 text-xs font-medium", !type ? "border-primary/50 bg-primary/10 text-primary" : "border-border/50 bg-muted/10 text-muted-foreground")}
          >
            {t("all")}
          </button>
          {types.map((ty) => (
            <button
              key={ty}
              onClick={() => setType(ty === type ? null : ty)}
              className={cn(
                "rounded-full border px-3 py-1 text-[11px] font-semibold uppercase transition-colors",
                TYPE_COLORS[ty] ?? "bg-muted text-muted-foreground",
                type === ty ? "ring-2 ring-foreground/30" : "opacity-70 hover:opacity-100"
              )}
            >
              {isEs ? (TYPE_NAMES_ES[ty] ?? ty) : ty}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-4 text-xs text-muted-foreground">{filtered.length} {t("count")}</p>
      {filtered.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <div className="mt-3 overflow-hidden rounded-xl border">
          {filtered.map((m) => (
            <div key={m.slug} className="flex items-center gap-3 border-b border-border/30 bg-card px-3 py-2 text-sm last:border-0">
              <span
                className={cn("rounded px-1.5 py-px text-[10px] font-semibold uppercase", TYPE_COLORS[m.type] ?? "bg-muted text-muted-foreground")}
              >
                {isEs ? (TYPE_NAMES_ES[m.type] ?? m.type) : m.type}
              </span>
              <span className="min-w-0 flex-1 truncate font-medium">{m.nameEs}</span>
              <span className="w-16 text-right text-xs text-muted-foreground">{m.power ?? "—"}</span>
              <span className="w-16 text-right text-xs text-muted-foreground">{m.accuracy != null ? `${m.accuracy}%` : "—"}</span>
              <span className="w-8 text-right text-xs text-muted-foreground">{m.pp ?? "—"}</span>
              <span className="w-16 text-right text-xs text-muted-foreground tabular-nums">{m.learners} {t("learners")}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
