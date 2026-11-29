import { FileWarning } from "lucide-react";

export function LegalDraft({ title, topics }: { title: string; topics: string[] }) {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-8 md:pt-12">
      <h1 className="text-2xl font-extrabold md:text-4xl">{title}</h1>
      <div role="note" className="mt-6 flex gap-3 rounded-xl border border-highlight/40 bg-card p-4">
        <FileWarning className="mt-0.5 h-5 w-5 shrink-0 text-highlight" aria-hidden="true" />
        <div className="text-sm">
          <p className="font-semibold">Borrador sin contenido legal</p>
          <p className="mt-1 text-muted-foreground">Esta página está pendiente de redactar con los datos reales del negocio y la revisión de un profesional. No contiene condiciones vigentes.</p>
        </div>
      </div>
      <h2 className="mt-8 text-sm font-bold uppercase tracking-wider text-muted-foreground">Temas por definir</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-muted-foreground">
        {topics.map((t) => <li key={t}>{t}</li>)}
      </ul>
    </div>
  );
}
