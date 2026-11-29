import { useState } from "react";
import { Check, Link2, MessageCircle, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SHARE_TITLE, shareMessage, storeUrl, whatsappShareHref } from "@/lib/share";
import { cn } from "@/lib/utils";

type Props = { path: string; label: string; className?: string };

/** Native share sheet when the device has one; otherwise WhatsApp and copy-link options. */
export function ShareButton({ path, label, className }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [copy, setCopy] = useState<"idle" | "copied" | "manual">("idle");

  const onShare = async () => {
    const target = storeUrl(window.location.origin, path);
    if (!target) return;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: SHARE_TITLE, text: label, url: target });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    setCopy("idle");
    setUrl(target);
  };

  const onCopy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopy("copied");
    } catch {
      setCopy("manual");
    }
  };

  return (
    <div className={cn("flex flex-col items-start gap-2", className)}>
      <Button type="button" variant="outline" onClick={() => void onShare()}>
        <Share2 aria-hidden="true" /> Compartir
      </Button>
      {url && (
        <div role="group" aria-label="Opciones para compartir" className="flex flex-wrap items-center gap-2">
          <Button asChild variant="secondary">
            <a href={whatsappShareHref(shareMessage(label, url))} target="_blank" rel="noopener noreferrer">
              <MessageCircle aria-hidden="true" /> WhatsApp
            </a>
          </Button>
          <Button type="button" variant="secondary" onClick={() => void onCopy()}>
            {copy === "copied" ? <Check aria-hidden="true" /> : <Link2 aria-hidden="true" />}
            {copy === "copied" ? "Enlace copiado" : "Copiar enlace"}
          </Button>
          {copy === "manual" && (
            <p role="status" className="w-full break-all text-xs text-muted-foreground">
              No pudimos copiarlo automáticamente. Copia este enlace: {url}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
