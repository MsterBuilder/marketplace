"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { CATEGORIES, CONDITIONS, MAX_PHOTOS, PHOTO_BUCKET } from "@/lib/listings";

export type ListingFormState = { error?: string };

function readListing(form: FormData, userId: string) {
  const title = String(form.get("title") ?? "").trim();
  const description = String(form.get("description") ?? "").trim();
  const priceText = String(form.get("price") ?? "").replace(/[$,\s]/g, "");
  const price = priceText === "" ? NaN : Number(priceText);
  const category = String(form.get("category") ?? "");
  const condition = String(form.get("condition") ?? "");
  const location = String(form.get("location") ?? "").trim();
  const openToTrades = form.get("open_to_trades") === "on";
  const photos = form
    .getAll("photos")
    .map(String)
    .filter(Boolean)
    // Only accept photos the user uploaded into their own folder.
    .filter((p) => p.startsWith(`${userId}/`) && !p.includes(".."));

  if (title.length < 3 || title.length > 80)
    return { error: "Give it a title between 3 and 80 characters." } as const;
  if (description.length > 2000)
    return { error: "Keep the description under 2,000 characters." } as const;
  if (!Number.isFinite(price) || price < 0 || price >= 100_000_000)
    return { error: "Enter a price (use 0 if it's free)." } as const;
  if (!CATEGORIES.some((c) => c.value === category))
    return { error: "Pick a category." } as const;
  if (!CONDITIONS.some((c) => c.value === condition))
    return { error: "Pick the item's condition." } as const;
  if (location.length > 80) return { error: "Keep the location short." } as const;
  if (photos.length > MAX_PHOTOS)
    return { error: `Up to ${MAX_PHOTOS} photos, please.` } as const;

  return {
    values: {
      title,
      description,
      price: Math.round(price * 100) / 100,
      category,
      condition,
      location: location || null,
      open_to_trades: openToTrades,
      photos,
    },
  } as const;
}

export async function createListing(
  _: ListingFormState,
  form: FormData,
): Promise<ListingFormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Your session ended. Log in again to post." };

  const parsed = readListing(form, user.id);
  if ("error" in parsed) return { error: parsed.error };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("listings")
    .insert({ ...parsed.values, seller_id: user.id })
    .select("id")
    .single();
  if (error) return { error: `Couldn't post that: ${error.message}` };

  revalidatePath("/");
  redirect(`/listings/${data.id}`);
}

export async function updateListing(
  _: ListingFormState,
  form: FormData,
): Promise<ListingFormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Your session ended. Log in again to save." };
  const id = String(form.get("id") ?? "");

  const parsed = readListing(form, user.id);
  if ("error" in parsed) return { error: parsed.error };

  const supabase = await createClient();
  const { data: before } = await supabase
    .from("listings")
    .select("photos")
    .eq("id", id)
    .eq("seller_id", user.id)
    .maybeSingle();
  if (!before) return { error: "That listing isn't yours or no longer exists." };

  const { error } = await supabase
    .from("listings")
    .update(parsed.values)
    .eq("id", id)
    .eq("seller_id", user.id);
  if (error) return { error: `Couldn't save: ${error.message}` };

  const removed = (before.photos as string[]).filter(
    (p) => !parsed.values.photos.includes(p),
  );
  if (removed.length) await supabase.storage.from(PHOTO_BUCKET).remove(removed);

  revalidatePath("/");
  redirect(`/listings/${id}`);
}

export async function setListingStatus(form: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const id = String(form.get("id") ?? "");
  const status = form.get("status") === "sold" ? "sold" : "active";
  const soldTo = String(form.get("sold_to") ?? "");

  const supabase = await createClient();
  await supabase
    .from("listings")
    .update({
      status,
      sold_to: status === "sold" && /^[0-9a-f-]{36}$/i.test(soldTo) ? soldTo : null,
    })
    .eq("id", id)
    .eq("seller_id", user.id);
  revalidatePath(`/listings/${id}`);
  revalidatePath("/");
}

export async function deleteListing(form: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const id = String(form.get("id") ?? "");

  const supabase = await createClient();
  const { data } = await supabase
    .from("listings")
    .delete()
    .eq("id", id)
    .eq("seller_id", user.id)
    .select("photos")
    .maybeSingle();
  if (data?.photos?.length)
    await supabase.storage.from(PHOTO_BUCKET).remove(data.photos as string[]);

  revalidatePath("/");
  redirect(`/users/${user.id}`);
}
