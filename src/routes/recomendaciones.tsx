import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, LoaderCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ProductCard } from "@/components/site/ProductCard";
import { PreviewNotice } from "@/components/site/PreviewNotice";
import { storefrontQuery } from "@/lib/queries";
import { getRecommendations } from "@/lib/recommendations.functions";
import { recommendationInput, type RecommendationResult } from "@/lib/recommendations-logic";

export const Route = createFileRoute("/recomendaciones")({
  head: () => ({ meta: [
    { title: "Recomendaciones · Punto Fitness" },
    { name: "description", content: "Encuentra opciones del catálogo de Punto Fitness según tus objetivos, preferencias y presupuesto." },
    { property: "og:title", content: "Recomendaciones · Punto Fitness" },
    { property: "og:description", content: "Orientación personalizada para explorar el catálogo de suplementos de Punto Fitness." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(storefrontQuery),
  component: Recommendations,
});

function Recommendations() {
  const { data } = useSuspenseQuery(storefrontQuery);
  const recommend = useServerFn(getRecommendations);
  const [needs, setNeeds] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<RecommendationResult | null>(null);
  const [validation, setValidation] = useState("");

  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 md:pt-12">
      <header className="max-w-2xl">
        <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-primary"><Sparkles aria-hidden="true" className="h-4 w-4" /> Punto Fitness</p>
        <h1 className="text-2xl font-extrabold md:text-4xl">Encuentra tu suplemento</h1>
      </header>
      <form className="mt-7 max-w-2xl space-y-3" aria-busy={busy} onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        const input = recommendationInput.safeParse({ needs });
        if (!input.success) { setValidation("Describe lo que buscas en entre 10 y 1.000 caracteres."); return; }
        setValidation("");
        setBusy(true);
        setResult(null);
        try { setResult(await recommend({ data: input.data })); }
        catch { setResult({ ok: false, error: "No pudimos conectar con las recomendaciones. Tu descripción sigue aquí; puedes volver a intentarlo más tarde." }); }
        finally { setBusy(false); }
      }}>
        <label htmlFor="recommendation-needs" className="block text-sm font-semibold">¿Qué estás buscando?</label>
        <Textarea id="recommendation-needs" value={needs} onChange={(e) => { setNeeds(e.target.value); setValidation(""); }}
          placeholder="Quiero complementar mi entrenamiento de fuerza. Busco una opción de hasta C$ 2.000, sin estimulantes."
          maxLength={1000} disabled={busy} className="min-h-32 bg-card" aria-describedby="recommendation-privacy recommendation-validation" aria-invalid={Boolean(validation)} />
        <div className="flex items-start justify-between gap-4 text-xs text-muted-foreground">
          <p id="recommendation-privacy">Tu descripción se envía al servicio de IA. No incluyas datos personales ni información médica privada.</p>
          <span className="shrink-0 tabular-nums">{needs.length}/1.000</span>
        </div>
        <p id="recommendation-validation" className="text-sm text-destructive" role="alert">{validation}</p>
        <Button type="submit" disabled={busy || !needs.trim()}>
          {busy ? <LoaderCircle className="motion-safe:animate-spin" aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
          {busy ? "Consultando catálogo…" : "Recomendar productos"}
        </Button>
      </form>
      <p className="mt-5 max-w-2xl text-xs leading-relaxed text-muted-foreground">Orientación general generada por IA, no asesoría médica. Verifica la etiqueta y consulta a un profesional ante dudas de salud.</p>
      {data.source === "preview" && <PreviewNotice className="mt-5 max-w-2xl" />}
      <div aria-live="polite" aria-atomic="true" className="mt-8">
        {busy && <p className="text-sm text-muted-foreground" role="status">Buscando opciones para ti…</p>}
        {result && !result.ok && <p role="alert" className="max-w-2xl text-sm text-destructive">{result.error}</p>}
        {result?.ok && <section aria-labelledby="recommendation-results" className="border-t border-border pt-6">
          <h2 id="recommendation-results" className="text-xl font-bold">{result.recommendations.length ? "Opciones para ti" : "Sobre tu consulta"}</h2>
          <p className="mt-3 max-w-3xl whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{result.summary}</p>
          {result.preview && data.source !== "preview" && <PreviewNotice className="mt-4" />}
          <ul className="mt-6 grid grid-cols-2 items-stretch gap-3 md:gap-5 lg:grid-cols-4">
            {result.recommendations.map(({ product, reason }) => <li key={product.id} className="flex min-w-0 flex-col gap-3">
              <div className="flex-1"><ProductCard product={product} /></div>
              <p className="text-sm leading-relaxed text-muted-foreground">{reason}</p>
            </li>)}
          </ul>
        </section>}
      </div>
      <Button asChild variant="link" className="mt-6 px-0"><Link to="/catalogo">Ver todo el catálogo <ArrowRight aria-hidden="true" /></Link></Button>
    </div>
  );
}