import { createClient } from "@/lib/supabase/server";

export type RatingSummary = { average: number; count: number };
export type Summaries = { seller?: RatingSummary; buyer?: RatingSummary };

export async function getRatingSummaries(profileIds: string[]) {
  const out = new Map<string, Summaries>();
  if (!profileIds.length) return out;
  const supabase = await createClient();
  const { data } = await supabase
    .from("profile_rating_summary")
    .select("profile_id, role, average, count")
    .in("profile_id", profileIds);
  for (const row of data ?? []) {
    const s = out.get(row.profile_id) ?? {};
    s[row.role as "seller" | "buyer"] = { average: Number(row.average), count: row.count };
    out.set(row.profile_id, s);
  }
  return out;
}
