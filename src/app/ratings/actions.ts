"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";

export type RatingState = { error?: string; saved?: boolean };

export async function saveRating(_: RatingState, form: FormData): Promise<RatingState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Your session ended. Log in again to rate." };

  const listingId = String(form.get("listing_id") ?? "");
  const stars = Number(form.get("stars"));
  const comment = String(form.get("comment") ?? "").trim();
  if (!Number.isInteger(stars) || stars < 1 || stars > 5)
    return { error: "Pick from 1 to 5 stars." };
  if (comment.length > 500) return { error: "Keep the comment under 500 characters." };

  const supabase = await createClient();
  const { data: listing } = await supabase
    .from("listings")
    .select("id, seller_id, sold_to, status")
    .eq("id", listingId)
    .maybeSingle();
  if (!listing || listing.status !== "sold" || !listing.sold_to)
    return { error: "You can rate once the seller marks the item sold to you." };

  let ratee: string, role: "buyer" | "seller";
  if (user.id === listing.seller_id) {
    ratee = listing.sold_to;
    role = "buyer";
  } else if (user.id === listing.sold_to) {
    ratee = listing.seller_id;
    role = "seller";
  } else {
    return { error: "Only the buyer and seller of this item can rate it." };
  }

  const { error } = await supabase.from("ratings").upsert(
    {
      listing_id: listingId,
      rater_id: user.id,
      ratee_id: ratee,
      ratee_role: role,
      stars,
      comment: comment || null,
    },
    { onConflict: "listing_id,rater_id" },
  );
  if (error) return { error: `Couldn't save your rating: ${error.message}` };

  revalidatePath(`/listings/${listingId}`);
  revalidatePath(`/users/${ratee}`);
  return { saved: true };
}
