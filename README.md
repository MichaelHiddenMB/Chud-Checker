# Chud Checker

Daily accountability for Michael and Sara. Every day (in `America/New_York` time) each person must:

- **commit to GitHub** at least once (checked automatically),
- **solve a LeetCode problem** at least every 2 days, meaning on that day or the day before (checked automatically),
- **walk 10,000 steps** (entered by hand),
- **play at least 1 Overwatch ranked game** (entered by hand).

Missing any goal makes it a **chud day**, and that person owes the other **$1**. The dashboard keeps a running balance with a "Settle up" button for recording payments.

## How it works

- Pick a name on the home page. The first visit runs setup, where you link your GitHub and LeetCode usernames.
- Tracking and fines start on **Dec 21, 2026** (`TALLY_START` in `src/lib/users.ts`), or the day after setup if that's later.
- Today's GitHub and LeetCode status refreshes live (at most every 5 minutes, or press ↻ Recheck).
- You can enter steps and OW games for today, or for yesterday until it gets locked.
- A Vercel Cron job (`vercel.json`, 10:00 UTC ≈ 5–6am ET) hits `/api/cron/daily`. That job locks in every open day before today.
- If GitHub or LeetCode can't be reached, the day stays open and the next run retries it. Nobody gets fined because an API was down.

The LeetCode check uses the public GraphQL API (`recentAcSubmissionList`, plus `matchedUser` for validation), the same approach as LeeterBoard. The GitHub check uses the GraphQL `contributionsCollection` with a personal access token.

GitHub caveats: commits only count on a repo's default branch, made with an email linked to your account. Private repos only count if "Include private contributions on my profile" is on.

## Local dev

```bash
npm install
cp .env.example .env.local   # add GITHUB_TOKEN at minimum
npm run dev
```

If `DATABASE_URL` is unset, the app uses an embedded PGlite Postgres in `./.pglite` and runs migrations for you, so no database setup is needed.

To run the daily job by hand:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" localhost:3000/api/cron/daily
```

To run the tests: `npm test`.

## Deploy (Vercel + Neon)

1. Import the repo into Vercel.
2. Add **Neon** from the Vercel Marketplace (Storage tab). This sets `DATABASE_URL`.
3. Add these env vars:
   - `GITHUB_TOKEN`: a classic PAT with no scopes.
   - `CRON_SECRET`: any long random string.
   - `APP_TZ` (optional; defaults to `America/New_York`).
4. Create the tables by running this once from your machine:
   ```bash
   DATABASE_URL=<neon url> npm run db:migrate
   ```
5. Deploy. The cron job shows up under Project → Settings → Cron Jobs.

After schema changes, run `npm run db:generate` to create a new migration in `drizzle/`, then run `db:migrate`.
