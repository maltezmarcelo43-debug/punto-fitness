import type { Channel, ChannelKey } from "./types";

export const CHANNEL_LABELS: Record<ChannelKey, string> = {
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  email: "Correo",
};

const HOSTS: Partial<Record<ChannelKey, string[]>> = {
  instagram: ["instagram.com", "www.instagram.com"],
  facebook: ["facebook.com", "www.facebook.com", "m.facebook.com", "fb.com"],
  tiktok: ["tiktok.com", "www.tiktok.com"],
};

/** Returns a safe href for a configured channel, or null when it is not configured/valid. */
export function channelHref(channel: Channel | undefined): string | null {
  if (!channel || !channel.enabled) return null;
  const value = channel.value.trim();
  if (!value) return null;
  if (channel.key === "whatsapp") {
    const digits = value.replace(/\D/g, "");
    if (digits.length < 8 || digits.length > 15) return null;
    return `https://wa.me/${digits}`;
  }
  if (channel.key === "email") {
    return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value) ? `mailto:${value}` : null;
  }
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    const hosts = HOSTS[channel.key] ?? [];
    return hosts.includes(url.hostname) ? url.toString() : null;
  } catch {
    return null;
  }
}

export function whatsappMessageHref(channel: Channel | undefined, text: string): string | null {
  const base = channel?.key === "whatsapp" ? channelHref(channel) : null;
  return base ? `${base}?text=${encodeURIComponent(text)}` : null;
}
