import Link from "next/link";
import { formatPrice, photoUrl, type Listing } from "@/lib/listings";

export function ListingCard({ listing }: { listing: Listing }) {
  const cover = listing.photos[0];
  return (
    <Link
      href={`/listings/${listing.id}`}
      className="group flex flex-col gap-2 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
    >
      <div className="relative aspect-square overflow-hidden rounded-lg bg-zinc-200 dark:bg-zinc-800">
        {cover ? (
          <img
            src={photoUrl(cover)}
            alt={listing.title}
            loading="lazy"
            className="h-full w-full object-cover transition group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-zinc-500">No photo</div>
        )}
        <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
          {listing.status === "sold" && <Tag className="bg-zinc-900 text-white">Sold</Tag>}
          {listing.open_to_trades && <Tag className="bg-amber-400 text-amber-950">Open to trades</Tag>}
        </div>
      </div>
      <div>
        <p className="font-semibold">{formatPrice(listing.price)}</p>
        <p className="line-clamp-2 text-sm">{listing.title}</p>
        {listing.location && <p className="text-xs text-zinc-500">{listing.location}</p>}
      </div>
    </Link>
  );
}

export function Tag({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold shadow-sm ${className}`}>
      {children}
    </span>
  );
}

export function ListingGrid({ listings, empty }: { listings: Listing[]; empty: React.ReactNode }) {
  if (!listings.length)
    return (
      <div className="rounded-lg border border-dashed border-zinc-300 p-10 text-center text-zinc-500 dark:border-zinc-700">
        {empty}
      </div>
    );
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
      {listings.map((l) => (
        <ListingCard key={l.id} listing={l} />
      ))}
    </div>
  );
}
