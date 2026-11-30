import { useState } from "react";
import { Link } from "@tanstack/react-router";
import type { Brand } from "@/lib/types";
import { BrandLogo } from './BrandLogo';

export function BrandBand({ brands, durationSeconds }: { brands: Brand[]; durationSeconds: number }) {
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
      </div>
      <div
        className="pf-marquee relative overflow-hidden motion-reduce:overflow-x-auto"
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
