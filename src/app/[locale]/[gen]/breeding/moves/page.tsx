"use client"

import { useState, useMemo, useEffect } from "react"
import { useParams } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { ArrowLeft, Search, ChevronDown, Lock, ArrowDown, X } from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { TYPE_COLORS } from "@/lib/pokemon-types"
import { getGenSpriteUrl, getHomeSpriteUrl, getPokemonGen, DEFAULT_GEN } from "@/lib/generations"
import moveLearners from "@/data/move-learners.json"
import eggGroups from "@/data/egg-groups.json"
import moveData from "@/data/move-data.json"
import baseForms from "@/data/species-base-form.json"
import searchIndex from "@/data/pokemon-search.json"
import type { PokemonSearchEntry } from "@/types/search"

const typedMoveLearners = moveLearners as Record<string, { egg: string[]; "level-up": string[]; "level-up-details": { slug: string; minLevel: number }[]; machine: string[]; tutor: string[] }>
const typedEggGroups = eggGroups as Record<string, string[]>
const typedMoveData = moveData as Record<string, { type: string; category: string; power: number | null; accuracy: number | null }>
const typedIndex = searchIndex as PokemonSearchEntry[]
const typedBaseForms = baseForms as Record<string, string>

const bySlug = new Map(typedIndex.map((p) => [p.slug, p]))

function getBaseForm(slug: string): string { return typedBaseForms[slug] ?? slug }
function spriteUrl(slug: string, gen: number): string | null {
  const p = bySlug.get(slug)
  if (!p) return null
  const genSprite = getGenSpriteUrl(p.id, gen)
  if (genSprite) return genSprite
  return getHomeSpriteUrl(p.id)
}
const spriteStyle = (gen: number) => ({ imageRendering: (gen <= 5 ? "pixelated" : "auto") as "pixelated" | "auto" })

interface BreedParent {
  slug: string; name: string; nationalNumber: string; method: string; eggGroup: string
  learnsByLevel: boolean; levelAt: number | null
}

