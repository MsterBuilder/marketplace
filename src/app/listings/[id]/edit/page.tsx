import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { LISTING_COLUMNS, type Listing } from "@/lib/listings";
import { updateListing } from "@/app/listings/actions";
import { ListingForm } from "@/app/listings/listing-form";

export const metadata = { title: "Edit listing · Marketplace" };

export default function EditListingPage({ params }: PageProps<"/listings/[id]/edit">) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold">Edit listing</h1>
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <EditForm params={params} />
      </Suspense>
    </div>
  );
}

async function EditForm({ params }: Pick<PageProps<"/listings/[id]/edit">, "params">) {
  const { id } = await params;
  const user = await requireUser(`/listings/${id}/edit`);
  const supabase = await createClient();
  const { data } = await supabase
    .from("listings")
    .select(LISTING_COLUMNS)
    .eq("id", id)
    .eq("seller_id", user.id)
    .maybeSingle();
  if (!data) notFound();
  return (
    <ListingForm
      userId={user.id}
      action={updateListing}
      listing={data as Listing}
      submitLabel="Save changes"
    />
  );
}
