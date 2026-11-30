import { useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { storefrontQuery } from "@/lib/queries";
import { suggestProducts } from "@/lib/search";

/** Mobile-first search bar shown at the top of the home page, with quick product suggestions. */
export function HomeSearch() {
  const navigate = useNavigate();
  const { data } = useQuery(storefrontQuery);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const suggestions = useMemo(() => (q.trim().length >= 2 ? suggestProducts(data?.products ?? [], q, 5) : []), [data?.products, q]);
  const showList = open && q.trim().length >= 2;
  const goToCatalog = () => navigate({ to: "/catalogo", search: { q: q.trim(), cat: "", sub: "", sort: "destacados", page: 1 } });
  return (
    <form
      role="search"
      className="relative md:hidden"
      onSubmit={(e) => {
        e.preventDefault();
        setOpen(false);
        goToCatalog();
      }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false); }}
    >
      <label htmlFor="home-search" className="sr-only">Buscar productos</label>
      <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <input
        id="home-search"
        type="search"
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        placeholder="Buscar proteína, creatina…"
        maxLength={80}
        autoComplete="off"
        className="h-12 w-full rounded-full border border-border bg-card pl-12 pr-4 text-sm placeholder:text-muted-foreground focus:border-primary focus:outline-hidden"
      />
      {showList && (
        <div
          className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-border bg-card shadow-lg"
          onPointerDown={(e) => e.preventDefault()}
        >
          {suggestions.length > 0 ? (
            <ul>
              {suggestions.map((p) => (
                <li key={p.id}>
                  <Link
                    to="/producto/$slug"
                    params={{ slug: p.slug }}
                    onClick={() => setOpen(false)}
                    className="flex min-h-14 items-center gap-3 px-3 py-2 hover:bg-primary-soft"
                  >
                    {p.image ? <img src={p.image} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-lg bg-white object-contain" /> : <span className="h-10 w-10 shrink-0 rounded-lg bg-muted" aria-hidden="true" />}
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{p.name}</span>
                      {p.brand && <span className="block truncate text-xs text-muted-foreground">{p.brand}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-3 text-sm text-muted-foreground" role="status">No encontramos “{q.trim()}”. Prueba con otra palabra o escríbenos.</p>
          )}
          <button type="submit" className="flex h-12 w-full items-center justify-center border-t border-border text-sm font-semibold text-primary hover:bg-primary-soft">
            {suggestions.length > 0 ? "Ver todos los resultados" : "Ir al catálogo"}
          </button>
        </div>
      )}
    </form>
  );
}
