# Café Feedback App: Spec

## The brief
A café chain with 3 branches wants customers to scan a QR code after their visit and leave quick feedback. The owner wants to see results for each branch.

## Clarifying questions (and the answers I'm assuming)
- Ratings only, or comments too? → Both: 1–5 stars plus an optional comment.
- Do customers log in? → No. Anyone with the QR link can leave feedback.
- Do owners log in? → Yes (changed during the build). Owners sign up with email and password, and create their business and branches at sign-up.
- How do we stop spam without slowing customers down? → Light layers that real customers never notice, plus a CAPTCHA only when traffic looks suspicious.
- Alerts for bad feedback? → Not in version 1. Maybe later.

## Assumptions
- One owner (one business), 3 branches.
- About 50 feedback entries per branch per day.
- Most customers use their phones.
- Many customers share one internet address (café Wi-Fi, mobile networks), so we never block by address alone.
- The seed still creates one demo business, with a demo owner login.

## Requirements
**Must do**
1. A feedback page for each branch: tap 1–5 stars, optional comment, submit.
2. A QR code for each branch that opens its feedback page.
3. An owner dashboard showing, for each branch: average rating, number of responses, latest comments.
4. Owner sign-up and login. Sign-up has two steps: (1) an account (name, email, password), then (2) the café (business name and branch names). The dashboard and QR codes are only shown to the logged-in owner, and login attempts are rate limited.

**Must be**
- Done in under 30 seconds on a phone.
- Clean, simple and polished design.
- Input checked on the server: rating must be 1–5, comment max 500 characters.
- Every query filtered by business, so data never leaks between businesses.
- Protected against spam:
  - A hidden "honeypot" field that only bots fill in.
  - One rating per phone per branch every 12 hours.
  - A CAPTCHA (Cloudflare Turnstile) only when traffic looks suspicious: the 3rd rating from one internet address, or the 16th for one branch, within 10 minutes.
  - Raw internet (IP) addresses are never stored, only a scrambled (hashed) version.
  - Fallback if the CAPTCHA doesn't work: a warning on the owner's dashboard about unusual activity.

## Out of scope for version 1
Alerts for bad feedback, AI summaries, sending messages, password reset, email verification, editing branches after sign-up, more than one owner per business, social login.

## Data model
- `businesses`: id, name, owner_id (added in step 7)
- `branches`: id, business_id, name
- `feedback`: id, branch_id, rating (1–5), comment, ip_hash (scrambled address, for spam checks), created_at
- Login tables from the auth library (added in step 7)

A business has many branches. A branch has many feedback entries. An owner has one business.

## Architecture
- Feedback page (React) → `POST /api/feedback` → API checks the input and spam rules → saves to Postgres
- Dashboard (React Server Component) → shared data function → Postgres. Next.js recommends server pages read data directly, not through our own API.
- `GET /api/branches/[id]/feedback` → the same shared function, for other apps
- Later: a background worker for alerts and AI summaries

## Stack
- Next.js with TypeScript and Tailwind
- Postgres. Use a local Postgres in Docker if Docker is installed; otherwise a free Supabase project.
- Prisma for the database (its schema file is easy to read and explain)
- Cloudflare Turnstile for the CAPTCHA
- Better Auth for owner sign-up and login (step 7)

## Build plan (one step at a time)
1. Set up the project and the database tables, then seed one business with 3 branches. (done)
2. Feedback page and `POST /api/feedback`. (done)
3. QR code for each branch. (done)
4. Dashboard and `GET /api/branches/[id]/feedback`. (done)
5. Test on a phone. (done)
6. Spam protection. (done)
7. Owner sign-up and login. (done)
8. Deploy (Vercel).
