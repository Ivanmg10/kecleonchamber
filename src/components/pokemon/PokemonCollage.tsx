"use client"

import { useState, useEffect } from "react"

function genMax(gen: number): number {
  const r: Record<number, number> = {
    1: 151, 2: 251, 3: 386, 4: 493, 5: 649, 6: 721, 7: 809, 8: 905, 9: 1025,
  }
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

function generateSprites(gen: number, cellsX: number, cellsY: number): SpritePos[] {
  const max = genMax(gen)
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

interface Props { gen: number }

export function PokemonCollage({ gen }: Props) {
  const [sprites, setSprites] = useState<SpritePos[]>([])
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setSprites(generateSprites(gen, 14, 10))
    setMounted(true)
  }, [gen])

  if (!mounted) {
    return (
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute inset-0 bg-background/70 dark:bg-muted/30" />
        <div
          className="absolute inset-0"
          style={{

            background: "radial-gradient(ellipse at center, transparent 20%, rgba(0,0,0,0.15) 100%)",
          }}
        />
      </div>
    )
  }

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 bg-background/70 dark:bg-muted/30" />
      <div
        className="absolute inset-0"
        style={{
          background: "radial-gradient(ellipse at center, transparent 20%, rgba(0,0,0,0.15) 100%)",
        }}
      />

      {sprites.map((s, i) => (
        <img
          key={i}
          src={spriteUrl(s.id, gen)}
          alt=""
          className="absolute"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: 72,
            height: 72,
            transform: "translate(-50%, -50%)",
            opacity: 0.12,
            imageRendering: gen <= 5 ? "pixelated" : undefined,
          }}
          loading="lazy"
        />
      ))}
    </div>
  )
}
