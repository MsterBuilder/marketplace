"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";

export type MessageState = { error?: string; sent?: number };

function readBody(form: FormData) {
  const body = String(form.get("body") ?? "").trim();
  if (!body) return { error: "Write a message first." } as const;
  if (body.length > 2000) return { error: "Keep messages under 2,000 characters." } as const;
  return { body } as const;
}

export async function startConversation(
  _: MessageState,
  form: FormData,
): Promise<MessageState> {
  const listingId = String(form.get("listing_id") ?? "");
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/listings/${listingId}`);
  const parsed = readBody(form);
  if ("error" in parsed) return { error: parsed.error };

  const supabase = await createClient();
  const { data: listing } = await supabase
    .from("listings")
    .select("id, seller_id, status")
    .eq("id", listingId)
    .maybeSingle();
  if (!listing) return { error: "That listing no longer exists." };
  if (listing.seller_id === user.id) return { error: "That's your own listing." };

  let { data: convo } = await supabase
    .from("conversations")
    .select("id")
    .eq("listing_id", listingId)
    .eq("buyer_id", user.id)
    .maybeSingle();

  if (!convo) {
    if (listing.status !== "active") return { error: "This item has already sold." };
    const { data, error } = await supabase
      .from("conversations")
      .insert({ listing_id: listingId, buyer_id: user.id, seller_id: listing.seller_id })
      .select("id")
      .single();
    if (error) return { error: `Couldn't start the conversation: ${error.message}` };
    convo = data;
  }

  const { error } = await supabase
    .from("messages")
    .insert({ conversation_id: convo.id, sender_id: user.id, body: parsed.body });
  if (error) return { error: `Couldn't send: ${error.message}` };

  revalidatePath("/messages");
  redirect(`/messages/${convo.id}`);
}

export async function sendMessage(state: MessageState, form: FormData): Promise<MessageState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Your session ended. Log in again to send." };
  const conversationId = String(form.get("conversation_id") ?? "");
  const parsed = readBody(form);
  if ("error" in parsed) return { error: parsed.error };

  const supabase = await createClient();
  const { error } = await supabase
    .from("messages")
    .insert({ conversation_id: conversationId, sender_id: user.id, body: parsed.body });
  if (error) return { error: `Couldn't send: ${error.message}` };

  revalidatePath(`/messages/${conversationId}`);
  return { sent: (state.sent ?? 0) + 1 };
}
