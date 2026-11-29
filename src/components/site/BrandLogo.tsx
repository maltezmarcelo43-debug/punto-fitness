import { useState, type CSSProperties } from 'react';
import { alphaBounds, logoLayout, type LogoBounds } from '@/lib/brand-logo';

const boundsCache = new Map<string, LogoBounds>();

export function BrandLogo({ src, name, scale, hidden = false, onReady }: {
  src: string | null; name: string; scale?: number; hidden?: boolean; onReady?: () => void;
}) {
  const [loaded, setLoaded] = useState<{ src: string; width: number; height: number; bounds: LogoBounds } | null>(null);
  const [failed, setFailed] = useState('');
  const current = loaded?.src === src ? loaded : null;
  const layout = current ? logoLayout(current.width, current.height, current.bounds, scale) : undefined;
  return <span className="pf-brand-stage" data-logo-scale={scale ?? 100}>
    {(!current || failed === src || !src) && <span className="px-3 text-center font-display text-xs font-semibold text-brand-ink">{name}</span>}
    {src && failed !== src && <img src={src} alt={hidden ? '' : name} loading="eager" decoding="async"
      className="pf-brand-logo" style={layout ? { ...layout, visibility: 'visible' } as CSSProperties : { visibility: 'hidden' }}
      onLoad={event => {
        const image = event.currentTarget;
        if (!image.naturalWidth || !image.naturalHeight) return;
        let bounds = boundsCache.get(src);
        if (!bounds) {
          bounds = { x: 0, y: 0, width: image.naturalWidth, height: image.naturalHeight };
          try {
            const canvas = document.createElement('canvas');
            canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
            const context = canvas.getContext('2d', { willReadFrequently: true });
            if (context) {
              context.drawImage(image, 0, 0);
              bounds = alphaBounds(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
            }
          } catch { /* Cross-origin images retain safe, uncropped contain sizing. */ }
          boundsCache.set(src, bounds);
        }
        setLoaded({ src, width: image.naturalWidth, height: image.naturalHeight, bounds });
        void image.decode().catch(() => {}).then(() => onReady?.());
      }} onError={() => { setFailed(src); onReady?.(); }}/>} 
  </span>;
}