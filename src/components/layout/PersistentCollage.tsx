"use client"

import { useState, useEffect, useRef } from "react"
import { usePathname } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"

function genMax(gen: number): number {
  const r: Record<number, number> = { 1: 151, 2: 251, 3: 386, 4: 493, 5: 649, 6: 721, 7: 809, 8: 905, 9: 1025 }
  return r[gen] ?? 151
}

function spriteUrl(id: number, gen: number): string {
  const base = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon"
  if (gen === 1) return `${base}/versions/generation-i/red-blue/transparent/${id}.png`
  if (gen === 2) return `${base}/versions/generation-ii/gold/transparent/${id}.png`
  if (gen === 3) return `${base}/versions/generation-iii/emerald/${id}.png`
  if (gen === 4) return `${base}/versions/generation-iv/platinum/${id}.png`
  if (gen === 5) return `${base}/versions/generation-v/black-white/${id}.png`
  return `${base}/other/home/${id}.png`
}

function shuffle(arr: number[]): number[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

interface SpritePos { id: number; x: number; y: number }

function generateSprites(gen: number): SpritePos[] {
  const max = genMax(gen)
  const cellsX = 14
  const cellsY = 10
  const ids: number[] = []
  for (let i = 1; i <= max; i++) ids.push(i)
  while (ids.length < cellsX * cellsY) {
    for (let i = 1; i <= max; i++) ids.push(i)
  }
  shuffle(ids)

  const stepX = 100 / cellsX
  const stepY = 100 / cellsY
  const results: SpritePos[] = []

  for (let row = 0; row < cellsY; row++) {
    const offset = row % 2 === 0 ? 0 : stepX / 2
    for (let col = 0; col < cellsX; col++) {
      if ((row + col) % 2 === 0) {
        const x = parseFloat((col * stepX + offset + stepX / 2).toFixed(8))
        const y = parseFloat((row * stepY + stepY / 2).toFixed(8))
        results.push({
          id: ids[results.length % ids.length],
          x,
          y,
        })
      }
    }
  }
  return results
}

const imgCache = new Map<string, boolean>()

function preload(urls: string[]): Promise<void> {
  const unique = [...new Set(urls)]
  let remaining = unique.length
  if (remaining === 0) return Promise.resolve()

  return new Promise((resolve) => {
    for (const url of unique) {
      if (imgCache.has(url)) {
        remaining--
        if (remaining === 0) resolve()
        continue
      }
      const img = new Image()
      img.onload =
      img.onerror = () => {
        imgCache.set(url, true)
        remaining--
        if (remaining === 0) resolve()
      }
      img.src = url
    }
  })
}

interface Props {
  gen: number
  locale: string
}

export function PersistentCollage({ gen, locale }: Props) {
  const pathname = usePathname()
  const isHome = new RegExp(`^/${locale}/\\d+$`).test(pathname)

  const [sprites, setSprites] = useState<SpritePos[]>([])
  const [displayGen, setDisplayGen] = useState(gen)
  const [mounted, setMounted] = useState(false)
  const lastGen = useRef(gen)

  useEffect(() => {
    setSprites(generateSprites(gen))
    setMounted(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!mounted || lastGen.current === gen) return
    lastGen.current = gen

    const nextSprites = generateSprites(gen)
    const urls = nextSprites.map((s) => spriteUrl(s.id, gen))

    preload(urls).then(() => {
      setSprites(nextSprites)
      setDisplayGen(gen)
    })
  }, [gen, mounted])

  useEffect(() => {
    const timer = setTimeout(() => {
      const urls: string[] = []
      for (let g = 1; g <= 9; g++) {
        if (g === gen) continue
        const max = genMax(g)
        for (let id = 1; id <= max; id++) {
          urls.push(spriteUrl(id, g))
        }
      }
      preload(urls)
    }, 1000)
    return () => clearTimeout(timer)
  }, [gen])

  if (!isHome || !mounted) return null

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 bg-background/70 dark:bg-muted/30" />
      <div
        className="absolute inset-0"
        style={{ background: "radial-gradient(ellipse at center, transparent 20%, rgba(0,0,0,0.15) 100%)" }}
      />

      <AnimatePresence mode="wait">
        <motion.div
          key={displayGen}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: "easeInOut" }}
        >
          {sprites.map((s, i) => (
            <img
              key={i}
              src={spriteUrl(s.id, displayGen)}
              alt=""
              className="absolute"
              style={{
                left: `${s.x}%`,
                top: `${s.y}%`,
                width: 72,
                height: 72,
                transform: "translate(-50%, -50%)",
                opacity: 0.12,
                imageRendering: displayGen <= 5 ? "pixelated" : undefined,
              }}
            />
          ))}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
