import { createClient } from "@/lib/supabase/server";
import type { Listing } from "@/lib/listings";
import { RatingForm } from "./rating-form";

// Shows the "rate the other person" box to the buyer and seller of a sold
// item. Renders nothing for anyone else.
export async function RatingPanel({
  listing,
  userId,
}: {
  listing: Pick<Listing, "id" | "status" | "seller_id" | "sold_to">;
  userId: string | undefined;
}) {
  if (!userId || listing.status !== "sold" || !listing.sold_to) return null;
  const isSeller = userId === listing.seller_id;
  const isBuyer = userId === listing.sold_to;
  if (!isSeller && !isBuyer) return null;

  const otherId = isSeller ? listing.sold_to : listing.seller_id;
  const supabase = await createClient();
  const [{ data: other }, { data: existing }] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("id", otherId).maybeSingle(),
    supabase
      .from("ratings")
      .select("stars, comment")
      .eq("listing_id", listing.id)
      .eq("rater_id", userId)
      .maybeSingle(),
  ]);

  return (
    <RatingForm
      listingId={listing.id}
      otherName={other?.display_name ?? "them"}
      otherRole={isSeller ? "buyer" : "seller"}
      existing={existing ?? undefined}
    />
  );
}
