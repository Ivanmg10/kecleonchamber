import Link from "next/link"
import { getTranslations } from "next-intl/server"
import { Compass } from "lucide-react"

export default async function LocaleNotFound() {
  const t = await getTranslations("pageStatus")

  return (
    <div className="container mx-auto flex min-h-[50vh] max-w-lg flex-col items-center justify-center gap-4 px-4 text-center">
      <Compass className="size-10 text-muted-foreground" />
      <h1 className="text-2xl font-bold tracking-tight">{t("notFoundTitle")}</h1>
      <p className="text-sm text-muted-foreground">{t("notFoundDesc")}</p>
      <Link
        href="/"
        className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
      >
        {t("backHome")}
      </Link>
    </div>
  )
}
