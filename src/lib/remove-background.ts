// Quita el fondo de una foto dentro del navegador: la imagen no se envía a ningún servicio externo.
// La librería y su modelo se cargan solo al usarse, así que no pesan en la tienda pública.
export const MAX_BG_SIDE = 2000;

export type BgPhase = 'descarga' | 'proceso';
export type BgProgress = (phase: BgPhase, fraction: number) => void;

type Imgly = {
  removeBackground: (image: Blob, config?: Record<string, unknown>) => Promise<Blob>;
};

export async function removeBackground(source: Blob, onProgress?: BgProgress): Promise<Blob> {
  const lib = (await import('@imgly/background-removal')) as unknown as Imgly;
  return lib.removeBackground(source, {
    model: 'isnet_fp16',
    output: { format: 'image/png' },
    progress: (key: string, current: number, total: number) => {
      if (!onProgress || !(total > 0)) return;
      onProgress(key.startsWith('fetch') ? 'descarga' : 'proceso', Math.max(0, Math.min(1, current / total)));
    },
  });
}

export function bgStatusText(phase: BgPhase, fraction: number) {
  const pct = Math.round(fraction * 100);
  return phase === 'descarga'
    ? `Descargando el modelo (solo la primera vez)… ${pct}%`
    : 'Quitando el fondo…';
}
