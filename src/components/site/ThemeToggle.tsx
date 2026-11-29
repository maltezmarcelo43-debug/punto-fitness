import { useEffect, useState } from "react";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  THEME_STORAGE_KEY,
  readPreference,
  resolveTheme,
  type Theme,
  type ThemePreference,
} from "@/lib/theme";

const LIGHT_QUERY = "(prefers-color-scheme: light)";

const OPTIONS: { value: ThemePreference; label: string; Icon: typeof Sun }[] = [
  { value: "light", label: "Claro", Icon: Sun },
  { value: "dark", label: "Oscuro", Icon: Moon },
  { value: "system", label: "Usar configuración del dispositivo", Icon: Monitor },
];

/** Swaps the theme, revealing the new one as a circle growing from (x, y). */
function applyTheme(next: Theme, x: number, y: number) {
  const root = document.documentElement;
  if (root.dataset["theme"] === next) return;
  const commit = () => {
    root.dataset["theme"] = next;
  };
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { ready: Promise<void> };
  };
  if (reduce || !doc.startViewTransition) {
    commit();
    return;
  }
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  doc
    .startViewTransition(commit)
    .ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        {
          duration: 420,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    })
    .catch(() => {});
}

function Swatch({ value }: { value: ThemePreference }) {
  const half = (t: Theme) => (
    <span data-theme-swatch={t} className="pf-swatch flex flex-1 flex-col gap-1 p-1.5">
      <span className="pf-swatch-bar h-1.5 w-3/4 rounded-full" />
      <span className="pf-swatch-dot h-1.5 w-1/2 rounded-full" />
    </span>
  );
  return (
    <span
      aria-hidden="true"
      className="flex h-10 w-14 shrink-0 overflow-hidden rounded-lg border border-border"
    >
      {value === "system" ? (
        <>
          {half("light")}
          {half("dark")}
        </>
      ) : (
        half(value)
      )}
    </span>
  );
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const [pref, setPref] = useState<ThemePreference | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(THEME_STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setPref(readPreference(stored));
  }, []);

  // In device mode, follow the operating system live.
  useEffect(() => {
    if (pref !== "system") return;
    const mq = window.matchMedia(LIGHT_QUERY);
    const onChange = () => applyTheme(mq.matches ? "light" : "dark", innerWidth - 40, 32);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [pref]);

  const choose = (value: ThemePreference, el: HTMLElement) => {
    try {
      if (value === "system") localStorage.removeItem(THEME_STORAGE_KEY);
      else localStorage.setItem(THEME_STORAGE_KEY, value);
    } catch {
      /* ignore */
    }
    setPref(value);
    const box = el.getBoundingClientRect();
    const next = resolveTheme(value === "system" ? null : value, matchMedia(LIGHT_QUERY).matches);
    applyTheme(next, box.left + 28, box.top + box.height / 2);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Tema de la tienda"
          className={`pf-theme-toggle relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:border-primary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring ${className}`}
        >
          <Sun className="pf-theme-sun h-5 w-5" aria-hidden="true" />
          <Moon className="pf-theme-moon absolute h-5 w-5" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        collisionPadding={12}
        className="w-[min(18rem,calc(100vw-24px))] rounded-2xl border-border bg-popover p-2"
      >
        <p id="pf-theme-title" className="px-2 pb-2 pt-1 font-display text-sm font-semibold">
          Tema
        </p>
        <div role="radiogroup" aria-labelledby="pf-theme-title" className="flex flex-col gap-1">
          {OPTIONS.map(({ value, label, Icon }) => {
            const selected = pref === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={(e) => choose(value, e.currentTarget)}
                className={`grid min-h-14 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border px-2 py-2 text-left text-sm transition-colors focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring ${
                  selected
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Swatch value={value} />
                <span className="flex min-w-0 items-center gap-2">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="min-w-0">{label}</span>
                </span>
                <Check
                  className={`h-4 w-4 shrink-0 text-primary ${selected ? "opacity-100" : "opacity-0"}`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
