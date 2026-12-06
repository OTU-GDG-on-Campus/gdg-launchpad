# AGENTS.md

Instructions for AI coding agents working in this repository. Humans should read
[CONTRIBUTING.md](CONTRIBUTING.md) first, then skim this file, since the conventions below apply
to everyone.

This file is meant to be iterated on. When you learn something that would have saved you time,
add it here in the same pass as your code change.

## What this project is

OTU LaunchPad is a public showcase for projects built by Ontario Tech University students. It is
built and maintained by GDG on Campus at Ontario Tech.

Four rules define the product. Do not quietly change them:

1. **Anyone can read.** Browsing projects requires no account.
2. **Only verified Ontario Tech students can write.** Posting, upvoting, and commenting require an
   emailed code sent to an `ontariotechu.net` or `ontariotechu.ca` address, and a finished
   registration.
3. **Upvotes only.** There is no downvote anywhere in the product. The default feed ordering is
   most upvoted.
4. **This is not an official university service.** See Branding below. It is the rule most easily
   broken by accident.

Projects are reviewed by a coordinator before they appear on the public feed.

## Branding and affiliation

LaunchPad is built by a student club. It is **not** affiliated with, endorsed by, or operated by
Ontario Tech University. "OTU" appears in the name only to describe who the site is for.

Do not add anything that implies otherwise:

- **Never use an Ontario Tech logo, wordmark, crest, or official colour lockup.** The mark in
  `src/components/ui/Logo.tsx` is original art for this project. Do not replace it with the
  university's.
- **Never assign copyright to the university.** The footer credits `SITE.organization`, which is
  the club. A line like "(c) Ontario Tech University" is wrong and must not reappear.
- Do not describe LaunchPad as the university's official, premier, or sanctioned platform, or as
  run by a faculty or department.
- Keep the disclaimer in `SITE.disclaimer` rendered in the footer. Do not remove or soften it.

Describing the audience is fine: "for Ontario Tech students" and "See what Ontario Tech students
are building" are accurate and stay.

## Current state

The repository has public discovery and private account pages. Supabase data paths are implemented,
with an isolated browser-local demo when unconfigured. Hosted setup and migration verification remain pending.

| Area                  | State                                                                                                                                                                       |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Routing and layout    | Done                                                                                                                                                                        |
| Home page             | Done: hero, value points, featured grid, closing call to action                                                                                                             |
| About page            | Mission, community principles, contribution links, and FAQ implemented. Visual review pending                                                                               |
| Dark and light themes | Done. Dark by default, light, or follow the system. Persisted                                                                                                               |
| Project listing       | Discovery with shared Supabase/demo project reads, search, facets, filters, and grid/list                                                                                   |
| Project detail        | Viewer-scoped Supabase/demo detail, discussion, author profile link, and private-submission status                                                                          |
| Featured project      | Admin picker on /admin, stored by a migration. Not shown on any public page                                                                                                 |
| Bookmarks             | Private saved-project page and optimistic controls. Supabase persistence or versioned local demo storage                                                                    |
| Global search         | Done: command palette on Ctrl/Cmd+K, mounted in AppShell                                                                                                                    |
| Semester Sprints      | Landing, filters, details, and project-linked personal sprints. Supabase reads or demo data. No team registration                                                           |
| Contribute page       | Redesigned pathways, first-contribution guide, skills, and FAQ. Visual review pending                                                                                       |
| Comments              | Supabase/demo reads and activity records. No composer or posting flow                                                                                                       |
| Upvoting              | Supabase unique-constrained toggle or persistent demo votes. Configured path contract-tested, live DB test pending                                                          |
| Auth                  | Seven-step OTP onboarding with private resumable drafts, atomic completion, and existing-user login. Separate explicit demo account. Hosted delivery unverified             |
| Personal pages        | Shared full profile editor, cropped avatar/banner uploads, developer identity, public/private social links, and safe public profiles. Notifications remain a placeholder    |
| Submission form       | Built. Saves a pending project with one optional cover image. No rich text yet                                                                                              |
| Edit own project      | Built. `/me/projects/:slug/edit` reuses the form; editing a published or rejected project sends it back to pending (database trigger). No delete yet                        |
| Admin panel           | Featured picker, moderation queue, and discussion moderation live. Users and sprints not built                                                                              |
| Project cover art     | Demo projects use live-demo screenshots where one exists, others show derived art                                                                                           |
| Backend               | Hosted project has the onboarding tables and RPC (probed 2026-12-01). Submission migrations unverified                                                                      |
| Database schema       | Existing schema plus developer onboarding, private drafts, atomic profile RPC, links, and private media policies. Local migration replay verified; hosted migration pending |

