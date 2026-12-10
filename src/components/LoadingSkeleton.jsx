export function PageSkeleton() {
  return (
    <div className="max-w-5xl mx-auto px-5 py-16 space-y-6 animate-pulse" aria-busy="true" aria-label="Loading page">
      <div className="h-10 w-56 rounded bg-ink/10" />
      <div className="h-4 w-80 max-w-full rounded bg-ink/10" />
      <div className="grid md:grid-cols-2 gap-5 pt-4">
        <div className="h-36 rounded-lg bg-ink/10" />
        <div className="h-36 rounded-lg bg-ink/10" />
        <div className="h-36 rounded-lg bg-ink/10" />
        <div className="h-36 rounded-lg bg-ink/10" />
      </div>
    </div>
  )
}
