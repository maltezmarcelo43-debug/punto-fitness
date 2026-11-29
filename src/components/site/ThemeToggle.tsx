import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { THEME_STORAGE_KEY, type Theme } from "@/lib/theme";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => {
    setTheme(document.documentElement.dataset["theme"] === "light" ? "light" : "dark");
  }, []);

  const apply = (next: Theme, x: number, y: number) => {
    const root = document.documentElement;
    const commit = () => {
      root.dataset["theme"] = next;
      setTheme(next);
    };
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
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
  };

  const isLight = theme === "light";
  return (
    <button
      type="button"
      onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        apply(isLight ? "dark" : "light", box.left + box.width / 2, box.top + box.height / 2);
      }}
      aria-label={isLight ? "Cambiar a tema oscuro" : "Cambiar a tema claro"}
      aria-pressed={theme === null ? undefined : isLight}
      className={`pf-theme-toggle relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:border-primary ${className}`}
    >
      <Sun className="pf-theme-sun h-5 w-5" aria-hidden="true" />
      <Moon className="pf-theme-moon absolute h-5 w-5" aria-hidden="true" />
    </button>
  );
}
