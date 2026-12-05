# ShopStark

A prototype marketplace for Stark County, Ohio where people create an account and post items to buy, sell or trade (with an "open to trades" tag), and rate each other as buyers and sellers.

Built with [Next.js](https://nextjs.org) and [Supabase](https://supabase.com) (sign-in, database and photo storage), hosted on [Vercel](https://vercel.com).

## Run it on your computer

1. Install Node.js 20 or newer.
2. `npm install`
3. Copy `.env.example` to `.env.local` and paste in your Supabase project URL and publishable key (Supabase dashboard → Project Settings → API Keys).
4. `npm run dev`, then open http://localhost:3000.

## Set up the database

Run each file in `supabase/migrations/` once, in order, in the Supabase dashboard (SQL Editor → New query → paste → Run). They're safe to run again.

In Supabase → Authentication → URL Configuration, set the **Site URL** to your Vercel address and add `https://YOUR-SITE.vercel.app/**` under **Redirect URLs**, so sign-up confirmation links come back to the site.

## Deploy

Import this repository in Vercel and add the same two environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) in the Vercel project's settings.

## Roadmap

1. Project setup ✅
2. Accounts and listings (sign-up, profiles, posting items with photos, browse and search) ✅
3. Messages and ratings (contact a seller, mark sold, 1–5 star ratings both ways) ✅
4. Put it online for friends
