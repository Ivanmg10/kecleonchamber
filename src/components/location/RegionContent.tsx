"use client"

import { useMemo } from "react"
import { motion } from "framer-motion"
import { ArrowLeft, MapPin } from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { fadeUp, staggerContainer, staggerItem } from "@/lib/animations"
import {
  categorizeLocation,
  getLocationSpanishName,
  getLocationGen,
} from "@/lib/location-helpers"
import type { RegionData } from "@/lib/api/pokeapi"
import { GEN_LABEL } from "@/lib/generations"

interface RegionContentProps {
  region: RegionData
  locale: string
  selectedGen: number
}

// Broad categories mapped from specific ones
const BROAD_GROUPS: { key: string; label: { es: string; en: string }; color: string; includes: string[] }[] = [
  {
    key: "settlements",
    label: { es: "Ciudades y Pueblos", en: "Cities & Towns" },
    color: "bg-blue-500/10 border-blue-500/30 text-blue-500",
    includes: ["city", "town"],
  },
  {
    key: "routes",
    label: { es: "Rutas y Senderos", en: "Routes & Paths" },
    color: "bg-green-500/10 border-green-500/30 text-green-500",
    includes: ["route", "path"],
  },
  {
    key: "nature",
    label: { es: "Naturaleza", en: "Nature" },
    color: "bg-emerald-500/10 border-emerald-500/30 text-emerald-500",
    includes: ["cave", "forest", "water", "mountain", "river", "lake", "sea", "desert", "jungle", "volcano", "island", "beach", "bay", "meadow", "marsh", "plain", "spring", "falls"],
  },
  {
    key: "landmarks",
    label: { es: "Lugares emblemáticos", en: "Landmarks" },
    color: "bg-purple-500/10 border-purple-500/30 text-purple-500",
    includes: ["tower", "temple", "ruins", "chamber", "garden", "mansion", "altar"],
  },
  {
    key: "facilities",
    label: { es: "Instalaciones", en: "Facilities" },
    color: "bg-amber-500/10 border-amber-500/30 text-amber-500",
    includes: ["victory-road", "league", "safari", "gate", "tunnel", "power-plant", "factory", "mine", "ranch", "lab", "farm", "arena", "pokecenter", "mart", "building", "park"],
  },
]

export function RegionContent({ region, locale, selectedGen }: RegionContentProps) {
  // Group locations into broad categories
  const grouped = useMemo(() => {
    const map: Record<string, { name: string; slug: string; esName: string; enName: string }[]> = {}
    // Initialize all broad groups
    for (const bg of BROAD_GROUPS) {
      map[bg.key] = []
    }
    const others: typeof map[string] = []

    for (const loc of region.locations) {
      const cat = categorizeLocation(loc.slug)
      const entry = {
        name: loc.name,
        slug: loc.slug,
        esName: getLocationSpanishName(loc.slug, "es"),
        enName: getLocationSpanishName(loc.slug, "en"),
      }
      let placed = false
      for (const bg of BROAD_GROUPS) {
        if (bg.includes.includes(cat)) {
          map[bg.key].push(entry)
          placed = true
          break
        }
      }
      if (!placed) {
        others.push(entry)
      }
    }
    if (others.length > 0) {
      map["others"] = others
    }

    // Build result
    const result: { key: string; label: string; color: string; locations: typeof map[string] }[] = []
    for (const bg of BROAD_GROUPS) {
      const locs = map[bg.key]
      if (locs.length > 0) {
        locs.sort((a, b) => a.esName.localeCompare(b.esName))
        result.push({
          key: bg.key,
          label: bg.label[locale as "es" | "en"] ?? bg.key,
          color: bg.color,
          locations: locs,
        })
      }
    }
    if (others.length > 0) {
      others.sort((a, b) => a.esName.localeCompare(b.esName))
      result.push({
        key: "others",
        label: locale === "es" ? "Otros" : "Other",
        color: "bg-muted/30 border-border text-muted-foreground",
        locations: others,
      })
    }
    return result
  }, [region.locations, locale])

  const gen = getLocationGen(region.mainGeneration)
  const genLabel = GEN_LABEL[gen] ? GEN_LABEL[gen][locale as "es" | "en"] : ""

  return (
    <motion.div
      className="container mx-auto px-4 py-8"
      initial="hidden"
      animate="visible"
      variants={staggerContainer}
    >
      <motion.div variants={fadeUp} className="mb-2">
        <Link
          href={`/${locale}/${selectedGen}/location`}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          {locale === "es" ? "Volver a regiones" : "Back to regions"}
        </Link>
      </motion.div>

      <motion.div variants={fadeUp} className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <MapPin className="h-6 w-6 text-primary" />
          <h1 className="text-3xl font-bold tracking-tight">
            {region.names[locale as "es" | "en"] ?? region.names.en}
          </h1>
        </div>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          {genLabel && <span>{genLabel}</span>}
          <span>
            {region.locations.length} {locale === "es" ? "ubicaciones" : "locations"}
          </span>
        </div>
      </motion.div>

      <motion.div className="space-y-6" variants={staggerContainer}>
        {grouped.map((group) => (
          <motion.div key={group.key} variants={staggerItem}>
            <div className="flex items-center gap-2 mb-3">
              <span className={cn(
                "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border",
                group.color
              )}>
                {group.label}
              </span>
              <span className="text-xs text-muted-foreground">({group.locations.length})</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
              {group.locations.map((loc) => (
                <Link
                  key={loc.slug}
                  href={`/${locale}/${selectedGen}/location/${region.slug}/${loc.slug}`}
                  className={cn(
                    "px-3 py-2 rounded-lg border text-sm font-medium transition-all duration-200",
                    "hover:scale-[1.02] hover:shadow-sm hover:border-primary/50",
                    "bg-muted/10 border-border/50 text-foreground truncate"
                  )}
                >
                  {locale === "es" ? loc.esName : loc.enName}
                </Link>
              ))}
            </div>
          </motion.div>
        ))}
      </motion.div>
    </motion.div>
  )
}
