"use client"

import Link from "next/link"
import { useMemo } from "react"
import { useTranslations } from "next-intl"
import { ArrowRight } from "lucide-react"
import { getGenSpriteUrl, getHomeSpriteUrl, DEFAULT_GEN, MAX_GEN } from "@/lib/generations"
import { cn } from "@/lib/utils"
import { resolveLocationUrl } from "@/lib/location-helpers"
import type { EvolutionStage, EvolutionDetail } from "@/lib/api/pokeapi"
import { useParams } from "next/navigation"

interface Props {
  stages: EvolutionStage[][]
  locale: string
  selectedGen: number | null
}

// Nota: las entradas con gen 7-8 (leaf-stone, ice-stone, etc.) se CONSERVAN a
// propósito: pickDetail usa "minGen" para NO elegir condiciones introducidas
// en gens posteriores al estar la wiki acotada a I-VI. No es contaminación de
// datos 7-9, es metadatos de compatibilidad.
const LOCATION_GEN: Record<string, number> = {
  "eterna-forest": 4, "sinnoh-route-217": 4,
  "pinwheel-forest": 5, "twist-mountain": 5,
  "kalos-route-20": 6, "frost-cavern": 6,
  "vast-poni-canyon": 7, "mount-lanakila": 7,
  "lake-of-outrage": 8, "dusty-bowl": 8,
}

function pickDetail(
  details: EvolutionDetail[],
  selectedGen: number | null
): EvolutionDetail | null {
  if (!details || details.length === 0) return null
  if (selectedGen == null || selectedGen === 0) return details[0]

  let bestIdx = 0
  for (let i = 0; i < details.length; i++) {
    const d = details[i]
    let minGen = 1

    if (d.item) {
      const stoneGens: Record<string, number> = {
        "leaf-stone": 8, "ice-stone": 7, "shiny-stone": 4, "dusk-stone": 4,
        "dawn-stone": 4, "sun-stone": 2, "moon-stone": 1, "fire-stone": 1,
        "water-stone": 1, "thunder-stone": 1, "oval-stone": 4,
      }
      minGen = stoneGens[d.item] ?? 4
    }
    if (d.location) {
      minGen = LOCATION_GEN[d.location] ?? Math.max(minGen, 4)
    }
    if (d.affection != null) minGen = Math.max(minGen, 6)
    if (d.rain) minGen = Math.max(minGen, 6)

    minGen = Math.max(minGen, i + 1)

    if (minGen <= selectedGen) {
      bestIdx = i
    }
  }

  return details[bestIdx]
}

interface EvoTranslations {
  level: string
  friendship: string
  day: string
  night: string
  beauty: string
  affection: string
  rain: string
  female: string
  male: string
  atkGtDef: string
  atkLtDef: string
  atkEqDef: string
  trade: string
  item: string
  shed: string
}

function evoCondition(d: EvolutionDetail, t: EvoTranslations, locale: string, gen: number): React.ReactNode {
  const parts: React.ReactNode[] = []
  if (d.minLevel != null) parts.push(`${t.level} ${d.minLevel}`)
  if (d.happiness != null) parts.push(t.friendship)
  if (d.timeOfDay === "day") parts.push(t.day)
  if (d.timeOfDay === "night") parts.push(t.night)
  if (d.beauty != null) parts.push(t.beauty)
  if (d.affection != null) parts.push(t.affection)
  if (d.rain) parts.push(t.rain)
  if (d.gender === 1) parts.push(t.female)
  if (d.gender === 2) parts.push(t.male)
  if (d.knownMove) parts.push(d.knownMove.replace(/-/g, " "))
  if (d.location) {
    const locationUrl = resolveLocationUrl(d.location, locale, gen)
    const displayName = d.location.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
    if (locationUrl) {
      parts.push(<Link key="location" href={locationUrl} className="hover:text-primary underline-offset-2 hover:underline">{displayName}</Link>)
    } else {
      parts.push(displayName)
    }
  }
  if (d.partySpecies) parts.push(d.partySpecies.replace(/-/g, " "))
  if (d.tradeSpecies) parts.push(`x ${d.tradeSpecies.replace(/-/g, " ")}`)
  if (d.statsCondition != null) {
    if (d.statsCondition === 1) parts.push(t.atkGtDef)
    if (d.statsCondition === -1) parts.push(t.atkLtDef)
    if (d.statsCondition === 0) parts.push(t.atkEqDef)
  }
  if (d.trigger && d.trigger !== "level-up") {
    if (d.trigger === "trade") parts.push(t.trade)
    else if (d.trigger === "use-item") parts.push(d.item?.replace(/-/g, " ") ?? t.item)
    else if (d.trigger === "shed") parts.push(t.shed)
    else parts.push(d.trigger.replace(/-/g, " "))
  }
  return parts.length > 0 ? parts.join(" · ") : null
}

