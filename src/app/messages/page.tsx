import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { photoUrl, timeAgo } from "@/lib/listings";
import { CONVERSATION_COLUMNS, isUnread, type ConversationRow } from "@/lib/messages";

export const metadata = { title: "Messages · Marketplace" };

type Row = ConversationRow & {
  listing: { title: string; photos: string[]; status: string } | null;
  buyer: { display_name: string } | null;
  seller: { display_name: string } | null;
};

export default function MessagesPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold">Messages</h1>
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <Inbox />
      </Suspense>
    </div>
  );
}

async function Inbox() {
  const user = await requireUser("/messages");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("conversations")
    .select(
      `${CONVERSATION_COLUMNS},
       listing:listings(title, photos, status),
       buyer:profiles!conversations_buyer_id_fkey(display_name),
       seller:profiles!conversations_seller_id_fkey(display_name)`,
    )
    .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
    .order("last_message_at", { ascending: false })
    .limit(100);

  if (error)
    return (
      <p className="rounded-md bg-red-50 p-4 text-red-800">
        Couldn&apos;t load messages: {error.message}. If it says a table doesn&apos;t exist, the step 3 database script still needs to be run in Supabase.
      </p>
    );

  const rows = (data ?? []) as unknown as Row[];
  if (!rows.length)
    return (
      <div className="rounded-lg border border-dashed border-zinc-300 p-10 text-center text-zinc-500 dark:border-zinc-700">
        No conversations yet. When you message a seller, or a buyer messages you, it shows up here.
      </div>
    );

  return (
    <ul className="divide-y divide-zinc-200 overflow-hidden rounded-lg border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
      {rows.map((c) => {
        const iAmSeller = c.seller_id === user.id;
        const other = iAmSeller ? c.buyer : c.seller;
        const unread = isUnread(c, user.id);
        const cover = c.listing?.photos?.[0];
        return (
          <li key={c.id}>
            <Link href={`/messages/${c.id}`} className="flex items-center gap-3 p-3 hover:bg-zinc-50 dark:hover:bg-zinc-800">
              <div className="h-14 w-14 flex-none overflow-hidden rounded-md bg-zinc-200 dark:bg-zinc-700">
                {cover && <img src={photoUrl(cover)} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className={`truncate ${unread ? "font-bold" : "font-medium"}`}>
                    {other?.display_name ?? "Someone"}
                    <span className="font-normal text-zinc-500"> · {iAmSeller ? "buying" : "selling"} {c.listing?.title}</span>
                  </p>
                  <span className="flex-none text-xs text-zinc-500">{timeAgo(c.last_message_at)}</span>
                </div>
                <p className={`truncate text-sm ${unread ? "text-zinc-900 dark:text-zinc-100" : "text-zinc-500"}`}>
                  {c.last_sender_id === user.id && "You: "}
                  {c.last_message_body}
                </p>
              </div>
              {unread && <span className="h-2.5 w-2.5 flex-none rounded-full bg-blue-600" aria-label="Unread" />}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
