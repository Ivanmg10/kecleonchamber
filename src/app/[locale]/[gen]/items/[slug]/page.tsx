import { notFound } from "next/navigation"
import { getTranslations } from "next-intl/server"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { GENERATIONS, GEN_LABEL, getGenSpriteUrl } from "@/lib/generations"
import { categoryLabel, gameLabel, VERSION_GROUP_LABEL } from "@/lib/item-labels"
import { TYPE_COLORS } from "@/lib/pokemon-types"
import { NATIONAL_MAX } from "@/lib/pokedex-data"
import itemData from "@/data/item-data.json"
import moveData from "@/data/move-data.json"
import dexIndex from "@/data/pokemon-search.json"
import type { PokemonSearchEntry } from "@/types/search"
import type { Metadata } from "next"

interface RawItem {
  nameEn: string
  nameEs: string
  esFallback?: boolean
  category: string
  price: number | null
  flavorEs: string | null
  flavorEn: string | null
  sprite: string | null
  gens: number[]
  machines: { vg: string; move: string }[]
  // Enriquecidos desde PokéAPI (evolution-chains / held_items), 2026-10-14
  evolves?: { from: string; to: string }[]
  holders?: string[]
}

const ITEMS = itemData as unknown as Record<string, RawItem>
const MOVES_DB = moveData as unknown as Record<string, { type: string; category: string; power: number | null; accuracy: number | null; nameEs: string }>
const DEX = new Map((dexIndex as unknown as PokemonSearchEntry[]).map((p) => [p.slug, p]))

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const it = ITEMS[slug]
  return { title: it ? it.nameEs : "Item" }
}

