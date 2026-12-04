import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatPrice, photoUrl, type Listing } from "@/lib/listings";
import { Avatar } from "@/components/avatar";
import { RatingPanel } from "@/components/rating-panel";
import { MessageComposer } from "./message-composer";
import { AutoRefresh } from "./auto-refresh";
import { ScrollToBottom } from "./scroll-to-bottom";

export default function ConversationPage({ params }: PageProps<"/messages/[id]">) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 py-6 sm:px-6">
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <Conversation params={params} />
      </Suspense>
    </div>
  );
}

type Convo = {
  id: string;
  buyer_id: string;
  seller_id: string;
  listing: Pick<Listing, "id" | "title" | "price" | "photos" | "status" | "seller_id" | "sold_to"> | null;
  buyer: { id: string; display_name: string } | null;
  seller: { id: string; display_name: string } | null;
};

async function Conversation({ params }: Pick<PageProps<"/messages/[id]">, "params">) {
  const { id } = await params;
  const user = await requireUser(`/messages/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await createClient();
  const [{ data }, { data: messages }] = await Promise.all([
    supabase
      .from("conversations")
      .select(
        `id, buyer_id, seller_id,
         listing:listings(id, title, price, photos, status, seller_id, sold_to),
         buyer:profiles!conversations_buyer_id_fkey(id, display_name),
         seller:profiles!conversations_seller_id_fkey(id, display_name)`,
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("messages")
      .select("id, sender_id, body, created_at")
      .eq("conversation_id", id)
      .order("created_at", { ascending: true })
      .limit(500),
  ]);
  if (!data) notFound();
  await supabase.rpc("mark_conversation_read", { conversation: id });

  const c = data as unknown as Convo;
  const iAmSeller = c.seller_id === user.id;
  const other = iAmSeller ? c.buyer : c.seller;
  const listing = c.listing;
  const cover = listing?.photos?.[0];
  const msgs = messages ?? [];

  return (
    <>
      <AutoRefresh />
      <div className="flex items-center gap-3 rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
        <Link href="/messages" className="text-sm text-zinc-500 hover:underline">← Inbox</Link>
        {listing && (
          <Link href={`/listings/${listing.id}`} className="flex min-w-0 flex-1 items-center gap-3">
            <div className="h-12 w-12 flex-none overflow-hidden rounded-md bg-zinc-200 dark:bg-zinc-700">
              {cover && <img src={photoUrl(cover)} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="min-w-0">
              <p className="truncate font-medium">{listing.title}</p>
              <p className="text-sm text-zinc-500">
                {formatPrice(listing.price)}
                {listing.status === "sold" && " · Sold"}
              </p>
            </div>
          </Link>
        )}
        {other && (
          <Link href={`/users/${other.id}`} className="flex items-center gap-2 text-sm font-medium hover:underline">
            <Avatar name={other.display_name} />
            <span className="hidden sm:inline">{other.display_name}</span>
          </Link>
        )}
      </div>

      {listing && <RatingPanel listing={listing} userId={user.id} />}
      {listing && iAmSeller && listing.status === "active" && (
        <p className="text-sm text-zinc-500">
          Made the deal? Mark it sold to {other?.display_name} on the{" "}
          <Link href={`/listings/${listing.id}`} className="underline">listing page</Link> so you can rate each other.
        </p>
      )}

      <div className="flex flex-1 flex-col gap-2">
        {msgs.map((m) => {
          const mine = m.sender_id === user.id;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[80%] whitespace-pre-line rounded-2xl px-4 py-2 ${
                  mine
                    ? "bg-blue-600 text-white"
                    : "bg-white text-zinc-900 ring-1 ring-zinc-200 dark:bg-zinc-800 dark:text-zinc-100 dark:ring-zinc-700"
                }`}
                title={new Date(m.created_at).toLocaleString()}
              >
                {m.body}
              </div>
            </div>
          );
        })}
        <ScrollToBottom count={msgs.length} />
      </div>

      <div className="sticky bottom-0 bg-zinc-50 pb-2 pt-2 dark:bg-zinc-950">
        <MessageComposer conversationId={c.id} />
      </div>
    </>
  );
}
