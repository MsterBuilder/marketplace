import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { CATEGORIES, LISTING_COLUMNS, type Listing } from "@/lib/listings";
import { ListingGrid } from "@/components/listing-card";
import { buttonClass, inputClass, secondaryButtonClass } from "@/components/ui/form";

const PAGE_SIZE = 24;

type Filters = {
  q: string;
  category: string;
  trades: boolean;
  min: string;
  max: string;
  sort: string;
  sold: boolean;
  page: number;
};

function readFilters(sp: Record<string, string | string[] | undefined>): Filters {
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string).trim() : "");
  return {
    q: one("q").slice(0, 100),
    category: CATEGORIES.some((c) => c.value === one("category")) ? one("category") : "",
    trades: one("trades") === "1",
    min: /^\d+(\.\d+)?$/.test(one("min")) ? one("min") : "",
    max: /^\d+(\.\d+)?$/.test(one("max")) ? one("max") : "",
    sort: ["newest", "price-asc", "price-desc"].includes(one("sort")) ? one("sort") : "newest",
    sold: one("sold") === "1",
    page: Math.max(1, Math.min(50, parseInt(one("page")) || 1)),
  };
}

function toQuery(f: Filters, overrides: Partial<Filters> = {}) {
  const v = { ...f, ...overrides };
  const p = new URLSearchParams();
  if (v.q) p.set("q", v.q);
  if (v.category) p.set("category", v.category);
  if (v.trades) p.set("trades", "1");
  if (v.min) p.set("min", v.min);
  if (v.max) p.set("max", v.max);
  if (v.sort !== "newest") p.set("sort", v.sort);
  if (v.sold) p.set("sold", "1");
  if (v.page > 1) p.set("page", String(v.page));
  const s = p.toString();
  return s ? `/?${s}` : "/";
}

export default function BrowsePage({ searchParams }: PageProps<"/">) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6">
      <section className="flex flex-col gap-1 rounded-lg bg-blue-50 px-4 py-3 text-blue-950 ring-1 ring-blue-200 dark:bg-blue-950/40 dark:text-blue-100 dark:ring-blue-900">
        <p className="font-semibold">📍 For Stark County, Ohio and adjacent counties only</p>
        <p className="text-sm">
          Buy, sell and trade with neighbors in Stark, Summit, Portage, Mahoning, Columbiana,
          Carroll, Tuscarawas, Holmes and Wayne counties. Sign-up needs a ZIP code in one of these counties.
        </p>
      </section>
      <Suspense fallback={<p className="text-zinc-500">Loading listings…</p>}>
        <Browse searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Browse({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const f = readFilters(await searchParams);
  const supabase = await createClient();

  let query = supabase.from("listings").select(LISTING_COLUMNS);
  if (!f.sold) query = query.eq("status", "active");
  if (f.q) query = query.textSearch("search", f.q, { type: "websearch", config: "english" });
  if (f.category) query = query.eq("category", f.category);
  if (f.trades) query = query.eq("open_to_trades", true);
  if (f.min) query = query.gte("price", Number(f.min));
  if (f.max) query = query.lte("price", Number(f.max));
  query =
    f.sort === "price-asc"
      ? query.order("price", { ascending: true }).order("created_at", { ascending: false })
      : f.sort === "price-desc"
        ? query.order("price", { ascending: false }).order("created_at", { ascending: false })
        : query.order("created_at", { ascending: false });

  // Fetch one extra row to know whether there's a next page.
  const limit = f.page * PAGE_SIZE;
  const { data, error } = await query.range(0, limit);
  const rows = (data ?? []) as Listing[];
  const listings = rows.slice(0, limit);
  const hasMore = rows.length > limit;
  const filtering = f.q || f.category || f.trades || f.min || f.max || f.sold;

  return (
    <>
      <form action="/" className="flex flex-col gap-3 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex gap-2">
          <input name="q" type="search" defaultValue={f.q} placeholder="Search for anything…" aria-label="Search" className={inputClass} />
          <button type="submit" className={buttonClass}>Search</button>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <select name="category" defaultValue={f.category} aria-label="Category" className={`${inputClass} w-auto py-1.5 text-sm`}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
          <span className="flex items-center gap-1">
            <input name="min" inputMode="decimal" defaultValue={f.min} placeholder="Min $" aria-label="Minimum price" className={`${inputClass} w-20 py-1.5 text-sm`} />
            –
            <input name="max" inputMode="decimal" defaultValue={f.max} placeholder="Max $" aria-label="Maximum price" className={`${inputClass} w-20 py-1.5 text-sm`} />
          </span>
          <select name="sort" defaultValue={f.sort} aria-label="Sort" className={`${inputClass} w-auto py-1.5 text-sm`}>
            <option value="newest">Newest first</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </select>
          <label className="flex items-center gap-1.5">
            <input type="checkbox" name="trades" value="1" defaultChecked={f.trades} /> Open to trades
          </label>
          <label className="flex items-center gap-1.5">
            <input type="checkbox" name="sold" value="1" defaultChecked={f.sold} /> Include sold
          </label>
          {filtering && (
            <Link href="/" className="text-zinc-500 underline">Clear</Link>
          )}
        </div>
      </form>

      {error ? (
        <p className="rounded-md bg-red-50 p-4 text-red-800">
          Couldn&apos;t load listings: {error.message}. If this says the table doesn&apos;t exist, the database setup script still needs to be run in Supabase.
        </p>
      ) : (
        <ListingGrid
          listings={listings}
          empty={
            filtering ? (
              "Nothing matches those filters yet."
            ) : (
              <>
                No listings yet. <Link href="/sell" className="font-medium underline">Be the first to post something</Link>
              </>
            )
          }
        />
      )}

      {hasMore && (
        <div className="flex justify-center">
          <Link href={toQuery(f, { page: f.page + 1 })} scroll={false} className={secondaryButtonClass}>
            Show more
          </Link>
        </div>
      )}
    </>
  );
}
