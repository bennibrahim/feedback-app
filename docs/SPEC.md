# Café Feedback App: Spec

## The brief
A café chain with 3 branches wants customers to scan a QR code after their visit and leave quick feedback. The owner wants to see results for each branch.

## Clarifying questions (and the answers I'm assuming)
- Ratings only, or comments too? → Both: 1–5 stars plus an optional comment.
- Do customers log in? → No. Anyone with the QR link can leave feedback.
- Alerts for bad feedback? → Not in version 1. Maybe later.

## Assumptions
- One owner (one business), 3 branches.
- About 50 feedback entries per branch per day.
- Most customers use their phones.
- No owner login in version 1. We'll seed one demo business.

## Requirements
**Must do**
1. A feedback page for each branch: tap 1–5 stars, optional comment, submit.
2. A QR code for each branch that opens its feedback page.
3. An owner dashboard showing, for each branch: average rating, number of responses, latest comments.

**Must be**
- Done in under 30 seconds on a phone.
- Clean, simple and polished design.
- Input checked on the server: rating must be 1–5, comment max 500 characters.
- Every query filtered by business, so data never leaks between businesses.

## Out of scope for version 1
Owner login, alerts, AI summaries, sending messages.

## Data model
- `businesses`: id, name
- `branches`: id, business_id, name
- `feedback`: id, branch_id, rating (1–5), comment, created_at

A business has many branches. A branch has many feedback entries.

## Architecture
- Feedback page (React) → `POST /api/feedback` → API checks the input → saves to Postgres
- Dashboard (React) → `GET /api/branches/[id]/feedback` → API reads from Postgres
- Later: a background worker for alerts and AI summaries

## Stack
- Next.js with TypeScript and Tailwind
- Postgres. Use a local Postgres in Docker if Docker is installed; otherwise a free Supabase project.
- Prisma for the database (its schema file is easy to read and explain)

## Build plan (one step at a time)
1. Set up the project and the database tables, then seed one business with 3 branches.
2. Feedback page and `POST /api/feedback`.
3. QR code for each branch.
4. Dashboard and `GET /api/branches/[id]/feedback`.
5. Test on a phone.
6. Deploy (Vercel).
