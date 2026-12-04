"use client";

import { useActionState, useEffect, useRef } from "react";
import { sendMessage, type MessageState } from "@/app/messages/actions";
import { buttonClass, FormError, inputClass } from "@/components/ui/form";

export function MessageComposer({ conversationId }: { conversationId: string }) {
  const [state, action, pending] = useActionState<MessageState, FormData>(sendMessage, {});
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.sent) form.current?.reset();
  }, [state.sent]);

  return (
    <form ref={form} action={action} className="flex flex-col gap-2">
      <input type="hidden" name="conversation_id" value={conversationId} />
      <FormError>{state.error}</FormError>
      <div className="flex items-end gap-2">
        <textarea
          name="body"
          rows={2}
          required
          maxLength={2000}
          placeholder="Write a message…"
          className={inputClass}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? "Sending…" : "Send"}
        </button>
      </div>
    </form>
  );
}
