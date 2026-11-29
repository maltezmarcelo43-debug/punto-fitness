import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { MEDIA_BUCKET, mediaPath } from '@/lib/media';
import { LOGO_SCALE_MIN, LOGO_SCALE_MAX, sanitizeLogoScale } from '@/lib/brand-logo';
import { BrandLogo } from '@/components/site/BrandLogo';
import { Field } from './ui';

export function BrandScaleControl({ value, logo, name, onChange }: {
  value: number; logo: string | null; name: string; onChange: (value: number) => void;
}) {
  const [resolved, setResolved] = useState<{ logo: string; src: string } | null>(null);
  useEffect(() => {
    if (!logo) return;
    let alive = true;
    const path = mediaPath(logo);
    if (!path) { setResolved({ logo, src: logo }); return; }
    void supabase.storage.from(MEDIA_BUCKET).createSignedUrl(path, 3600).then(({ data }) => {
      if (alive && data) setResolved({ logo, src: data.signedUrl });
    });
    return () => { alive = false; };
  }, [logo]);
  return <Field label="Tamaño del logo en la banda" htmlFor="brand-logo-scale">
    <div className="flex items-center gap-4">
      <input id="brand-logo-scale" type="range" min={LOGO_SCALE_MIN} max={LOGO_SCALE_MAX} step={5}
        value={sanitizeLogoScale(value)} onChange={event => onChange(sanitizeLogoScale(Number(event.target.value)))}
        className="h-11 min-w-0 flex-1 accent-primary" aria-valuetext={`${sanitizeLogoScale(value)}%`}/>
      <output htmlFor="brand-logo-scale" className="w-12 text-right text-sm tabular-nums">{sanitizeLogoScale(value)}%</output>
    </div>
    <div className="pf-brand-card mt-3" aria-label="Vista previa del logo en la banda">
      <BrandLogo src={resolved?.logo === logo ? resolved.src : null} name={name || 'Marca'} scale={value}/>
    </div>
  </Field>;
}