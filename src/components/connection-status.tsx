import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Shows whether the site can reach Supabase. Handy while setting up.
export async function ConnectionStatus() {
  await connection(); // Always check at request time, never at build time.
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
    return (
      <Badge tone="amber">
        Supabase not configured yet: add the keys from .env.example
      </Badge>
    );
  }

  // Ping Supabase's auth service so a wrong URL or key shows up here.
  const health = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/health`,
    {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY },
      cache: "no-store",
    },
  ).catch((e: Error) => e);
  if (health instanceof Error || !health.ok) {
    const reason =
      health instanceof Error ? health.message : `HTTP ${health.status}`;
    return <Badge tone="red">Can&apos;t reach Supabase ({reason})</Badge>;
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = data?.claims?.email as string | undefined;
  return (
    <Badge tone="green">
      Connected to Supabase{email ? ` · signed in as ${email}` : " · not signed in"}
    </Badge>
  );
}

function Badge({
  tone,
  children,
}: {
  tone: "green" | "amber" | "red";
  children: React.ReactNode;
}) {
  const colors = {
    green: "bg-green-50 text-green-800 ring-green-600/20",
    amber: "bg-amber-50 text-amber-800 ring-amber-600/20",
    red: "bg-red-50 text-red-800 ring-red-600/20",
  }[tone];
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-sm ring-1 ring-inset ${colors}`}
    >
      {children}
    </span>
  );
}