Before starting work, re-read this table and correct it if it has drifted.

[TODO.md](TODO.md) is the full feature backlog, with priorities and a known-gaps list. Tick items
there in the same pass as the code that finishes them.

## Stack

- React 19 with TypeScript, built by Vite 8
- Tailwind CSS v4, configured in CSS via `@theme` in `src/index.css`, not a JS config file
- react-router v8, declarative `<Routes>` in `src/App.tsx`
- oxlint for linting, Prettier for formatting
- Planned backend: Supabase (Postgres, auth, storage) with Vercel serverless functions
- Deployed on Vercel

## Commands

```bash
npm install
npm run dev           # dev server on http://localhost:5173
npm run test:account  # Node account regression and configured-backend contract tests
npm test              # All Node validation and API contract tests
npm run test:browser  # Isolated Playwright onboarding flows (requires a browser)
npm run test:db       # pgTAP ownership and privacy tests against local Supabase
npm run test:onboarding:local # Real local Auth/Mailpit/Storage integration; never hosted
npm run test:flow:local # Register, reject Gmail, submit, approve, list, upvote; local only
npm run typecheck     # tsc -b
npm run lint          # oxlint
npm run format        # prettier --write .
npm run check         # typecheck + lint + format check, run this before you finish
npm run build         # production build
npm run preview       # serve the production build locally

npm run db:start      # local Supabase stack, needs Docker
npm run db:reset      # replay every migration onto a fresh local database
npm run db:diff -- <name>   # capture local schema changes as a new migration
npm run db:push       # apply pending migrations to the hosted project
npm run db:types      # regenerate src/types/database.ts
```

The `db:*` scripts need the CLI linked once with `npm run db:link`. See
[docs/supabase.md](docs/supabase.md).

`npm run check` must pass before you call a task done. It is the same gate CI runs.

## Directory map

```
src/
  App.tsx              Route table, wrapped in ThemeProvider and AuthProvider
  main.tsx             Mounts App onto #root
  index.css            Tailwind import and the @theme design tokens
  config/site.ts       Site name, nav and footer links, disclaimer, allowed email domains
  types/index.ts       Shared domain types, mirroring future DB tables
  lib/
    api/client.ts      The only seam between UI and data
    api/mock/          Placeholder records, deleted once the DB is live
    auth/              AuthProvider, context, useAuth hook, domain rules
    supabase/client.ts The configured Supabase browser client
    theme/             ThemeProvider (dark, light, system), context, useTheme hook
    cn.ts              Class name joiner
    coverTint.ts       Deterministic gradient for projects with no cover image
    format.ts          Date, relative time, and count formatters
    platform.ts        Ctrl/Cmd detection for keyboard hints
    useAsync.ts        Async loader hook with stale-result protection
    useDebouncedValue.ts Debounce for the search palette
  hooks/               Feature hooks that compose lib primitives
                       useProjectDiscovery, useProjectsUrlState, useProjectsView
  components/
    layout/            AppShell, Navbar, Footer, ThemeToggle
    ui/                Avatar, Badge, Button, Card, FilterPills, Logo, PageHeader,
                       PageState, Pagination, SearchInput, Select, Kbd, Toast, CardSkeleton
    auth/              AuthControl, RequireAuth route guard
    projects/
      cards/           ProjectCard, ProjectRowCard, LandingProjectCard, ProjectCover, ProjectList
      actions/         UpvoteButton, BookmarkButton
      people/          PersonTrigger, PersonPopover, ContributorStack
      discovery/       DiscoveryTabs, ProjectSearchBar, TechFilterMenu, AdvancedFilters,
                       ViewToggle, CommandPalette
      detail/          ProjectSidebar, CommentList
      admin/           FeaturedProjectPicker
    sprints/           SprintCard, SprintGrid
  pages/               One file per route. Home, About, Contribute, and NotFound sit at the top
    account/           The protected /me workspace and /u/:id public profiles
    auth/              Login and registration
    projects/          Discovery, project detail, and submission
    sprints/           Sprint landing and detail
    admin/             Admin panel
                       PolicyPage serves /privacy and /community-rules

supabase/
  config.toml          Local stack config, kept in git. Comments sit inline, after the setting
  migrations/          Ordered SQL. Never edit one that has already been pushed
```

