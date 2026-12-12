import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { Product } from "@/lib/types";
import { productSoldOut } from "@/lib/availability";

/** Welcome promo shown once per browser when entering the home page. Set PROMO_ENABLED to false to turn it off. */
const PROMO_ENABLED = false;
const STORAGE_KEY = "pf-promo-primeros-clientes-20";

// Neon hexagon pattern in the style of the home banners.
const HEX = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='100' viewBox='0 0 56 100'%3E%3Cpath d='M28 66L0 50V16L28 0l28 16v34L28 66zm0 34L0 84V50' fill='none' stroke='%23a855f7' stroke-opacity='0.55' stroke-width='1.6'/%3E%3Cpath d='M28 100V66l28-16' fill='none' stroke='%23a855f7' stroke-opacity='0.55' stroke-width='1.6'/%3E%3C/svg%3E\")";

const TILT = ["-rotate-6 translate-y-2", "-rotate-3", "z-10 -translate-y-2 scale-110", "rotate-3", "rotate-6 translate-y-2"] as const;

function readSeen(): boolean {
  try { return window.localStorage.getItem(STORAGE_KEY) === "1"; } catch { return false; }
}
function markSeen() {
  try { window.localStorage.setItem(STORAGE_KEY, "1"); } catch { /* storage unavailable: show again next time */ }
}

export function PromoPopup({ products }: { products: Product[] }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!PROMO_ENABLED || readSeen()) return;
    const t = window.setTimeout(() => setOpen(true), 700);
    return () => window.clearTimeout(t);
  }, []);
  const change = (next: boolean) => { setOpen(next); if (!next) markSeen(); };
  const shown = products.filter((p) => p.image && !productSoldOut(p)).slice(0, 5);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={change}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2.5rem)] max-w-[360px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-3xl border border-violet-500/60 text-white shadow-2xl shadow-violet-900/50 duration-300 focus:outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-90 sm:max-w-[400px]"
          style={{ backgroundColor: "#07050b" }}
        >
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <div className="absolute inset-0" style={{ backgroundImage: HEX, backgroundSize: "42px 75px" }} />
            <div className="absolute inset-0" style={{ background: "radial-gradient(70% 55% at 50% 38%, #07050b 35%, rgba(7,5,11,0.55) 75%, rgba(7,5,11,0.2) 100%)" }} />
          </div>

          <DialogPrimitive.Close className="absolute right-3 top-3 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
            <X className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only">Cerrar</span>
          </DialogPrimitive.Close>

          <div className="relative px-5 pb-4 pt-7 text-center font-display uppercase italic">
            <DialogPrimitive.Title className="text-xl font-extrabold tracking-tight sm:text-2xl">Primeros clientes</DialogPrimitive.Title>
            <p className="mt-1 text-[88px] font-extrabold leading-[0.9] tracking-tighter text-highlight drop-shadow-[0_4px_12px_rgba(0,0,0,0.6)] sm:text-[104px]">20%</p>
            <p className="text-[28px] font-extrabold leading-tight tracking-tight sm:text-[32px]">de descuento</p>
            <DialogPrimitive.Description className="mt-1.5 text-[11px] font-bold tracking-wide text-white/90 sm:text-xs">+ Acumula puntos en cada compra</DialogPrimitive.Description>
            <Link
              to="/catalogo"
              search={{ q: "", cat: "", sub: "", sort: "destacados", page: 1 }}
              onClick={() => change(false)}
              className="mt-4 inline-flex h-12 items-center justify-center rounded-xl bg-highlight px-7 text-base font-extrabold text-black shadow-lg transition-transform hover:scale-[1.03] active:scale-95"
            >
              Comprar ahora
            </Link>
          </div>

          {shown.length > 0 && (
            <div className="relative flex items-end justify-center gap-1.5 px-3 pb-4 pt-2" aria-hidden="true">
              {shown.map((p, i) => (
                <div key={p.id} className={`w-[18%] rounded-xl bg-white p-1 shadow-xl ring-1 ring-white/30 ${TILT[i] ?? ""}`}>
                  <img src={p.image ?? ""} alt="" loading="lazy" className="aspect-square w-full rounded-lg object-contain" />
                </div>
              ))}
            </div>
          )}

          <div className="relative border-t-2 border-violet-400 bg-violet-700 px-4 py-2.5 text-center">
            <p className="font-display text-[13px] font-extrabold uppercase italic leading-tight sm:text-sm">Válido para los primeros clientes</p>
            <p className="text-[11px] italic text-violet-100">Se aplica al confirmar tu pedido por WhatsApp</p>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
