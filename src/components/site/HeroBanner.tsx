import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { Category, Product } from "@/lib/types";
import type { HomeContent } from "@/lib/home-content";

type Destination = "/catalogo" | "/contacto" | "/marcas";

// Corner positions for the product tiles. The first four show on phones; all six from md up.
const SLOTS = [
  "-left-3 top-4 -rotate-12 md:left-8 md:top-6",
  "-right-3 top-8 rotate-12 md:right-8 md:top-8",
  "-left-4 bottom-4 rotate-6 md:left-24 md:bottom-4",
  "-right-3 bottom-6 -rotate-6 md:right-24 md:bottom-6",
  "hidden md:block md:left-[30%] md:-top-8 md:rotate-6",
  "hidden md:block md:right-[30%] md:-bottom-8 md:-rotate-6",
] as const;

// Position of the "VER TODAS LAS OFERTAS" button painted in the home banner image, in % of the image.
const OFFERS_BUTTON = { left: 31.2, top: 54.4, width: 37.5, height: 13.1 } as const;

// Position of the "VER MIS PUNTOS" button painted in the second banner image (points promo), in % of the image.
const POINTS_BUTTON = { left: 30.6, top: 43, width: 38.8, height: 9.3 } as const;

// Position of the "CONTACTAR POR WHATSAPP" button painted in the third banner image, in % of the image.
const WHATSAPP_BUTTON = { left: 4.5, top: 59.9, width: 42, height: 18.6 } as const;

