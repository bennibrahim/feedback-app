# Café Feedback

Customers scan a QR code at their table and rate their visit (1–5 stars and an
optional comment) in under 30 seconds. Café owners sign up, add their branches,
print the QR codes, and see each branch's average rating, number of responses
and latest comments.

The full spec is in [docs/SPEC.md](docs/SPEC.md).

## Stack
- Next.js 16 (App Router, TypeScript, Tailwind, Cache Components)
- Postgres with Prisma 7
- Better Auth for owner sign-up and login
- Cloudflare Turnstile as a CAPTCHA, shown only when traffic looks suspicious
- Deployed on Vercel, with a Neon Postgres database

## Run it locally
You need Node.js 20.19+ and Docker.

```bash
npm install
cp .env.example .env              # then fill in the secrets (see the comments)
docker compose up -d              # start Postgres
npx prisma migrate deploy         # create the tables
npx prisma db seed                # demo café + demo owner login
npm run dev                       # http://localhost:3000
```

The seed prints the owner login link. The demo owner is `demo@example.com`, with
the password you set as `DEMO_OWNER_PASSWORD`.

To test on a phone on the same Wi-Fi, set `APP_URL` to your computer's network
address (for example `http://192.168.1.20:3000`). The dev server then accepts
requests from that address, and the QR codes point to it.

## Settings
All settings are listed with explanations in [.env.example](.env.example):
`DATABASE_URL`, `APP_URL`, `BETTER_AUTH_SECRET`, `IP_HASH_SECRET`,
`TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` and `DEMO_OWNER_PASSWORD`.

## Deploying (Vercel + Neon)
[vercel.json](vercel.json) tells Vercel to run `npm run build:vercel` and to run
the app in Frankfurt (`fra1`). That build:
1. generates the Prisma client (`prisma generate`),
2. applies any new database migrations (`prisma migrate deploy`),
3. makes sure the demo café and demo owner exist (`prisma db seed`; it never duplicates them),
4. builds the app (`next build`).

Neon's Vercel integration adds `DATABASE_URL` (pooled, for the app) and
`DATABASE_URL_UNPOOLED` (direct, for migrations). Add the other settings in
Vercel's project settings, with real Cloudflare Turnstile keys, and set
`APP_URL` to the live address.

## Useful scripts
| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build (generates the Prisma client first) |
| `npm run build:vercel` | What Vercel runs: client, migrations, seed, build |
| `npm run lint` | ESLint |
