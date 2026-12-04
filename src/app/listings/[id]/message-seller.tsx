"use client";

import { useActionState } from "react";
import { startConversation, type MessageState } from "@/app/messages/actions";
import { buttonClass, FormError, inputClass } from "@/components/ui/form";

export function MessageSeller({ listingId, sellerName }: { listingId: string; sellerName: string }) {
  const [state, action, pending] = useActionState<MessageState, FormData>(startConversation, {});
  return (
    <form action={action} className="flex flex-col gap-2 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <input type="hidden" name="listing_id" value={listingId} />
      <label htmlFor="first-message" className="font-medium">Message {sellerName}</label>
      <textarea
        id="first-message"
        name="body"
        rows={3}
        required
        maxLength={2000}
        defaultValue="Hi, is this still available?"
        className={inputClass}
      />
      <FormError>{state.error}</FormError>
      <button type="submit" disabled={pending} className={`${buttonClass} self-start`}>
        {pending ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
