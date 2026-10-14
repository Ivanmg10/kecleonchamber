import { NextResponse } from "next/server"
import moveLearners from "@/data/move-learners.json"
import eggGroupsData from "@/data/egg-groups.json"
import moveData from "@/data/move-data.json"
import baseForms from "@/data/species-base-form.json"
import searchIndex from "@/data/pokemon-search.json"
import { NATIONAL_MAX } from "@/lib/pokedex-data"

// P.2b: la cadena de cria usa move-learners.json (~2.4 MB) + pokemon-search.
// Ese peso NUNCA debe acabar en el chunk del cliente ni en el payload RSC de
// la pagina, asi que el calculo vive aqui (servidor) y el cliente pide solo
// la rebanada que ve. Datos 100% de los datasets validados por el gate.

type Learners = {
  egg: string[]
  "level-up": string[]
  "level-up-details": { slug: string; minLevel: number }[]
  machine: string[]
  tutor: string[]
}

const LEARNERS = moveLearners as unknown as Record<string, Learners>
const EGGS = eggGroupsData as unknown as Record<string, string[]>
const MOVES = moveData as unknown as Record<string, { type: string; category: string; power: number | null; accuracy: number | null; nameEs?: string }>
const BASE_FORMS = baseForms as unknown as Record<string, string>
const POKEMON = searchIndex as unknown as { id: number; nameEs: string; nameEn: string; nationalNumber: string; slug: string }[]

const bySlug = new Map(POKEMON.map((p) => [p.slug, p]))

function baseForm(slug: string): string {
  return BASE_FORMS[slug] ?? slug
}

/** Movimientos huevo que puede aprender la especie objetivo (dropdown). */
function eggMovesForTarget(targetSlug: string) {
  const lookup = baseForm(targetSlug)
  const out: { slug: string; type: string; nameEs: string }[] = []
  for (const [moveSlug, lists] of Object.entries(LEARNERS)) {
    if (!lists.egg?.includes(lookup)) continue
    const info = MOVES[moveSlug]
    if (!info) continue
    out.push({ slug: moveSlug, type: info.type, nameEs: info.nameEs ?? moveSlug.replace(/-/g, " ") })
  }
  out.sort((a, b) => a.nameEs.localeCompare(b.nameEs, "es"))
  return out
}

interface BreedParent {
  slug: string
  nameEs: string
  nameEn: string
  nationalNumber: string
  method: string
  eggGroup: string
  learnsByLevel: boolean
  levelAt: number | null
}

/** Padres posibles: aprenden el movimiento y comparten grupo huevo con el objetivo. */
function chainFor(targetSlug: string, moveSlug: string, gen: number): BreedParent[] {
  const learners = LEARNERS[moveSlug]
  const target = bySlug.get(targetSlug)
  if (!learners || !target) return []

  const maxId = NATIONAL_MAX[gen] ?? 721
  const baseTarget = baseForm(targetSlug)
  const targetEggGrps = Object.entries(EGGS)
    .filter(([, m]) => m.includes(baseTarget))
    .map(([g]) => g)
    .filter((g) => g !== "no-eggs")

  const results: BreedParent[] = []
  const processed = new Set<string>()
  for (const slug of [...learners["level-up"], ...learners.machine, ...learners.tutor]) {
    if (slug === baseTarget || slug === targetSlug || processed.has(slug)) continue
    processed.add(slug)
    const p = bySlug.get(slug)
    if (!p || p.id > maxId) continue
    let shared = ""
    for (const g of targetEggGrps) {
      if (EGGS[g]?.includes(slug)) {
        shared = g
        break
      }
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
      slug,
      nameEs: p.nameEs,
      nameEn: p.nameEn,
      nationalNumber: p.nationalNumber,
      method,
      eggGroup: shared,
      learnsByLevel,
      levelAt,
    })
  }

  results.sort((a, b) => {
    if (a.learnsByLevel !== b.learnsByLevel) return a.learnsByLevel ? -1 : 1
    return a.nameEs.localeCompare(b.nameEs, "es")
  })
  return results
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const target = url.searchParams.get("target")
  const move = url.searchParams.get("move")
  const gen = Number(url.searchParams.get("gen") ?? "6")

  if (!target || !bySlug.has(target)) {
    return NextResponse.json({ error: "target desconocido" }, { status: 404 })
  }
  if (move) {
    if (!LEARNERS[move]) return NextResponse.json({ error: "move desconocido" }, { status: 404 })
    return NextResponse.json({ parents: chainFor(target, move, gen) })
  }
  return NextResponse.json({ moves: eggMovesForTarget(target) })
}
