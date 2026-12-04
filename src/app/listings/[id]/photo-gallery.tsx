"use client";

import { useState } from "react";
import { photoUrl } from "@/lib/listings";

export function PhotoGallery({ photos, title }: { photos: string[]; title: string }) {
  const [index, setIndex] = useState(0);
  if (!photos.length)
    return (
      <div className="flex aspect-square items-center justify-center rounded-lg bg-zinc-200 text-zinc-500 dark:bg-zinc-800">
        No photos
      </div>
    );
  return (
    <div className="flex flex-col gap-2">
      <div className="relative aspect-square overflow-hidden rounded-lg bg-zinc-900">
        <img src={photoUrl(photos[index])} alt={title} className="h-full w-full object-contain" />
        {photos.length > 1 && (
          <>
            <button type="button" aria-label="Previous photo" onClick={() => setIndex((i) => (i - 1 + photos.length) % photos.length)} className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/80 px-3 py-1 text-lg text-zinc-900 shadow">‹</button>
            <button type="button" aria-label="Next photo" onClick={() => setIndex((i) => (i + 1) % photos.length)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/80 px-3 py-1 text-lg text-zinc-900 shadow">›</button>
          </>
        )}
      </div>
      {photos.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {photos.map((p, i) => (
            <button key={p} type="button" onClick={() => setIndex(i)} className={`h-16 w-16 flex-none overflow-hidden rounded-md ring-2 ${i === index ? "ring-zinc-900 dark:ring-zinc-100" : "ring-transparent opacity-70"}`}>
              <img src={photoUrl(p)} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
