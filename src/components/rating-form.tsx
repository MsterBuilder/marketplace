"use client";

import { useActionState, useState } from "react";
import { saveRating, type RatingState } from "@/app/ratings/actions";
import { buttonClass, FormError, FormMessage, inputClass } from "@/components/ui/form";

type Props = {
  listingId: string;
  otherName: string;
  otherRole: "buyer" | "seller";
  existing?: { stars: number; comment: string | null };
};

export function RatingForm({ listingId, otherName, otherRole, existing }: Props) {
  const [state, action, pending] = useActionState<RatingState, FormData>(saveRating, {});
  const [stars, setStars] = useState(existing?.stars ?? 0);
  const [hover, setHover] = useState(0);
  const shown = hover || stars;

  return (
    <form action={action} className="flex flex-col gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/40">
      <input type="hidden" name="listing_id" value={listingId} />
      <input type="hidden" name="stars" value={stars} />
      <p className="font-medium">
        {existing ? "Your rating of" : "How was it dealing with"} {otherName} as a {otherRole}?
      </p>
      <div className="flex gap-1 text-3xl" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-label={`${n} star${n === 1 ? "" : "s"}`}
            onClick={() => setStars(n)}
            onMouseEnter={() => setHover(n)}
            className={n <= shown ? "text-amber-500" : "text-zinc-300 dark:text-zinc-600"}
          >
            ★
          </button>
        ))}
      </div>
      <textarea
        name="comment"
        rows={2}
        maxLength={500}
        defaultValue={existing?.comment ?? ""}
        placeholder="Optional: a few words others will see on their profile"
        className={inputClass}
      />
      <FormError>{state.error}</FormError>
      {state.saved && <FormMessage>Thanks! Your rating is saved.</FormMessage>}
      <button type="submit" disabled={pending || !stars} className={`${buttonClass} self-start`}>
        {pending ? "Saving…" : existing ? "Update rating" : "Submit rating"}
      </button>
    </form>
  );
}
