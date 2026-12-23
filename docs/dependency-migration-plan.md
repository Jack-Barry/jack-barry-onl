# Dependency Migration Plan — jack-barry-onl

Worktree: `workspace/worktrees/jack-barry-onl/hermes` (branch `hermes/migration-planning`, based on `main` @ d7ffcd7)
Last updated: 2026-12-23

## Migration status (2026-12-23)

Phase 0, Phase 1, Train A (A1/A2/A4) and Train B are **complete and validated**; only
Phase 3 (deferred/optional) items and the bootstrap-blocked sass 2 hop remain.
Post-migration stack: SvelteKit 3.7.0, Svelte 5.63.0, Vite 8.4.5, vite-plugin-svelte
7.4.0, vitest 5.1.2, TypeScript 6.0.3, eslint 10.17.0, eslint-plugin-svelte 3.24.1,
prettier 3.10.3 + plugin-svelte 4.2.0, adapter-vercel 7.0.5, sass 1.109.0,
@playwright/test 1.66.1. Validation at every milestone: unit 62/62, svelte-check 0/0,
eslint clean, `build:e2e` OK (Node 22 and 26), Playwright e2e 57/57.

**Deployment prerequisite:** kit 3 requires Node ≥22.17 — set/verify the project's
Node.js version in the Vercel dashboard before deploying this branch.

Commit trail: `0ef290d` tests · `a5b208c`+`11156eb`+… plan docs · phase 1 clusters
`4dfb542`…`f1a6151` · cookie fix `ff2f8d7` · A1 `545ac2e` · A2 `e8793ae` · A4 `e5c3b04`
· Train B `74d11bb`.

## 1. Current state

SvelteKit 2.15.1 / Svelte 5.16.4 / Vite 5.4.11 on Node 26 (local), deployed via
`@sveltejs/adapter-vercel` 5.5.2. Several dependabot branches exist on `origin`
(kit 2.20.6, vite/vitest/vite-plugin-svelte multi-bump, security bumps for
cross-spawn/devalue/js-yaml/lodash/mdast-util-to-hast/tar) — none merged.

### Version table (as of 2026-12-22)

| Package                        | Current        | Same-major latest          | Latest         |
| ------------------------------ | -------------- | -------------------------- | -------------- |
| @sveltejs/kit                  | 2.15.1         | 2.70.4                     | 3.7.0          |
| svelte                         | 5.16.4         | 5.63.0                     | 5.63.0         |
| vite                           | 5.4.11         | 5.4.21                     | 8.4.5          |
| vitest                         | 2.1.8          | 2.1.9                      | 5.1.2          |
| @sveltejs/vite-plugin-svelte   | 4.0.4          | 4.0.4                      | 7.4.0          |
| @sveltejs/adapter-vercel       | 5.5.2          | 5.10.3                     | 7.0.5          |
| sass                           | 1.77.6         | 1.109.0                    | 2.3.0          |
| typescript                     | 5.7.2          | 5.9.3                      | 7.1.2          |
| svelte-check                   | 4.1.1          | 4.8.2                      | 4.8.2          |
| eslint                         | 9.17.0         | 9.39.5                     | 10.17.0        |
| typescript-eslint (all 3 pkgs) | 8.19.1         | 8.77.0                     | 8.77.0         |
| eslint-plugin-svelte           | 2.46.1         | 2.46.1                     | 3.24.1         |
| prettier                       | 3.4.2          | 3.10.3                     | 3.10.3         |
| prettier-plugin-svelte         | 3.3.2          | 3.5.2                      | 4.2.0          |
| eslint-config-prettier         | 9.1.0          | 9.1.0 (10.2.0 is additive) | 10.2.0         |
| @eslint/compat                 | 1.2.4          | 1.x                        | 2.1.1          |
| @eslint/js                     | 9.17.0         | 9.39.5                     | 10.0.1         |
| @types/node                    | 22.10.5        | 22.20.8                    | 26.6.12        |
| @playwright/test               | 1.49.1         | 1.66.1                     | 1.66.1         |
| dayjs                          | 1.11.13        | 1.11.23                    | 1.11.23        |
| bootstrap / bootstrap-icons    | 5.3.3 / 1.11.3 | 5.3.9 / 1.13.2             | same           |
| highlight.js                   | 11.11.1        | 11.13.0                    | 11.13.0        |
| remark-rehype                  | 11.1.1         | 11.1.2                     | 11.1.2         |
| unist-util-visit               | 5.0.0          | 5.2.0                      | 5.2.0          |
| tslib                          | 2.8.1          | 2.9.1                      | 2.9.1          |
| tsx                            | 4.19.2         | 4.23.16                    | 4.23.16        |
| concurrently                   | 9.1.2          | 9.2.5                      | 10.1.0         |
| cross-env                      | 7.0.3          | 7.0.3                      | 10.1.0         |
| satori                         | 0.12.1         | — (0.x)                    | 0.67.1         |
| marked / marked-highlight      | 15.0.6 / 2.2.1 | —                          | 18.4.4 / 2.2.4 |

