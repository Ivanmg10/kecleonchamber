import { notFound } from "next/navigation"
import { getTranslations } from "next-intl/server"
import ItemsContent, { type ItemRow } from "@/components/items/ItemsContent"
import { GENERATIONS } from "@/lib/generations"
import type { Metadata } from "next"
import itemData from "@/data/item-data.json"

interface RawItem {
  nameEn: string
  nameEs: string
  category: string
  sprite: string | null
  gens: number[]
}

const ITEMS = itemData as unknown as Record<string, RawItem>

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "items" })
  return { title: t("title") }
}

export default async function ItemsPage({
  params,
}: {
  params: Promise<{ locale: string; gen: string }>
}) {
  const { gen: genStr } = await params
  const gen = parseInt(genStr)
  if (isNaN(gen) || !(GENERATIONS as readonly number[]).includes(gen)) notFound()

  const items: ItemRow[] = Object.entries(ITEMS)
    .filter(([, it]) => (it.gens ?? []).includes(gen))
    .map(([slug, it]) => ({ slug, nameEs: it.nameEs, nameEn: it.nameEn, category: it.category, sprite: it.sprite }))
    .sort((a, b) => a.nameEs.localeCompare(b.nameEs, "es"))

  return <ItemsContent items={items} gen={gen} />
}
