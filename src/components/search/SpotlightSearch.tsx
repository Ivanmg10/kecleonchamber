"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import { useRouter, useParams } from "next/navigation"
import { useLocale, useTranslations } from "next-intl"
import { motion, AnimatePresence } from "framer-motion"
import { Search, Package, Swords } from "lucide-react"
import { cn } from "@/lib/utils"
import { searchSpotlight } from "@/lib/fuse-search"
import { TYPE_COLORS } from "@/lib/pokemon-types"
import { TYPE_NAMES_ES } from "@/lib/pokemon-types"
import { DEFAULT_GEN } from "@/lib/generations"
import type { SpotlightHit } from "@/types/search"

function searchSpriteUrl(id: number, gen: number): string {
  const base = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon"
  const games: Record<number, string> = { 1: "red-blue", 2: "gold", 3: "emerald", 4: "platinum", 5: "black-white", 6: "x-y" }
  const romans = ["i", "ii", "iii", "iv", "v", "vi"]
  const game = games[gen]
  if (game && gen <= 6) {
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
  const currentGen = typeof params?.gen === "string" ? parseInt(params.gen) : DEFAULT_GEN

  const [query, setQuery] = useState(initialQuery)
  const [results, setResults] = useState<SpotlightHit[]>(() =>
    initialQuery.trim() ? searchSpotlight(initialQuery, currentGen) : []
  )
  const [activeIndex, setActiveIndex] = useState(
    initialQuery.trim() ? 0 : -1
  )
  const [searching, setSearching] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null)

  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [])

  const handleSearch = useCallback(
    (q: string) => {
      setQuery(q)
      if (!q.trim()) {
        setResults([])
        setActiveIndex(-1)
        setSearching(false)
        if (debounceRef.current) clearTimeout(debounceRef.current)
        return
      }
      setSearching(true)
      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(() => {
        const data = searchSpotlight(q, currentGen)
        setResults(data)
        setActiveIndex(data.length > 0 ? 0 : -1)
        setSearching(false)
      }, 150)
    },
    [currentGen]
  )

  const closeAndReset = useCallback(() => {
    onClose()
    setQuery("")
    setResults([])
  }, [onClose])

  // TN.5: navegar segun el tipo de resultado
  const navigate = useCallback(
    (hit: SpotlightHit) => {
      closeAndReset()
      if (hit.kind === "pokemon") router.push(`/${locale}/${currentGen}/pokemon/${hit.data.slug}`)
      else if (hit.kind === "item") router.push(`/${locale}/${currentGen}/items/${hit.slug}`)
      else router.push(`/${locale}/${currentGen}/moves?q=${encodeURIComponent(hit.slug)}`)
    },
    [closeAndReset, router, locale, currentGen]
  )

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current()
    }
    document.addEventListener("keydown", handleEscape)
    return () => document.removeEventListener("keydown", handleEscape)
  }, [])

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (contentRef.current && !contentRef.current.contains(e.target as Node)) {
        onCloseRef.current()
      }
    }
    document.addEventListener("click", handleClick)
    return () => document.removeEventListener("click", handleClick)
  }, [])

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
          navigate(results[activeIndex >= 0 ? activeIndex : 0])
          break
      }
    },
    [results, activeIndex, navigate]
  )

  const sectionLabel = (kind: SpotlightHit["kind"]) =>
    kind === "pokemon" ? t("home.sectionPokemon") : kind === "item" ? t("home.sectionItems") : t("home.sectionMoves")

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-background/70 backdrop-blur-md" />

      {/* Content */}
      <div ref={contentRef} className="relative z-10 w-full max-w-xl px-4">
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

        {/* Loading spinner */}
        <AnimatePresence>
          {searching && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center justify-center gap-2 rounded-2xl border bg-card p-6 text-sm text-muted-foreground"
            >
              <div className="size-4 animate-spin rounded-full border-2 border-muted border-t-foreground" />
              {t("common.search")}...
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results */}
        <AnimatePresence>
          {!searching && results.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="max-h-96 overflow-auto rounded-2xl border bg-card p-2 shadow-lg"
              role="listbox"
              aria-label={t("home.searchPlaceholder")}
            >
              {results.map((hit, i) => {
                const prevKind = i > 0 ? results[i - 1].kind : null
                return (
                  <div key={`${hit.kind}:${hit.kind === "pokemon" ? hit.data.slug : hit.slug}`}>
                    {hit.kind !== prevKind && (
                      <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/70">
                        {sectionLabel(hit.kind)}
                      </p>
                    )}
                    {hit.kind === "pokemon" ? (
                      <button
                        className={cn(
                          "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                          i === activeIndex ? "bg-muted" : "hover:bg-muted/50"
                        )}
                        onClick={() => navigate(hit)}
                        onPointerMove={() => setActiveIndex(i)}
                        role="option"
                        aria-selected={i === activeIndex}
                      >
                        {hit.data.spriteUrl ? (
                          <img
                            src={searchSpriteUrl(hit.data.id, currentGen)}
                            alt=""
                            className="size-10 shrink-0 object-contain"
                            style={{ imageRendering: currentGen <= 5 ? "pixelated" : undefined }}
                            loading="lazy"
                            onError={(e) => {
                              if (e.currentTarget.src !== hit.data.spriteUrl) {
                                e.currentTarget.src = hit.data.spriteUrl
                              }
                            }}
                          />
                        ) : (
                          <div className="size-10 shrink-0 rounded-full bg-muted" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-semibold">
                              {locale === "es" ? hit.data.nameEs : hit.data.nameEn}
                            </span>
                            <span className="shrink-0 text-xs text-muted-foreground">
                              {hit.data.nationalNumber}
                            </span>
                          </div>
                          <div className="mt-0.5 flex gap-1">
                            {hit.data.types.map((type) => (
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
                    ) : hit.kind === "item" ? (
                      <button
                        className={cn(
                          "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors",
                          i === activeIndex ? "bg-muted" : "hover:bg-muted/50"
                        )}
                        onClick={() => navigate(hit)}
                        onPointerMove={() => setActiveIndex(i)}
                        role="option"
                        aria-selected={i === activeIndex}
                      >
                        {hit.sprite ? (
                          <img src={hit.sprite} alt="" className="size-8 shrink-0 object-contain" loading="lazy" />
                        ) : (
                          <Package className="size-8 shrink-0 p-1.5 text-muted-foreground" />
                        )}
                        <span className="truncate text-sm font-semibold">
                          {locale === "es" ? hit.nameEs : hit.nameEn}
                        </span>
                      </button>
                    ) : (
                      <button
                        className={cn(
                          "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors",
                          i === activeIndex ? "bg-muted" : "hover:bg-muted/50"
                        )}
                        onClick={() => navigate(hit)}
                        onPointerMove={() => setActiveIndex(i)}
                        role="option"
                        aria-selected={i === activeIndex}
                      >
                        <Swords className="size-8 shrink-0 p-1.5 text-muted-foreground" />
                        <span className="truncate text-sm font-semibold">{hit.nameEs}</span>
                        <span
                          className={cn(
                            "shrink-0 rounded px-1.5 py-px text-[10px] font-semibold uppercase",
                            TYPE_COLORS[hit.type] ?? "bg-muted"
                          )}
                        >
                          {locale === "es" ? (TYPE_NAMES_ES[hit.type] ?? hit.type) : hit.type}
                        </span>
                      </button>
                    )}
                  </div>
                )
              })}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {!searching && query.length > 0 && results.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="rounded-2xl border bg-card p-8 text-center text-sm text-muted-foreground"
            >
              {t("home.searchEmpty")}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
