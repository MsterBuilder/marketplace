import { Suspense } from "react";
import { ConnectionStatus } from "@/components/connection-status";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 py-16">
      <header className="flex flex-col gap-3">
        <h1 className="text-4xl font-bold tracking-tight">Marketplace</h1>
        <p className="text-lg text-zinc-600 dark:text-zinc-400">
          Buy, sell or trade with people near you. Every buyer and seller
          has a rating, so you know who you&apos;re dealing with.
        </p>
      </header>

      <Suspense
        fallback={<span className="text-sm text-zinc-500">Checking connection…</span>}
      >
        <ConnectionStatus />
      </Suspense>

      <section className="rounded-lg border border-dashed border-zinc-300 p-6 text-zinc-500 dark:border-zinc-700">
        Listings, sign-up and ratings are coming next.
      </section>
    </main>
  );
}