Rule of thumb for placement: if it knows about a domain type it goes in a feature folder, if it
does not it goes in `components/ui`.

## Code conventions

### File headers

Every source file opens with a short comment saying what it is for. One or two lines.

```ts
// The single seam between UI and data. Every component reads through these functions, so
// swapping mock arrays for Supabase queries touches this file and nothing else.
```

**If you change what a file does, update its header in the same edit.** A stale header is worse
than no header. This is the single most commonly skipped rule in this repo.

### Comments

Keep them to a minimum. The code should explain itself through naming and structure.

- Never more than two lines.
- Write them only for things the code genuinely cannot say: a security constraint, a deliberate
  product decision, a non-obvious tradeoff.
- A comment must stand on its own. A reader should not have to open another file to understand it.
- Never narrate what the next line does. `// loop over projects` is noise.

### No em dashes

Do not use em dashes or en dashes anywhere in this repository. Not in code, comments, strings,
JSX text, commit messages, or documentation. Use a regular hyphen surrounded by spaces, or
restructure the sentence. This applies to text rendered to users too.

### TypeScript

- No `any`. If a type is genuinely unknown use `unknown` and narrow it.
- Type imports use `import type`, required by `verbatimModuleSyntax`.
- Domain types live in `src/types/index.ts`. Props interfaces live next to their component.
- Prefer `interface` for object shapes, `type` for unions.

### Imports

Use the `@/` alias for anything outside the current folder, relative paths within a folder.

```ts
import { Button } from '@/components/ui/Button' // another folder
import { SprintCard } from './SprintCard' // same folder
```

### Components

- Named exports, except page components reached through routes, which are also named exports.
  `App.tsx` is the one default export.
- Function declarations, not arrow consts: `export function ProjectCard() {}`.
- Keep a file to one component. A tiny private helper in the same file is fine.
- Do not export both a component and a non-component from the same file. oxlint flags it and it
  breaks fast refresh.

### Styling

- Tailwind utilities in the markup. No inline `style` unless a value is computed at runtime.
- Use the semantic tokens from `@theme` in `src/index.css`: `surface-muted` (page), `surface`
  (cards), `surface-raised` (nav, footer, wells), `line`, `ink`, `ink-soft`, `ink-muted`,
  `brand-*`, `accent`, `accent-soft`, `flare`.
- **Never hardcode a raw color.** The site ships dark and light themes, and the tokens are
  redefined under `[data-theme='light']`. A literal `bg-slate-900` or `text-white` looks correct
  in one theme and broken in the other. If no token fits, add one to both blocks.
- Check both themes before you finish. The toggle is in the navbar.
- Variants belong in a lookup object at the top of the file, as in `Button.tsx` and `Badge.tsx`,
  not in a chain of ternaries inside JSX.
- Prettier sorts class strings. Do not hand-order them.
- Prettier preserves native line endings with `endOfLine: auto`; Windows CRLF alone is not a formatting failure.

### Onboarding and media

- `registered_at` is the existing completion marker. Only `publish_developer_profile` may set it,
  after profile fields and links validate in the same transaction. Never set it from the browser.
- Incomplete verified accounts may save private `onboarding_drafts`; they cannot participate yet.
  Shared field validation lives in `lib/onboarding.ts`, and settings reuse the onboarding forms.
- Profile media buckets are private. Public reads require a reference from `public_profiles`.
  Qualify `storage.objects.name` inside policy subqueries: bare `name` can bind to the profile name.
