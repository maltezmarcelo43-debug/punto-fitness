import { useEffect, useState } from "react";
import { useLocation } from "@tanstack/react-router";
import { ArrowUp } from "lucide-react";

/** Rediseño visual v3: discreet "back to top" button on long pages. Hidden where the page has its own fixed bars. */
export function BackToTop() {
  const pathname = useLocation({ select: (l) => l.pathname });
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 900);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/admin" || path.startsWith("/admin/") || path === "/pedido" || path === "/carrito") return null;
  return (
    <button
      type="button"
      aria-label="Volver arriba"
      aria-hidden={!show}
      tabIndex={show ? 0 : -1}
      onClick={() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      }}
      className={`pf-v3-top fixed right-4 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card/95 text-foreground shadow-md backdrop-blur-sm bottom-[calc(150px+env(safe-area-inset-bottom,0px))] md:bottom-20${show ? " pf-v3-top-on" : ""}`}
    >
      <ArrowUp className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}
