export interface PokemonSearchEntry {
  id: number
  nameEs: string
  nameEn: string
  nationalNumber: string
  types: string[]
  spriteUrl: string
  slug: string
}

export interface SpotlightItemEntry {
  kind: "item"
  slug: string
  nameEs: string
  nameEn: string
  gens: number[]
  sprite: string | null
}

export interface SpotlightMoveEntry {
  kind: "move"
  slug: string
  nameEs: string
  type: string
  firstGen: number
}

export type SpotlightEntry = SpotlightItemEntry | SpotlightMoveEntry

export type SpotlightHit =
  | { kind: "pokemon"; data: PokemonSearchEntry }
  | SpotlightEntry