export function HeroBanner({
  home,
  slides = [],
  whatsappHref = null,
  destination,
  suggested,
  products,
}: {
  home: HomeContent;
  slides?: string[];
  whatsappHref?: string | null;
  destination: Destination;
  suggested?: Category;
  products: Product[];
}) {
  const navigate = useNavigate();
  // Scroll to the offers section; if it is hidden (no active combos), open the catalog instead.
  const goToOffers = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const target = document.getElementById("ofertas");
    if (target && target.getClientRects().length > 0) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    } else {
      void navigate({ to: "/catalogo", search: { q: "", cat: "", sub: "", sort: "destacados", page: 1 } });
    }
  };
  if (home.image && slides.length > 0) {
    return (
      <HeroCarousel
        title={home.title}
        images={[home.image, ...slides]}
        overlays={{
          1: (
          <Link
            to="/puntos"
            style={{ left: `${POINTS_BUTTON.left}%`, top: `${POINTS_BUTTON.top}%`, width: `${POINTS_BUTTON.width}%`, height: `${POINTS_BUTTON.height}%` }}
            className="absolute rounded-[0.6vw] outline-offset-2 ring-2 ring-white/40 animate-pulse transition hover:ring-white/80 focus-visible:ring-white active:scale-95 before:absolute before:-inset-2 before:content-['']"
          >
            <span className="sr-only">Ver mis puntos</span>
          </Link>
          ),
          ...(whatsappHref ? { 2: (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              style={{ left: `${WHATSAPP_BUTTON.left}%`, top: `${WHATSAPP_BUTTON.top}%`, width: `${WHATSAPP_BUTTON.width}%`, height: `${WHATSAPP_BUTTON.height}%` }}
              className="absolute rounded-[0.6vw] outline-offset-2 ring-2 ring-white/40 animate-pulse transition hover:ring-white/80 focus-visible:ring-white active:scale-95 before:absolute before:-inset-2 before:content-['']"
            >
              <span className="sr-only">Contactar por WhatsApp</span>
            </a>
          ) } : {}),
        }}
      >
        <a
          href="#ofertas"
          onClick={goToOffers}
          style={{ left: `${OFFERS_BUTTON.left}%`, top: `${OFFERS_BUTTON.top}%`, width: `${OFFERS_BUTTON.width}%`, height: `${OFFERS_BUTTON.height}%` }}
          className="absolute rounded-[0.6vw] outline-offset-2 ring-2 ring-white/40 animate-pulse transition hover:ring-white/80 focus-visible:ring-white active:scale-95 before:absolute before:-inset-2 before:content-['']"
        >
          <span className="sr-only">Ver todas las ofertas</span>
        </a>
      </HeroCarousel>
    );
  }
  if (home.image) {
    return (
      <div className="relative overflow-hidden rounded-3xl border border-border bg-black">
        <h1 className="sr-only">{home.title}</h1>
        <img src={home.image} alt="" fetchPriority="high" width={1683} height={935} className="block h-auto w-full" />
        <a
          href="#ofertas"
          onClick={goToOffers}
          style={{ left: `${OFFERS_BUTTON.left}%`, top: `${OFFERS_BUTTON.top}%`, width: `${OFFERS_BUTTON.width}%`, height: `${OFFERS_BUTTON.height}%` }}
          className="absolute rounded-[0.6vw] outline-offset-2 ring-2 ring-white/40 animate-pulse transition hover:ring-white/80 focus-visible:ring-white active:scale-95 before:absolute before:-inset-2 before:content-['']"
        >
          <span className="sr-only">Ver todas las ofertas</span>
        </a>
      </div>
    );
  }
  const tiles = products.filter((p) => p.image).slice(0, SLOTS.length);
  return (
    <div
      className="relative isolate overflow-hidden rounded-3xl border border-white/10 text-white"
      style={{ background: "linear-gradient(135deg, oklch(0.27 0.1 292) 0%, oklch(0.16 0.04 288) 55%, oklch(0.12 0.015 285) 100%)" }}
    >
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className="absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/40 blur-3xl md:h-[28rem] md:w-[28rem]" />
        <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "repeating-linear-gradient(135deg, #fff 0 1px, transparent 1px 14px)" }} />
      </div>

      {tiles.map((p, i) => (
        <Link
          key={p.id}
          to="/producto/$slug"
          params={{ slug: p.slug }}
          aria-label={p.name}
          style={{ animationDelay: `${i * 90}ms` }}
          className={`absolute z-10 w-24 animate-in fade-in zoom-in-75 rounded-2xl bg-white p-1.5 shadow-2xl ring-1 ring-white/30 duration-700 fill-mode-both md:w-36 md:p-2 ${SLOTS[i]}`}
        >
          <img src={p.image ?? ""} alt="" loading={i < 2 ? "eager" : "lazy"} className="aspect-square w-full rounded-xl object-contain" />
        </Link>
      ))}

      <div className="relative mx-auto flex min-h-[460px] max-w-2xl flex-col items-center justify-center px-6 py-28 text-center md:min-h-[440px] md:py-16">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-highlight">Punto Fitness</p>
        <h1 className="mt-3 text-[1.75rem] font-extrabold leading-[1.1] md:text-5xl">{home.title}</h1>
        <p className="mt-4 hidden max-w-md text-base text-white/75 md:block">{home.subtitle}</p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link to={destination} className="inline-flex h-12 items-center gap-2 rounded-full bg-highlight px-6 text-sm font-bold text-black transition-transform hover:scale-[1.03] active:scale-95">
            {home.cta} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          {suggested && (
            <Link
              to="/catalogo"
              search={{ q: "", cat: suggested.slug, sub: "", sort: "destacados", page: 1 }}
              className="inline-flex h-12 items-center rounded-full border border-white/40 bg-white/10 px-5 text-sm font-semibold backdrop-blur transition-colors hover:border-white"
            >
              {suggested.name}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

// Swipeable banner: native scroll-snap (touch and trackpad), dots, and arrows on larger screens. The main image keeps the "offers" hit area and the second one the "Ver mis puntos" link and the third one the WhatsApp contact link.
function HeroCarousel({ title, images, children, overlays = {} }: { title: string; images: string[]; children: React.ReactNode; overlays?: Record<number, React.ReactNode> }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  // Rediseño visual v2: autoplay every 5 s with a progress bar on the active dot; pauses while touched, hovered or focused.
  const [paused, setPaused] = useState(false);
  const [autoplay, setAutoplay] = useState(false);
  useEffect(() => {
    setAutoplay(images.length > 1 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, [images.length]);
  useEffect(() => {
    if (!autoplay || paused) return;
    const t = window.setTimeout(() => goTo(index + 1 >= images.length ? 0 : index + 1), 5000);
    return () => window.clearTimeout(t);
  });
  const goTo = (i: number) => {
    const el = scroller.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const next = Math.max(0, Math.min(images.length - 1, i));
    el.scrollTo({ left: next * el.clientWidth, behavior: reduce ? "auto" : "smooth" });
  };
  const arrow = "absolute top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur transition hover:bg-black/70 disabled:pointer-events-none disabled:opacity-0 md:inline-flex";
  return (
    <div
      className="relative overflow-hidden rounded-3xl border border-border bg-black"
      role="region"
      aria-roledescription="carrusel"
      aria-label="Promociones"
      onPointerDown={() => setPaused(true)}
      onPointerUp={() => setPaused(false)}
      onPointerCancel={() => setPaused(false)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={(e) => { if (e.target.matches(":focus-visible")) setPaused(true); }}
      onBlur={() => setPaused(false)}
    >
      <h1 className="sr-only">{title}</h1>
      <div
        ref={scroller}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {images.map((src, i) => (
          <div key={src} role="group" aria-roledescription="diapositiva" aria-label={`${i + 1} de ${images.length}`} className="relative w-full shrink-0 snap-center">
            <img
              src={src}
              alt=""
              width={1683}
              height={935}
              {...(i === 0 ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
              className="block aspect-[1683/935] w-full object-cover"
            />
            {i === 0 && children}
            {i > 0 && overlays[i]}
          </div>
        ))}
      </div>
      <button type="button" aria-label="Imagen anterior" disabled={index === 0} onClick={() => goTo(index - 1)} className={`${arrow} left-3`}>
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
      </button>
      <button type="button" aria-label="Imagen siguiente" disabled={index === images.length - 1} onClick={() => goTo(index + 1)} className={`${arrow} right-3`}>
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </button>
      <div className="absolute inset-x-0 bottom-0 z-10 flex justify-center">
        {images.map((_, i) => (
          <button key={i} type="button" aria-label={`Ir a la imagen ${i + 1}`} aria-current={i === index ? "true" : undefined} onClick={() => goTo(i)} className="flex h-6 w-6 items-center justify-center">
            {i === index && autoplay ? (
              <span className="relative block h-1.5 w-5 overflow-hidden rounded-full bg-white/40 shadow">
                <span key={`${index}-${paused}`} className={`absolute inset-y-0 left-0 block rounded-full bg-white ${paused ? "w-full" : "pf-v2-dot-fill"}`} />
              </span>
            ) : (
              <span className={`block h-1.5 rounded-full bg-white shadow transition-all ${i === index ? "w-4 opacity-100" : "w-1.5 opacity-60"}`} />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
