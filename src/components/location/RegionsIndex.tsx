"use client"

import { motion } from "framer-motion"
import { MapPin } from "lucide-react"
import Link from "next/link"
import { fadeUp, staggerContainer, staggerItem } from "@/lib/animations"
import { getLocationGen } from "@/lib/location-helpers"
import type { RegionData } from "@/lib/api/pokeapi"
import { GEN_GRADIENT, GEN_LABEL } from "@/lib/generations"

interface RegionsIndexProps {
  regions: RegionData[]
  locale: string
  selectedGen: number
}

export function RegionsIndex({ regions, locale, selectedGen }: RegionsIndexProps) {
  return (
    <motion.div
      className="container mx-auto px-4 py-8"
      initial="hidden"
      animate="visible"
      variants={staggerContainer}
    >
      <motion.div variants={fadeUp} className="mb-2">
        <Link
          href={`/${locale}/${selectedGen}`}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <MapPin className="h-4 w-4" />
          {locale === "es" ? "Volver al inicio" : "Back to home"}
        </Link>
      </motion.div>

      <motion.h1
        variants={fadeUp}
        className="text-3xl font-bold tracking-tight mb-3"
      >
        {locale === "es" ? "Regiones" : "Regions"}
      </motion.h1>

      <motion.p variants={fadeUp} className="text-muted-foreground mb-8 max-w-2xl">
        {locale === "es"
          ? "Explora las regiones del mundo Pokémon, sus ciudades, rutas y lugares emblemáticos."
          : "Explore the regions of the Pokémon world, their cities, routes and iconic locations."}
      </motion.p>

      <motion.div
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4"
        variants={staggerContainer}
      >
        {regions.map((region) => {
          const gen = getLocationGen(region.mainGeneration)
          const isFromGen = gen === selectedGen
          const gradient = GEN_GRADIENT[gen] ?? "from-muted to-muted"
          const genLabel = GEN_LABEL[gen]
          const showGen = genLabel ? genLabel[locale as "es" | "en"] : ""

          return (
            <motion.div key={region.slug} variants={staggerItem}>
              <Link
                href={`/${locale}/${selectedGen}/location/${region.slug}`}
                className="block"
              >
                <div className={`
                  group relative rounded-2xl border bg-muted/20 backdrop-blur-md p-5
                  transition-all duration-300 hover:scale-[1.03] hover:shadow-lg
                  ${isFromGen ? "border-primary/50 ring-2 ring-primary/20" : "border-border/50"}
                `}>
                  <div className={`absolute inset-0 rounded-2xl bg-gradient-to-br ${gradient} opacity-[0.06] group-hover:opacity-[0.12] transition-opacity duration-300`} />
                  
                  <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-3">
                      <div>
                        <h3 className="font-semibold text-lg leading-tight">
                          {region.names[locale as "es" | "en"] ?? region.names.en}
                        </h3>
                        {showGen && (
                          <span className="text-xs text-muted-foreground">{showGen}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                      <span>
                        {region.locations.length} {locale === "es" ? "ubicaciones" : "locations"}
                      </span>
                      {isFromGen && (
                        <span className="inline-flex items-center gap-1 text-primary text-xs">
                          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                          {locale === "es" ? "Generación actual" : "Current gen"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>
          )
        })}
      </motion.div>
    </motion.div>
  )
}
