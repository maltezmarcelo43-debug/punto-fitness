import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useLocation } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { storefrontQuery } from "@/lib/queries";
import { queryCatalog, SORT_LABELS, type SortKey } from "@/lib/catalog-logic";
import { ProductCard } from "@/components/site/ProductCard";
import { EmptyState } from "@/components/site/EmptyState";
import { Pagination } from "@/components/site/Pagination";
import { Reveal } from "@/components/site/Reveal";
import { ShareButton } from "@/components/site/ShareButton";
import { cn } from "@/lib/utils";

type CatalogSearch = { q: string; cat: string; sub: string; brand: string; sort: string; page: number };
type CatalogSearchInput = Partial<CatalogSearch>;

function validateCatalogSearch(search: Record<string, unknown>): CatalogSearchInput {
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : typeof v === "number" ? String(v) : "");
  const pageRaw = Number(search["page"]);
  return {
    q: str(search["q"], 80),
    cat: str(search["cat"], 80),
    sub: str(search["sub"], 80),
    brand: str(search["brand"], 80),
    sort: str(search["sort"], 20) || "destacados",
    page: Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.floor(pageRaw) : 1,
  };
}

export const Route = createFileRoute("/catalogo")({
  validateSearch: validateCatalogSearch,
  head: () => ({
    meta: [
      { title: "Catálogo · Punto Fitness" },
      { name: "description", content: "Busca y filtra proteínas, creatinas, pre-entrenos y quemadores en Punto Fitness." },
      { property: "og:title", content: "Catálogo · Punto Fitness" },
      { property: "og:description", content: "Busca y filtra suplementos por categoría y precio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(storefrontQuery),
  component: Catalog,
});

// Rediseño visual v3: same violet family as the home category tiles.
const CAT_GRADIENTS = [
  "linear-gradient(135deg, oklch(0.52 0.23 293), oklch(0.29 0.12 290))",
  "linear-gradient(135deg, oklch(0.56 0.22 330), oklch(0.31 0.12 320))",
  "linear-gradient(135deg, oklch(0.5 0.2 265), oklch(0.27 0.1 270))",
  "linear-gradient(135deg, oklch(0.54 0.2 310), oklch(0.3 0.1 300))",
];

const chip = "inline-flex h-11 shrink-0 items-center rounded-full border px-4 text-sm font-semibold transition-colors";

function Catalog() {
  const { data } = useSuspenseQuery(storefrontQuery);
  const raw = Route.useSearch();
  const search: CatalogSearch = { q: raw.q ?? "", cat: raw.cat ?? "", sub: raw.sub ?? "", brand: raw.brand ?? "", sort: raw.sort ?? "destacados", page: raw.page ?? 1 };
  const navigate = Route.useNavigate();
  const sort: SortKey = (Object.keys(SORT_LABELS) as SortKey[]).includes(search.sort as SortKey) ? (search.sort as SortKey) : "destacados";
  const [text, setText] = useState(search.q);
  const topRef = useRef<HTMLDivElement>(null);
  const hash = useLocation({ select: (location) => location.hash });

  useEffect(() => {
    if (hash === "catalog-search") document.getElementById("catalog-search")?.focus({ preventScroll: true });
  }, [hash]);

  useEffect(() => setText(search.q), [search.q]);
  useEffect(() => {
    if (text === search.q) return;
    const t = setTimeout(() => navigate({ to: ".", search: (p) => ({ ...p, q: text.slice(0, 80), page: 1 }), replace: true }), 250);
    return () => clearTimeout(t);
  }, [text, search.q, navigate]);

  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    topRef.current?.scrollIntoView({ block: "start" });
  }, [search.page]);

  const parents = data.categories.filter((c) => !c.parentSlug);
  const subs = data.categories.filter((c) => c.parentSlug && c.parentSlug === search.cat);
  const result = queryCatalog(data.products, { q: search.q, cat: search.cat, sub: search.sub, brand: search.brand, sort, page: search.page, pageSize: data.pageSize });
  const activeCat = parents.find((c) => c.slug === search.cat);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 md:pt-12">
      <div ref={topRef} className="scroll-mt-24" />
      <header className="mx-auto max-w-2xl text-center">
        <h1 className="text-2xl font-extrabold md:text-4xl">Catálogo</h1>
        <p className="mt-2 text-sm text-muted-foreground md:text-base">Busca por nombre, marca o presentación y filtra por categoría.</p>
        <Button asChild variant="link"><Link to="/marcas">Nuestras marcas</Link></Button>
        <ShareButton className="mt-2 items-center" path="/catalogo" label="Catálogo de Punto Fitness" />
      </header>

      <div className="mt-6 space-y-4">
        {search.brand && <div className="flex flex-wrap items-center gap-2 text-sm"><span className="font-semibold">Marca: {search.brand}</span><Button asChild variant="ghost" size="icon"><Link to="." search={(p) => ({ ...p, brand: "", page: 1 })} aria-label="Quitar filtro de marca"><X aria-hidden="true" /></Link></Button></div>}
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_240px]">
          <div className="relative">
            <label htmlFor="catalog-search" className="sr-only">Buscar en el catálogo</label>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              id="catalog-search"
              type="search"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Buscar productos"
              maxLength={80}
              className="h-12 w-full rounded-lg border border-border bg-card pl-9 pr-11 text-sm placeholder:text-muted-foreground focus:border-primary focus:outline-hidden"
            />
            {text && (
              <button type="button" onClick={() => setText("")} className="absolute right-1 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground" aria-label="Borrar búsqueda">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
          <div>
            <label htmlFor="catalog-sort" className="sr-only">Ordenar por</label>
            <select
              id="catalog-sort"
              value={sort}
              onChange={(e) => navigate({ to: ".", search: (p) => ({ ...p, sort: e.target.value, page: 1 }) })}
              className="h-12 w-full rounded-lg border border-border bg-card px-3 text-sm focus:border-primary focus:outline-hidden"
            >
              {(Object.keys(SORT_LABELS) as SortKey[]).map((k) => (
                <option key={k} value={k}>Ordenar: {SORT_LABELS[k]}</option>
              ))}
            </select>
          </div>
        </div>

        <nav aria-label="Categorías" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          <Link to="." search={(p) => ({ ...p, cat: "", sub: "", page: 1 })} aria-current={!search.cat ? "true" : undefined}
            className={cn(chip, !search.cat ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground")}>
            Todo
          </Link>
          {parents.map((c) => (
            <Link key={c.id} to="." search={(p) => ({ ...p, cat: c.slug, sub: "", page: 1 })} aria-current={search.cat === c.slug ? "true" : undefined}
              className={cn(chip, search.cat === c.slug ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground")}>
              {c.name}
            </Link>
          ))}
        </nav>
        {subs.length > 0 && (
          <nav aria-label={`Tipos de ${activeCat?.name ?? "categoría"}`} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            <Link to="." search={(p) => ({ ...p, sub: "", page: 1 })} aria-current={!search.sub ? "true" : undefined}
              className={cn(chip, "h-10 text-xs", !search.sub ? "border-primary text-primary" : "border-border text-muted-foreground hover:text-foreground")}>
              Todos los tipos
            </Link>
            {subs.map((c) => (
              <Link key={c.id} to="." search={(p) => ({ ...p, sub: c.slug, page: 1 })} aria-current={search.sub === c.slug ? "true" : undefined}
                className={cn(chip, "h-10 text-xs", search.sub === c.slug ? "border-primary text-primary" : "border-border text-muted-foreground hover:text-foreground")}>
                {c.name}
              </Link>
            ))}
          </nav>
        )}
      </div>

      {activeCat && (
        <div className="relative mt-6 flex h-28 items-center overflow-hidden rounded-2xl px-5 text-white shadow-md md:h-36 md:px-8" style={{ background: CAT_GRADIENTS[Math.max(0, parents.indexOf(activeCat)) % CAT_GRADIENTS.length] }}>
          <div className="relative z-10 max-w-[65%]">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/70">Categoría</p>
            <p className="font-display text-2xl font-extrabold uppercase italic leading-tight md:text-4xl">{activeCat.name}</p>
          </div>
          {data.categoryPhotos?.[activeCat.slug] && (
            <img src={data.categoryPhotos[activeCat.slug]} alt="" className="absolute -bottom-4 -right-3 h-28 w-28 rotate-12 rounded-2xl bg-white object-contain p-2 shadow-xl md:h-40 md:w-40" />
          )}
        </div>
      )}

      {data.products.length > 0 && <p className="mt-6 text-sm text-muted-foreground" aria-live="polite">
        {result.total === 0 ? "Sin resultados" : `${result.total} ${result.total === 1 ? "producto" : "productos"} · página ${result.page} de ${result.totalPages}`}
      </p>}

      {data.products.length === 0 ? (
        <div className="py-8 text-center" role="status">
          <p className="font-semibold">Estamos preparando el catálogo</p>
          <p className="mt-2 text-sm text-muted-foreground">Pronto podrás explorar los productos.</p>
        </div>
      ) : result.total === 0 ? (
        <EmptyState
          kind="search"
          title={search.q ? `No encontramos resultados para “${search.q}”.` : "No encontramos productos con esos filtros."}
          text={search.q ? <>Revisa la escritura, prueba otra palabra o <Link to="/contacto" className="font-semibold text-primary hover:underline">escríbenos</Link> y te ayudamos.</> : undefined}
        >
          <Link to="/catalogo" search={{ q: "", cat: "", sub: "", brand: "", sort: "destacados", page: 1 }} className="inline-flex h-11 items-center rounded-full border border-border px-5 text-sm font-semibold hover:border-primary">
            Limpiar filtros
          </Link>
        </EmptyState>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
          {result.items.map((p, i) => (
            <li key={p.id}>
              <Reveal className="h-full"><ProductCard product={p} eager={i < 2} /></Reveal>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={result.page} totalPages={result.totalPages} />
    </div>
  );
}
