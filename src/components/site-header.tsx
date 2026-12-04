import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { logOut } from "@/app/auth/actions";
import { buttonClass } from "@/components/ui/form";
import { CONVERSATION_COLUMNS, isUnread, type ConversationRow } from "@/lib/messages";

export function SiteHeader() {
  return (
    <header className="border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
      <nav className="mx-auto flex w-full max-w-6xl items-center gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="text-lg font-bold tracking-tight">
          Marketplace
        </Link>
        <div className="ml-auto flex items-center gap-3 text-sm">
          <Suspense fallback={<span className="h-9 w-24" />}>
            <AccountLinks />
          </Suspense>
        </div>
      </nav>
    </header>
  );
}

async function AccountLinks() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <>
        <Link href="/login" className="font-medium hover:underline">
          Log in
        </Link>
        <Link href="/signup" className={`${buttonClass} py-1.5 text-sm`}>
          Sign up
        </Link>
      </>
    );
  }
  const supabase = await createClient();
  const [{ data: profile }, { data: convos }] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
    supabase
      .from("conversations")
      .select(CONVERSATION_COLUMNS)
      .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
      .order("last_message_at", { ascending: false })
      .limit(100),
  ]);
  const unread = ((convos ?? []) as ConversationRow[]).filter((c) => isUnread(c, user.id)).length;
  return (
    <>
      <Link href="/sell" className={`${buttonClass} py-1.5 text-sm`}>
        + Sell
      </Link>
      <Link href="/messages" className="relative font-medium hover:underline">
        Messages
        {unread > 0 && (
          <span className="ml-1 rounded-full bg-blue-600 px-1.5 py-0.5 text-xs font-semibold text-white">{unread}</span>
        )}
      </Link>
      <Link href={`/users/${user.id}`} className="font-medium hover:underline">
        {profile?.display_name ?? "My profile"}
      </Link>
      <form action={logOut}>
        <button type="submit" className="text-zinc-500 hover:underline">
          Log out
        </button>
      </form>
    </>
  );
}