function itemSpriteUrl(itemName: string): string {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${itemName}.png`
}

function PokemonCard({
  pokemon,
  small,
  locale,
  sprites,
  isGen,
  selectedGen,
}: {
  pokemon: EvolutionStage
  small?: boolean
  locale: string
  sprites: Map<string, Map<string, string | null>>
  isGen: boolean
  selectedGen: number | null
}) {
  const variants = sprites.get(pokemon.name)
  const h = small ? "h-16 sm:h-20" : "h-24 sm:h-28"
  return (
    <Link
      href={`/${locale}/${selectedGen ?? DEFAULT_GEN}/pokemon/${pokemon.name}`}
      className="group flex flex-col items-center rounded-xl border-2 border-border bg-card p-2 transition-all hover:border-ring hover:shadow-md"
    >
      <div className="relative flex items-center justify-center">
        {variants ? (
          Array.from(variants.entries()).map(([key, url]) => {
            if (!url) return null
            const isGenVariant = key.startsWith("gen-")
            const genNum = isGenVariant ? parseInt(key.split("-")[1]) : -1
            const active =
              isGen && selectedGen != null
                ? genNum === selectedGen
                : key === "home"
            return (
              <img
                key={key}
                src={url}
                alt=""
                className={cn("w-auto object-contain", h, "max-w-full", active ? "inline" : "hidden")}
                style={{ imageRendering: isGenVariant && genNum <= 5 ? "pixelated" : "auto" }}
                loading="lazy"
              />
            )
          })
        ) : (
          <div className={cn("rounded-full bg-muted", h, "w-16 sm:w-20")} />
        )}
      </div>
      <span className="mt-1 text-xs font-semibold capitalize group-hover:text-primary">
        {pokemon.name.replace(/-/g, " ")}
      </span>
    </Link>
  )
}

export function EvolutionChain({ stages, locale, selectedGen }: Props) {
  const t = useTranslations("evo")
  const params = useParams()
  const gen = selectedGen ?? (typeof params?.gen === "string" ? parseInt(params.gen) : DEFAULT_GEN)
  // Gen 6 también tiene sprites por juego (x-y / ORAS).
  const isGen = selectedGen != null && selectedGen >= 1 && selectedGen <= MAX_GEN

  const allSprites = useMemo(() => {
    const spritesByPokemon = new Map<string, Map<string, string | null>>()
    for (const stage of stages) {
      for (const pokemon of stage) {
        const variants = new Map<string, string | null>()
        variants.set("home", getHomeSpriteUrl(pokemon.id))
        for (let gen = 1; gen <= MAX_GEN; gen++) {
          variants.set(`gen-${gen}`, getGenSpriteUrl(pokemon.id, gen))
        }
        spritesByPokemon.set(pokemon.name, variants)
      }
    }
    return spritesByPokemon
  }, [stages])

  const evoT = {
    level: t("level"),
    friendship: t("friendship"),
    day: t("day"),
    night: t("night"),
    beauty: t("beauty"),
    affection: t("affection"),
    rain: t("rain"),
    female: t("female"),
    male: t("male"),
    atkGtDef: t("atkGtDef"),
    atkLtDef: t("atkLtDef"),
    atkEqDef: t("atkEqDef"),
    trade: t("trade"),
    item: t("item"),
    shed: t("shed"),
  }

  if (stages.length <= 1) return null

  const isCircle = stages.length === 2 && stages[0].length === 1 && stages[1].length >= 5

  if (isCircle) {
    const center = stages[0][0]
    const evos = stages[1]
    const radius = 200
    const size = radius * 2 + 200

    return (
      <div className="flex justify-center overflow-visible py-4">
        <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
          <svg className="pointer-events-none absolute inset-0 z-0" viewBox={`0 0 ${size} ${size}`} width={size} height={size}>
            {evos.map((_evo, i) => {
              const angle = (i / evos.length) * 2 * Math.PI - Math.PI / 2
              const ex = size / 2 + Math.cos(angle) * (radius - 60)
              const ey = size / 2 + Math.sin(angle) * (radius - 60)
              return (
                <line
                  key={i}
                  x1={size / 2}
                  y1={size / 2}
                  x2={ex}
                  y2={ey}
                  stroke="var(--muted-foreground)"
                  strokeWidth={2}
                  opacity={0.35}
                />
              )
            })}
          </svg>

          <div className="absolute z-10" style={{ left: "50%", top: "50%", transform: "translate(-50%, -50%)" }}>
            <PokemonCard pokemon={center} locale={locale} sprites={allSprites} isGen={isGen} selectedGen={selectedGen} />
          </div>

          {evos.map((evo, i) => {
            const angle = (i / evos.length) * 2 * Math.PI - Math.PI / 2
            const x = size / 2 + Math.cos(angle) * radius
            const y = size / 2 + Math.sin(angle) * radius
            const detail = pickDetail(evo.details, selectedGen)
            const cond = detail ? evoCondition(detail, evoT, locale, gen) : null

            return (
              <div
                key={evo.name}
                className="absolute z-10 flex flex-col items-center"
                style={{ left: x, top: y, transform: "translate(-50%, -50%)" }}
              >
                <PokemonCard pokemon={evo} small locale={locale} sprites={allSprites} isGen={isGen} selectedGen={selectedGen} />
                {cond && (
                  <div className="mt-0.5 flex items-center gap-1">
                    <span className="text-[10px] whitespace-nowrap text-muted-foreground">
                      {cond}
                    </span>
                    {detail?.item && (
                      <img
                        src={itemSpriteUrl(detail.item)}
                        alt=""
                        className="size-4 object-contain"
                      />
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto pb-2">
      <div className="mx-auto flex min-w-fit items-center justify-center gap-2">
        {stages.map((stage, depth) => {
          const nextStage = stages[depth + 1]
          const count = nextStage?.length ?? 0
          const isLast = depth === stages.length - 1

          return (
            <div key={depth} className="flex items-center shrink-0">
              <div className="flex flex-col items-center gap-8">
                {stage.map((pokemon) => (
                  <PokemonCard key={pokemon.name} pokemon={pokemon} locale={locale} sprites={allSprites} isGen={isGen} selectedGen={selectedGen} />
                ))}
              </div>

              {!isLast && count > 0 && (
                <div className="flex flex-col items-center gap-8 px-5">
                  {nextStage.map((next) => {
                    const detail = pickDetail(next.details, selectedGen)
                    const cond = detail ? evoCondition(detail, evoT, locale, gen) : null
                    return (
                      <div
                        key={next.name}
                        className="flex h-24 flex-col items-center justify-center"
                      >
                        <ArrowRight className="size-5 shrink-0 text-muted-foreground" />
                        {cond && (
                          <div className="mt-1 flex items-center gap-1">
                            <span className="text-[11px] whitespace-nowrap text-muted-foreground">
                              {cond}
                            </span>
                            {detail?.item && (
                              <img
                                src={itemSpriteUrl(detail.item)}
                                alt=""
                                className="size-5 object-contain"
                              />
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
