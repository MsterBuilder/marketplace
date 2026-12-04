import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { LISTING_COLUMNS, type Listing, type Profile } from "@/lib/listings";
import { ListingGrid } from "@/components/listing-card";
import { Avatar } from "@/components/avatar";
import { secondaryButtonClass } from "@/components/ui/form";

export default function UserPage({ params }: PageProps<"/users/[id]">) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <UserProfile params={params} />
      </Suspense>
    </div>
  );
}

async function UserProfile({ params }: Pick<PageProps<"/users/[id]">, "params">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await createClient();
  const [{ data: profile }, { data: listings }, user] = await Promise.all([
    supabase.from("profiles").select("id, display_name, location, bio, created_at").eq("id", id).maybeSingle(),
    supabase
      .from("listings")
      .select(LISTING_COLUMNS)
      .eq("seller_id", id)
      .order("status", { ascending: true })
      .order("created_at", { ascending: false }),
    getCurrentUser(),
  ]);
  if (!profile) notFound();
  const p = profile as Profile;
  const isMe = user?.id === p.id;
  const all = (listings ?? []) as Listing[];

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <Avatar name={p.display_name} size="lg" />
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{p.display_name}</h1>
          <p className="text-sm text-zinc-500">
            {p.location && <>{p.location} · </>}
            Joined{" "}
            {new Date(p.created_at).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
          </p>
          <p className="mt-1 text-sm text-zinc-500">Ratings as buyer and seller are coming soon.</p>
          {p.bio && <p className="mt-3 max-w-prose whitespace-pre-line">{p.bio}</p>}
        </div>
        {isMe && (
          <Link href="/profile/edit" className={secondaryButtonClass}>
            Edit profile
          </Link>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">
          {isMe ? "Your listings" : "Listings"} ({all.length})
        </h2>
        <ListingGrid
          listings={all}
          empty={
            isMe ? (
              <>
                You haven&apos;t posted anything yet.{" "}
                <Link href="/sell" className="font-medium underline">Post your first item</Link>
              </>
            ) : (
              "Nothing listed right now."
            )
          }
        />
      </section>
    </div>
  );
}
