"use client";

import { useState } from "react";
import { deleteListing } from "@/app/listings/actions";

export function DeleteButton({ id }: { id: string }) {
  const [confirming, setConfirming] = useState(false);
  if (!confirming)
    return (
      <button type="button" onClick={() => setConfirming(true)} className="text-sm text-red-700 hover:underline dark:text-red-400">
        Delete listing
      </button>
    );
  return (
    <form action={deleteListing} className="flex items-center gap-3 text-sm">
      <input type="hidden" name="id" value={id} />
      <span>Delete for good?</span>
      <button type="submit" className="rounded-md bg-red-700 px-3 py-1 font-medium text-white hover:bg-red-800">Yes, delete</button>
      <button type="button" onClick={() => setConfirming(false)} className="hover:underline">Keep it</button>
    </form>
  );
}
