import { cn } from "@/lib/utils"
import { motion } from "framer-motion"

interface StatBarProps {
  label: string
  value: number
  color: string
  percent: string
}

export function StatBar({ label, value, color, percent }: StatBarProps) {
  return (
    <div className="flex items-center gap-4">
      <span className="w-16 shrink-0 text-right text-sm font-medium text-muted-foreground sm:w-20">
        {label}
      </span>
      <span className="w-9 shrink-0 text-right text-sm font-bold tabular-nums">
        {value}
      </span>
      <div className="relative h-3.5 flex-1 overflow-hidden rounded-full bg-muted">
        <motion.div
          className={cn("h-full rounded-full", color)}
          initial={{ width: 0 }}
          whileInView={{ width: percent }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
      </div>
    </div>
  )
}

interface StatRowProps {
  stats: { name: string; value: number; label: string; color: string; percent: string }[]
  total: number
  totalLabel: string
}

export function StatTable({ stats, total, totalLabel }: StatRowProps) {
  return (
    <div className="space-y-3">
      {stats.map((stat) => (
        <StatBar
          key={stat.name}
          label={stat.label}
          value={stat.value}
          color={stat.color}
          percent={stat.percent}
        />
      ))}
      <div className="mt-4 border-t pt-3">
        <div className="flex items-center gap-4">
          <span className="w-16 shrink-0 text-right text-sm font-bold text-muted-foreground sm:w-20">
            {totalLabel}
          </span>
          <span className="w-9 shrink-0 text-right text-sm font-extrabold tabular-nums">
            {total}
          </span>
        </div>
      </div>
    </div>
  )
}
