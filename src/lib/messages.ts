export type ConversationRow = {
  id: string;
  listing_id: string;
  buyer_id: string;
  seller_id: string;
  last_message_at: string;
  last_message_body: string;
  last_sender_id: string | null;
  buyer_last_read_at: string;
  seller_last_read_at: string;
};

export const CONVERSATION_COLUMNS =
  "id, listing_id, buyer_id, seller_id, last_message_at, last_message_body, last_sender_id, buyer_last_read_at, seller_last_read_at";

export function isUnread(c: ConversationRow, userId: string) {
  if (!c.last_sender_id || c.last_sender_id === userId) return false;
  const readAt = userId === c.buyer_id ? c.buyer_last_read_at : c.seller_last_read_at;
  return new Date(c.last_message_at) > new Date(readAt);
}
