import { cn } from "@/lib/utils"
import { TYPE_COLORS } from "@/lib/pokemon-types"

interface TypeBadgeProps {
  type: string
  className?: string
}

export function TypeBadge({ type, className }: TypeBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-3 py-0.5 text-xs font-semibold uppercase tracking-wide",
        TYPE_COLORS[type] ?? "bg-muted text-muted-foreground",
        className
      )}
    >
      {type}
    </span>
  )
}