`marked` and `marked-highlight` are **unused** (only referenced in package.json
and one blog post's prose). Remove them rather than upgrading.

## 2. Baseline findings (discovered 2026-12-22, before any upgrades)

1. **Local build is already broken on Node 26.** `adapter-vercel` 5.5.2 errors:
   "Building locally with unsupported Node.js version: v26.15.0. Please use Node
   18, 20 or 22…". Everything before the adapter step (compile-index, vite
   build, full prerender of all blog posts) succeeds. Only Node 26 is installed
   locally (fnm). Adapter 6/7 added Node 24/26 support (kit#14981); adapter 7
   docs list `nodejs26.x` runtimes. Decision needed: install Node 22 via fnm for
   local builds, or move to adapter-vercel 7 earlier.
2. **Dead dependencies**: `marked`, `marked-highlight` (see above).
3. **Latent bugs pinned by the new characterization tests** (do not "fix" during
   the migration by accident; each has a test documenting current behavior):
   - `readPost()` resolves uids against `content/blog` with **no sanitization**
     — a relative uid can escape the directory (path-traversal read of any `.md`
     on disk).
   - `GET /api/content/blog/posts` **mutates the cached `index.json` module in
     place** when sorting; in a single node process later unsorted requests
     return the mutated (sorted) order.
   - `getCodeSnippetParamsForNode()` **throws** when a fenced code block has no
     language class (fences without a language would crash post rendering).
   - `HeapApi` sends the Basic auth header with **two spaces**
     (`'Basic  ' + …`).
   - `expireCookie()` formats the expiry as `ddd, DD MMM YYYY hh:mm:ss UTC` — a
     non-standard cookie date browsers may ignore, so "deleting" heap cookies
     may not actually expire them.
   - `getPosts()` derives subpaths via `dir.indexOf('content/blog')`, producing
     a leading `/` in uids when the dir isn't rooted at `content/blog` (never
     happens in prod, but the contract is fragile).
4. **Test hygiene**: SvelteKit reserves `+`-prefixed filenames in `src/routes`;
   test files were renamed accordingly (`*-server.test.ts`) to avoid breaking
   `vite build`. Note for kit 3: server-only modules are now designated by a
   `server` _segment_ (`server.ts` becomes server-only); hyphenated names like
   `posts-server.test.ts` are unaffected.
5. `npm run test:unit` had `--passWithNoTests` and **zero** unit tests; e2e
   covered landing/home/blog-index/privacy flows only. The blog post page had a
   single privacy assertion; projects, ugly-json-viewer, API endpoints, code
   snippets, metadata and accordion behavior were untested.

## 3. Safety net (added on this branch)

### Unit tests (vitest, 17 files / 61 tests — all passing)

