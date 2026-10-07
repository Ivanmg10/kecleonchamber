"use client"

import Link from "next/link"
import { useTranslations } from "next-intl"
import { AlertTriangle } from "lucide-react"

export default function LocaleError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const t = useTranslations("pageStatus")

  return (
    <div className="container mx-auto flex min-h-[50vh] max-w-lg flex-col items-center justify-center gap-4 px-4 text-center">
      <AlertTriangle className="size-10 text-amber-500" />
      <h1 className="text-2xl font-bold tracking-tight">{t("errorTitle")}</h1>
      <p className="text-sm text-muted-foreground">{t("errorDesc")}</p>
      {error.digest && (
        <p className="text-xs text-muted-foreground/60">ref: {error.digest}</p>
      )}
      <div className="flex gap-3">
        <button
          onClick={reset}
          className="rounded-lg border border-border bg-muted/30 px-4 py-2 text-sm font-medium transition-colors hover:bg-muted/60"
        >
          {t("retry")}
        </button>
        <Link
          href="/"
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          {t("backHome")}
        </Link>
      </div>
    </div>
  )
}
