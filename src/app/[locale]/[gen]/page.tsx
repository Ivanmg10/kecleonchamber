"use client"

import { useParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { motion } from "framer-motion"
import { PokemonCollage } from "@/components/pokemon/PokemonCollage"

export default function HomePage() {
  const params = useParams()
  const t = useTranslations("home")
  const gen = typeof params?.gen === "string" ? parseInt(params.gen) : 9

  return (
    <div className="relative flex min-h-[calc(100dvh-3.5rem)] flex-col items-center justify-center px-4 py-32">
      <PokemonCollage key={gen} gen={gen} />
      <motion.h1
        className="relative z-10 mb-2 text-center text-5xl font-extrabold tracking-tight sm:text-6xl md:text-7xl"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
      >
        {t("title")}
      </motion.h1>
      <motion.p
        className="relative z-10 text-center text-sm text-muted-foreground sm:text-base"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut", delay: 0.1 }}
      >
        {t("searchByNumber")}
      </motion.p>
    </div>
  )
}