- `src/lib/api/server/blogPosts.test.ts` — getPosts recursion/uids, readPost
  pipeline (frontmatter, rawText strip, image URL rewrite, `target=_blank`,
  rehype-raw, code fences), metadata validation rejection, getLatestPost.
- `src/lib/components/content/codeSnippets/utils.test.ts`
- `src/lib/utils/{dates,cookies,pause,privacy,constants}.test.ts`
- `src/lib/utils/theme/getUserThemePreference.test.ts`
- `src/lib/api/client/heap.test.ts`, `src/lib/api/server/heap.test.ts`
- Route loads: `src/routes/root-layout-server.test.ts`,
  `src/routes/(app)/layout-breadcrumbs.test.ts`,
  `.../blog/index-page-server.test.ts`,
  `.../blog/[...uid]/post-page-server.test.ts`,
  `.../home/home-page-server.test.ts`
- API routes: `src/routes/api/content/blog/posts/posts-server.test.ts`,
  `src/routes/api/heap/heap-routes.test.ts`

Fixtures live in `tests/fixtures/content/blog/` (valid/invalid/nested posts + a
`latest.json`). Unit tests mock `$env/*` and browser globals, so they need no
`.env`.

### E2E tests (Playwright, 6 new specs)

- `blogPostContent.test.ts` — title/dates/last-edited, `target=_blank`, image
  URL rewriting, head metadata (title, og:image, article:published_time),
  breadcrumbs.
- `blogPostCodeSnippets.test.ts` — highlighted snippets + clipboard copy.
- `unknownPost.test.ts` — characterization of unknown uid handling.
- `projects.test.ts` — projects index + ugly-json-viewer interactivity (input,
  indent, reset) + breadcrumbs.
- `aboutMe.test.ts` — accordion expand/collapse + family photo.
- `endpoints.test.ts` — posts API sorting, og-images PNG output
  (facebook/twitter), og-images preview page.

`playwright.config.ts` gained `baseURL: 'http://localhost:4173'` (relative
`page.goto` calls previously had no base to resolve against).

**Status: e2e specs are written but NOT yet executed** — requires a build
(blocked on the Node 26/adapter issue above) and Playwright browser binaries
(not installed).

## 4. Migration phases

### Phase 0 — prerequisites (decisions needed from Jack)

- [x] Node for local builds: `fnm install 22` done 2026-12-23 (v22.24.0); builds
      run via `eval "$(fnm env)" && fnm use 22`. Default local node remains 26.
- [x] `npx playwright install chromium` done for @playwright/test 1.49.1 and
      again for 1.66.1 (re-run after each major bump; browsers must match the
      package).
- [x] `.env.example` committed documenting IS_TEST / HEAP_APP_ID / HEAP_API_KEY
      / PUBLIC_HEAP_ID; local `.env` holds dummies (gitignored); real values
      live on Vercel. Still verify the Vercel dashboard Node version before
      deploying kit 3 (needs ≥22.17).

### Phase 1 — same-major bumps (low risk; one commit per cluster)

Run
`npm run test:unit && npm run check && npm run build:e2e && npx playwright test`
after each cluster:

1. **Remove dead deps**: `marked`, `marked-highlight`.
2. **Svelte/kit cluster**: svelte 5.63.0, @sveltejs/kit **2.70.4**, svelte-check
   4.8.2. (vite stays 5.4.21, vite-plugin-svelte stays 4.0.4.)
   Registry-verified: kit 2.70.4 peers `vite ^5||^6||^7beta||^8` and
   `vps ^3..^7`, so no vite/vps movement is needed. Bonus: kit ≥2.62 accepts
   Vite-plugin-style config and prints deprecation warnings for APIs kit 3
   removes — read those warnings, they preview the Phase 2 kit-3 work.
3. **Vite/vitest/sass cluster**: vite 5.4.21, vitest 2.1.9, sass 1.109.0.
   Optionally smoke-test the modern Sass API early via
   `css.preprocessorOptions.scss.api: 'modern-compiler'` (opt-in since vite
   5.4).
