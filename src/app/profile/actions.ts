"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";

export type ProfileFormState = { error?: string };

export async function updateProfile(
  _: ProfileFormState,
  form: FormData,
): Promise<ProfileFormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Your session ended. Log in again to save." };

  const displayName = String(form.get("display_name") ?? "").trim();
  const location = String(form.get("location") ?? "").trim();
  const bio = String(form.get("bio") ?? "").trim();
  const zip = String(form.get("zip_code") ?? "").trim();
  if (!displayName || displayName.length > 50)
    return { error: "Your name needs 1 to 50 characters." };
  if (location.length > 80) return { error: "Keep the location under 80 characters." };
  if (bio.length > 500) return { error: "Keep the bio under 500 characters." };

  const supabase = await createClient();
  if (!/^\d{5}$/.test(zip)) return { error: "Enter your 5-digit ZIP code." };
  const { data: allowed } = await supabase
    .from("allowed_zip_codes")
    .select("zip")
    .eq("zip", zip)
    .maybeSingle();
  if (!allowed)
    return { error: "That ZIP code is outside Stark County and the counties around it." };

  const { error } = await supabase
    .from("profiles")
    .update({ display_name: displayName, location: location || null, bio: bio || null, zip_code: zip })
    .eq("id", user.id);
  if (error) return { error: `Couldn't save: ${error.message}` };

  revalidatePath(`/users/${user.id}`);
  redirect(`/users/${user.id}`);
}
