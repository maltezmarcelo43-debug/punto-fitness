import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";

/** Mobile-first search bar shown at the top of the home page. */
export function HomeSearch() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  return (
    <form
      role="search"
      className="relative md:hidden"
      onSubmit={(e) => {
        e.preventDefault();
        navigate({ to: "/catalogo", search: { q: q.trim(), cat: "", sub: "", sort: "destacados", page: 1 } });
      }}
    >
      <label htmlFor="home-search" className="sr-only">Buscar productos</label>
      <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <input
        id="home-search"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Buscar proteína, creatina…"
        maxLength={80}
        className="h-12 w-full rounded-full border border-border bg-card pl-12 pr-4 text-sm placeholder:text-muted-foreground focus:border-primary focus:outline-hidden"
      />
    </form>
  );
}