4. **TS/lint cluster**: typescript 5.9.3, eslint 9.39.5, @eslint/js 9.39.5,
   typescript-eslint + @typescript-eslint/{parser,eslint-plugin} 8.77.0,
   eslint-config-prettier 10.2.0 (additive only), prettier 3.10.3,
   prettier-plugin-svelte 3.5.2. Expect `prettier --write .` reformat (lint
   enforces `prettier --check .` and prettier minors changed output).
5. **Runtime libs**: dayjs 1.11.23, bootstrap 5.3.9, bootstrap-icons 1.13.2,
   highlight.js 11.13.0 (language/style import paths are stable within 11.x; the
   code-snippets e2e spec verifies), remark-rehype 11.1.2, unist-util-visit
   5.2.0, tslib 2.9.1, @types/bootstrap 5.2.11, @types/hast 3.0.5, tsx 4.23.16,
   concurrently 9.2.5, @types/node 22.20.8 (stay on 22 — see Phase 3),
   @playwright/test 1.66.1 (+ browser reinstall). cross-env stays 7.0.3 (latest
   7.x).

**Status: Phase 1 completed 2026-12-23** (commits `4dfb542`..`f1a6151`; unit
62/62, svelte-check 0/0, eslint clean, build:e2e OK on Node 22, e2e 57/57 on
Node 26). Behavior fixes the safety net forced during Phase 1 (each intentional,
documented):

- `expireCookie()` malformed date → RFC 7231 + hostname-scoped deletion
  (`ff2f8d7`); the old format was silently ignored by modern Chromium, so
  opt-out never cleared heap cookies. This was a real user-facing bug, not just
  a pinned quirk.
- Svelte 5.63 deprecations fixed in five components (`class:` directives,
  init-time prop captures → derived) so `svelte/valid-compile` passes
  (`b3f3165`).
- og-images `Response(Buffer)` → `Response(Uint8Array)` for newer @types/node
  (`b3f3165`).
- Playwright page objects: TS parameter properties → explicit fields (strip-only
  TS mode rejects them); e2e consent before interacting on projects pages;
  accordion clicks retried until Bootstrap Collapse loads; privacy e2e polls for
  the async cookie deletion instead of racing the handler.

### Phase 2 — coordinated majors (paired trains; own commit per step)

**Train A — the vite/vitest/vps/kit ladder.** Peers are coupled
(registry-verified):

