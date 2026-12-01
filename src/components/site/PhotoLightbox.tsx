import { useEffect, useState } from "react";
import { X } from "lucide-react";

/** Rediseño visual v2: full-screen product photo; tap the photo to zoom in where you tapped. */
export function PhotoLightbox({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label={`Foto de ${alt}`} onClick={onClose} className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/90 p-4">
      <button type="button" onClick={onClose} aria-label="Cerrar foto" autoFocus className="absolute right-4 top-4 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/25">
        <X className="h-5 w-5" aria-hidden="true" />
      </button>
      <img
        src={src}
        alt={alt}
        onClick={(e) => {
          e.stopPropagation();
          const r = e.currentTarget.getBoundingClientRect();
          setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
          setZoom((z) => !z);
        }}
        style={{ transformOrigin: origin }}
        className={`max-h-full max-w-full rounded-2xl bg-white object-contain p-4 transition-transform duration-300 ${zoom ? "scale-[2.2] cursor-zoom-out" : "cursor-zoom-in"}`}
      />
      <p className="pointer-events-none absolute inset-x-0 bottom-6 text-center text-xs text-white/70">{zoom ? "Toca de nuevo para alejar" : "Toca la foto para acercar"}</p>
    </div>
  );
}
