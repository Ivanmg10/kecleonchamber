"use client"

import { useMemo, useState } from "react"
import { useLocale, useTranslations } from "next-intl"
import Link from "next/link"
import { Search } from "lucide-react"
import { cn } from "@/lib/utils"
import { categoryLabel } from "@/lib/item-labels"
import { motion } from "framer-motion"
import { fadeUp, staggerContainer, staggerItem } from "@/lib/animations"

export interface ItemRow {
  slug: string
  nameEs: string
  nameEn: string
  category: string
  sprite: string | null
}

export default function ItemsContent({ items, gen }: { items: ItemRow[]; gen: number }) {
  const t = useTranslations("items")
  const locale = useLocale()
  const isEs = locale === "es"
  const [q, setQ] = useState("")
  const [cat, setCat] = useState<string | null>(null)

  const categories = useMemo(() => {
    const counts = new Map<string, number>()
    for (const it of items) counts.set(it.category, (counts.get(it.category) ?? 0) + 1)
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [items])

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return items.filter((it) => {
      if (cat && it.category !== cat) return false
      if (!needle) return true
      return (
        it.slug.includes(needle.replace(/\s+/g, "-")) ||
        it.nameEs.toLowerCase().includes(needle) ||
        it.nameEn.toLowerCase().includes(needle)
      )
    })
  }, [items, q, cat])

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <motion.div variants={fadeUp} initial="hidden" animate="visible">
        <h1 className="text-3xl font-bold tracking-tight">
          {t("title")} <span className="text-lg font-semibold text-muted-foreground">· {isEs ? `Generación ${["I","II","III","IV","V","VI"][gen-1]}` : `Gen ${["I","II","III","IV","V","VI"][gen-1]}`}</span>
        </h1>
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
          <button
            onClick={() => setCat(null)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              !cat ? "border-primary/50 bg-primary/10 text-primary" : "border-border/50 bg-muted/10 text-muted-foreground hover:text-foreground"
            )}
          >
            {t("all")} · {items.length}
          </button>
          {categories.map(([c, n]) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                cat === c ? "border-primary/50 bg-primary/10 text-primary" : "border-border/50 bg-muted/10 text-muted-foreground hover:text-foreground"
              )}
            >
              {categoryLabel(c, locale)} · {n}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <motion.div
          className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 md:grid-cols-5 lg:grid-cols-6"
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
        >
          {filtered.map((it) => (
            <motion.div key={it.slug} variants={staggerItem}>
              <Link
                href={`/${locale}/${gen}/items/${it.slug}`}
                className="flex flex-col items-center gap-1 rounded-xl border border-border/50 bg-muted/20 p-3 pt-4 transition-all hover:border-primary/40 hover:bg-muted/40"
              >
                {it.sprite ? (
                  <img src={it.sprite} alt="" className="size-10 object-contain" loading="lazy" />
                ) : (
                  <span className="grid size-10 place-items-center rounded-lg bg-muted/40 text-[9px] text-muted-foreground">?</span>
                )}
                <span className="line-clamp-2 text-center text-xs font-medium">{isEs ? it.nameEs : it.nameEn}</span>
                <span className="text-[10px] text-muted-foreground">{categoryLabel(it.category, locale)}</span>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  )
}
