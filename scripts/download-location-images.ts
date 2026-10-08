#!/usr/bin/env tsx
/**
 * Downloads location images referenced in src/data/location-details.json
 * (Serebii / Bulbapedia / Fandom hotlinks) into public/locations/<slug>/ and
 * rewrites the JSON to local paths. Anything that fails to download becomes
 * null in the JSON, so the UI shows the "Sin imagen" placeholder instead of a
 * broken hotlink that rots later.
 *
 * Run with: npx tsx scripts/download-location-images.ts
 * Idempotent: already-downloaded files are skipped.
 */
import fs from "fs"
import path from "path"

const DETAILS = path.join(__dirname, "..", "src", "data", "location-details.json")
const OUT_DIR = path.join(__dirname, "..", "public", "locations")
const DELAY_MS = 250
const TIMEOUT_MS = 15000

interface Details {
  description: string | null
  text: string | null
  image: string | null
  images: Record<string, string>
  connections: { direction: string; name: string; slug: string }[]
  maps: string[]
  hms: string[]
  pageTitle: string | null
}

function extOf(url: string): string {
  const m = url.match(/\.(png|jpe?g|gif|webp)(\?|$)/i)
  return m ? `.${m[1].toLowerCase()}` : ".png"
}

function slotFile(slot: string, url: string): string {
  return `${slot}${extOf(url)}`
}

async function download(url: string, dest: string): Promise<boolean> {
  if (fs.existsSync(dest)) return true
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Accept: "image/avif,image/webp,image/png,image/*,*/*;q=0.8",
        "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
        // Fandom (static.wikia.nocookie.net) responde 403 sin cabeceras de
        // navegador real; con Sec-Fetch-* + Accept-Language responde 200.
        "Sec-Fetch-Dest": "image",
        "Sec-Fetch-Mode": "no-cors",
        "Sec-Fetch-Site": "cross-site",
        Referer: new URL(url).origin + "/",
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!res.ok) return false
    const buf = Buffer.from(await res.arrayBuffer())
    if (buf.length < 100) return false
    fs.writeFileSync(dest, buf)
    return true
  } catch {
    return false
  }
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

async function main() {
  const data = JSON.parse(fs.readFileSync(DETAILS, "utf-8")) as Record<string, Details>
  fs.mkdirSync(OUT_DIR, { recursive: true })

  let downloaded = 0
  let failed = 0
  let skipped = 0
  const slugs = Object.keys(data)

  for (const [i, slug] of slugs.entries()) {
    const d = data[slug]
    const dir = path.join(OUT_DIR, slug)
    const jobs: { url: string; dest: string; slot: string }[] = []

    if (d.image) jobs.push({ url: d.image, dest: path.join(dir, slotFile("image", d.image)), slot: "image" })
    for (const [gen, url] of Object.entries(d.images ?? {})) {
      jobs.push({ url, dest: path.join(dir, slotFile(`gen-${gen}`, url)), slot: `gen:${gen}` })
    }
    d.maps?.forEach((url, idx) => {
      jobs.push({ url, dest: path.join(dir, slotFile(`map-${idx}`, url)), slot: `map:${idx}` })
    })
    if (jobs.length === 0) continue
    fs.mkdirSync(dir, { recursive: true })

    for (const job of jobs) {
      // Re-run safety: entries already rewritten to local paths stay as-is.
      if (!/^https?:\/\//.test(job.url)) {
        const exists = fs.existsSync(path.join(__dirname, "..", "public", job.url))
        if (exists) { skipped++; continue }
      }
      const ok = await download(job.url, job.dest)
      const rel = `/locations/${slug}/${path.basename(job.dest)}`
      if (ok) {
        downloaded++
        // rewrite to local path
        if (job.slot === "image") d.image = rel
        else if (job.slot.startsWith("gen:")) d.images[job.slot.slice(4)] = rel
        else if (job.slot.startsWith("map:")) d.maps[Number(job.slot.slice(4))] = rel
      } else {
        failed++
        if (job.slot === "image") d.image = null
        else if (job.slot.startsWith("gen:")) delete d.images[job.slot.slice(4)]
        else if (job.slot.startsWith("map:")) d.maps[Number(job.slot.slice(4))] = ""
        await sleep(DELAY_MS)
      }
    }
    if (i % 50 === 0) console.log(`  ${i}/${slugs.length} locations (ok=${downloaded} fail=${failed})`)
    await sleep(DELAY_MS)
  }

  // drop emptied maps entries
  for (const d of Object.values(data)) {
    d.maps = (d.maps ?? []).filter(Boolean)
  }

  fs.writeFileSync(DETAILS, JSON.stringify(data, null, 2))
  console.log(`\nDone: ${downloaded} downloaded, ${failed} failed (placeholder), ${skipped} skipped.`)
  console.log(`location-details.json rewritten with local /locations/ paths.`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
