# Dependency Migration Plan — jack-barry-onl

Worktree: `workspace/worktrees/jack-barry-onl/hermes` (branch `hermes/migration-planning`, based on `main` @ d7ffcd7)
Last updated: 2026-12-22

## 1. Current state

SvelteKit 2.15.1 / Svelte 5.16.4 / Vite 5.4.11 on Node 26 (local), deployed via
`@sveltejs/adapter-vercel` 5.5.2. Several dependabot branches exist on `origin`
(kit 2.20.6, vite/vitest/vite-plugin-svelte multi-bump, security bumps for
cross-spawn/devalue/js-yaml/lodash/mdast-util-to-hast/tar) — none merged.

### Version table (as of 2026-12-22)

| Package | Current | Same-major latest | Latest |
| --- | --- | --- | --- |
| @sveltejs/kit | 2.15.1 | 2.70.4 | 3.7.0 |
| svelte | 5.16.4 | 5.63.0 | 5.63.0 |
| vite | 5.4.11 | 5.4.21 | 8.4.5 |
| vitest | 2.1.8 | 2.1.9 | 5.1.2 |
| @sveltejs/vite-plugin-svelte | 4.0.4 | 4.0.4 | 7.4.0 |
| @sveltejs/adapter-vercel | 5.5.2 | 5.10.3 | 7.0.5 |
| sass | 1.77.6 | 1.109.0 | 2.3.0 |
| typescript | 5.7.2 | 5.9.3 | 7.1.2 |
| svelte-check | 4.1.1 | 4.8.2 | 4.8.2 |
| eslint | 9.17.0 | 9.39.5 | 10.17.0 |
| typescript-eslint (all 3 pkgs) | 8.19.1 | 8.77.0 | 8.77.0 |
| eslint-plugin-svelte | 2.46.1 | 2.46.1 | 3.24.1 |
| prettier | 3.4.2 | 3.10.3 | 3.10.3 |
| prettier-plugin-svelte | 3.3.2 | 3.5.2 | 4.2.0 |
| eslint-config-prettier | 9.1.0 | 9.x (verify) | 10.2.0 |
| @eslint/compat | 1.2.4 | 1.x (verify) | 2.1.1 |
| @eslint/js | 9.17.0 | 9.x (verify) | 10.0.1 |
| @types/node | 22.10.5 | 22.20.8 | 26.6.12 |
| @playwright/test | 1.49.1 | 1.66.1 | 1.66.1 |
| dayjs | 1.11.13 | 1.11.23 | 1.11.23 |
| bootstrap / bootstrap-icons | 5.3.3 / 1.11.3 | 5.3.9 / 1.13.2 | same |
| highlight.js | 11.11.1 | 11.13.0 | 11.13.0 |
| remark-rehype | 11.1.1 | 11.1.2 | 11.1.2 |
| unist-util-visit | 5.0.0 | 5.2.0 | 5.2.0 |
| tslib | 2.8.1 | 2.9.1 | 2.9.1 |
| tsx | 4.19.2 | 4.23.16 | 4.23.16 |
| concurrently | 9.1.2 | 9.2.5 | 10.1.0 |
| cross-env | 7.0.3 | 7.0.3 | 10.1.0 |
| satori | 0.12.1 | — (0.x) | 0.67.1 |
| marked / marked-highlight | 15.0.6 / 2.2.1 | — | 18.4.4 / 2.2.4 |

`marked` and `marked-highlight` are **unused** (only referenced in package.json and one
blog post's prose). Remove them rather than upgrading.

## 2. Baseline findings (discovered 2026-12-22, before any upgrades)

1. **Local build is already broken on Node 26.** `adapter-vercel` 5.5.2 errors:
   "Building locally with unsupported Node.js version: v26.15.0. Please use Node 18, 20 or
   22…". Everything before the adapter step (compile-index, vite build, full prerender of
   all blog posts) succeeds. Only Node 26 is installed locally (fnm). Decision needed:
   install Node 22 via fnm for local builds, or move to adapter-vercel 7 earlier.