- Browser tests intercept a separate local API on port 54329. They do not verify hosted delivery or RLS.
  Run the SQL and opt-in local integration tests for those local backend behaviors. See `docs/onboarding.md`.
- In browser tests, await the destination step or URL after navigation before reading saved state,
  reloading, or changing failure flags. A completed click does not mean the async save has finished.

## Architectural rules

### All data access goes through `src/lib/api/client.ts`

Components and hooks never import from `lib/api/mock/` and never call `fetch` or a Supabase client
directly. The whole point of the seam is that wiring the real backend edits one file.

When you add a data function, add it to `client.ts` with its real eventual signature, even if the
body reads a mock array today.

`src/lib/supabase/client.ts` holds the one configured client instance. Only `lib/api/client.ts`
and `lib/auth/` may import it. A component importing it directly is the seam leaking.

Schema changes are SQL files in `supabase/migrations/`, never edits made in the dashboard and
left there. A dashboard edit that is not captured with `npm run db:diff` is lost on the next
`db:reset` and invisible to everyone else. See [docs/supabase.md](docs/supabase.md).

Public profile reads use the `public_profiles` projection. Full `profiles` rows contain private email
and account privileges and are readable only by their owner and admins. Never restore public access.

### Server-side enforcement is not optional

`isAllowedStudentEmail` in `src/lib/auth/domain.ts` and the `RequireAuth` component are user
experience only. They hide UI, they do not secure anything. A signed-out visitor can call any
endpoint directly.

Every rule that matters must also be enforced on the server:

- the email domain restriction, enforced by the trigger on `auth.users` for an address whose
  ownership the emailed code proved, never by a client-supplied claim
- one upvote per user per project, as a database unique constraint
- moderation status, so unapproved projects are never returned to non-admins
- admin role and ban checks on every write

See [docs/auth.md](docs/auth.md) for the full flow.

### Secrets

Only `VITE_`-prefixed environment variables reach the browser, and everything with that prefix is
public. Never put a service role key, client secret, or API key behind `VITE_`. Server-only values
go in Vercel project environment variables. See [.env.example](.env.example).

GitHub Actions job conditions cannot reference secrets. Map secrets into job environment variables
and check them in step conditions when deployment should skip without credentials.

## Recipes

### Add a page

1. Create `src/pages/<section>/YourPage.tsx` with a header comment and a named export. Only
   site-wide pages like Home and About sit directly in `src/pages/`.
2. Add a `<Route>` to `src/App.tsx`.
3. If it needs a signed-in student, wrap the body in `<RequireAuth>`. Add `adminOnly` for admin
   pages.
4. If it should be reachable from the navbar, add it to `NAV_LINKS` in `src/config/site.ts`.

### Add a data-backed view

Use `useAsync` for a single record and `useProjectFeed` as the model for a list.

```tsx
const { data, loading, error } = useAsync(() => getSprintBySlug(slug), slug)
```

The second argument is a **key string**, not a dependency array. It must change whenever the
loader should re-run. Render `ErrorState`, then `LoadingState`, then the real content, in that
order, using the shared components in `components/ui/PageState.tsx`.

### Add a UI primitive

Put it in `src/components/ui/`. It must not import anything from `types/`, `lib/api/`, or
`lib/auth/`. If it needs to, it is a feature component and belongs elsewhere.

## Before you finish

- [ ] `npm run check` passes
- [ ] Every file you touched has an accurate header comment
- [ ] No em dashes anywhere in the diff
- [ ] Both themes still look right
- [ ] Nothing added that implies Ontario Tech runs or endorses this site
- [ ] No new comments that restate the code
- [ ] No new data access outside `lib/api/client.ts`
- [ ] Nothing secret behind a `VITE_` prefix
- [ ] Any behaviour you stubbed is stated plainly, not implied to be finished
- [ ] This file updated if a convention or the state table changed

## Things to avoid

- Adding a component library or state manager without discussing it first. The dependency list is
  short on purpose so a new contributor can read the whole thing in an afternoon.
- Adding a downvote, a score that can go negative, or a ranking that hides low-vote projects.
- Reformatting files you did not otherwise change.
- Leaving `TODO` without context. Say what is missing and what the next step is.
- Claiming a feature works when it reads from `lib/api/mock/`.

