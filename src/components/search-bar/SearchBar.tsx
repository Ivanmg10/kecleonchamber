"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { useLocale, useTranslations } from "next-intl"
import { Search, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { searchPokemon } from "@/lib/fuse-search"
import { TYPE_COLORS } from "@/lib/pokemon-types"
import type { PokemonSearchEntry } from "@/types/search"

export function SearchBar() {
  const locale = useLocale()
  const router = useRouter()
  const t = useTranslations()

  const [query, setQuery] = useState("")
  const [results, setResults] = useState<PokemonSearchEntry[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)

  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const handleSearch = useCallback((q: string) => {
    setQuery(q)

    if (!q.trim()) {
      setResults([])
      setIsOpen(false)
      setActiveIndex(-1)
      return
    }

    const data = searchPokemon(q)
    setResults(data)
    setActiveIndex(data.length > 0 ? 0 : -1)
    setIsOpen(data.length > 0)
  }, [])

  const navigateToPokemon = useCallback(
    (pokemon: PokemonSearchEntry) => {
      setIsOpen(false)
      setIsMobileOpen(false)
      setQuery("")
      setResults([])
      setActiveIndex(-1)
      router.push(`/${locale}/pokemon/${pokemon.slug}`)
    },
    [locale, router]
  )

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (results.length === 0) return

      switch (e.key) {
        case "ArrowDown":
          e.preventDefault()
          setActiveIndex((prev) =>
            prev < results.length - 1 ? prev + 1 : 0
          )
          break
        case "ArrowUp":
          e.preventDefault()
          setActiveIndex((prev) =>
            prev > 0 ? prev - 1 : results.length - 1
          )
          break
        case "Enter":
          e.preventDefault()
          if (results.length > 0) {
            const idx = activeIndex >= 0 ? activeIndex : 0
            navigateToPokemon(results[idx])
          }
          break
        case "Escape":
          setIsOpen(false)
          setIsMobileOpen(false)
          inputRef.current?.blur()
          break
      }
    },
    [results, activeIndex, navigateToPokemon]
  )

  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(
          (e.target as HTMLElement).tagName
        )
      ) {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    document.addEventListener("keydown", handleGlobalKey)
    return () => document.removeEventListener("keydown", handleGlobalKey)
  }, [])

  useEffect(() => {
    if (listRef.current && activeIndex >= 0) {
      const el = listRef.current.querySelector(
        `#search-result-${activeIndex}`
      )
      el?.scrollIntoView({ block: "nearest" })
    }
  }, [activeIndex])

  const clearSearch = useCallback(() => {
    setQuery("")
    setResults([])
    setIsOpen(false)
    setActiveIndex(-1)
    inputRef.current?.focus()
  }, [])

  const ResultItem = ({
    pokemon,
    index,
  }: {
    pokemon: PokemonSearchEntry
    index: number
  }) => (
    <button
      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
        index === activeIndex
          ? "bg-accent text-accent-foreground"
          : "hover:bg-accent/50"
      }`}
      onClick={() => navigateToPokemon(pokemon)}
      onPointerMove={() => {
        if (activeIndex !== index) setActiveIndex(index)
      }}
      role="option"
      aria-selected={index === activeIndex}
      id={`search-result-${index}`}
    >
      {pokemon.spriteUrl ? (
        <img
          src={pokemon.spriteUrl}
          alt=""
          className="size-10 shrink-0 object-contain"
          loading="lazy"
        />
      ) : (
        <div className="size-10 shrink-0 rounded-full bg-muted" />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-medium">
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
              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${TYPE_COLORS[type] ?? "bg-muted text-muted-foreground"}`}
            >
              {type}
            </span>
          ))}
        </div>
      </div>
    </button>
  )

  const resultList = (
    <div
      ref={listRef}
      className="mt-1.5 max-h-80 overflow-auto rounded-lg border bg-popover shadow-lg"
      role="listbox"
      aria-label={t("common.search")}
    >
      {results.length > 0 ? (
        <div className="py-1">
          {results.map((pokemon, i) => (
            <ResultItem key={pokemon.id} pokemon={pokemon} index={i} />
          ))}
        </div>
      ) : (
        query.length > 0 && (
          <div className="px-3 py-6 text-center text-sm text-muted-foreground">
            {t("home.searchEmpty")}
          </div>
        )
      )}
    </div>
  )

  const inputClass = cn(
    "h-12 w-full min-w-0 rounded-lg border border-input bg-transparent pl-10 pr-10 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
  )

  const searchInput = (
    <div className="relative flex items-center">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={(e) => handleSearch(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={t("home.searchPlaceholder")}
        className={inputClass}
        aria-label={t("home.searchPlaceholder")}
        aria-expanded={isOpen}
        aria-controls="search-results"
        aria-activedescendant={
          activeIndex >= 0 ? `search-result-${activeIndex}` : undefined
        }
        autoComplete="off"
        spellCheck={false}
      />
      {query && (
        <button
          onClick={clearSearch}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground hover:text-foreground"
          aria-label={t("common.close")}
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  )

  return (
    <div className="w-full max-w-lg">
      {/* Desktop: inline input with dropdown */}
      <div className="relative hidden lg:block">
        {searchInput}
        {isOpen && <div id="search-results">{resultList}</div>}
      </div>

      {/* Mobile / Tablet: icon button that opens fullscreen overlay */}
      <div className="lg:hidden">
        <button
          onClick={() => {
            setIsMobileOpen(true)
            setTimeout(() => inputRef.current?.focus(), 100)
          }}
          className="mx-auto flex w-full items-center gap-2 rounded-full bg-secondary px-8 py-3 text-muted-foreground shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
          aria-label={t("home.searchPlaceholder")}
        >
          <Search className="size-5" />
          <span>{t("home.searchPlaceholder")}</span>
        </button>

        <Dialog open={isMobileOpen} onOpenChange={setIsMobileOpen}>
          <DialogContent className="h-dvh max-h-dvh max-w-none rounded-none border-0 p-0 sm:max-w-none [&>button]:hidden">
            <div className="flex h-full flex-col bg-background">
              <div className="relative flex items-center border-b px-4 py-3">
                <Search className="pointer-events-none absolute left-7 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => handleSearch(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={t("home.searchPlaceholder")}
                  className={cn(inputClass, "shadow-none")}
                  aria-label={t("home.searchPlaceholder")}
                  autoComplete="off"
                  spellCheck={false}
                />
                <button
                  onClick={() => {
                    setIsMobileOpen(false)
                    setQuery("")
                    setResults([])
                    setIsOpen(false)
                    setActiveIndex(-1)
                  }}
                  className="absolute right-5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:text-foreground"
                  aria-label={t("common.close")}
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="flex-1 overflow-auto px-4 py-2">
                {query.length > 0 ? (
                  results.length > 0 ? (
                    <div
                      className="space-y-0.5"
                      role="listbox"
                      aria-label={t("common.search")}
                    >
                      {results.map((pokemon, i) => (
                        <ResultItem
                          key={pokemon.id}
                          pokemon={pokemon}
                          index={i}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="py-12 text-center text-sm text-muted-foreground">
                      {t("home.searchEmpty")}
                    </div>
                  )
                ) : (
                  <div className="py-12 text-center text-sm text-muted-foreground">
                    {t("home.searchByNumber")}
                  </div>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
