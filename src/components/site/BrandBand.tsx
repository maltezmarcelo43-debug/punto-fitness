import { useState } from "react";
import { Pause, Play } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import type { Brand } from "@/lib/types";
import { BrandLogo } from './BrandLogo';

export function BrandBand({ brands, durationSeconds }: { brands: Brand[]; durationSeconds: number }) {
  const [paused, setPaused] = useState(false);
  const [loaded, setLoaded] = useState<Record<string, boolean>>({});
  if (brands.length === 0) return null;
  const base = brands;
  const ready = base.every(brand => !brand.logo || loaded[brand.logo]);
  // Repeat so one group is wider than the viewport, then duplicate it for a seamless loop.
  const group = Array.from({ length: Math.max(1, Math.ceil(16 / base.length)) }, () => base).flat();

  const renderGroup = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center gap-3 pr-3" aria-hidden={hidden || undefined}>
      {group.map((b, i) => (
        <li
          key={`${b.id}-${i}`}
          aria-hidden={hidden || i >= base.length || undefined}
          className="pf-brand-card"
        >
          <Link to="/marcas" hash={`marca-${b.id}`} tabIndex={hidden || i >= base.length ? -1 : 0} className="flex h-full w-full items-center justify-center focus-visible:outline-2 focus-visible:outline-ring" aria-label={b.name}>
          <BrandLogo src={b.logo} name={b.name} scale={b.logoScale ?? 100} hidden={hidden || i >= base.length}
            onReady={() => { if (b.logo) setLoaded(current => current[b.logo ?? ''] ? current : { ...current, [b.logo ?? '']: true }); }}/>
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <section aria-labelledby="brands-title" className="border-y border-border bg-background py-5">
      <div className="mx-auto mb-3 flex max-w-7xl items-center justify-between gap-3 px-4">
        <div className="flex min-w-0 items-center gap-2">
          <h2 id="brands-title" className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">
            <Link to="/marcas">Marcas</Link>
          </h2>
        </div>
        <Button
          variant="outline"
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          className="inline-flex h-11 items-center gap-2 rounded-lg border border-border px-3 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground motion-reduce:hidden"
        >
          {paused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
          {paused ? "Reanudar" : "Pausar"}
        </Button>
      </div>
      <div
        className="pf-marquee relative overflow-hidden motion-reduce:overflow-x-auto"
        data-paused={paused}
        data-ready={ready}
        style={{ ["--pf-marquee-duration" as string]: `${durationSeconds}s` }}
      >
        <div className="pf-marquee-track flex w-max">
          {renderGroup(false)}
          <div className="contents motion-reduce:hidden">{renderGroup(true)}</div>
        </div>
      </div>
    </section>
  );
}
