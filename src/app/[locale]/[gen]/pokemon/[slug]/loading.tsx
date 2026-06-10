"use client"

import { motion } from "framer-motion"

export default function PokemonLoading() {
  return (
    <motion.div
      className="mx-auto flex max-w-6xl flex-col items-center justify-center px-4 py-32"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.15 }}
    >
      <div className="flex flex-col items-center gap-4">
        <div className="relative">
          <div className="size-14 animate-spin rounded-full border-4 border-muted border-t-foreground" />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="size-6 rounded-full bg-background" />
          </div>
        </div>
        <span className="text-sm font-medium text-muted-foreground">
          Cargando Pokémon...
        </span>
      </div>
    </motion.div>
  )
}
