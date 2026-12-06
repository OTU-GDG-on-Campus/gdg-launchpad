# Supabase

How the database and auth backend is wired into this repo, and what is left to do.

Read [auth.md](auth.md) first. It explains the product rules this schema exists to enforce.

The seven-step registration, private drafts, profile-link policies, media buckets, and full local/hosted
verification procedure are documented in [onboarding.md](onboarding.md).

## What is already here

| Piece                            | State                                                                |
| -------------------------------- | -------------------------------------------------------------------- |
| `supabase/config.toml`           | Local stack config. Email code sign-in on, Brevo SMTP off by default |
| `supabase/migrations/*.sql`      | Tables, triggers, RLS, and registration columns. Applied locally     |
| `src/lib/supabase/client.ts`     | Configured browser client, stubbed until env vars are set            |
| `.github/workflows/supabase.yml` | Replays migrations on a PR, pushes them on merge to main             |
| `npm run db:*` scripts           | Wrappers over the Supabase CLI                                       |

The migrations have been applied to the local stack and tested there. They have not been pushed
to the hosted project yet.

## The hosted project

The project ref is `eavnzbmsfpslwdgpjfjv`, in region `us-west-2`. The ref is public: it is the
subdomain of the API URL. Ask a club lead for dashboard access.

## One-time setup

1. Install Docker Desktop, which the local Supabase stack runs on.
2. `npm install`
3. `npm run db:link`, then paste the database password when prompted. Get it from
   Project Settings > Database, or reset it there if nobody has it.
4. Copy `.env.example` to `.env.local` and fill in:
   - `VITE_SUPABASE_URL` is `https://eavnzbmsfpslwdgpjfjv.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` is the `anon` `public` key from Project Settings > API Keys

`.env.local` is gitignored. The anon key is safe in the browser only because row-level security
is on for every table in the migration. Do not disable RLS to make a query work.

## Local development loop

```bash
npm run db:start    # local Postgres, Auth, and Studio on http://localhost:54323
npm run db:reset    # drop and replay every migration from scratch
npm run db:diff -- some_change_name   # capture Studio edits as a new migration file
npm run db:push     # apply pending migrations to the hosted project
npm run db:types    # regenerate src/types/database.ts from the linked project
```

Write schema changes as a new file in `supabase/migrations/`. Never edit a migration that has
already been pushed, since the CLI tracks which ones have run and will not replay an edited one.

## Email code sign-in

Sign-in emails a six digit code, so the Email provider is the only one in use. Order matters:

1. In the hosted dashboard, open Authentication > Providers > Email, turn it on, and keep Confirm
   email on.
2. Under Authentication > Emails > SMTP Settings, turn on custom SMTP with the Brevo details:
   host `smtp-relay.brevo.com`, port `587`, the SMTP login and key from Brevo's SMTP & API page,
   and `otu.gdsc@gmail.com` as the sender. The built in sender allows 2 emails an hour, and only to
   people on the Supabase team.
3. Raise the email rate limit under Authentication > Rate Limits.
4. Under Authentication > Emails > Templates, paste `supabase/templates/confirmation.html` into
   Confirm signup and `supabase/templates/magic_link.html` into Magic Link. They contain
   `{{ .Token }}`, which is the code. Without it the email carries a link instead.
5. Add the production and Vercel preview URLs under Authentication > URL Configuration.
6. Set the email OTP length to 6, expiry to 600 seconds, and resend interval to 60 seconds.

Brevo SMTP keys expire after 90 days without use, so a quiet stretch can silently stop sign-in
emails.

For real emails from the local stack, copy `supabase/.env.example` to `supabase/.env`, fill in the
Brevo login and key, set `enabled = true` under `[auth.email.smtp]` in `supabase/config.toml`, and
restart the stack. Keep `enabled = false` in anything you commit. See [local-dev.md](local-dev.md).

## How the domain rule is actually enforced

`public.handle_new_user()` runs on insert into `auth.users` and rejects addresses outside
`ontariotechu.net` or `ontariotechu.ca`. Auth may create this row before the OTP is verified.
`can_edit_profile()` separately checks `auth.users.email_confirmed_at`, the university domain, and
the profile ban state. `can_participate()` additionally requires completed registration.

The allowed domain list is duplicated in two places that must be changed together:

- `ALLOWED_EMAIL_DOMAINS` in `src/config/site.ts`
- `public.is_allowed_student_email()` as replaced in the developer-onboarding migration

Confirm it works by signing in with a personal Gmail account and watching it be refused. Until
that test has been run against the hosted project, treat the rule as unproven.

## CI secrets

The deploy job needs three repository secrets under Settings > Secrets and variables > Actions:

| Secret                  | Where to get it                                            |
| ----------------------- | ---------------------------------------------------------- |
| `SUPABASE_ACCESS_TOKEN` | Account tokens page, supabase.com/dashboard/account/tokens |
| `SUPABASE_DB_PASSWORD`  | Project Settings > Database                                |
| `SUPABASE_PROJECT_REF`  | `eavnzbmsfpslwdgpjfjv`                                     |

On pushes to main the deploy job **fails** when any of the three is missing, or when
`SUPABASE_ACCESS_TOKEN` does not start with `sbp_`. The error names what to add. It never skips
quietly, so a green deploy run always means the migrations were pushed. Pull requests run the
verification job instead, which needs no secrets.

## Test data and production

Fake people and projects exist only in `supabase/seed.sql`, which runs on a local `db reset` and
nowhere else. Three things keep it out of the hosted project:

- Deployment runs `supabase db push` without `--include-seed`.
- `npm run check:migrations` fails when a migration inserts literal rows (`insert ... values`) into
  a data table. It runs in `npm run check`, in the pull request job, and again before every deploy.
  Copying existing rows with `insert ... select` is allowed, because that is a data migration.
- `seed.sql` refuses to run unless the database has no accounts and no projects.

## Database rules and tests

`supabase/tests/project_rules.sql` checks the rules that must survive code changes: no
self-approval, one vote per student, edits sending an approved project back to review, forged counts
being ignored, submission validation, and cover image privacy. Run it against a migrated local stack
with `npm run test:db`. The pull request job runs it too.

## Still to do

- [x] Apply the initial migration to the local stack and fix whatever it catches
- [ ] Configure email sign-in in the hosted project, then push the migrations to it
- [ ] Generate `src/types/database.ts` and type the queries in `lib/api/client.ts` against it
- [ ] Replace each mock read in `lib/api/client.ts` with a real query, one function at a time
- [ ] Storage buckets and policies for cover images and screenshots
- [x] Private profile-avatar/banner buckets, ownership policies, draft persistence, and atomic onboarding migration
- [x] Seed script for local development, so a fresh `db:reset` is not an empty site
