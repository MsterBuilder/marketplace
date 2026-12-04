"use client";

import { useActionState, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  CATEGORIES,
  CONDITIONS,
  MAX_PHOTOS,
  PHOTO_BUCKET,
  photoUrl,
  type Listing,
} from "@/lib/listings";
import type { ListingFormState } from "./actions";
import {
  buttonClass,
  Field,
  FormError,
  inputClass,
  secondaryButtonClass,
} from "@/components/ui/form";

type Props = {
  userId: string;
  action: (state: ListingFormState, form: FormData) => Promise<ListingFormState>;
  listing?: Listing;
  submitLabel: string;
};

export function ListingForm({ userId, action, listing, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const [photos, setPhotos] = useState<string[]>(listing?.photos ?? []);
  const [uploading, setUploading] = useState(0);
  const [uploadError, setUploadError] = useState<string>();
  const fileInput = useRef<HTMLInputElement>(null);

  async function addPhotos(files: FileList | null) {
    if (!files?.length) return;
    setUploadError(undefined);
    const room = MAX_PHOTOS - photos.length;
    const chosen = Array.from(files).slice(0, room);
    if (files.length > room)
      setUploadError(`Only ${MAX_PHOTOS} photos per listing, so some were skipped.`);

    const supabase = createClient();
    setUploading((n) => n + chosen.length);
    await Promise.all(
      chosen.map(async (file) => {
        try {
          const blob = await shrinkImage(file);
          const path = `${userId}/${crypto.randomUUID()}.jpg`;
          const { error } = await supabase.storage
            .from(PHOTO_BUCKET)
            .upload(path, blob, { contentType: "image/jpeg" });
          if (error) throw error;
          setPhotos((p) => [...p, path].slice(0, MAX_PHOTOS));
        } catch (e) {
          setUploadError(
            `Couldn't upload ${file.name}: ${e instanceof Error ? e.message : "unknown error"}`,
          );
        } finally {
          setUploading((n) => n - 1);
        }
      }),
    );
    if (fileInput.current) fileInput.current.value = "";
  }

  function move(index: number, by: number) {
    setPhotos((p) => {
      const next = [...p];
      const [item] = next.splice(index, 1);
      next.splice(Math.max(0, Math.min(next.length, index + by)), 0, item);
      return next;
    });
  }

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {listing && <input type="hidden" name="id" value={listing.id} />}
      {photos.map((p) => (
        <input key={p} type="hidden" name="photos" value={p} />
      ))}

      <FormError>{state.error}</FormError>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">
          Photos <span className="font-normal text-zinc-500">({photos.length}/{MAX_PHOTOS}, the first one is the cover)</span>
        </span>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {photos.map((p, i) => (
            <div key={p} className="group relative aspect-square overflow-hidden rounded-md bg-zinc-100 dark:bg-zinc-800">
              <img src={photoUrl(p)} alt="" className="h-full w-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/50 p-1 text-xs text-white">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="px-1 disabled:opacity-30" aria-label="Move left">◀</button>
                <button type="button" onClick={() => setPhotos((ps) => ps.filter((x) => x !== p))} className="px-1" aria-label="Remove photo">Remove</button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === photos.length - 1} className="px-1 disabled:opacity-30" aria-label="Move right">▶</button>
              </div>
            </div>
          ))}
          {Array.from({ length: uploading }).map((_, i) => (
            <div key={`u${i}`} className="flex aspect-square animate-pulse items-center justify-center rounded-md bg-zinc-200 text-xs text-zinc-500 dark:bg-zinc-800">
              Uploading…
            </div>
          ))}
          {photos.length + uploading < MAX_PHOTOS && (
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="flex aspect-square flex-col items-center justify-center rounded-md border-2 border-dashed border-zinc-300 text-sm text-zinc-500 hover:border-zinc-500 dark:border-zinc-700"
            >
              <span className="text-2xl">+</span>
              Add photos
            </button>
          )}
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => addPhotos(e.target.files)}
        />
        <FormError>{uploadError}</FormError>
      </div>

      <Field label="Title">
        <input name="title" required minLength={3} maxLength={80} defaultValue={listing?.title} placeholder="e.g. Oak dining table with 4 chairs" className={inputClass} />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Price ($)" hint="Use 0 to give it away for free.">
          <input name="price" required inputMode="decimal" pattern="\$?[0-9,]*(\.[0-9]{0,2})?" defaultValue={listing ? String(listing.price) : ""} placeholder="0" className={inputClass} />
        </Field>
        <Field label="Location" hint="Town or neighborhood. Don't put your address.">
          <input name="location" maxLength={80} defaultValue={listing?.location ?? ""} className={inputClass} />
        </Field>
        <Field label="Category">
          <select name="category" required defaultValue={listing?.category ?? ""} className={inputClass}>
            <option value="" disabled>Choose…</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Condition">
          <select name="condition" required defaultValue={listing?.condition ?? ""} className={inputClass}>
            <option value="" disabled>Choose…</option>
            {CONDITIONS.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Description">
        <textarea name="description" rows={5} maxLength={2000} defaultValue={listing?.description} placeholder="Size, age, any wear, pickup details…" className={inputClass} />
      </Field>

      <label className="flex items-start gap-3 rounded-md border border-zinc-200 p-3 dark:border-zinc-800">
        <input type="checkbox" name="open_to_trades" defaultChecked={listing?.open_to_trades} className="mt-1 h-4 w-4" />
        <span>
          <span className="font-medium">Open to trades</span>
          <span className="block text-sm text-zinc-500">Show buyers you&apos;d consider swapping for something instead of cash.</span>
        </span>
      </label>

      <div className="flex gap-3">
        <button type="submit" disabled={pending || uploading > 0} className={buttonClass}>
          {pending ? "Saving…" : uploading > 0 ? "Waiting for photos…" : submitLabel}
        </button>
        <button type="button" onClick={() => history.back()} className={secondaryButtonClass}>
          Cancel
        </button>
      </div>
    </form>
  );
}

// Resize big phone photos to at most 1600px and re-encode as JPEG, so
// uploads are quick and stay under the 5 MB storage limit.
async function shrinkImage(file: File, maxSide = 1600): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("that file isn't a photo this browser can read");
  });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("couldn't process the photo"))),
      "image/jpeg",
      0.85,
    ),
  );
}
