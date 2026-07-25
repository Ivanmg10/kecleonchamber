export default function Loading() {
  return (
    <div className="container mx-auto px-4 py-8 animate-pulse">
      <div className="h-6 w-32 bg-muted rounded mb-8" />
      <div className="h-10 w-64 bg-muted rounded mb-4" />
      <div className="h-4 w-48 bg-muted rounded mb-8" />
      <div className="space-y-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-2xl border bg-muted/30 backdrop-blur-md p-6">
            <div className="h-6 w-40 bg-muted rounded mb-4" />
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {Array.from({ length: 8 }).map((_, j) => (
                <div key={j} className="h-10 bg-muted rounded-lg" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
