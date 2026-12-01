import { useLocation } from "@tanstack/react-router";

/** Rediseño visual v1: loading placeholder shown while a route loads. Adapts its shape to the page being opened. */
const S = "pf-skeleton-shimmer";

function Cards({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className={`${S} aspect-square w-full`} />
          <div className="space-y-2 p-3">
            <div className={`${S} h-3 w-1/3 rounded`} />
            <div className={`${S} h-4 w-4/5 rounded`} />
            <div className={`${S} h-6 w-1/2 rounded`} />
          </div>
        </div>
      ))}
    </div>
  );
}

function Rows({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
          <div className={`${S} h-16 w-16 shrink-0 rounded-xl`} />
          <div className="flex-1 space-y-2">
            <div className={`${S} h-4 w-3/4 rounded`} />
            <div className={`${S} h-3 w-1/2 rounded`} />
          </div>
          <div className={`${S} h-6 w-16 rounded`} />
        </div>
      ))}
    </div>
  );
}

function Lines({ count = 7 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={`${S} h-4 rounded`} style={{ width: i % 3 === 2 ? "62%" : "100%" }} />
      ))}
    </div>
  );
}

type Kind = "home" | "grid" | "product" | "list" | "text" | "brands";

function kindFor(pathname: string): Kind {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/") return "home";
  if (path.startsWith("/producto/")) return "product";
  if (path === "/catalogo" || path === "/favoritos" || path === "/recomendaciones") return "grid";
  if (path === "/marcas") return "brands";
  if (["/carrito", "/pedido", "/mis-pedidos", "/cuenta", "/direcciones", "/puntos"].includes(path) || path.startsWith("/admin")) return "list";
  return "text";
}

export function PageSkeleton() {
  const pathname = useLocation({ select: (l) => l.pathname });
  const kind = kindFor(pathname);
  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 md:pt-10" role="status" aria-live="polite">
      <span className="sr-only">Cargando…</span>
      {kind === "home" && (
        <>
          <div className={`${S} aspect-[1683/935] w-full rounded-2xl`} />
          <div className={`${S} mt-6 h-6 w-40 rounded-md`} />
          <div className="mt-4 flex gap-3 overflow-hidden">
            {Array.from({ length: 4 }, (_, i) => <div key={i} className={`${S} h-32 w-36 shrink-0 rounded-2xl`} />)}
          </div>
          <div className={`${S} mb-4 mt-8 h-6 w-32 rounded-md`} />
          <Cards />
        </>
      )}
      {kind === "grid" && (
        <>
          <div className={`${S} h-8 w-48 rounded-md`} />
          <div className={`${S} mt-4 h-11 w-full rounded-lg`} />
          <div className="mb-5 mt-3 flex gap-2 overflow-hidden">
            {Array.from({ length: 4 }, (_, i) => <div key={i} className={`${S} h-9 w-24 shrink-0 rounded-full`} />)}
          </div>
          <Cards count={8} />
        </>
      )}
      {kind === "product" && (
        <div className="grid gap-6 md:grid-cols-2 md:gap-12">
          <div className={`${S} aspect-square w-full rounded-3xl`} />
          <div className="space-y-4">
            <div className={`${S} h-12 w-40 rounded-lg`} />
            <div className={`${S} h-8 w-4/5 rounded-md`} />
            <div className={`${S} h-9 w-32 rounded-md`} />
            <div className="flex gap-2">
              {Array.from({ length: 3 }, (_, i) => <div key={i} className={`${S} h-11 w-24 rounded-lg`} />)}
            </div>
            <div className={`${S} h-12 w-full rounded-lg`} />
            <Lines count={5} />
          </div>
        </div>
      )}
      {kind === "brands" && (
        <>
          <div className={`${S} h-8 w-40 rounded-md`} />
          <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => <div key={i} className={`${S} h-28 rounded-2xl`} />)}
          </div>
        </>
      )}
      {kind === "list" && (
        <>
          <div className={`${S} mb-5 h-8 w-48 rounded-md`} />
          <Rows />
        </>
      )}
      {kind === "text" && (
        <div className="mx-auto max-w-2xl">
          <div className={`${S} mb-6 h-9 w-2/3 rounded-md`} />
          <Lines />
          <div className={`${S} mb-4 mt-8 h-6 w-1/3 rounded-md`} />
          <Lines count={5} />
        </div>
      )}
    </div>
  );
}
