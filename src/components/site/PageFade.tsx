import { useEffect, useRef } from "react";
import { useLocation } from "@tanstack/react-router";

/** Rediseño visual v2: soft fade-in of the page content when the route changes (no remount). */
export function PageFade() {
  const pathname = useLocation({ select: (l) => l.pathname });
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const el = document.getElementById("contenido");
    if (!el) return;
    el.classList.remove("pf-v2-page");
    void el.offsetWidth;
    el.classList.add("pf-v2-page");
  }, [pathname]);
  return null;
}
