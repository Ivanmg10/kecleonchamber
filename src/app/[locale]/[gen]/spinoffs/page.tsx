import { notFound } from "next/navigation"
import { getTranslations } from "next-intl/server"
import Link from "next/link"
import { Gamepad2, MapPin, Swords, Radio } from "lucide-react"
import { GENERATIONS } from "@/lib/generations"
import spinoffData from "@/data/spinoff-data.json"
import type { Metadata } from "next"

interface Enc { slug: string; minLevel: number; maxLevel: number; rate: number }
interface Game {
  slug: string
  name: string
  platform: string
  year: number
  gen: number
  summary: { es: string; en: string }
  mechanics: { id: string; es: string; en: string }[]
  locations: { slug: string; name: string; kind: string }[]
  pokespots?: { slug: string; name: string; encounters: Enc[] }[]
  notableShadow: { slug: string; note: string }[]
  transfer: { es: string; en: string }
  sources: string[]
}

const DATA = spinoffData as unknown as {
  region: { slug: string; name: string; summary: { es: string; en: string }; sources: string[] }
  games: Game[]
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "spinoffs" })
  return { title: t("title") }
}

export default async function SpinoffsPage({
  params,
}: {
  params: Promise<{ locale: string; gen: string }>
}) {
  const { locale, gen: genStr } = await params
  const gen = parseInt(genStr)
  if (isNaN(gen) || !(GENERATIONS as readonly number[]).includes(gen)) notFound()
  const t = await getTranslations({ locale, namespace: "spinoffs" })
  const isEs = locale === "es"

  const kindLabel = (k: string) =>
    k === "settlement" ? t("kindSettlement") : k === "colosseum" ? t("kindColosseum") : t("kindLandmark")

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      <p className="mt-2 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs text-muted-foreground">
        {t("curationNote")}
      </p>

      <section className="mt-8 rounded-2xl border bg-muted/20 p-5">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <MapPin className="size-5 text-primary" /> Región {DATA.region.name}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{DATA.region.summary[isEs ? "es" : "en"]}</p>
      </section>

      {DATA.games.map((g) => (
        <section key={g.slug} className="mt-8 rounded-2xl border bg-card p-5">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="flex items-center gap-2 text-xl font-bold">
              <Gamepad2 className="size-5 text-primary" /> {g.name}
            </h2>
            <span className="text-xs text-muted-foreground">
              {g.platform} · {g.year}
            </span>
          </div>
          <p className="mt-2 text-sm leading-relaxed">{g.summary[isEs ? "es" : "en"]}</p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase text-muted-foreground">
                <Swords className="size-3.5" /> {t("mechanics")}
              </h3>
              <ul className="mt-1.5 space-y-1 text-sm">
                {g.mechanics.map((m) => (
                  <li key={m.id} className="text-muted-foreground">· {m[isEs ? "es" : "en"]}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase text-muted-foreground">
                <Radio className="size-3.5" /> {t("transfer")}
              </h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{g.transfer[isEs ? "es" : "en"]}</p>
            </div>
          </div>

          {g.notableShadow.length > 0 && (
            <div className="mt-4">
              <h3 className="text-xs font-semibold uppercase text-muted-foreground">{t("shadowPokemon")}</h3>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {g.notableShadow.map((s) => (
                  <Link
                    key={s.slug + s.note}
                    href={`/${locale}/${gen}/pokemon/${s.slug}`}
                    className="rounded-md border border-border/50 bg-muted/20 px-2 py-0.5 text-xs font-medium capitalize hover:border-primary/40"
                  >
                    {s.slug.replace(/-/g, " ")}
                    {s.note && <span className="ml-1 text-[10px] text-muted-foreground">({s.note})</span>}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {g.pokespots && g.pokespots.length > 0 && (
            <div className="mt-4">
              <h3 className="text-xs font-semibold uppercase text-muted-foreground">{t("pokeSpots")}</h3>
              {g.pokespots.map((spot) => (
                <div key={spot.slug} className="mt-2 overflow-hidden rounded-lg border">
                  <p className="bg-muted/20 px-3 py-1.5 text-xs font-semibold">{spot.name}</p>
                  <div className="divide-y divide-border/30">
                    {spot.encounters.map((e) => (
                      <Link
                        key={e.slug}
                        href={`/${locale}/${gen}/pokemon/${e.slug}`}
                        className="flex items-center gap-3 px-3 py-1.5 text-sm capitalize hover:bg-muted/30"
                      >
                        <span className="min-w-0 flex-1">{e.slug.replace(/-/g, " ")}</span>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {e.minLevel === e.maxLevel ? e.minLevel : `${e.minLevel}-${e.maxLevel}`}
                        </span>
                        <span className="w-12 text-right text-xs text-muted-foreground tabular-nums">{e.rate}%</span>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-4">
            <h3 className="text-xs font-semibold uppercase text-muted-foreground">{t("locations")}</h3>
            {(["settlement", "landmark", "colosseum"] as const).map((kind) => {
              const locs = g.locations.filter((l) => l.kind === kind)
              if (locs.length === 0) return null
              return (
                <div key={kind} className="mt-2">
                  <p className="text-[11px] font-semibold text-muted-foreground">{kindLabel(kind)}</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {locs.map((l) => (
                      <span key={l.slug} className="rounded-md border border-border/50 bg-muted/20 px-2 py-0.5 text-xs">
                        {l.name}
                      </span>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-4">
            <h3 className="text-xs font-semibold uppercase text-muted-foreground">{t("sources")}</h3>
            <ul className="mt-1 space-y-0.5">
              {g.sources.map((s) => (
                <li key={s}>
                  <a href={s} target="_blank" rel="noopener noreferrer" className="break-all text-xs text-primary/80 underline-offset-2 hover:underline">
                    {s}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ))}
    </div>
  )
}
