"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signUp, type AuthState } from "@/app/auth/actions";
import { buttonClass, Field, FormError, FormMessage, inputClass } from "@/components/ui/form";

export function SignupForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signUp, {});
  if (state.message) return <FormMessage>{state.message}</FormMessage>;
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <FormError>{state.error}</FormError>
      <Field label="Your name" hint="Shown on your listings and profile.">
        <input name="display_name" required maxLength={50} autoComplete="name" className={inputClass} />
      </Field>
      <Field label="Email">
        <input name="email" type="email" autoComplete="email" required defaultValue={state.email} className={inputClass} />
      </Field>
      <Field label="ZIP code" hint="Open to Stark County, Ohio and neighboring counties.">
        <input name="zip_code" required inputMode="numeric" autoComplete="postal-code" pattern="[0-9]{5}" maxLength={5} className={inputClass} />
      </Field>
      <Field label="Password" hint="At least 8 characters.">
        <input name="password" type="password" autoComplete="new-password" required minLength={8} className={inputClass} />
      </Field>
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Creating account…" : "Create account"}
      </button>
      <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
        Already have an account?{" "}
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-medium underline">
          Log in
        </Link>
      </p>
    </form>
  );
}
