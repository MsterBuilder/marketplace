import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import {
  categoryLabel,
  conditionLabel,
  formatPrice,
  LISTING_COLUMNS,
  timeAgo,
  type Listing,
  type Profile,
} from "@/lib/listings";
import { setListingStatus } from "@/app/listings/actions";
import { buttonClass, secondaryButtonClass } from "@/components/ui/form";
import { Tag } from "@/components/listing-card";
import { PhotoGallery } from "./photo-gallery";
import { DeleteButton } from "./delete-button";
import { Avatar } from "@/components/avatar";

export default function ListingPage({ params }: PageProps<"/listings/[id]">) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <ListingDetail params={params} />
      </Suspense>
    </div>
  );
}

async function ListingDetail({ params }: Pick<PageProps<"/listings/[id]">, "params">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await createClient();
  const [{ data }, user] = await Promise.all([
    supabase
      .from("listings")
      .select(`${LISTING_COLUMNS}, seller:profiles(id, display_name, location, bio, created_at)`)
      .eq("id", id)
      .maybeSingle(),
    getCurrentUser(),
  ]);
  if (!data) notFound();

  const listing = data as unknown as Listing & { seller: Profile | null };
  const isOwner = user?.id === listing.seller_id;

  return (
    <div className="grid gap-8 md:grid-cols-[3fr_2fr]">
      <PhotoGallery photos={listing.photos} title={listing.title} />

      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            {listing.status === "sold" && <Tag className="bg-zinc-900 text-white">Sold</Tag>}
            {listing.open_to_trades && <Tag className="bg-amber-400 text-amber-950">Open to trades</Tag>}
          </div>
          <h1 className="text-2xl font-bold">{listing.title}</h1>
          <p className="text-2xl font-semibold">{formatPrice(listing.price)}</p>
          <p className="text-sm text-zinc-500">
            Listed {timeAgo(listing.created_at)}
            {listing.location && <> · {listing.location}</>}
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-zinc-500">Category</dt>
            <dd>
              <Link href={`/?category=${listing.category}`} className="hover:underline">
                {categoryLabel(listing.category)}
              </Link>
            </dd>
          </div>
          <div>
            <dt className="text-zinc-500">Condition</dt>
            <dd>{conditionLabel(listing.condition)}</dd>
          </div>
        </dl>

        {listing.description && (
          <p className="whitespace-pre-line leading-relaxed">{listing.description}</p>
        )}

        {listing.seller && (
          <Link
            href={`/users/${listing.seller.id}`}
            className="flex items-center gap-3 rounded-lg border border-zinc-200 p-4 hover:bg-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-900"
          >
            <Avatar name={listing.seller.display_name} />
            <div>
              <p className="font-medium">{listing.seller.display_name}</p>
              <p className="text-sm text-zinc-500">
                Seller · ratings coming soon
              </p>
            </div>
          </Link>
        )}

        {isOwner ? (
          <div className="flex flex-col gap-3 rounded-lg bg-zinc-100 p-4 dark:bg-zinc-900">
            <p className="text-sm font-medium">This is your listing</p>
            <div className="flex flex-wrap gap-2">
              <Link href={`/listings/${listing.id}/edit`} className={buttonClass}>
                Edit
              </Link>
              <form action={setListingStatus}>
                <input type="hidden" name="id" value={listing.id} />
                <input type="hidden" name="status" value={listing.status === "sold" ? "active" : "sold"} />
                <button type="submit" className={secondaryButtonClass}>
                  {listing.status === "sold" ? "Mark as available" : "Mark as sold"}
                </button>
              </form>
            </div>
            <DeleteButton id={listing.id} />
          </div>
        ) : (
          <p className="rounded-lg bg-zinc-100 p-4 text-sm text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
            Messaging the seller is coming in the next update.
          </p>
        )}
      </div>
    </div>
  );
}
