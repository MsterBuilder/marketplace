import { supabaseUrl } from "@/lib/supabase/env";

// Keep these lists in step with the checks in supabase/migrations.
export const CATEGORIES = [
  { value: "electronics", label: "Electronics" },
  { value: "furniture", label: "Furniture" },
  { value: "home-garden", label: "Home & garden" },
  { value: "clothing", label: "Clothing & accessories" },
  { value: "vehicles", label: "Vehicles" },
  { value: "tools", label: "Tools" },
  { value: "sports-outdoors", label: "Sports & outdoors" },
  { value: "toys-games", label: "Toys & games" },
  { value: "books-media", label: "Books, movies & music" },
  { value: "collectibles", label: "Collectibles" },
  { value: "other", label: "Other" },
] as const;

export const CONDITIONS = [
  { value: "new", label: "New" },
  { value: "like-new", label: "Like new" },
  { value: "good", label: "Good" },
  { value: "fair", label: "Fair" },
  { value: "for-parts", label: "For parts" },
] as const;

export type Category = (typeof CATEGORIES)[number]["value"];
export type Condition = (typeof CONDITIONS)[number]["value"];

export const MAX_PHOTOS = 8;
export const PHOTO_BUCKET = "listing-photos";

export type Listing = {
  id: string;
  seller_id: string;
  title: string;
  description: string;
  price: number;
  category: Category;
  condition: Condition;
  location: string | null;
  open_to_trades: boolean;
  status: "active" | "sold";
  sold_to: string | null;
  photos: string[];
  created_at: string;
};

export type Profile = {
  id: string;
  display_name: string;
  location: string | null;
  bio: string | null;
  zip_code?: string | null;
  created_at: string;
};

export const LISTING_COLUMNS =
  "id, seller_id, title, description, price, category, condition, location, open_to_trades, status, sold_to, photos, created_at";

export function categoryLabel(value: string) {
  return CATEGORIES.find((c) => c.value === value)?.label ?? value;
}

export function conditionLabel(value: string) {
  return CONDITIONS.find((c) => c.value === value)?.label ?? value;
}

export function formatPrice(price: number) {
  if (Number(price) === 0) return "Free";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: Number(price) % 1 === 0 ? 0 : 2,
  }).format(Number(price));
}

export function photoUrl(path: string) {
  return `${supabaseUrl()}/storage/v1/object/public/${PHOTO_BUCKET}/${path
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}

export function timeAgo(iso: string) {
  const seconds = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  const steps: [number, string][] = [
    [60, "second"],
    [60, "minute"],
    [24, "hour"],
    [7, "day"],
    [4.35, "week"],
    [12, "month"],
    [Infinity, "year"],
  ];
  let value = seconds;
  for (const [size, unit] of steps) {
    if (value < size) {
      const n = Math.floor(value);
      if (unit === "second") return "just now";
      return `${n} ${unit}${n === 1 ? "" : "s"} ago`;
    }
    value /= size;
  }
  return "";
}
