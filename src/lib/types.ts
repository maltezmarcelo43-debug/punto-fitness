export type Variant = {
  id: string;
  label: string;
  price: number;
  stock: number | null;
  /** Previous price set in the admin; only present when higher than price. */
  compareAt?: number;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  brand: string | null;
  categorySlug: string | null;
  categoryName: string | null;
  subSlug: string | null;
  subName: string | null;
  description: string | null;
  image: string | null;
  gallery?: string[];
  featured: boolean;
  sortOrder: number;
  variants: Variant[];
  badges?: string[];
  benefits?: string[];
  usage?: string;
  warnings?: string;
  /** Demo content from the design prototype; never orderable. */
  preview: boolean;
};

export type Category = {
  id: string;
  slug: string;
  name: string;
  parentSlug: string | null;
};

export type Brand = { id: string; name: string; logo: string | null; logoScale?: number; description?: string | null };

export type ChannelKey = "whatsapp" | "instagram" | "facebook" | "tiktok" | "email";
export type Channel = { key: ChannelKey; value: string; enabled: boolean };

export type Storefront = {
  /** Public storefronts always use published database products, including empty results. */
  source: "live" | "preview";
  backendOk: boolean;
  products: Product[];
  categories: Category[];
  brands: Brand[];
  channels: Channel[];
  band: { enabled: boolean; durationSeconds: number };
  pageSize: number;
  home?: import('./home-content').HomeContent;
  /** Extra home banner images shown after the main one (carousel). */
  homeSlides?: string[];
  /** Category slug -> photo URL chosen in the admin (Personalizar tienda). */
  categoryPhotos?: Record<string, string>;
  /** Rewards catalog settings (Admin → Recompensas). */
  rewards?: import("./rewards").RewardsConfig;
};
