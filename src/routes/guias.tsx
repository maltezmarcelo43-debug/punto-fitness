import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GUIDES, GUIDES_DISCLAIMER } from "@/lib/guides";
import { ShareButton } from "@/components/site/ShareButton";

export const Route = createFileRoute("/guias")({
  head: () => ({
    meta: [
      { title: "Guías cortas de suplementos · Punto Fitness" },
      { name: "description", content: "Guías breves sobre creatina, proteína, pre-entreno y cómo leer una etiqueta, en español." },
      { property: "og:title", content: "Guías cortas de suplementos · Punto Fitness" },
      { property: "og:description", content: "Aprende lo básico antes de elegir tu suplemento." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GuidesPage,
});

function GuidesPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-8 md:pt-12">
      <header className="border-b border-border pb-6">
        <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-primary">
          <BookOpen className="h-4 w-4" aria-hidden="true" /> Punto Fitness
        </p>
        <h1 className="text-2xl font-extrabold md:text-4xl">Guías cortas</h1>
        <p className="mt-2 text-sm text-muted-foreground md:text-base">
          Lo básico para elegir y usar tus suplementos con criterio.
        </p>
        <nav aria-label="Índice de guías" className="mt-4 flex flex-wrap gap-2">
          {GUIDES.map((g) => (
            <a
              key={g.id}
              href={`#${g.id}`}
              className="inline-flex h-11 items-center rounded-full border border-border px-4 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
            >
              {g.title.split(":")[0]}
            </a>
          ))}
        </nav>
      </header>

      <div className="divide-y divide-border">
        {GUIDES.map((g) => (
          <section key={g.id} id={g.id} className="scroll-mt-24 py-8" aria-labelledby={`${g.id}-title`}>
            <h2 id={`${g.id}-title`} className="font-display text-xl font-bold">{g.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{g.summary}</p>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed">
              {g.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            {g.caution && (
              <p className="mt-4 rounded-lg border border-border bg-card p-3 text-xs leading-relaxed text-muted-foreground">
                {g.caution}
              </p>
            )}
            <ShareButton className="mt-4" path={`/guias#${g.id}`} label={`${g.title} · Punto Fitness`} />
          </section>
        ))}
      </div>

      <p className="border-t border-border pt-6 text-xs leading-relaxed text-muted-foreground">{GUIDES_DISCLAIMER}</p>
      <Button asChild variant="outline" className="mt-6">
        <Link to="/catalogo">
          Ver catálogo <ArrowRight aria-hidden="true" />
        </Link>
      </Button>
    </div>
  );
}