## Workspace preview behavior

The profile preview editor stores per-account, browser-only previews, including LinkedIn and up to
three distinct approved project pins. It does not publish changes or implement moderation.
Recently Viewed records signed-in visits to approved sample project detail pages.
All storage access stays in `src/lib/api/client.ts`.

My Profile comes first in account navigation and the avatar menu. Notifications uses a signed-in
navbar bell; the destination remains a placeholder without unread counts. The /profile preview has
direct links to public profile settings, and /me/profile links back to private pin previews.
Preview LinkedIn URLs use the shared platform validator on save and read, including browser storage.

Account routes use the shared design fonts from `UI/pages/assets/fonts/`, bundled by Vite through
`src/index.css`. Only the home hero has a full-width grid. Elsewhere grids stay inside cards and
panels. Featured projects form a two-column, four-card grid on desktop. Page navigation resets
scrolling; query-only filter changes preserve position. Decorative heading pills are removed. The navbar has an accessible profile icon and an account-name
link. Avoid decorative text symbols next to action labels.

About lives at /about and is linked from the navbar and footer.

Regular text and numbers inherit the default arrow cursor. Clickable controls use a pointer;
text entry fields retain the text cursor. Keep text selection available.

Semester Sprints uses a full-width event page with scoped light/dark tokens in src/styles/sprints.css
and a glossy, interactive bubble hero in SprintHeroBubbles. The lineup, FAQ, and stage content do not imply
registration is live. The lineup uses the shared Supabase/demo seam; demo records are labelled as previews with unconfirmed dates.
The general event format follows the supplied poster (5-6 weeks, teams of 3-5); individual briefs vary.

The Sprints hero and pathway share one continuous lavender grid and glossy bubble palette. SprintJourney connects interactive
SprintBubble stops with a measured SVG curve; expanded content can grow without disconnecting the path.
Bubbles reveal details with click/keyboard, allow up to 20px pointer displacement per axis, and spring
back after release. Vertical touch scrolling remains available. The Sprints page has no arrow icons.

useSpringBubble is the shared pointer interaction for hero and pathway bubbles; keep their tap/drag
threshold, 20px movement bounds, touch-scroll behavior, and keyboard access consistent.

useScrollBubblePop orchestrates the Sprints scroll effect with one passive listener and a single
animation frame. A separate visual wrapper pops bubbles near the upper viewport on downward scroll
and regrows visible bubbles on upward scroll or keyboard focus. Anchors retain their dimensions;
drag transforms stay independent. Reduced-motion preference disables the effect entirely.

Sprints bubbles use unpadded labels and translucent lavender film with crisp text. Path sections are
measured from stable scroll anchors, not animated button bounds. Each link section is keyed to its
destination bubble and draws with scroll progress; popping also fades its caption, details, and link.
Keyboard focus restores the whole stop, and reduced motion keeps all information visible.

The Sprints event uses near-black/deep-blue in dark mode and pearl-white/blue in light mode;
its scoped shell tokens also theme its navigation and footer. Purple remains the bubble accent.
FAQ bubbles pass persistent to SprintBubble, omit data-scroll-bubble, and always retain their
visible captions and answers during scrolling. Only the hero and pathway use scroll-away effects.

Bubble material is translucent but carries a fuller lavender tint. Each interactive bubble has an
aria-hidden aura with a continuous purple halo with occasional soft flicker. Its transform is independent of
drag/pop layers, and the flicker stops for reduced-motion preferences.

The bubble aura has a continuous full ring without a circling highlight. Its occasional soft flicker
is staggered across bubbles, never fully turns the halo off, and is disabled with reduced motion.

## Integrating development with the custom UI

Page modules follow the upstream section folders. The bubble Sprints page lives in
`src/pages/sprints/SprintsPage.tsx`. Keep About on its dedicated /about route.
The persistent account editor at /me/settings/profile uses ProfileEditor and onboarding fields;
/profile retains the private browser preview through PreviewProfileEditor. Both editors are intentional.
The /dashboard and /contributors views read through the same Supabase/demo seam as discovery.
Only preview fields, pin choices, and recent viewing history remain separate browser-local data.
