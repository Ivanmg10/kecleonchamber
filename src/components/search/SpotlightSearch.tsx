"use client"

import { useState, useCallback, useRef } from "react"
import { useRouter, useParams } from "next/navigation"
import { useLocale, useTranslations } from "next-intl"
import { Search } from "lucide-react"
import { cn } from "@/lib/utils"
import { searchPokemon } from "@/lib/fuse-search"
import { TYPE_COLORS } from "@/lib/pokemon-types"
import { getPokemonGen } from "@/lib/generations"
import type { PokemonSearchEntry } from "@/types/search"

function searchSpriteUrl(id: number, gen: number): string {
  const base = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon"
  const games: Record<number, string> = { 1: "red-blue", 2: "gold", 3: "emerald", 4: "platinum", 5: "black-white" }
  const romans = ["i", "ii", "iii", "iv", "v"]
  const game = games[gen]
  if (game && gen <= 5) {
    const prefix = gen <= 2 ? "transparent/" : ""
    return `${base}/versions/generation-${romans[gen - 1]}/${game}/${prefix}${id}.png`
  }
  return `${base}/other/home/${id}.png`
}

interface Props {
  onClose: () => void
  initialQuery?: string
}

export function SpotlightSearch({ onClose, initialQuery = "" }: Props) {
  const locale = useLocale()
  const router = useRouter()
  const params = useParams()
  const t = useTranslations()
  const currentGen = typeof params?.gen === "string" ? parseInt(params.gen) : 9

  const [query, setQuery] = useState(initialQuery)
  const [results, setResults] = useState<PokemonSearchEntry[]>(() =>
    initialQuery.trim()
      ? searchPokemon(initialQuery).filter((p) => getPokemonGen(p.id) <= currentGen)
      : []
  )
  const [activeIndex, setActiveIndex] = useState(
    initialQuery.trim() ? 0 : -1
  )
  const inputRef = useRef<HTMLInputElement>(null)

  const handleSearch = useCallback(
    (q: string) => {
      setQuery(q)
      if (!q.trim()) {
        setResults([])
        setActiveIndex(-1)
        return
      }
      const data = searchPokemon(q).filter((p) => getPokemonGen(p.id) <= currentGen)
      setResults(data)
      setActiveIndex(data.length > 0 ? 0 : -1)
    },
    [currentGen]
  )

  const navigateToPokemon = useCallback(
    (pokemon: PokemonSearchEntry) => {
      onClose()
      setQuery("")
      setResults([])
      router.push(`/${locale}/${currentGen}/pokemon/${pokemon.slug}`)
    },
    [locale, currentGen, router, onClose]
  )

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (results.length === 0) return
      switch (e.key) {
        case "ArrowDown":
          e.preventDefault()
          setActiveIndex((prev) => (prev < results.length - 1 ? prev + 1 : 0))
          break
        case "ArrowUp":
          e.preventDefault()
          setActiveIndex((prev) => (prev > 0 ? prev - 1 : results.length - 1))
          break
        case "Enter":
          e.preventDefault()
          if (results.length > 0) {
            navigateToPokemon(results[activeIndex >= 0 ? activeIndex : 0])
          }
          break
        case "Escape":
          onClose()
          break
      }
    },
    [results, activeIndex, navigateToPokemon, onClose]
  )

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      {/* Backdrop */}
      <div className="fixed inset-0 bg-background/70 backdrop-blur-md" />

      {/* Content */}
      <div className="relative z-10 w-full max-w-xl px-4">
        {/* Search input */}
        <div className="relative mb-2">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t("home.searchPlaceholder")}
            className="h-14 w-full rounded-2xl border-2 border-border bg-card pl-12 pr-4 text-lg outline-none transition-all placeholder:text-muted-foreground/60 focus:border-ring focus:ring-4 focus:ring-ring/20"
            autoFocus
            autoComplete="off"
            spellCheck={false}
          />
        </div>

        {/* Results */}
        {results.length > 0 && (
          <div className="max-h-96 overflow-auto rounded-2xl border bg-card p-2 shadow-lg">
            {results.map((pokemon, i) => (
              <button
                key={pokemon.id}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                  i === activeIndex
                    ? "bg-muted"
                    : "hover:bg-muted/50"
                )}
                onClick={() => navigateToPokemon(pokemon)}
                onPointerMove={() => setActiveIndex(i)}
              >
                {pokemon.spriteUrl ? (
                  <img
                    src={searchSpriteUrl(pokemon.id, currentGen)}
                    alt=""
                    className="size-10 shrink-0 object-contain"
                    style={{ imageRendering: currentGen <= 5 ? "pixelated" : undefined }}
                    loading="lazy"
                    onError={(e) => {
                      if (e.currentTarget.src !== pokemon.spriteUrl) {
                        e.currentTarget.src = pokemon.spriteUrl
                      }
                    }}
                  />
                ) : (
                  <div className="size-10 shrink-0 rounded-full bg-muted" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold">
                      {locale === "es" ? pokemon.nameEs : pokemon.nameEn}
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {pokemon.nationalNumber}
                    </span>
                  </div>
                  <div className="mt-0.5 flex gap-1">
                    {pokemon.types.map((type) => (
                      <span
                        key={type}
                        className={cn("rounded px-1.5 py-px text-[10px] font-semibold uppercase", TYPE_COLORS[type] ?? "bg-muted")}
                      >
                        {type}
                      </span>
                    ))}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {query.length > 0 && results.length === 0 && (
          <div className="rounded-2xl border bg-card p-8 text-center text-sm text-muted-foreground">
            {t("home.searchEmpty")}
          </div>
        )}
      </div>
    </div>
  )
}
