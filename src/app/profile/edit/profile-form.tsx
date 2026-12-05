"use client";

import { useActionState } from "react";
import { updateProfile, type ProfileFormState } from "@/app/profile/actions";
import type { Profile } from "@/lib/listings";
import { buttonClass, Field, FormError, inputClass, secondaryButtonClass } from "@/components/ui/form";

export function ProfileForm({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState<ProfileFormState, FormData>(updateProfile, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <FormError>{state.error}</FormError>
      <Field label="Your name">
        <input name="display_name" required maxLength={50} defaultValue={profile.display_name} className={inputClass} />
      </Field>
      <Field label="ZIP code" hint="Stark County, Ohio or a neighboring county.">
        <input name="zip_code" required inputMode="numeric" pattern="[0-9]{5}" maxLength={5} defaultValue={profile.zip_code ?? ""} className={inputClass} />
      </Field>
      <Field label="Location" hint="Town or area, so buyers know if you're nearby.">
        <input name="location" maxLength={80} defaultValue={profile.location ?? ""} className={inputClass} />
      </Field>
      <Field label="About you">
        <textarea name="bio" rows={4} maxLength={500} defaultValue={profile.bio ?? ""} className={inputClass} />
      </Field>
      <div className="flex gap-3">
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? "Saving…" : "Save profile"}
        </button>
        <button type="button" onClick={() => history.back()} className={secondaryButtonClass}>Cancel</button>
      </div>
    </form>
  );
}
