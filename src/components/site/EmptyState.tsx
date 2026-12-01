import type { ReactNode } from "react";
import { Heart, SearchX, ShoppingBag } from "lucide-react";

const ICONS = { cart: ShoppingBag, favorites: Heart, search: SearchX };

/** Rediseño visual v2: illustrated empty state (cart, favorites, search without results). */
export function EmptyState({ kind, title, text, children, compact = false }: { kind: keyof typeof ICONS; title: ReactNode; text?: ReactNode; children?: ReactNode; compact?: boolean }) {
  const Icon = ICONS[kind];
  return (
    <div className={compact ? "flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center" : "mt-8 flex flex-col items-center gap-3 rounded-3xl border border-border bg-card px-6 py-10 text-center md:py-14"}>
      <div className="pf-v2-empty-art relative h-32 w-32" aria-hidden="true">
        <svg viewBox="0 0 128 128" className="absolute inset-0 h-full w-full">
          <circle cx="64" cy="64" r="50" className="pf-v2-empty-blob" />
          <circle cx="64" cy="64" r="60" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1.5" strokeDasharray="4 7" />
          <path d="M20 22l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" className="pf-v2-empty-spark" />
          <path d="M106 88l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" className="pf-v2-empty-spark" />
          <circle cx="108" cy="28" r="4" className="pf-v2-empty-spark" />
          <circle cx="24" cy="100" r="3" className="pf-v2-empty-spark" />
        </svg>
        <span className="pf-v2-float absolute inset-0 flex items-center justify-center">
          <Icon className="h-14 w-14" strokeWidth={1.6} />
        </span>
      </div>
      <p className="font-display text-lg font-extrabold">{title}</p>
      {text && <p className="max-w-sm text-sm text-muted-foreground">{text}</p>}
      {children && <div className="mt-2 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}