export default function EggMoveChainPage() {
  const params = useParams()
  const locale = typeof params?.locale === "string" ? params.locale : "es"
  const gen = typeof params?.gen === "string" ? parseInt(params.gen) : DEFAULT_GEN

  const [stages, setStages] = useState<{ targetSlug: string; moveSlug: string }[]>([{ targetSlug: "", moveSlug: "" }])

  const activeStage = stages[stages.length - 1]
  const activeTarget = activeStage.targetSlug
  const activeMove = activeStage.moveSlug

  // Input states for the active (editable) stage
  const [searchTarget, setSearchTarget] = useState("")
  const [searchMove, setSearchMove] = useState("")
  const [showTargetDropdown, setShowTargetDropdown] = useState(false)
  const [showMoveDropdown, setShowMoveDropdown] = useState(false)

  const targetOptions = useMemo(() => {
    const q = searchTarget.trim().toLowerCase()
    if (!q) return []
    return typedIndex
      .filter((p) => p.nameEs.toLowerCase().includes(q) || p.nameEn.toLowerCase().includes(q) || p.nationalNumber.toLowerCase().includes(q))
      .filter((p) => getPokemonGen(p.id) <= gen)
      .slice(0, 8)
  }, [searchTarget, gen])

  const moveOptions = useMemo(() => {
    const q = searchMove.trim().toLowerCase()
    const lookup = activeTarget ? getBaseForm(activeTarget) : null
    const candidates = lookup
      ? Object.entries(typedMoveLearners).filter(([, l]) => l.egg.includes(lookup)).map(([n]) => n)
      : Object.keys(typedMoveLearners).filter((m) => typedMoveLearners[m].egg.length > 0)
    if (!q) return candidates.map((m) => ({ name: m })).slice(0, 50)
    return candidates.filter((m) => m.includes(q.replace(/\s+/g, "-"))).slice(0, 12).map((m) => ({ name: m }))
  }, [searchMove, activeTarget])

  useEffect(() => {
    if (activeTarget) { setShowMoveDropdown(true) }
  }, [activeTarget])

  function selectTarget(slug: string) {
    setStages((prev) => {
      const next = [...prev]
      next[next.length - 1] = { targetSlug: slug, moveSlug: "" }
      return next
    })
    setSearchTarget("")
    setShowTargetDropdown(false)
  }

  function selectMove(slug: string) {
    setStages((prev) => {
      const next = [...prev]
      next[next.length - 1] = { ...next[next.length - 1], moveSlug: slug }
      return next
    })
    setSearchMove("")
    setShowMoveDropdown(false)
  }

  function addStage(targetSlug: string) {
    setStages((prev) => [...prev, { targetSlug, moveSlug: activeMove }])
    setSearchTarget("")
    setSearchMove("")
  }

  function removeStage(index: number) {
    if (index === 0) return
    setStages((prev) => prev.slice(0, index))
  }

  const targetData = activeTarget ? bySlug.get(activeTarget) : null

  const chain = useMemo(() => {
    if (!activeTarget || !activeMove) return null
    const learners = typedMoveLearners[activeMove]
    if (!learners) return null
    const baseTarget = getBaseForm(activeTarget)
    const targetEggGrps = Object.entries(typedEggGroups)
      .filter(([, m]) => m.includes(baseTarget)).map(([g]) => g).filter((g) => g !== "no-eggs")

    const results: BreedParent[] = []

    const processed = new Set<string>()
    for (const slug of [...learners["level-up"], ...learners.machine, ...learners.tutor]) {
      if (slug === baseTarget || slug === activeTarget || processed.has(slug)) continue
      processed.add(slug)
      const p = bySlug.get(slug)
      if (!p || getPokemonGen(p.id) > gen) continue
      let shared = ""
      for (const g of targetEggGrps) {
        if (typedEggGroups[g]?.includes(slug)) { shared = g; break }
      }
      if (!shared) continue

      const learnsByLevel = learners["level-up"].includes(slug)
      let levelAt: number | null = null
      if (learnsByLevel) {
        const detail = learners["level-up-details"]?.find((d) => d.slug === slug)
        if (detail) levelAt = detail.minLevel
      }
      const method = learnsByLevel ? "level-up" : learners.machine.includes(slug) ? "machine" : "tutor"
      results.push({
        slug, name: locale === "es" ? (p.nameEs ?? slug) : (p.nameEn ?? slug),
        nationalNumber: p.nationalNumber ?? "",
        method, eggGroup: shared,
        learnsByLevel,
        levelAt,
      })
    }

    results.sort((a, b) => {
      if (a.learnsByLevel !== b.learnsByLevel) return a.learnsByLevel ? -1 : 1
      return a.name.localeCompare(b.name)
    })

    return results
  }, [activeTarget, activeMove, gen, locale])

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link href={`/${locale}/${gen}/breeding`} className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
        <ArrowLeft className="size-4" />
        {locale === "es" ? "Volver a grupos huevo" : "Back to egg groups"}
      </Link>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-extrabold tracking-tight">{locale === "es" ? "Cadena de cría" : "Breeding Chain"}</h1>
        <p className="mt-2 text-xs text-muted-foreground/70 max-w-2xl">
          {locale === "es"
            ? "La cría funciona así: el Pokémon macho transmite el movimiento huevo, y la hembra determina la especie. Busca un Pokémon macho que conozca el movimiento (por nivel, MT o tutor) y comparta al menos un grupo huevo con la hembra. Si ningún Pokémon puede pasarlo directamente, puedes hacer cría en cadena usando un intermediario."
            : "Breeding works like this: the male Pokémon passes down the egg move, and the female determines the species. Find a male Pokémon that knows the move (by level-up, TM, or tutor) and shares at least one egg group with the female. If no Pokémon can pass it directly, you can chain breed using an intermediary."}
        </p>
      </motion.div>

      {/* Stage indicators */}
      <div className="mt-6 flex flex-wrap gap-2">
        {stages.map((stage, i) => {
          const p = bySlug.get(stage.targetSlug)
          if (!stage.targetSlug) return null
          return (
            <div key={i} className={cn(
              "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs",
              i === stages.length - 1 ? "border-pink-400/40 bg-pink-400/10" : "border-border bg-muted/30"
            )}>
              {i > 0 && (
                <button onClick={() => removeStage(i)} className="mr-0.5 rounded p-0.5 text-muted-foreground hover:text-foreground">
                  <X className="size-3" />
                </button>
              )}
              {p ? (
                <img src={spriteUrl(stage.targetSlug, gen) ?? ""} alt="" className="size-5 object-contain" style={spriteStyle(gen)} />
              ) : null}
              <span className="font-medium">{locale === "es" ? p?.nameEs : p?.nameEn}</span>
              <div className="ml-auto flex items-center gap-0.5 rounded bg-muted px-1 py-0.5 text-[10px]">{stage.moveSlug.replace(/-/g, " ")}</div>
            </div>
          )
        })}
      </div>

      {/* Search row */}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="relative">
          <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">{locale === "es" ? "Pokémon objetivo" : "Target Pokémon"}</label>
          <input type="text" value={activeTarget ? (locale === "es" ? targetData?.nameEs : targetData?.nameEn) ?? activeTarget : searchTarget}
            onChange={(e) => { setSearchTarget(e.target.value); setStages((prev) => { const n = [...prev]; n[n.length-1] = { targetSlug: "", moveSlug: "" }; return n }); setShowTargetDropdown(true) }}
            onFocus={() => setShowTargetDropdown(true)}
            onBlur={() => setTimeout(() => setShowTargetDropdown(false), 200)}
            placeholder={locale === "es" ? "Buscar Pokémon..." : "Search Pokémon..."}
            className="h-10 w-full rounded-xl border border-border bg-card px-3 py-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20" />
          {showTargetDropdown && !activeTarget && targetOptions.length > 0 && (
            <div className="absolute z-10 mt-1 w-full rounded-xl border bg-card p-1 shadow-lg max-h-48 overflow-auto">
              {targetOptions.map((p) => (
                <button key={p.slug} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted"
                  onMouseDown={() => selectTarget(p.slug)}>
                  <span className="font-medium">{locale === "es" ? p.nameEs : p.nameEn}</span>
                  <span className="text-xs text-muted-foreground">{p.nationalNumber}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative">
          <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">{locale === "es" ? "Movimiento huevo" : "Egg move"}</label>
          <div className="relative">
            <input type="text" value={activeMove ? activeMove.replace(/-/g, " ") : searchMove}
              onChange={(e) => { setSearchMove(e.target.value); setStages((prev) => { const n = [...prev]; n[n.length-1] = { ...n[n.length-1], moveSlug: "" }; return n }); setShowMoveDropdown(true) }}
              onFocus={() => { setShowMoveDropdown(true); if (activeTarget && !searchMove) setSearchMove("") }}
              onBlur={() => setTimeout(() => setShowMoveDropdown(false), 200)}
              placeholder={activeTarget ? (locale === "es" ? "Seleccionar movimiento..." : "Select move...") : (locale === "es" ? "Primero selecciona un Pokémon" : "Select a Pokémon first")}
              disabled={!activeTarget}
              className="h-10 w-full rounded-xl border border-border bg-card pl-3 pr-9 py-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20 disabled:opacity-50 disabled:cursor-not-allowed" />
            <ChevronDown className={cn("pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground transition-transform", showMoveDropdown && "rotate-180", !activeTarget && "opacity-30")} />
          </div>
          {showMoveDropdown && !activeMove && moveOptions.length > 0 && (
            <div className="absolute z-10 mt-1 w-full rounded-xl border bg-card p-1 shadow-lg max-h-48 overflow-auto">
              {moveOptions.map((m) => (
                <button key={m.name} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted"
                  onMouseDown={() => selectMove(m.name)}>
                  <span className="font-medium capitalize">{m.name.replace(/-/g, " ")}</span>
                  {typedMoveData[m.name] && (
                    <span className={cn("rounded px-1.5 py-px text-[10px] font-semibold uppercase", TYPE_COLORS[typedMoveData[m.name].type] ?? "bg-muted text-muted-foreground")}>
                      {typedMoveData[m.name].type}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Results */}
      <AnimatePresence>
        {chain && (
          <motion.div className="mt-8" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            {chain.length > 0 ? (
              <>
                <h2 className="mb-3 text-sm font-semibold text-muted-foreground">
                  {locale === "es"
                    ? `Pokémon que pueden pasar ${activeMove.replace(/-/g, " ")} a ${targetData?.nameEs}:`
                    : `Pokémon that can pass ${activeMove.replace(/-/g, " ")} to ${targetData?.nameEn}:`}
                </h2>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {chain.map((p) => (
                    <div key={p.slug} className="flex items-center gap-3 rounded-xl border border-border/50 bg-muted/20 px-3 py-2.5 text-sm">
                      <img src={spriteUrl(p.slug, gen) ?? ""} alt="" className="size-10 object-contain" style={spriteStyle(gen)} />
                      <div className="min-w-0 flex-1">
                        <Link href={`/${locale}/${gen}/pokemon/${p.slug}`} className="font-semibold hover:text-pink-400">{p.name}</Link>
                        <div className="text-xs text-muted-foreground">
                          {p.learnsByLevel ? (
                            <span className="text-emerald-400">
                              {locale === "es" ? "Aprende por nivel" : "Learns by level"}{p.levelAt != null ? ` ${p.levelAt}` : ""}
                            </span>
                          ) : p.method === "machine" ? "TM/HM" : p.method === "tutor" ? (locale === "es" ? "Tutor" : "Tutor") : ""}
                          {" · "}{locale === "es" ? "Grupo" : "Group"} {p.eggGroup}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className="text-xs text-muted-foreground">{p.nationalNumber}</span>
                        <button
                          onClick={() => addStage(p.slug)}
                          className="flex items-center gap-0.5 rounded-md border border-pink-400/30 bg-pink-400/5 px-1.5 py-0.5 text-[10px] text-pink-400 transition-colors hover:bg-pink-400/10"
                        >
                          {p.learnsByLevel ? (locale === "es" ? "Directo" : "Direct") : (locale === "es" ? "Criar" : "Breed")}
                          <ArrowDown className="size-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">
                {locale === "es" ? `Ningún Pokémon disponible en Gen ${gen} puede pasar ${activeMove.replace(/-/g, " ")} a ${targetData?.nameEs} mediante cría.` : `No Pokémon available in Gen ${gen} can pass ${activeMove.replace(/-/g, " ")} to ${targetData?.nameEn} via breeding.`}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
