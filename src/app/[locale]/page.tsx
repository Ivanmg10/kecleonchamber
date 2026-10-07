import { redirect } from "next/navigation"
import { resolveLastGen } from "@/lib/last-gen"

export default async function HomeRedirect({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const gen = await resolveLastGen()
  redirect(`/${locale}/${gen}`)
}
