import type { Product, Variant } from "./types";
import { fullRedeemPoints } from "./loyalty";

/** Rewards catalog shown in "Mis puntos". Stored in store_settings under "rewards" (edited in Admin → Recompensas). */
export type RewardsConfig = {
  title: string;
  intro: string;
  /** "all": every published presentation with price and stock. "custom": only the chosen ones, in this order. */
  mode: "all" | "custom";
  variantIds: string[];
};

export const REWARDS_DEFAULTS: RewardsConfig = {
  title: "Recompensas",
  intro: "Canjea tus puntos por estos productos. Cada punto vale C$ 5 de descuento.",
  mode: "all",
  variantIds: [],
};

const text = (v: unknown, max: number, fallback: string) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : fallback);

export function parseRewards(value: unknown): RewardsConfig {
  if (!value || typeof value !== "object") return { ...REWARDS_DEFAULTS };
  const v = value as Record<string, unknown>;
  const ids = Array.isArray(v["variant_ids"]) ? v["variant_ids"].filter((x): x is string => typeof x === "string" && x.length > 0 && x.length <= 64) : [];
  return {
    title: text(v["title"], 60, REWARDS_DEFAULTS.title),
    intro: text(v["intro"], 240, REWARDS_DEFAULTS.intro),
    mode: v["mode"] === "custom" ? "custom" : "all",
    variantIds: [...new Set(ids)].slice(0, 200),
  };
}

export function serializeRewards(config: RewardsConfig) {
  return { title: config.title, intro: config.intro, mode: config.mode, variant_ids: config.variantIds };
}

export type RewardItem = { product: Product; variant: Variant; points: number };

const redeemable = (v: Variant) => v.price > 0 && v.stock !== 0;

/** Items to show, already filtered to published presentations with price and stock. Points follow the store rule (price ÷ C$ 5). */
export function rewardItems(products: Product[], config: RewardsConfig): RewardItem[] {
  if (config.mode === "custom") {
    const out: RewardItem[] = [];
    for (const id of config.variantIds) {
      for (const product of products) {
        const variant = product.variants.find((x) => x.id === id);
        if (variant && redeemable(variant)) out.push({ product, variant, points: fullRedeemPoints(variant.price) });
      }
    }
    return out;
  }
  return products
    .flatMap((product) => product.variants.filter(redeemable).map((variant) => ({ product, variant, points: fullRedeemPoints(variant.price) })))
    .sort((a, b) => a.points - b.points);
}
