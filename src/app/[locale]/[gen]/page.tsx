import { getTranslations } from "next-intl/server"
import Link from "next/link"
import { BookOpen, Egg, Gamepad2, MapPin, Package, Swords } from "lucide-react"
import { GEN_LABEL } from "@/lib/generations"
import { NATIONAL_MAX } from "@/lib/pokedex-data"
import { regionForGen } from "@/lib/location-helpers"
import CaughtProgress from "@/components/home/CaughtProgress"

export default async function LandingPage({
  params,
}: {
  params: Promise<{ locale: string; gen: string }>
}) {
  const { locale, gen: genStr } = await params
  const gen = parseInt(genStr)
  const t = await getTranslations({ locale, namespace: "home" })
  const h = await getTranslations({ locale, namespace: "header" })
  const isEs = locale === "es"

  const region = regionForGen(gen)
  const genLabel = GEN_LABEL[gen as 1]?.[locale as "es" | "en"] ?? `Gen ${gen}`

  const sections = [
    { href: "pokedex", icon: BookOpen, label: h("pokedex") },
    { href: "items", icon: Package, label: h("items") },
    { href: "moves", icon: Swords, label: h("moves") },
    { href: "breeding", icon: Egg, label: h("breeding") },
    { href: "location", icon: MapPin, label: h("locations") },
    { href: "spinoffs", icon: Gamepad2, label: h("spinoffs") },
  ]

  return (
    <div className="relative z-10 mx-auto flex min-h-[calc(100dvh-3.5rem)] max-w-4xl flex-col justify-center px-4 py-16">
      <h1 className="text-center text-5xl font-extrabold tracking-tight sm:text-6xl">{t("title")}</h1>
      <p className="mt-3 text-center text-sm font-semibold text-muted-foreground">
        {genLabel}
        {region && <> · {isEs ? "Región" : "Region"} {region.charAt(0).toUpperCase() + region.slice(1)}</>}
      </p>
      <p className="mx-auto mt-2 max-w-lg text-center text-sm leading-relaxed text-muted-foreground">
        {t("tagline")}
      </p>

      <CaughtProgress gen={gen} total={NATIONAL_MAX[gen] ?? 0} />

      <div className="mx-auto mt-8 w-full max-w-2xl">
        <p className="mb-3 text-center text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {t("quickAccess")}
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {sections.map((s) => {
            const Icon = s.icon
            return (
              <Link
                key={s.href}
                href={`/${locale}/${gen}/${s.href}`}
                className="flex items-center gap-2.5 rounded-xl border bg-card/60 px-4 py-3 text-sm font-medium backdrop-blur transition-all hover:border-primary/40 hover:bg-card"
              >
                <Icon className="size-4 shrink-0 text-primary" />
                {s.label}
              </Link>
            )
          })}
        </div>
      </div>

      <p className="mt-8 text-center text-xs text-muted-foreground/70">
        {t("searchByNumber")} · <kbd className="rounded border bg-muted px-1 font-mono text-[10px]">/</kbd>
      </p>
    </div>
  )
}