2. **Dead dependencies**: `marked`, `marked-highlight` (see above).
3. **Latent bugs pinned by the new characterization tests** (do not "fix" during the
   migration by accident; each has a test documenting current behavior):
   - `readPost()` resolves uids against `content/blog` with **no sanitization** — a
     relative uid can escape the directory (path-traversal read of any `.md` on disk).
   - `GET /api/content/blog/posts` **mutates the cached `index.json` module in place**
     when sorting; in a single node process later unsorted requests return the mutated
     (sorted) order.
   - `getCodeSnippetParamsForNode()` **throws** when a fenced code block has no language
     class (fences without a language would crash post rendering).
   - `HeapApi` sends the Basic auth header with **two spaces** (`'Basic  ' + …`).
   - `expireCookie()` formats the expiry as `ddd, DD MMM YYYY hh:mm:ss UTC` — a
     non-standard cookie date browsers may ignore, so "deleting" heap cookies may not
     actually expire them.
   - `getPosts()` derives subpaths via `dir.indexOf('content/blog')`, producing a leading
     `/` in uids when the dir isn't rooted at `content/blog` (never happens in prod, but
     the contract is fragile).
4. **Test hygiene**: SvelteKit reserves `+`-prefixed filenames in `src/routes`; test files
   were renamed accordingly (`*-server.test.ts`) to avoid breaking `vite build`.
5. `npm run test:unit` had `--passWithNoTests` and **zero** unit tests; e2e covered
   landing/home/blog-index/privacy flows only. The blog post page had a single privacy
   assertion; projects, ugly-json-viewer, API endpoints, code snippets, metadata and
   accordion behavior were untested.

## 3. Safety net (added on this branch)

### Unit tests (vitest, 17 files / 61 tests — all passing)

- `src/lib/api/server/blogPosts.test.ts` — getPosts recursion/uids, readPost pipeline
  (frontmatter, rawText strip, image URL rewrite, `target=_blank`, rehype-raw, code
  fences), metadata validation rejection, getLatestPost.
- `src/lib/components/content/codeSnippets/utils.test.ts`
- `src/lib/utils/{dates,cookies,pause,privacy,constants}.test.ts`
- `src/lib/utils/theme/getUserThemePreference.test.ts`
- `src/lib/api/client/heap.test.ts`, `src/lib/api/server/heap.test.ts`
- Route loads: `src/routes/root-layout-server.test.ts`,
  `src/routes/(app)/layout-breadcrumbs.test.ts`, `.../blog/index-page-server.test.ts`,
  `.../blog/[...uid]/post-page-server.test.ts`, `.../home/home-page-server.test.ts`
- API routes: `src/routes/api/content/blog/posts/posts-server.test.ts`,
  `src/routes/api/heap/heap-routes.test.ts`

Fixtures live in `tests/fixtures/content/blog/` (valid/invalid/nested posts + a
`latest.json`). Unit tests mock `$env/*` and browser globals, so they need no `.env`.

### E2E tests (Playwright, 6 new specs)

- `blogPostContent.test.ts` — title/dates/last-edited, `target=_blank`, image URL
  rewriting, head metadata (title, og:image, article:published_time), breadcrumbs.
- `blogPostCodeSnippets.test.ts` — highlighted snippets + clipboard copy.
- `unknownPost.test.ts` — characterization of unknown uid handling.
- `projects.test.ts` — projects index + ugly-json-viewer interactivity (input, indent,
  reset) + breadcrumbs.
- `aboutMe.test.ts` — accordion expand/collapse + family photo.
- `endpoints.test.ts` — posts API sorting, og-images PNG output (facebook/twitter),
  og-images preview page.

`playwright.config.ts` gained `baseURL: 'http://localhost:4173'` (relative `page.goto`
calls previously had no base to resolve against).