| Step | vite                                       | vite-plugin-svelte | vitest | kit              | svg plugin |
| ---- | ------------------------------------------ | ------------------ | ------ | ---------------- | ---------- |
| A1   | 6.x                                        | 5.x                | 3.x    | 2.70.4 (already) | 6.0.1      |
| A2   | 7.x                                        | 6.x                | 4.x    | 2.70.4           | 6/7        |
| A3   | sass 2.3.0 (after A1's modern-API default) | —                  | —      | —                | —          |
| A4   | 8.0.12+                                    | 7.4.0              | 5.1.2  | **3.7.0**        | 7.0.1      |

Notes per hop:

**Status 2026-12-23: A1, A2, A4 completed** (commits `545ac2e`, `e8793ae`,
`e5c3b04`); A3 blocked by bootstrap (see A3 note / Phase 3). Kit 3 migration ran
via `npx sv migrate sveltekit-3 --tasks all` plus manual fixes: `src/env.ts`
explicit env declarations (codemod omitted `PUBLIC_HEAP_ID`), `$app/environment`
stragglers in four components, `json()` → `Response.json()`, and test mocks
retargeted to `$app/env*`. adapter-vercel 7 also unblocked local builds on Node
26 (both 22 and 26 build clean).

- **A1 (vite 6)**: sass modern API becomes default; `resolve.conditions` changes
  (vitest 3 interacts); the `reloadPlugin` full-reload pattern in vite.config.ts
  is the recommended replacement, keep it. vps 5 requires vite 6 + drops vite 5.
- **A2 (vite 7)**: Node `^20.19 || >=22.12` (satisfied); sass legacy API support
  removed from vite (fine once sass ≥1.79); `build.target` becomes
  baseline-widely-available (audit browser support); vps 6 splits
  preprocess/compile into separate plugins — the app's custom `stripAnnouncer`
  preprocessor and the svg plugin should be re-checked here; vps 6 also requires
  `verbatimModuleSyntax` in tsconfig (already set).
- **A3 (sass 2.3.0)**: legacy JS API removed in sass 2.0, but compilation goes
  through vite (which is on the modern API by now). The app's SCSS is **100%
  `@import`** (~40 bootstrap imports in `src/scss/index.scss`): deprecated since
  sass 1.80 but not removed until sass 3.0, so 2.3.0 compiles it with warning
  noise. Interim:
  `css.preprocessorOptions.scss.silenceDeprecations: ['import']`; proper fix is
  a real `@use`/`@forward` refactor of the bootstrap-override pattern
  (variables-after-@use semantics change) — defer unless warnings become
  intolerable. Audit hand-written SCSS for `/` division and global color
  functions before hopping. **Status 2026-12-23: BLOCKED by bootstrap.** sass
  2.3.0 builds fail inside bootstrap 5.3.9's own SCSS
  (`Undefined operation "red(#0d6efd) > 0"` in `divide()`/`luminance()` — sass 2
  changed the global color-function semantics). Not fixable app-side; keep sass
  1.109.x until bootstrap ships sass-2-compatible SCSS (moved to Phase 3). Also
  note vite 7/8 declare an _optional_ peer `sass ^1.70.0`, so sass 2 always
  needs `--legacy-peer-deps` even once bootstrap is fixed.
- **A4 (kit 3 + vite 8)**: the big one. Kit 3 requires Node ≥22.17, TS ^6||^7.1,
  svelte ≥5.57.1, vite ≥8.0.12, vps 7. Use `npx sv migrate sveltekit-3` codemod
  where possible. App-specific work:
  - `svelte.config.js` is **removed**: `adapter`, `compilerOptions`, `csp`,
    `preprocess`, `extensions` move into `sveltekit({...})` plugin options in
    vite.config.ts.
  - `#lib` → `#lib` via package.json `imports` with explicit extensions
    (app-wide rename; codemod may assist).
  - `$app/environment` → `$app/env`; `$env/static/private|public` →
    `$app/env/private|public` (app uses all three).
  - `json()`/`text()` helpers deprecated → `Response.json()` / `new Response()`
    (the /api/* routes).
  - tsconfig extends `$app/tsconfig` with explicit include/exclude.
  - `$app/stores` removed — app already uses `$app/state` ✓. `page.url` is now
    readonly (app only reads it ✓).
  - Error handling rework: all errors go through `handleError`, render errors
    route to error boundaries, `App.Error` gains `status`. Re-run
    `unknownPost.test.ts` — the unknown-uid behavior may change from a 500 to an
    error-boundary render.
  - adapter-vercel 7: `edge` runtime removed (unused ✓); supports nodejs24/26
    runtimes and builds on newer Node (resolves the Node 26 local-build
    blocker).
  - TS 6.0 (not 7) for this hop: typescript-eslint 8.77 peers `typescript <6.1`;
    TS 7 would force a typescript-eslint 9 upgrade (Phase 3).
  - vitest 5: `clearMocks` now defaults to **true** (call history cleared before
    each test — audit cumulative-count assertions; current suite recreates mocks
    in beforeEach/beforeAll so it should survive), unawaited
    `.resolves/.rejects` assertions now fail, `testNamePattern` matches
    `>`-joined names. vitest 4 (A2) rewrote pools/coverage and removed
    `workspace` → `projects` (config uses neither).
  - vite 8 is Rolldown-based: the `rawFonts` plugin's `transform` may need
    `moduleType: 'js'` added to its return; CSS minification moves to Lightning
    CSS (diff-check bundle sizes); consider the official `rolldown-vite@7.2.2`
    intermediate alias to isolate Rolldown fallout.
  - Vercel: set/verify the project's Node runtime (≥22.17) in the dashboard
    before deploying A4.

**Train B — lint/format** (independent of Train A except ordering vs svelte
versions): **completed 2026-12-23 (`74d11bb`)** — eslint 10.17.0 + @eslint/js 10.0.1,
eslint-plugin-svelte 3.24.1, prettier-plugin-svelte 4.2.0, `includeIgnoreFile` moved to
`@eslint/config-helpers` (@eslint/compat dropped). New rule hits resolved: autofixed
useless mustaches, added `each` keys (RemarkAST, Navbar), HeadMetadata builds its og-image
query without mutable `URLSearchParams`; `svelte/no-navigation-without-resolve` disabled
with justification (no kit `base` path, single-origin deploy).

1. On eslint 9.39.5: eslint-plugin-svelte 2.46.1 → **3.24.1** (flat-config
   aliases `svelte.configs['flat/recommended'|'flat/prettier']` still exist; the
   expanded `recommended` rule set will surface new errors — fix or narrowly
   disable); @eslint/compat → 2.1.1 with the import swap `includeIgnoreFile`
   from `@eslint/compat` → `@eslint/config-helpers` (or `eslint/config`);
   optionally rename svelte configs to the new preferred names.
2. eslint 9.39.5 → **10.17.0** + @eslint/js → 10.0.1 **after** vps 3 is in
   (eslint 10 changed `Program` range semantics; v10 raises Node to
   `^20.19 || ^22.13 || >=24` — add an `engines` field to package.json). New
   `eslint:recommended` rules (`no-unassigned-vars`, `no-useless-assignment`,
   `preserve-caught-error`) will flag code; codemod
   `npx codemod @eslint/v9-to-v10` available.
3. prettier 3.10.3 + prettier-plugin-svelte **4.2.0**: requires svelte 5 (✓),
   removed options (`svelteBracketNewLine`, `svelteStrictMode`) are not in
   `.prettierrc` (✓); 4.x changes formatting output → final `prettier --write .`
   and review the diff (lint enforces the check).
4. typescript-eslint stays 8.77.0 throughout (peers eslint 8.57||9||10, TS
   <6.1).

### Phase 3 — deferred / optional

- **TypeScript 7**: stable since 2026-07-08 (native Go port, "faithful"
  reimplementation; TS 6.0 is the final JS-codebase release). Evaluate
  separately after kit 3 — it requires typescript-eslint 9+ and
  svelte-check/eslint-plugin-svelte compatibility verification.
- **satori 0.12.1 → 0.67.1**: 0.x semver, treat as breaking. The API surface
  used (`await satori(html, { fonts: [{name, data, style}], width, height })`)
  has been stable across recent releases (no breaking notes in 0.63–0.67), but
  verify with the `endpoints.test.ts` og-images spec immediately after the bump.
  Isolated to the OG-image route.
- **@types/node 26**: DefinitelyTyped majors track the _target runtime_ major,
  not local dev. Keep 22.x while Vercel runs Node 22; bump together with a
  runtime change.
- **cross-env 10 / concurrently 10**: dev-only tools; cross-env 10 is an
  ESM-only rewrite (Node ≥20, "not relevant in most cases" per release notes) —
  safe whenever.
- **sass `@use` refactor** (warning cleanup, see A3).
- **@poppanator/sveltekit-svg 5 → 6/7**: peers allow landing at A1 (6.0.1 for
  vite 6) or A4 (7.0.1); `?component`/`?raw` svg imports and the `dist/svg` type
  import in app.d.ts should be re-verified at the hop.

## 5. Validation protocol (every phase)

1. `npm run test:unit` — 61 characterization tests must stay green; any red test
   is a behavior change that must be consciously accepted or reverted.
2. `npm run check` — svelte-check 0 errors.
3. `npm run build:e2e` — prerender + adapter succeed.
4. `npx playwright test` — all e2e green (requires browsers + Node-compatible
   build).
5. `npm run lint` — prettier/eslint clean (reformat committed separately if
   needed).
6. Spot-check the deployed preview URL before merging.

## 6. Open questions for Jack — RESOLVED 2026-12-23

- Node 22 via fnm vs adapter-vercel 7 first → both done: fnm 22 installed for builds;
  adapter-vercel 7 landed in A4 and builds on Node 26 too.
- Playwright Chromium download → approved and installed (1.49.1 and 1.66.1 builds).
- Execute upgrades on this branch → yes, milestone commits (done through Train B).
- Remaining decision: Vercel dashboard Node version must be ≥22.17 before deploying.

## 7. Research notes & sources (condensed)

- **Kit 2→3** (official guide, svelte.dev/docs/kit/migrating-to-sveltekit-3):
  config relocation, `#lib`, `$app/env`, `$env` deprecation, json()/text()
  deprecation, handleError/error changes, cookies v2, tsconfig `$app/tsconfig`,
  adapter-vercel edge removal, min versions (Node 22.17 / TS 6 / svelte 5.57.1 /
  vite 8.0.12 / vps 7). Upgrade to latest 2.x first for targeted deprecation
  warnings.
- **adapter-vercel** (kit repo docs + kit#14981): runtime option accepts
  nodejs20/22/24/26.x and bun; default = build-time/dashboard Node; Node 24
  support added ~Nov 2025; `/api/*` caveat only applies to a root `api/` dir
  (not present); ISR available if ever needed; skew-protection note re
  `updated.current` (unused).
- **vite 5→6→7→8** (v6/v7/v8 migration guides): 6 = sass modern API default +
  resolve.conditions; 7 = Node floor + legacy sass removal + build.target; 8 =
  Rolldown (moduleType:'js' for custom transforms, Lightning CSS minify,
  rolldown-vite intermediate).
- **vitest 2→3→4→5** (migration guides): 3 = spy mockReset semantics + stricter
  error equality; 4 = vite ≥6/Node ≥20 + pool/coverage rewrites; 5 = vite
  ≥6.4/Node ≥22.12 + `clearMocks: true` default + failing unawaited assertions.
  `vi.mock` factories and `vi.stubGlobal` (used heavily by this suite) are
  stable across all hops.
- **sass** (sass-lang.com breaking changes): legacy JS API removed in 2.0;
  `@import` deprecated 1.80, removal not before 3.0; app SCSS is all `@import`
  incl. ~40 bootstrap module imports; `silenceDeprecations` as interim.
- **eslint 9→10** (eslint.org migrate-to-10 guide): Node floor, new recommended
  rules, per-file config lookup, `eslint-env` comments now errors, Program range
  change, codemods. **@eslint/compat**: `includeIgnoreFile` deprecated →
  `@eslint/config-helpers`.
- **eslint-plugin-svelte 2→3**
  (sveltejs.github.io/eslint-plugin-svelte/migration): flat-only, aliases kept,
  expanded recommended set, parser wiring unchanged.
- **prettier / prettier-plugin-svelte**: minor-line formatting drift (expect
  reformats); plugin 4 requires svelte 5 and drops two unused options.
- **TypeScript 7.0** (devblogs.microsoft.com, 2026-07-08): stable native Go
  compiler; TS 6.0 = final JS release; kit 3 peers ^6||^7.1; typescript-eslint
  8.77 peers <6.1.
- **@types/node** (DefinitelyTyped): major tracks the targeted Node runtime
  major.
- **cross-env 10** (releases): ESM-only rewrite, Node ≥20, low impact.
- **Playwright 1.49→1.66**: config surface used
  (webServer/testDir/testMatch/retries/ baseURL/page.request/grantPermissions)
  is stable; 1.66 (2026-12-10) lists 4 breaking changes around retry rules/web
  servers — review release notes at bump; keep browser binaries in lockstep with
  the package version.
