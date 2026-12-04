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
import { RatingLine } from "@/components/stars";
import { RatingPanel } from "@/components/rating-panel";
import { getRatingSummaries } from "@/lib/ratings";
import { MessageSeller } from "./message-seller";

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
      .select(`${LISTING_COLUMNS}, seller:profiles!listings_seller_id_fkey(id, display_name, location, bio, created_at)`)
      .eq("id", id)
      .maybeSingle(),
    getCurrentUser(),
  ]);
  if (!data) notFound();

  const listing = data as unknown as Listing & { seller: Profile | null };
  const isOwner = user?.id === listing.seller_id;

  // Who has messaged about this item: the owner picks the buyer from these;
  // anyone else just needs to know whether they already have a conversation.
  const [summaries, { data: convos }] = await Promise.all([
    getRatingSummaries([listing.seller_id]),
    user
      ? supabase
          .from("conversations")
          .select("id, buyer_id, buyer:profiles!conversations_buyer_id_fkey(display_name)")
          .eq("listing_id", listing.id)
          .order("last_message_at", { ascending: false })
      : Promise.resolve({ data: [] }),
  ]);
  const conversations = (convos ?? []) as unknown as {
    id: string;
    buyer_id: string;
    buyer: { display_name: string } | null;
  }[];
  const myConversation = conversations.find((c) => c.buyer_id === user?.id);
  const soldToName = conversations.find((c) => c.buyer_id === listing.sold_to)?.buyer?.display_name;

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
              <p className="text-sm">
                <RatingLine label="Seller" summary={summaries.get(listing.seller_id)?.seller} />
              </p>
            </div>
          </Link>
        )}

        <RatingPanel listing={listing} userId={user?.id} />

        {isOwner ? (
          <div className="flex flex-col gap-4 rounded-lg bg-zinc-100 p-4 dark:bg-zinc-900">
            <p className="text-sm font-medium">This is your listing</p>

            {conversations.length > 0 && (
              <div className="flex flex-col gap-1 text-sm">
                <p className="text-zinc-500">
                  {conversations.length} {conversations.length === 1 ? "person has" : "people have"} messaged you about this:
                </p>
                <ul className="flex flex-wrap gap-2">
                  {conversations.map((c) => (
                    <li key={c.id}>
                      <Link href={`/messages/${c.id}`} className="rounded-full bg-white px-3 py-1 hover:underline dark:bg-zinc-800">
                        {c.buyer?.display_name ?? "Someone"}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {listing.status === "sold" ? (
              <div className="flex flex-col gap-2 text-sm">
                <p>
                  Marked sold{soldToName ? <> to <span className="font-medium">{soldToName}</span></> : null}.
                </p>
                <form action={setListingStatus}>
                  <input type="hidden" name="id" value={listing.id} />
                  <input type="hidden" name="status" value="active" />
                  <button type="submit" className={secondaryButtonClass}>Mark as available again</button>
                </form>
              </div>
            ) : (
              <form action={setListingStatus} className="flex flex-col gap-2 text-sm">
                <input type="hidden" name="id" value={listing.id} />
                <input type="hidden" name="status" value="sold" />
                <label className="flex flex-col gap-1">
                  <span className="font-medium">Sold it? Who bought it?</span>
                  <select name="sold_to" defaultValue={conversations[0]?.buyer_id ?? ""} className="rounded-md border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-700 dark:bg-zinc-800">
                    {conversations.map((c) => (
                      <option key={c.buyer_id} value={c.buyer_id}>{c.buyer?.display_name ?? "Someone"}</option>
                    ))}
                    <option value="">Someone not on Marketplace</option>
                  </select>
                  <span className="text-xs text-zinc-500">Picking the buyer lets you both rate each other.</span>
                </label>
                <button type="submit" className={`${secondaryButtonClass} self-start`}>Mark as sold</button>
              </form>
            )}

            <div className="flex flex-wrap items-center gap-4 border-t border-zinc-200 pt-3 dark:border-zinc-800">
              <Link href={`/listings/${listing.id}/edit`} className={buttonClass}>Edit</Link>
              <DeleteButton id={listing.id} />
            </div>
          </div>
        ) : myConversation ? (
          <Link href={`/messages/${myConversation.id}`} className={buttonClass}>
            Open your conversation with {listing.seller?.display_name ?? "the seller"}
          </Link>
        ) : listing.status !== "active" ? (
          <p className="rounded-lg bg-zinc-100 p-4 text-sm text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
            This item has sold.
          </p>
        ) : user ? (
          <MessageSeller listingId={listing.id} sellerName={listing.seller?.display_name ?? "the seller"} />
        ) : (
          <Link href={`/login?next=/listings/${listing.id}`} className={buttonClass}>
            Log in to message the seller
          </Link>
        )}
      </div>
    </div>
  );
}