**Status: e2e specs are written but NOT yet executed** — requires a build (blocked on
the Node 26/adapter issue above) and Playwright browser binaries (not installed).

## 4. Migration phases

### Phase 0 — prerequisites (decisions needed from Jack)

- [ ] Node for local builds: `fnm install 22` (recommended, keeps adapter/config
      untouched) **or** adopt adapter-vercel 7 in Phase 1.
- [ ] `npx playwright install chromium` for e2e verification.
- [ ] Confirm `.env` values exist on the deploy machine (`.env.example` added; local
      `.env` with dummies created for test runs; real values live on Vercel).

### Phase 1 — same-major bumps (low risk, one commit per cluster)

Clusters (run `npm run test:unit && npm run check && npm run build:e2e && npx playwright test`
after each):

1. Remove dead deps: `marked`, `marked-highlight`.
2. Svelte cluster: svelte 5.63.0, @sveltejs/kit 2.70.4, @sveltejs/vite-plugin-svelte
   stays 4.0.4 (latest 4.x), svelte-check 4.8.2.
3. Vite/vitest cluster: vite 5.4.21, vitest 2.1.9, sass 1.109.0.
4. TS/lint cluster: typescript 5.9.3, eslint 9.39.5, @eslint/js+compat 9.x,
   typescript-eslint 8.77.0, prettier 3.10.3, prettier-plugin-svelte 3.5.2.
5. Runtime libs: dayjs, bootstrap, bootstrap-icons, highlight.js, remark-rehype,
   unist-util-visit, tslib, @types/*, tsx, concurrently 9.2.5.
6. Playwright 1.66.1 (bump together with a browser install).

Expected friction points (to be confirmed by the breaking-change research):
kit 2.15→2.70 is a long minor train; check `entries`/prerender and `$app/state`
behavior. sass 1.77→1.109 stays on the legacy-JS-API-compatible line but deprecation
warnings may appear; full legacy-API removal only happens at sass 2 (Phase 2).

### Phase 2 — coordinated majors (one train, own branch/PR each)

1. **Vite train**: vite 5→6→7 (→8 optional), @sveltejs/vite-plugin-svelte 4→5/6/7,
   vitest 2→3/4/5, sass 1→2 (legacy JS API removal — verify `src/scss` uses `@use`).
2. **SvelteKit 3** + adapter-vercel 5→7 (runtime defaults; verify CSP config,
   `entries`, `svelte/server` render in the og-images route).
3. **ESLint 10** + eslint-plugin-svelte 3 + eslint-config-prettier 10 + @eslint/compat 2.
4. prettier-plugin-svelte 4 (if not done in Phase 1).
5. @types/node 26 only if/when the Vercel runtime moves off 22.

### Phase 3 — deferred / optional

- satori 0.12→0.67 (0.x = breaking by convention; OG image route only; cover with the
  new endpoints e2e spec).
- @poppanator/sveltekit-svg 5→7 (vite plugin + `?component`/`?raw` imports).
- TypeScript 7 (native compiler): evaluate stability separately; not required for parity.
- cross-env 10, concurrently 10 (dev-only tools).

## 5. Validation protocol (every phase)

1. `npm run test:unit` — 61 characterization tests must stay green; any red test is a
   behavior change that must be consciously accepted or reverted.
2. `npm run check` — svelte-check 0 errors.
3. `npm run build:e2e` — prerender + adapter succeed.
4. `npx playwright test` — all e2e green (requires browsers + Node-compatible build).
5. Spot-check the deployed preview URL before merging.

## 6. Open questions for Jack

- Node 22 via fnm vs adapter-vercel 7 first (Phase 0 decision).
- OK to download Playwright Chromium (~170 MB)?
- Execute Phase 1 on this branch, or keep this branch plan+tests and do upgrades on
  separate branches per cluster?