export default async function ItemDetailPage({
  params,
}: {
  params: Promise<{ locale: string; gen: string; slug: string }>
}) {
  const { locale, gen: genStr, slug } = await params
  const gen = parseInt(genStr)
  const it = ITEMS[slug]
  if (!it || !GENERATIONS.includes(gen as 1) || !it.gens.includes(gen)) {
    notFound()
  }
  const t = await getTranslations({ locale, namespace: "items" })
  const isEs = locale === "es"

  // Agrupa máquinas por movimiento: {move, vgs[]}
  const byMove = new Map<string, string[]>()
  for (const m of it.machines ?? []) {
    const arr = byMove.get(m.move) ?? []
    if (!arr.includes(m.vg)) arr.push(m.vg)
    byMove.set(m.move, arr)
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href={`/${locale}/${gen}/items`} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {t("backToItems")}
      </Link>

      <div className="mt-6 flex items-center gap-4 rounded-2xl border bg-muted/20 p-5">
        {it.sprite ? (
          <img src={it.sprite} alt="" className="size-14 shrink-0 object-contain" />
        ) : (
          <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-muted/40 text-xs text-muted-foreground">?</span>
        )}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{isEs ? it.nameEs : it.nameEn}</h1>
          {it.nameEn !== (isEs ? it.nameEs : it.nameEn) && (
            <p className="text-sm text-muted-foreground">{it.nameEn}</p>
          )}
          <p className="mt-1 text-xs text-muted-foreground">
            {categoryLabel(it.category, locale)}
            {it.price != null && <> · {t("price")}: {t("priceUpTo")} ₽{it.price}</>}
          </p>
        </div>
      </div>

      {(it.flavorEs || it.flavorEn) && (
        <section className="mt-6">
          <h2 className="text-sm font-semibold text-muted-foreground">{t("effect")}</h2>
          <p className="mt-1 text-sm leading-relaxed">
            {isEs ? it.flavorEs ?? it.flavorEn : it.flavorEn ?? it.flavorEs}
          </p>
        </section>
      )}

      <section className="mt-6">
        <h2 className="text-sm font-semibold text-muted-foreground">{t("availableGens")}</h2>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {[...it.gens].sort().map((g) => (
            <span key={g} className="rounded-full border border-border/50 bg-muted/20 px-2.5 py-0.5 text-xs font-medium">
              {GEN_LABEL[g as 1]?.[locale as "es" | "en"] ?? `Gen ${g}`}
            </span>
          ))}
        </div>
      </section>

      {byMove.size > 0 && (
        <section className="mt-6">
          <h2 className="text-sm font-semibold text-muted-foreground">{t("teaches")}</h2>
          <div className="mt-2 overflow-hidden rounded-xl border">
            {Array.from(byMove.entries()).map(([move, vgs]) => {
              const info = MOVES_DB[move]
              return (
                <div key={move} className="flex flex-wrap items-center gap-2 border-b border-border/30 bg-card px-3 py-2 text-sm last:border-0">
                  <span className="font-medium">{info?.nameEs ?? move.replace(/-/g, " ")}</span>
                  {info && (
                    <span className={cnBadge(info.type)}>{info.type}</span>
                  )}
                  <span className="ml-auto text-xs text-muted-foreground">
                    {vgs.map((vg) => VERSION_GROUP_LABEL[vg]?.[locale as "es" | "en"] ?? vg).join(" · ")}
                  </span>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {(() => {
        const maxId = NATIONAL_MAX[gen] ?? 721
        const evolves = (it.evolves ?? []).filter((e) => {
          const f = DEX.get(e.from)
          const t2 = DEX.get(e.to)
          return f && t2 && f.id <= maxId && t2.id <= maxId
        })
        if (evolves.length === 0) return null
        return (
          <section className="mt-6">
            <h2 className="text-sm font-semibold text-muted-foreground">{t("evolves")}</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {evolves.map((e) => {
                const f = DEX.get(e.from)!
                const t2 = DEX.get(e.to)!
                return (
                  <div key={`${e.from}-${e.to}`} className="flex items-center gap-1.5 rounded-xl border bg-card px-3 py-1.5 text-sm">
                    <Link href={`/${locale}/${gen}/pokemon/${f.slug}`} className="flex items-center gap-1.5 hover:text-primary">
                      <img src={getGenSpriteUrl(f.id, gen) ?? ""} alt="" className="size-8 object-contain" style={{ imageRendering: gen <= 5 ? "pixelated" : "auto" }} />
                      <span className="font-medium">{isEs ? f.nameEs : f.nameEn}</span>
                    </Link>
                    <ArrowLeft className="size-3.5 rotate-180 text-muted-foreground" />
                    <Link href={`/${locale}/${gen}/pokemon/${t2.slug}`} className="flex items-center gap-1.5 font-semibold hover:text-primary">
                      <img src={getGenSpriteUrl(t2.id, gen) ?? ""} alt="" className="size-8 object-contain" style={{ imageRendering: gen <= 5 ? "pixelated" : "auto" }} />
                      {isEs ? t2.nameEs : t2.nameEn}
                    </Link>
                  </div>
                )
              })}
            </div>
          </section>
        )
      })()}

      {(() => {
        const maxId = NATIONAL_MAX[gen] ?? 721
        const holders = (it.holders ?? []).map((s) => DEX.get(s)).filter((p): p is PokemonSearchEntry => !!p && p.id <= maxId)
        if (holders.length === 0) return null
        return (
          <section className="mt-6">
            <h2 className="text-sm font-semibold text-muted-foreground">{t("holders")}</h2>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {holders.map((p) => (
                <Link
                  key={p.slug}
                  href={`/${locale}/${gen}/pokemon/${p.slug}`}
                  className="flex items-center gap-1.5 rounded-full border bg-card px-2.5 py-1 text-xs font-medium hover:border-primary/40 hover:text-primary"
                >
                  <img src={getGenSpriteUrl(p.id, gen) ?? ""} alt="" className="size-6 object-contain" style={{ imageRendering: gen <= 5 ? "pixelated" : "auto" }} />
                  {isEs ? p.nameEs : p.nameEn}
                </Link>
              ))}
            </div>
          </section>
        )
      })()}
    </div>
  )
}

function cnBadge(type: string): string {
  return `rounded px-1.5 py-px text-[10px] font-semibold uppercase ${TYPE_COLORS[type] ?? "bg-muted text-muted-foreground"}`
}
