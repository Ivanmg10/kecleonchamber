"use client"

import { motion } from "framer-motion"

function SkeletonBar({ className }: { className?: string }) {
  return (
    <motion.div
      className={`h-4 rounded-full bg-muted ${className ?? ""}`}
      animate={{ opacity: [0.3, 0.5, 0.3] }}
      transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
    />
  )
}

export default function PokemonLoading() {
  return (
    <motion.div
      className="mx-auto max-w-6xl px-4 py-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.15 }}
    >
      {/* Back link */}
      <div className="mb-6 h-5 w-32">
        <SkeletonBar className="h-4 w-28" />
      </div>

      {/* Glass card */}
      <div className="rounded-2xl border border-border/30 bg-muted/30 p-4 backdrop-blur-md sm:p-6">
        <div className="grid gap-6 sm:grid-cols-[auto_1fr] sm:gap-10">
          {/* Sprite placeholder */}
          <div className="flex flex-col items-center">
            <motion.div
              className="mx-auto flex size-48 shrink-0 items-center justify-center rounded-2xl bg-muted/50 sm:mx-0 sm:size-56"
              animate={{ opacity: [0.3, 0.6, 0.3] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
            >
              <motion.div
                className="size-20 rounded-full border-[6px] border-muted-foreground/20"
                animate={{ rotate: 360 }}
                transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }}
                style={{ borderTopColor: "var(--muted-foreground)" }}
              />
            </motion.div>

            {/* Game filter pills placeholder */}
            <div className="mt-2 flex gap-1">
              <SkeletonBar className="h-7 w-10 rounded-lg" />
              <SkeletonBar className="h-7 w-10 rounded-lg" />
              <SkeletonBar className="h-7 w-10 rounded-lg" />
            </div>
          </div>

          {/* Info skeleton */}
          <div>
            <SkeletonBar className="mb-2 h-3 w-16" />
            <SkeletonBar className="mb-1 h-9 w-48" />
            <SkeletonBar className="mb-3 h-4 w-24" />

            {/* Type badges */}
            <div className="mb-4 flex gap-1.5">
              <SkeletonBar className="h-6 w-16 rounded-lg" />
              <SkeletonBar className="h-6 w-16 rounded-lg" />
            </div>

            {/* Flavor text */}
            <SkeletonBar className="mb-1 h-3 w-full" />
            <SkeletonBar className="mb-1 h-3 w-11/12" />
            <SkeletonBar className="mb-4 h-3 w-2/3" />

            {/* Abilities */}
            <SkeletonBar className="mb-2 h-3 w-20" />
            <div className="flex gap-2">
              <SkeletonBar className="h-9 w-24 rounded-lg" />
              <SkeletonBar className="h-9 w-32 rounded-lg" />
            </div>
          </div>
        </div>

        {/* Stats section */}
        <div className="mt-10">
          <SkeletonBar className="mb-4 h-5 w-24" />
          <div className="space-y-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="flex items-center gap-4">
                <SkeletonBar className="h-3 w-16 sm:w-20" />
                <SkeletonBar className="h-3 w-7" />
                <SkeletonBar className="h-3.5 flex-1 rounded-full" />
              </div>
            ))}
            <div className="mt-4 border-t pt-3">
              <div className="flex items-center gap-4">
                <SkeletonBar className="h-3 w-16 sm:w-20" />
                <SkeletonBar className="h-3 w-9" />
              </div>
            </div>
          </div>
        </div>

        {/* Info cards */}
        <div className="mt-8">
          <SkeletonBar className="mb-4 h-5 w-24" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-center gap-2 rounded-lg border bg-card p-3">
                <div className="size-4">
                  <SkeletonBar className="size-4 rounded" />
                </div>
                <div className="space-y-1">
                  <SkeletonBar className="h-2.5 w-10" />
                  <SkeletonBar className="h-3 w-14" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Moves / Encounters placeholder */}
      <div className="mt-6 rounded-2xl border border-border/30 bg-muted/30 p-4 backdrop-blur-md sm:p-6">
        <SkeletonBar className="h-5 w-28" />
      </div>

      <div className="mt-6 rounded-2xl border border-border/30 bg-muted/30 p-4 backdrop-blur-md sm:p-6">
        <SkeletonBar className="h-5 w-20" />
      </div>
    </motion.div>
  )
}
