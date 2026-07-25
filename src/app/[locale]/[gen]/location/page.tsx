import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { getAllRegions } from "@/lib/api/pokeapi"
import { getGenFromVersionGroup } from "@/lib/generations"
import { RegionsIndex } from "@/components/location/RegionsIndex"

interface PageParams {
  locale: string
  gen: string
}

export async function generateMetadata({
  params,
}: {
  params: Promise<PageParams>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "location" })
  return { title: t("regions") }
}

export default async function LocationIndexPage({
  params,
}: {
  params: Promise<PageParams>
}) {
  const { locale, gen: genStr } = await params
  const selectedGen = parseInt(genStr)
  const allRegions = await getAllRegions()
  const regions = allRegions.filter((r) => {
    if (["hisui", "orre"].includes(r.slug)) return false
    return r.versionGroups.some((vg) => getGenFromVersionGroup(vg) === selectedGen)
  })

  return (
    <RegionsIndex
      regions={regions}
      locale={locale}
      selectedGen={selectedGen}
    />
  )
}
