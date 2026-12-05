"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/auth";

const OUTSIDE_AREA =
  "Sorry, Marketplace is only open to people in Stark County, Ohio and the counties around it right now.";

export type AuthState = { error?: string; message?: string; email?: string };

export async function logIn(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password.", email };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const msg =
      error.code === "email_not_confirmed"
        ? "Please confirm your email first. Check your inbox for the link."
        : error.code === "invalid_credentials"
          ? "That email and password don't match."
          : error.message;
    return { error: msg, email };
  }
  redirect(safeNext(form.get("next")));
}

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  const displayName = String(form.get("display_name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const zip = String(form.get("zip_code") ?? "").trim().slice(0, 5);

  if (!displayName || displayName.length > 50)
    return { error: "Pick a name between 1 and 50 characters.", email };
  if (!email) return { error: "Enter your email.", email };
  if (!/^\d{5}$/.test(zip)) return { error: "Enter your 5-digit ZIP code.", email };
  if (password.length < 8)
    return { error: "Use a password with at least 8 characters.", email };

  const h = await headers();
  const origin =
    h.get("origin") ??
    `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const next = safeNext(form.get("next"));

  const supabase = await createClient();
  const { data: allowed } = await supabase
    .from("allowed_zip_codes")
    .select("zip")
    .eq("zip", zip)
    .maybeSingle();
  if (!allowed) return { error: OUTSIDE_AREA, email };

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName, zip_code: zip },
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) {
    const msg =
      error.code === "user_already_exists"
        ? "There's already an account with that email. Try logging in."
        : error.code === "unexpected_failure" || /database error/i.test(error.message)
          ? OUTSIDE_AREA
          : error.code === "over_email_send_rate_limit"
          ? "Too many sign-up emails were sent just now. Try again in a little while."
          : error.message;
    return { error: msg, email };
  }

  // With "Confirm email" turned off in Supabase, the user is signed in now.
  if (data.session) redirect(next);

  return {
    message: `Almost done! We sent a confirmation link to ${email}. Open it on this device to finish signing up.`,
  };
}

export async function logOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
