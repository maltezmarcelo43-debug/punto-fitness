/** Rediseño visual v1: loading placeholder shown while a route loads. */
export function PageSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 md:pt-10" role="status" aria-live="polite">
      <span className="sr-only">Cargando…</span>
      <div className="pf-skeleton-shimmer aspect-[1683/935] w-full rounded-2xl" />
      <div className="pf-skeleton-shimmer mt-6 h-6 w-40 rounded-md" />
      <div className="mt-4 grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="pf-skeleton-shimmer aspect-square w-full" />
            <div className="space-y-2 p-3">
              <div className="pf-skeleton-shimmer h-3 w-1/3 rounded" />
              <div className="pf-skeleton-shimmer h-4 w-4/5 rounded" />
              <div className="pf-skeleton-shimmer h-6 w-1/2 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
