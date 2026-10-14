"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter, useParams, usePathname } from "next/navigation"
import { useLocale, useTranslations } from "next-intl"
import { motion } from "framer-motion"
import { Search, ChevronDown, BookOpen, Egg, MapPin, Compass, Package, Swords, Gamepad2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { ThemeToggle } from "@/components/theme/ThemeToggle"
import dynamic from "next/dynamic"
import { GEN_GRADIENT, GEN_LABEL, GENERATIONS, DEFAULT_GEN } from "@/lib/generations"
import Link from "next/link"

// C2: el spotlight (y su índice de búsqueda) solo se carga al abrirse,
// no en el chunk de cada página.
const SpotlightSearch = dynamic(
  () => import("@/components/search/SpotlightSearch").then((m) => m.SpotlightSearch),
  { ssr: false }
)

const NAV_ITEMS = [
  { href: "/pokedex", icon: BookOpen, label: "header.pokedex" },
  { href: "/items", icon: Package, label: "header.items" },
  { href: "/moves", icon: Swords, label: "header.moves" },
  { href: "/breeding", icon: Egg, label: "header.breeding" },
  { href: "/location", icon: MapPin, label: "header.locations" },
  { href: "/spinoffs", icon: Gamepad2, label: "header.spinoffs" },
] as const

export function Header() {
  const locale = useLocale()
  const router = useRouter()
  const pathname = usePathname()
  const params = useParams()
  const t = useTranslations()

  const currentGen = typeof params?.gen === "string" ? parseInt(params.gen) : DEFAULT_GEN
  const [genOpen, setGenOpen] = useState(false)
  const [navOpen, setNavOpen] = useState(false)
  const [spotlightOpen, setSpotlightOpen] = useState(false)
  const [spotlightQuery, setSpotlightQuery] = useState("")
  const isHome = /^\/[a-z]{2}\/\d+$/.test(pathname)

  const navigateToGen = useCallback(
    (gen: number) => {
      const newPath = pathname.replace(/\/\d+(\/|$)/, `/${gen}$1`).replace(/\/\d+$/, `/${gen}`)
      if (!newPath.includes(`/${gen}`)) {
        router.push(`/${locale}/${gen}`)
      } else {
        router.push(newPath)
      }
    },
    [pathname, locale, router]
  )

  // T6.D: el spotlight se abre solo con "/" o Ctrl/Cmd+K, no con cualquier tecla
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if (spotlightOpen) return
      const el = e.target as HTMLElement | null
      const inField =
        ["INPUT", "TEXTAREA", "SELECT"].includes(el?.tagName ?? "") || el?.isContentEditable
      const openCombo = e.key === "/" || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")
      if (openCombo && !inField) {
        e.preventDefault()
        setSpotlightQuery("")
        setSpotlightOpen(true)
      }
    }
    document.addEventListener("keydown", handleGlobalKey)
    return () => document.removeEventListener("keydown", handleGlobalKey)
  }, [spotlightOpen])

  // Click outside o Escape cierran los dropdowns de gen/nav
  useEffect(() => {
    if (!genOpen && !navOpen) return
    const close = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest(".gen-dropdown") && !(e.target as HTMLElement).closest(".nav-dropdown")) {
        setGenOpen(false)
        setNavOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setGenOpen(false)
        setNavOpen(false)
      }
    }
    document.addEventListener("click", close)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("click", close)
      document.removeEventListener("keydown", onKey)
    }
  }, [genOpen, navOpen])

  return (
    <>
      {spotlightOpen && <SpotlightSearch initialQuery={spotlightQuery} onClose={() => { setSpotlightOpen(false); setSpotlightQuery("") }} />}

      <header
        className={cn(
          "sticky top-0 z-40 border-b backdrop-blur-sm",
          isHome ? "bg-transparent border-transparent" : "bg-background/80"
        )}
      >
        <motion.div
          className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4"
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
        >
          <Link
            href={`/${locale}/${currentGen}`}
            className="shrink-0 text-lg font-extrabold tracking-tight"
          >
            PokéWiki
          </Link>

          {/* Gen dropdown */}
          <div className="relative shrink-0">
            <button
              onClick={() => setGenOpen(!genOpen)}
              aria-expanded={genOpen}
              aria-haspopup="true"
              className={cn(
                "flex items-center gap-2 rounded-lg bg-gradient-to-r px-3.5 py-1.5 text-sm font-bold text-white",
                GEN_GRADIENT[currentGen]
              )}
            >
              {t("header.gen")} {currentGen}
              <ChevronDown className={cn("size-4 transition-transform", genOpen && "rotate-180")} />
            </button>

            {genOpen && (
              <div className="absolute left-0 top-full z-20 mt-1.5 rounded-xl border bg-popover p-2 shadow-lg gen-dropdown">
                <div className="flex flex-col gap-1 min-w-32">
                  {GENERATIONS.map((gen) => {
                    const isSel = currentGen === gen
                    return (
                      <span
                        key={gen}
                        className={cn(
                          "inline-flex rounded-lg bg-gradient-to-r p-[1.5px] transition-all",
                          GEN_GRADIENT[gen],
                          isSel ? "shadow-sm" : "opacity-60 hover:opacity-100"
                        )}
                      >
                        <button
                          onClick={() => {
                            navigateToGen(gen)
                            setGenOpen(false)
                          }}
                          className={cn(
                            "w-full rounded-[7px] px-3.5 py-1.5 text-sm font-bold transition-all",
                            isSel
                              ? `bg-gradient-to-r ${GEN_GRADIENT[gen]} text-white`
                              : "bg-muted/80 text-muted-foreground hover:bg-accent/60"
                          )}
                        >
                          {GEN_LABEL[gen]?.[locale as "es" | "en"] ?? `${t("header.gen")} ${gen}`}
                        </button>
                      </span>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Nav dropdown */}
          <div className="relative shrink-0">
            <button
              onClick={() => setNavOpen(!navOpen)}
              aria-expanded={navOpen}
              aria-haspopup="true"
              className="flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground hover:bg-muted/50"
            >
              <Compass className="size-4" />
              <span className="hidden sm:inline">{locale === "es" ? "Navegar" : "Browse"}</span>
              <ChevronDown className={cn("size-3.5 transition-transform", navOpen && "rotate-180")} />
            </button>

            {navOpen && (
              <div className="absolute left-0 top-full z-20 mt-1.5 rounded-xl border bg-popover p-2 shadow-lg nav-dropdown min-w-44">
                <div className="flex flex-col gap-0.5">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon
                    return (
                      <Link
                        key={item.href}
                        href={`/${locale}/${currentGen}${item.href}`}
                        onClick={() => setNavOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground hover:bg-muted/50"
                      >
                        <Icon className="size-4" />
                        {t(item.label)}
                      </Link>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Search trigger button */}
          <button
            onClick={() => { setSpotlightQuery(""); setSpotlightOpen(true) }}
            className="group flex flex-1 max-w-md items-center gap-2 rounded-xl border-2 border-border/50 bg-muted/40 px-3.5 py-1.5 text-sm text-muted-foreground transition-colors hover:border-ring/50 hover:bg-muted/60 ml-auto"
          >
            <Search className="size-4 shrink-0" />
            <span className="flex-1 text-left">{t("home.searchPlaceholder")}</span>
            <kbd className="hidden rounded-md border bg-background px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline-block">
              /
            </kbd>
          </button>

          <ThemeToggle />
        </motion.div>
      </header>
    </>
  )
}
