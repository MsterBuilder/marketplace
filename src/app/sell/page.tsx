import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { createListing } from "@/app/listings/actions";
import { ListingForm } from "@/app/listings/listing-form";

export const metadata = { title: "Sell something · Marketplace" };

export default function SellPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold">Post an item</h1>
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <SellForm />
      </Suspense>
    </div>
  );
}

async function SellForm() {
  const user = await requireUser("/sell");
  return <ListingForm userId={user.id} action={createListing} submitLabel="Post listing" />;
}
