import { useEffect } from "react";
import { useLocation } from "@tanstack/react-router";
import { trackPixel } from "@/lib/meta-pixel";

/** Sends a PageView to the Meta pixel on the first load and on every client-side navigation. */
export function MetaPixelPageView() {
  const pathname = useLocation({ select: (location) => location.pathname });
  useEffect(() => { trackPixel("PageView"); }, [pathname]);
  return null;
}
