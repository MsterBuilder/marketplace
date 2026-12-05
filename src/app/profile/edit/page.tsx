import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/listings";
import { ProfileForm } from "./profile-form";

export const metadata = { title: "Edit profile · Marketplace" };

export default function EditProfilePage() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold">Edit your profile</h1>
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <Form />
      </Suspense>
    </div>
  );
}

async function Form() {
  const user = await requireUser("/profile/edit");
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, display_name, location, bio, zip_code, created_at")
    .eq("id", user.id)
    .maybeSingle();
  if (!data)
    return (
      <p className="text-red-700">
        Your profile wasn&apos;t found. Has the database setup script been run in Supabase?
      </p>
    );
  return <ProfileForm profile={data as Profile} />;
}
