# FEDOROV Defect Ledger

| Date | Title | Category | Persona | Status |
|------|-------|----------|---------|--------|
| 2026-12-16 | Genre flavor lock for all 13 Visual Codex genres | other | frontend | Active |
| 2026-10-06 | Official logo brand pack + favicons + OG meta | ui-theming | frontend | Active |
| 2026-10-04 | Port 3 extra themes + presets (13 visual genres) | ui-theming | frontend | Active |
| 2026-10-04 | FEDOROV chat personas + apply proposal | provider-integration | frontend | Active |
| 2026-10-04 | Draft auto-save + blank-slate default | persistence | frontend | Active |
| 2026-10-03 | FEDOROV Instant Summon procedural creator | ui-state | frontend | Active |
| 2026-10-01 | Runtime image Prisma installer crash | build-config | devops | Active |
| 2026-10-01 | Production SPA fallback and ungated Codex snapshots | security | security | Active |
| 2026-10-01 | PR #24 missing startup docstring | other | review | Active |
| 2026-10-01 | Cloud Run launch: hardcoded port and dead SPA fallback | build-config | devops | Active |
| 2026-09-25 | MotifPalette missing bg/bg2 after elevation | typing | frontend | Active |
| 2026-09-25 | Unauthenticated Gemini proxy routes | security | security | Active |
| 2026-09-24 | Review and locked Codex shared one mutable screen | ui-theming | frontend | Active |
| 2026-09-24 | Saved plate style overrode the parchment genre default | ui-theming | frontend | Active |
| 2026-09-24 | Codex plate zones and PNG export diverged from the integration contract | ui-theming | frontend | Active |
| 2026-09-24 | Codex finalizer page was a dashboard, not a plate | ui-theming | frontend | Active |
| 2026-09-22 | Character Codex + dice tray missing on main | ui-state | frontend | Active |
| 2026-09-22 | Genre page backgrounds lack style motif props | ui-theming | frontend | Active |
| 2026-09-22 | FEDOROV_AI Arch-Chronologer lore persona | build-config | other | Active |
| 2026-09-22 | Genre clash accents (complementary opposite colors) | ui-theming | frontend | Active |
| 2026-09-20 | Prompt Book Cursor rules alongside FEDOROV | build-config | devops | Active |
| 2026-09-14 | Genres shared one dossier grid (palette-only) | ui-theming | frontend | Active |
| 2026-09-14 | Dead Clerk middleware + orphan approval UI | build-config | frontend | Active |
| 2026-09-14 | Live portrait silent fallback (quota limit 0) | provider-integration | integration | Active |
| 2026-09-14 | HP/resource +/- stale-closure under rapid clicks | ui-state | frontend | Active |
| 2026-09-13 | Dossier page atmospheric backgrounds | ui-theming | frontend | Active |
| 2026-09-14 | Lore/Stats blend presence too quiet | ui-theming | frontend | Active |

## [2026-10-06] Official logo brand pack + favicons + OG meta
- Category: ui-theming
- Persona: frontend
- File(s): public/brand/*, public/favicon*, public/apple-touch-icon.png, public/android-chrome-*.png, public/site.webmanifest, index.html, src/App.tsx, src/__tests__/productionServer.test.ts, metadata.json
- Requester / Rationale: Owner supplied exact 1024×1024 PNG as official WorldVision Summons logo; wire into static assets, UI header/footer, favicon set (portal crop), OG/Twitter meta without touching Gemini gate or secrets.
- Root Cause: App used a generic "WV" circle wordmark and had no favicon/OG image assets; Vite `public/` was empty.
- Patch: Committed original art + WebP/PNG derivatives under `public/brand/`. Portal center-crop favicons (16/32/ICO/180/192/512). Wired `index.html` icons + OG/Twitter. Header/footer show the logo. Extended production static-serve test so SPA `*` cannot swallow brand paths.
- Red Test: Pre-change header had no `/brand/` img; `index.html` lacked favicon/og:image links; production test did not assert `/brand/*` or `/favicon.ico`.
- Green Test: 2026-10-06 — lint/test/build green for brand pack; production static curl OK. Follow-ups: hero banner; then edge-to-edge blurred backdrop + compact mobile header (lint/test/build green 2026-10-06).
- Regression Guard: `productionServer.test.ts` asserts `/brand/worldvision-summons-logo.png`, `/favicon.ico`, and `/site.webmanifest` return non-HTML bodies before SPA fallback.
- Residual Risk: `og:image` is root-relative until a canonical absolute Cloud Run URL is chosen. OG crawlers that reject relative image URLs need a follow-up.
- Recurrence Count: 1
- Status: Active
- Risk: Low — static branding only; no secrets; gate untouched.

## [2026-10-04] Port 3 extra themes + presets (13 visual genres)
- Category: ui-theming
- Persona: frontend
- File(s): src/lib/themeMap.ts, src/lib/portraitFallback.ts, src/lib/prompts/archChronologer.ts, src/lib/prompts/generators.ts, src/lib/statBaselines.ts, src/App.tsx, src/lib/federovPersonas.ts, src/lib/sheetPageBackgrounds.ts, src/lib/sheetGenreMotifs.ts, src/sheet-themes.css, src/lib/codexStyles.ts, src/__tests__/archChronologer.test.ts, src/__tests__/summons.test.ts, src/__tests__/federovPersonas.test.ts, server.ts
- Requester / Rationale: Port `wv-port4-themes-presets.patch` (BioMechanical, 1980s 3D Render, Solarpunk Utopia) without applying the stale `server.ts` style-list hunk. Follow-up the same day: put the page-wash textures back and repair the chat handler `dff5e19` truncated.
- Root Cause: Canonical sheet styles were a closed set of 10. The AI Studio patch added 3 styles/presets, but `server.ts` no longer owns the proposal style list. A later edit removed `personaId` and left `handleChatTurn` with an unclosed `buildCTracesGoalPrompt` call, so `tsc` died at `server.ts` before the new themes could be typechecked. The working `App.tsx` also lacked `.texture-biomech`, `.texture-render80s`, and `.texture-solarpunk`.
- Patch: Three THEMES objects, three presets (Xylon-Prime, Vector-9, Solaria), proposal style allowlist in `federovPersonas.ts`, and the three texture washes in `App.tsx`. Did not paste the patch's `server.ts` style-list hunk. Restored `personaId` / `findPersonaById` and the `generateContent` call from commit `7ec4757`. Test expectation for `cyber-fixer` is `Kaelen Federov`, matching the catalog. Gelbinor stays a Quick Preset, not the blank default.
- Red Test: This turn, `node node_modules/vitest/vitest.mjs run src/__tests__/summons.test.ts -t "complementary clash"` failed: expected `clash:"#22d3ee"` in `App.tsx` (v5.0.3, 1 failed). Then `npx tsc --noEmit` exit 2: `server.ts(583,11) TS1005 ':' expected` (and 584, 612).
- Green Test: This turn, `node node_modules/vitest/vitest.mjs run` on summons + federovPersonas + characterDraft + fedorovInstantGenerator + archChronologer → 5 files, 31 passed (v5.0.3). `npx tsc --noEmit` exit 0. Browser http://127.0.0.1:3000: click 80R → `data-sheet=eighties3DRender`, `--sheet-layout: phosphor-wireframe`, header `rgba(7, 6, 23, 0.95)`; click Xylon-Prime → name `Xylon-Prime`, genre BioMechanical, `data-sheet=bioMechanical`, `--sheet-layout: chitin-carapace`. Form restored to Solaria Vane afterward.
- Regression Guard: summons clash test requires the three clash hexes and preset names in `App.tsx`. Persona instruction test requires `BioMechanical, 1980s 3D Render, Solarpunk Utopia`. `findPersonaById("cyber-fixer")` must stay `Kaelen Federov`.
- Residual Risk: Codex plates reuse cyberpunk / retro-8bit / high-fantasy skins (no new plate files). `Nature & Fey` is a one-preset filter tab. Not on Cloud Run until commit+rebuild. Instant Summon race/class pool still draws from the older style set unless a preset is applied. The listening process on :3000 was not restarted, so the restored chat handler is typechecked only until that process reloads.
- Recurrence Count: 1
- Status: Active
- Risk: Low — client theme tokens and static prompt lists only; no secrets, no provider calls.

## [2026-10-04] FEDOROV chat personas + apply proposal
- Category: provider-integration
- Persona: frontend
- File(s): src/lib/federovPersonas.ts, src/lib/characterProposal.ts, src/components/GeminiChatModal.tsx, src/App.tsx, server.ts, src/__tests__/federovPersonas.test.ts
- Requester / Rationale: Port `wv-port3-personas-proposals.patch` without dropping chat error handling or letting the client set system prompts.
- Root Cause: Chat always roleplayed the summoned character via C-TRACES-GOAL. AI Studio had 15 Federov brainstorm personas and a `[CHARACTER_PROPOSAL]` apply-to-form path this repo lacked.
- Patch: Allowlisted `personaId` lookup on `/api/summons/chat`. Known ids use `buildPersonaChatInstruction` (clipped context). Unknown ids keep character voice. Modal picker + proposal card. `handleApplyProposal` fills the summon form. Parser extracted for tests. Kept `!res.ok` + clipboard fallback. Escape + backdrop close.
- Red Test: Chat had no `personaId` and no proposal apply. Unknown ids would have been ignored or, in a naive port, treated as a prompt injection surface.
- Green Test: `npx vitest run src/__tests__/federovPersonas.test.ts src/__tests__/characterDraft.test.ts` → 8/8 (v5.0.3). `npx tsc --noEmit` exit 0.
- Regression Guard: 15 unique ids; unknown id → undefined / UI fallback archivist; proposal parse + strip; lore clip at 800.
- Residual Risk: Live Gemini still required for a real proposal. No AI falls back to a speech-sample notice without a proposal block. Not on Cloud Run until commit+rebuild. Filename keeps AI Studio spelling `federovPersonas`.
- Recurrence Count: 1
- Status: Active
- Risk: Low — persona catalog is static; client sends only an allowlisted id.

## [2026-10-04] Draft auto-save + blank-slate default
- Category: persistence
- Persona: frontend
- File(s): src/lib/characterDraft.ts, src/App.tsx, src/__tests__/characterDraft.test.ts
- Requester / Rationale: Port AI Studio patch `wv-port2-autosave-blankslate` onto current App without applying stale hunks.
- Root Cause: App initialized the sheet as Gelbinor and the run key used `name || "Gelbinor"` / `class || "Necromancer"`, so a blank form reloaded the last Gelbinor run from localStorage.
- Patch: Extracted typed draft module (`DRAFT_STORAGE_KEY`, parse/load/persist/clear). Blank `UiSheetData` is the default; a valid draft restores form + sheet + theme + run/step/image. Autosave debounces 500ms and skips the first post-hydrate tick. Start Blank confirms, clears draft, resets run/step/image. `worldvision_run_*` load/save is gated: skipped when name or class is empty, and load is skipped while a draft key exists.
- Red Test: Empty form still constructed `worldvision_run_${btoa("Gelbinor-Necromancer-...")}` and overwrote the blank sheet.
- Green Test: `node node_modules/vitest/vitest.mjs run src/__tests__/characterDraft.test.ts` → 3/3 pass (v5.0.3). `npx tsc --noEmit` exit 0.
- Regression Guard: Vitest covers blank shape, garbage/empty reject, persist/load/clear round-trip.
- Residual Risk: Typing Gelbinor + Necromancer with no draft key can still restore an old run. A huge data-URL portrait can QuotaExceeded on persist. Instant Summon / this draft path are not on Cloud Run until commit+rebuild.
- Recurrence Count: 1
- Status: Active
- Risk: Low — client-only localStorage, no secrets, no provider call.

## [2026-10-03] FEDOROV Instant Summon procedural creator
- Category: ui-state
- Persona: frontend
- File(s): src/lib/fedorovInstantGenerator.ts, src/App.tsx, src/__tests__/fedorovInstantGenerator.test.ts
- Requester / Rationale: Port one-click Instant Summon from AI Studio without a Gemini call.
- Root Cause: The live Summon path always hits the Express Gemini proxy. AI Studio had a local procedural creator that this repo lacked.
- Patch: Crypto-backed race/class generator with last-5 collision history; three Instant Summon buttons populate form + full `UiSheetData` and a procedural plate. RNG uses unbiased rejection sampling; session history hydrates before append.
- Red Test: `generateFedorovInstantCharacter` was missing; Instant Summon buttons did not exist in `App.tsx`.
- Green Test: `npx vitest run src/__tests__/fedorovInstantGenerator.test.ts` → 6/6 pass (v5.0.3). `npx tsc --noEmit` exit 0. Browser click Instant Summon on http://127.0.0.1:3000 replaced Gelbinor with `Corvus Blackthorn` / `Samurai Blademaster` / level 15.
- Regression Guard: Vitest suite covers sheet shape, last-5 uniqueness, reserved preset names, pixie STR cap.
- Residual Risk: Race/class OR-collision can exhaust the pool after many clicks and fall through at attempt 50. Instant Summon still uses the procedural plate, not Gemini portraits. Amber chrome is hardcoded so the control stays visible on every theme.
- Recurrence Count: 1
- Status: Active
- Risk: Low — client-only, no provider call, no secrets.

## [2026-10-01] Runtime image Prisma installer crash
- Category: build-config
- Persona: devops
- File(s): Dockerfile
- Requester / Rationale: Cloud Build stage 2 failed after the app image build succeeded. Operator asked for the runtime `npm ci` to skip installers.
- Root Cause: `npm ci --omit=dev` still runs `@prisma/composer-cli`'s nested esbuild `install.js`, which throws `Expected "0.28.2" but got "0.25.12"`. The production process is `node dist/server.cjs` and does not invoke that CLI.
- Patch: Runtime stage only: `npm ci --omit=dev --ignore-scripts`. Build stage `npm ci` is unchanged so the Vite/esbuild compile still runs.
- Red Test: Cloud Build `0f812675-fab6-4a27-841c-178763f024c5` step 14, `npm error path /app/node_modules/@prisma/composer-cli/node_modules/esbuild`, exit 1.
- Green Test: Not re-run. The failing command is the one this flag skips.
- Regression Guard: Build stage keeps scripts; only the runtime install ignores them.
- Residual Risk: Any production dependency that needs a postinstall binary will not get one. `@prisma/client` generate is skipped; `server.ts` does not import Prisma.
- Recurrence Count: 1
- Status: Active
- Risk: Low — one flag on the runtime install; the compiled server is copied from the build stage.

## [2026-10-01] Production SPA fallback and ungated Codex snapshots
- Category: security
- Persona: security
- File(s): server.ts, src/lib/apiAuth.ts, src/lib/apiRateLimit.ts, src/lib/codexSnapshotStore.ts, src/lib/publicError.ts, GeminiChatModal.tsx, CodexFinalizer.tsx, App.tsx
- Root Cause: Express 4 registers `app.get("*all")` without matching any path, so production deep links returned the default 404. Codex snapshot routes skipped `requireWvsApiAuth`. Secret compare used `!==`. Sheet fallback forwarded raw provider error text. Chat treated HTTP 401 as an empty reply.
- Patch: Codex routes share the budget+auth gate and a 200-entry store. `timingSafeEqual` for the shared secret. `publicProviderError` scrubs key-like strings. Chat and summon UI surface `message` from non-OK responses. 60 req/min/IP on gated routes; `trust proxy` 1. SPA fallback itself is `attachProductionFrontend` from the Cloud Run launch (same `*` fix; the duplicate `mountProductionSpa` helper was dropped at merge).
- Red Test: Probe of Express 4.22 `*all` returned 404 for `/` and `/codex/review`; `*` returned the SPA body. Codex POST had no auth middleware.
- Green Test: `productionServer.test.ts`, `apiRateLimit.test.ts`, `codexSnapshotStore.test.ts`, `publicError.test.ts`, `apiAuth` length-mismatch case; `npm run lint` + `npm test`.
- Regression Guard: Vitest boots a real Express app and asserts client routes serve index.html while `/api/health` stays JSON.
- Residual Risk: Rate-limit counters are per process. Firebase/Prisma high-severity transitive advisories remain; those packages are still imported or present as ballast and were not removed. `VITE_WVS_API_SECRET` is still client-visible.
- Recurrence Count: 1
- Status: Active

## [2026-10-01] PR #24 missing startup docstring
- Category: other
- Persona: review
- File(s): server.ts
- Requester / Rationale: User requested resolution of PR #24's failing 80% docstring coverage gate.
- Root Cause: `startServer` lacked JSDoc; only three of the four named functions touched by the PR were documented.
- Patch: Document frontend selection, configured port/default, and graceful shutdown registration above `startServer`.
- Red Test: Local audit of the four named functions at PR revision `c2d945f4bba2476a86458306182f4d7ce2766d1b` found 3/4 documented (75%).
- Green Test: The same audit after the patch found 4/4 documented (100%); removing the added comment reproduces the original `server.ts` exactly.
- Regression Guard: PR Docstring Coverage check (80% threshold).
- Residual Risk: The hosted coverage check still needs to rerun; the local audit is independent of its implementation.
- Recurrence Count: 1
- Status: Active
- Risk: Low — documentation only; executable code is unchanged.

## [2026-10-01] Cloud Run launch: hardcoded port and dead SPA fallback
- Category: build-config
- Persona: devops
- File(s): server.ts, src/lib/productionServer.ts, Dockerfile, cloudbuild.yaml, .dockerignore, .gitignore, package.json, README.md
- Root Cause: The process always listened on 3000, so Cloud Run's injected PORT was ignored. Production SPA fallback used Express 5's `*all` pattern, which Express 4.22 registers and then matches no path, so client routes 404 after the static build. No image or Cloud Build config existed, and package-lock.json was gitignored so a container build could not `npm ci`.
- Patch: `resolveListenPort` + `attachProductionFrontend` (`*`) + SIGTERM drain. Multi-stage Dockerfile (no secrets in the image). `cloudbuild.yaml` deploys to Cloud Run with Secret Manager for GEMINI_API_KEY and WVS_API_SECRET. package-lock.json is tracked.
- Red Test: Express 4 probe — `app.get("*all")` returns 404 for `/` and `/codex`; `PORT` was a constant 3000.
- Green Test: `src/__tests__/productionServer.test.ts`; `NODE_ENV=production` server on an ephemeral PORT serves `/` and `/api/health`.
- Regression Guard: Vitest covers port parsing, SPA shell, static asset, and `/api/health` precedence.
- Residual Risk: First Cloud Run deploy still needs operator-created secrets and `roles/secretmanager.secretAccessor`. Codex snapshots remain in-memory and reset on scale-to-zero. `VITE_WVS_API_SECRET` is visible in the client bundle.
- Recurrence Count: 1
- Status: Active

## [2026-09-25] MotifPalette missing bg/bg2 after elevation
- Category: typing
- Persona: frontend
- File(s): src/lib/sheetGenreMotifs.ts
- Root Cause: Motif elevation (#18) used `p.bg` / `p.bg2` in SVG drawers while `MotifPalette` only declared accent/accent2/clash; runtime passed full `BgPalette` so UI worked and `tsc` failed.
- Patch: Extend `MotifPalette` with `bg` + `bg2` (exported; matches BgPalette plate colors).
- Red Test: `npm run lint` → TS2339 ×7 on sheetGenreMotifs.ts
- Green Test: `npm run lint` clean; motif Vitest cases still pass
- Regression Guard: CI workflow runs `npm run lint` on PRs
- Residual Risk: MotifPalette and BgPalette remain duplicate shapes (no shared import to avoid cycles)
- Recurrence Count: 1
- Status: Active

## [2026-09-25] Unauthenticated Gemini proxy routes
- Category: security
- Persona: security
- File(s): src/lib/apiAuth.ts, src/lib/apiClientHeaders.ts, server.ts, .env.example, README.md, src/App.tsx, GeminiChatModal, NanoBanana providers
- Root Cause: Express Gemini routes had no requester auth; production deploy would expose billed Gemini traffic.
- Patch: `evaluateApiAuth` / `requireWvsApiAuth` — optional `WVS_API_SECRET`; open in non-prod when unset; 403 fail-closed in production when unset; header `X-WVS-API-Key` (or Bearer) when set. Client sends via `VITE_WVS_API_SECRET`.
- Red Test: production + unset secret → 403; set secret + missing header → 401
- Green Test: `src/__tests__/apiAuth.test.ts`; authorized header → ok
- Regression Guard: Vitest apiAuth suite + health `apiAuth.gateMode`
- Residual Risk: `VITE_*` secret is client-visible (deploy gate, not OAuth); NanoBanana `Authorization` Bearer may overwrite Bearer path when `VITE_NANO_BANANA_API_KEY` set — `X-WVS-API-Key` remains authoritative
- Recurrence Count: 1
- Status: Active

## [2026-09-24] Review and locked Codex shared one mutable screen
- Category: ui-theming
- Persona: frontend
- File(s): src/components/CodexPage.tsx, src/components/CodexFinalizer.tsx, src/lib/codex/styles/, src/App.tsx, src/__tests__/codexFinalizer.test.tsx
- Root Cause: Style picking, the plate, and the locked export chrome were one component, and older revisions could not be reopened. Style tokens lived in a single table.
- Patch: CodexPage renders a snapshot only. The style picker hides after Lock. A revision select reloads stored snapshots for the same source key without rewriting them. Seventeen style files carry border, callout medium, and footer device. Finalize Codex is disabled until name and class are present.
- Red Test: No revision select; minting a second snapshot could have been untested against the first hash.
- Green Test: `npm test` 40 passed. Browser: picker gone after lock, badge “Revision 3 · finalized 2026-09-24”, Export PNG enabled.
- Regression Guard: `mints the next revision without rewriting the previous character` and the six-callout / long-name case.
- Residual Risk: The review chrome still lives in CodexFinalizer rather than a separate modal file. Server snapshot storage is still in-memory.
- Recurrence Count: 1
- Status: Active

## [2026-09-24] Saved plate style overrode the parchment genre default
- Category: ui-theming
- Persona: frontend
- File(s): src/components/CodexFinalizer.tsx, src/codex-finalizer.css, src/lib/codex/finalizer.ts, src/lib/codexSnapshot.ts
- Root Cause: `resolvePlateStyle` restored a previous localStorage skin, so Gothic Gelbinor opened as a light plate instead of Illuminated Parchment. The crest had also left the title cartouche.
- Patch: Review opens from `defaultCodexStyleForGenre` and a frozen draft snapshot. Illuminated Parchment uses a dark mottled ground and a double gold rule. The shield crest sits at the top left again; the bottom strip still has a heraldry panel.
- Red Test: A stored plate snapshot could select a non-genre skin before Lock.
- Green Test: Browser colophon reads Illuminated Parchment; dark ground; top-left crest; gold double frame. `npm test` 37 passed.
- Regression Guard: Gothic sheet test still expects `data-codex-style="illuminated-parchment"`.
- Residual Risk: After Lock, style is baked. A new review of the same character starts at the genre default again, not the last locked skin.
- Recurrence Count: 1
- Status: Active

## [2026-09-24] Codex plate zones and PNG export diverged from the integration contract
- Category: ui-theming
- Persona: frontend
- File(s): src/components/CodexFinalizer.tsx, src/codex-finalizer.css, src/lib/codexRaster.ts, src/__tests__/codexFinalizer.test.tsx
- Root Cause: Bonds sat in the bottom strip and the crest sat in the title, so zone D/E did not match the integration brief. Export offered JSON and print only. A style click after lock minted a revision immediately.
- Patch: Bonds render inside the lore column. Heraldry is a bottom-strip panel with the sigil fallback. PNG rasterizes the same plate DOM at 300 DPI (A4 2480×3508, US Letter 2550×3300). Style or page-size changes after lock stay a preview until Mint revision.
- Red Test: Filled markup put “The grave choir” in the bottom strip and had no Export PNG control.
- Green Test: `npm test` 37 passed; lore slice contains bonds; bottom slice contains heraldry and omits the ally line; `codexPngPixels` matches 300 DPI.
- Regression Guard: `renders live sheet zones for a filled character` and `sizes the shared plate raster at 300 DPI`.
- Residual Risk: PNG depends on `html-to-image` foreignObject capture; cross-origin portraits can fail and the UI falls back to Print PDF. Vignettes remain ink sigils tinted by the style, not painted plates.
- Recurrence Count: 1
- Status: Active

## [2026-09-24] Codex finalizer page was a dashboard, not a plate
- Category: ui-theming
- Persona: frontend
- File(s): src/components/CodexFinalizer.tsx, src/codex-finalizer.css, src/lib/codexPageModel.ts, src/App.tsx
- Root Cause: The live dossier is an editable multi-section web sheet. There was no single print plate with parchment, border, central portrait, and annotated equipment callouts.
- Patch: One A4 Codex page bound to UiSheetData. Empty fields collapse. Missing portrait renders a framed sigil. Header control opens it; print uses A4 @page.
- Red Test: No `data-codex-page` markup; empty equipment still had no omission rule.
- Green Test: `src/__tests__/codexFinalizer.test.tsx` — empty sheet omits panels; filled Gelbinor renders weapon, quote, combat, live portrait.
- Regression Guard: `codex finalizer page` vitest cases.
- Residual Risk: Item vignettes are ink drawings, not per-item AI plates. Browser print is the 300 DPI path (vector/text), not a rasterized PNG export.
- Recurrence Count: 1
- Status: Active

## [2026-09-22] Character Codex + dice tray missing on main
- Category: ui-state
- Persona: frontend
- File(s): src/lib/characterCodex.ts, src/lib/dice.ts, src/components/CharacterCodex.tsx, src/components/DiceTray.tsx, src/App.tsx, src/lib/prompts/generators.ts, src/__tests__/codex-and-dice.test.ts
- Root Cause: PR #7 shipped Codex roster + dice tray against a stale base (pre genre chrome / Arch-Chronologer / motifs). Features never landed on current `main`; portrait prompts still ignored `equipment.primaryWeapon`.
- Patch: Reimplement Codex (`localStorage` save/load/duplicate/delete) and polyhedral/ability/initiative dice tray on current `main` using `UiSheetData` (no parallel dossier type fork). Header controls + clash-accent chrome. Ground `compilePortraitPrompt` in live equipment. Surface summon failures on the status banner. Supersedes PR #7.
- Red Test: No Codex/dice modules on `main`; portrait prompt fell through to “Obsidian Catalyst Staff” when only `equipment.primaryWeapon` was set.
- Green Test: Vitest Codex persistence + dice modifier/advantage math + equipment-grounded portrait; `npm test` + `npm run lint`.
- Regression Guard: `src/__tests__/codex-and-dice.test.ts`.
- Residual Risk: Codex stores full sheets in `localStorage` (quota may drop data-URL portraits); dice tray is client-only RNG, not seeded campaign logs.
- Recurrence Count: 1
- Status: Active

## [2026-09-22] Genre page backgrounds lack style motif props
- Category: ui-theming
- Persona: frontend
- File(s): src/lib/sheetGenreMotifs.ts, src/lib/sheetPageBackgrounds.ts, src/__tests__/summons.test.ts
- Root Cause: Page atmospheres were abstract ornaments only — no recognizable genre props — so Cyberpunk/map themes didn’t read as “skateboard / cyborg / laptop” or “sword / chest / ship.” PR #13 landed on a side branch and never reached `main`.
- Patch: Three local SVG motifs per genre scattered across every dossier page plate (positions nudged per page); Physical quieter; Post-Apocalyptic uses pirate treasure-map set; Cyberpunk uses laser-skateboard, cyborg, futuristic-laptop. Re-applied onto current `main` (clash + blend preserved).
- Red Test: Page SVGs had no `data-motif` markers for those props.
- Green Test: Vitest asserts 3 motifs × 10 themes × 8 pages + explicit Cyberpunk/pirate examples.
- Regression Guard: `should scatter three style-specific image motifs across every genre page background`.
- Residual Risk: Motifs are illustrative SVG line-art, not photographic props; opacity may need eye-tune on bright themes (Steampunk/Post-Apoc).
- Recurrence Count: 1
- Status: Active

## [2026-09-22] FEDOROV_AI Arch-Chronologer lore persona
- Category: build-config
- Persona: other (FEDOROV_AI)
- File(s): .cursor/rules/fedorov-ai-arch-chronologer.mdc, src/lib/prompts/archChronologer.ts, src/lib/prompts/generators.ts, AGENTS.md, .cursor/rules/README.md
- Root Cause: No first-class FEDOROV creative AI module for lore/character architecture; Arch-Chronologer persona lived only as an external upload.
- Patch: Add scoped Cursor rule (not alwaysApply) with full Five-Fold Blueprint + coexistence; runtime `archChronologer.ts` composed into missing-field generators; docs + Vitest export/schema guards. FEDOROV engineering `fedorov-*.mdc` substance unchanged.
- Red Test: No `fedorov-ai-arch-chronologer.mdc`; lore prompts lacked Arch-Chronologer preamble / Five-Fold anchors.
- Green Test: `npm test` asserts exports + five-fold sections + lore prompt preamble; `npm run lint` clean.
- Regression Guard: AGENTS.md + rules README document FEDOROV_AI; unit test on `archChronologer.ts` exports.
- Residual Risk: `**/*character*` / `**/*lore*` globs may attach on type files; coexistence block defers engineering authority. `/api/generate-sheet` now binds `archChronologerSheetSystemInstruction`; portrait/image prompts still use atmospheric matrices only (not full Vaelith system prompt).
- Recurrence Count: 1
- Status: Active

## [2026-09-22] Genre clash accents (complementary opposite colors)
- Category: ui-theming
- Persona: frontend
- File(s): src/App.tsx, src/sheet-themes.css, src/lib/sheetPageBackgrounds.ts, src/__tests__/summons.test.ts
- Root Cause: Each genre palette stayed within one temperature family (rust-on-parchment, brass-on-cream, blood-on-charcoal), so sheets never got a true complementary spark.
- Patch: Add `clash` / `clashText` tokens per theme (e.g. Post-Apocalyptic lime `#a3e635`, Steampunk turquoise `#14b8a6`); inject `--wv-clash`; use on section badges, lore kickers, ability rails, focus rings, theme chip swatches, and a subtle SVG spark in page atmospheres.
- Red Test: Themes had only accent/accent2 harmony colors; no opposite token in App or backgrounds.
- Green Test: Vitest asserts each theme's clash hex + `data-clash-spark` in page SVGs.
- Regression Guard: `should give every genre a complementary clash accent opposite its primary palette`.
- Residual Risk: Clash is intentionally loud on badges — if it fights readability on a specific theme, dial opacity not the hue.
- Recurrence Count: 1
- Status: Active

## [2026-09-20] Prompt Book Cursor rules alongside FEDOROV
- Category: build-config
- Persona: devops
- File(s): .cursor/rules/c-traces-goal.mdc, .cursor/rules/persona-*.mdc, AGENTS.md, .cursor/rules/README.md
- Root Cause: Repo had FEDOROV spine only; Prompt Book v2.0 C-TRACES-GOAL OS and stack-mapped personas were not installed as Cursor rules.
- Patch: Add complementary alwaysApply C-TRACES-GOAL + lean personas (Neon Blue, Jade Teal, Crimson Red, Ash Gray, Glowing Emerald, Rust Copper) adapted for React/Vite/Express; brief coexistence docs. FEDOROV untouched.
- Red Test: N/A (markdown rules); asserted FEDOROV files still present with prior content.
- Green Test: `npm test` + `npm run lint` still pass; FEDOROV `fedorov-*.mdc` unchanged.
- Regression Guard: AGENTS.md + rules README document coexistence; do not gut FEDOROV when editing Prompt Book rules.
- Residual Risk: Description-only personas (Crimson) rely on AI relevance; operators may still invoke skipped book personas ad hoc.
- Recurrence Count: 1
- Status: Active

## [2026-09-14] Genres shared one dossier grid (palette-only)
- Category: ui-theming
- Persona: frontend
- File(s): src/sheet-themes.css, src/__tests__/summons.test.ts
- Root Cause: Genre chrome changed frames/borders/atmosphere but Overview→Stats kept one shared CSS grid, so themes felt like recolors of the same document.
- Patch: Per-theme structural layout tokens (`--sheet-layout`) and grid overrides (manuscript, HUD, blueprint, cartridge, triptych, non-Euclidean, kakemono, scrap board, crystal lattice, broadsheet).
- Red Test: Ten themes resolving to the same default mosaic/hero/lore grids.
- Green Test: Vitest asserts unique `--sheet-layout` token per `SHEET_THEME_IDS` entry.
- Regression Guard: `should give every genre a distinct structural sheet layout token`.
- Residual Risk: High-Fantasy `display:contents` triptych depends on trait chip DOM order; mobile collapses to single column.
- Recurrence Count: 1
- Status: Active

## [2026-09-14] Dead Clerk middleware + orphan approval UI
- Category: build-config
- Persona: frontend
- File(s): middleware.ts (deleted), src/components/CharacterSheetApproval.tsx (deleted)
- Root Cause: Next.js/Clerk middleware and unwired approval modal remained in a Vite+Express app, breaking `tsc --noEmit` and implying auth routes that do not exist.
- Patch: Delete both orphans; add `.cursor/environment.json`, expand `.gitignore`, document Gemini image billing in `.env.example`.
- Red Test: `npm run lint` failed on missing `@clerk/nextjs/server` / `next/server`.
- Green Test: `npm run lint` clean; no imports reference deleted modules.
- Regression Guard: Lint in CI/dev; ledger entry.
- Residual Risk: If product later needs OAuth approval flow, rebuild against Express routes — do not resurrect Next middleware.
- Recurrence Count: 1
- Status: Active

## [2026-09-14] Live portrait silent fallback (quota limit 0)
- Category: provider-integration
- Persona: integration
- File(s): server.ts, src/lib/geminiImageErrors.ts, src/lib/providers/NanoBananaProvider.ts, src/App.tsx
- Root Cause: `/api/generate-image` swallowed Gemini 429 RESOURCE_EXHAUSTED (free-tier `limit: 0` on image models) and returned a procedural SVG without `error`, so the UI treated the dossier plate as a successful live portrait. Imagen retries also ran against AI Studio keys (Vertex-only) and wasted latency.
- Patch: Classify image failures; short-circuit on billing/auth; skip Imagen unless Vertex project env set; return `fallback` + structured `error`; provider + App surface message under the portrait.
- Red Test: Live `/api/generate-image` returned Procedural Codex with no error field while Gemini image models returned limit:0.
- Green Test: Vitest `geminiImageErrors.test.ts`; API response includes `error.code=BILLING_REQUIRED` and `fallback:true`.
- Regression Guard: Unit tests for quota-zero / retryable quota / vertex-only / auth classifiers; health lists Nano Banana model cascade.
- Residual Risk: Live raster still requires billed Gemini image quota — no code path can mint Nano Banana pixels on free-tier limit 0.
- Recurrence Count: 1
- Status: Active

## [2026-09-14] HP/resource +/- stale-closure under rapid clicks
- Category: ui-state
- Persona: frontend
- File(s): src/App.tsx
- Root Cause: HP and class-resource buttons read `sheetData` from the render closure, so burst clicks all applied against the same stale current value (only ±1 landed).
- Patch: `adjustDerivedResource` uses functional `setSheetData` so each click chains off latest state; clamps still via `clampResource`.
- Red Test: Five rapid `-` clicks left HP at 73 instead of 69.
- Green Test: Puppeteer burst → HP 74→69→0→74; Quiet Solace 6→3→0→6.
- Regression Guard: Existing `clampResource` unit tests; core-feature browser matrix.
- Residual Risk: Other delta widgets using closed-over state could share the pattern (none found for combat orbs).
- Recurrence Count: 1
- Status: Active

## [2026-09-14] Lore/Stats blend presence too quiet
- Category: ui-theming
- Persona: frontend
- File(s): src/sheet-themes.css, src/lib/sheetPageBackgrounds.ts, src/__tests__/summons.test.ts
- Root Cause: Global genre opacity overrides (esp. Cyberpunk/8-Bit `screen` at 0.18) suppressed Lore/Stats plates; ornament/vignette opacities were also too soft for manuscript + HUD pages.
- Patch: Raise `--page-bg-opacity` only for `.sheet-page--lore` / `--stats` (incl. genre overrides); strengthen lore/stats SVG composition + vignette; leave Physical/other pages unchanged.
- Red Test: `sheetPageBackgroundOpacity("lore"|"stats") < 0.45` or Cyberpunk lore inheriting 0.18.
- Green Test: Opacity helpers ≥0.45 for lore/stats, ≤0.16 for physical; louder vignette stop-opacity on lore/stats SVGs only.
- Regression Guard: Vitest assertions on opacity helper + vignette stop-opacity split by page.
- Residual Risk: Louder lore/stats may still feel soft on washed-out monitors; wallpaper risk if opacity pushed further without mask.
- Recurrence Count: 1 (related to 2026-09-13 blend entry)
- Status: Active

## [2026-09-13] Dossier page atmospheric backgrounds
- Category: ui-theming
- Persona: frontend
- File(s): src/lib/sheetPageBackgrounds.ts, src/sheet-themes.css, src/App.tsx, src/__tests__/summons.test.ts
- Root Cause: Genre sheets had chrome/layout differentiation but dossier pages lacked per-page atmospheric plates, so scrolling felt like the same surface with section headers.
- Patch: Procedural local SVG atmospheres (8 pages × 10 genres) injected as CSS vars; `.sheet-page::before` soft-light/screen/multiply blend + dual mask fade so plates dissolve into theme colors.
- Red Test: Asserting page backgrounds would fail — no `--sheet-bg-*` vars, no `data-page-bg` SVG markers.
- Green Test: `npm test` — new case covers all page×genre SVG data URLs, no Unsplash/http, distinct artifact+metaphor markers.
- Regression Guard: Vitest matrix over SHEET_PAGE_IDS × SHEET_THEME_IDS; print CSS hides `::before`.
- Residual Risk: Blend opacity is eye-tuned; extreme custom theme colors could shift perceived contrast on non-card text.
- Recurrence Count: 2
- Status: Active

## [2026-12-11] Sheet placeholders, positional equipment, export hang, missing portrait download
- Category: generation-mapping-export
- Persona: frontend/integration
- File(s): server.ts, src/types.ts, src/lib/sheetMapper.ts, src/lib/prompts/generators.ts, src/lib/codexRaster.ts, src/lib/codex/export.ts, src/lib/portraitDownload.ts, src/components/CodexFinalizer.tsx, src/components/ImageEditorModal.tsx, src/App.tsx, src/__tests__/sheetMapper.test.ts, src/__tests__/exportFlaws.test.ts
- Root Cause: Generation schema omitted race/age/gender/eyes/hair/skin/scars/clothing/voice/posture, so the mapper hardcoded placeholders; equipment was classified by comma-list position with invented labels; supplied inventory could be padded by prompt/fallback; header Export/Print printed the whole interactive app; Codex PNG rasterization had cache-busting and no timeout; finalizer exports stayed disabled until manual snapshot lock; hero portrait had no download path.
- Patch: Extend schema/prompt and mapper with identity/physical fields plus conservative lore extraction; classify equipment by item keywords; echo supplied inventory exactly in prompt and server response, and stop fallback padding; route header Export/Print to the print-ready Codex finalizer; auto-lock on finalizer export with busy/error status; bound PNG rasterization at 20s with cacheBust disabled; delay blob URL revocation; add portrait download in Hero Portrait and Portrait Studio.
- Red Test: New sheetMapper/exportFlaws suites failed 8/8 before the patch, including rasterization hanging past the test timeout.
- Green Test: Targeted Vitest suites pass after the patch; full test/lint/build evidence is recorded in the draft PR.
- Regression Guard: `src/__tests__/sheetMapper.test.ts` and `src/__tests__/exportFlaws.test.ts` cover identity mapping, lore fallback, keyword equipment classification, no invented labels, inventory fidelity contract, raster timeout, portrait download target, export routing, and finalizer auto-lock.
- Residual Risk: Live Gemini field quality and real browser print/PNG behavior still need deployed/manual verification; keyword classification can misclassify unusually named items, but preserves them as utility gear rather than inventing consumables/relics.
- Risk: Medium — export entry point now opens the Codex finalizer instead of printing the whole app, and finalizer export auto-locks a snapshot revision.
- Recurrence Count: 1
- Status: Active

## [2026-12-11] Equipment slot duplication + finalizer sigil instead of portrait
- Category: generation-mapping-export
- Persona: frontend/integration
- File(s): src/App.tsx, src/lib/equipmentSlots.ts, src/lib/codex/finalizer.ts, src/components/CodexFinalizer.tsx, src/__tests__/equipmentDuplication.test.ts
- Root Cause: Sheet equipment slots rendered with fallbackKey — secondaryFocus fell back to aggregate `weapons`, consumables/relics/utility fell back to aggregate `items` (full inventory) — so empty categories duplicated other slots (live Teasothwen verification). Separately, pinPortrait dropped data-URL portraits over 350k chars; generated portraits are multi-megabyte, so the finalizer plate showed the sigil placeholder.
- Patch: Slots render only their own classified items via equipmentSlotValue (empty stays empty, each item in exactly one slot); pinPortraitDownscaled downscales oversized data-URL portraits (max 1024px, JPEG quality/scale steps) to fit the snapshot cap, wired into the finalizer draft plate and snapshot lock; locked revisions keep their own pinned portrait.
- Red Test: equipmentDuplication suite failed before the patch (missing equipmentSlots module / pinPortraitDownscaled; App.tsx still contained fallbackKey).
- Green Test: Targeted suite 7/7 after patch; full test/lint/build evidence in draft PR.
- Regression Guard: src/__tests__/equipmentDuplication.test.ts covers the exact live Teasothwen inventory, one-slot-per-item, genuine secondary/consumable/relic placement, no fallbackKey in App.tsx, oversized-portrait downscale to cap, pass-through cases, finalizer wiring.
- Residual Risk: Downscale runs in-browser (Image/canvas) — unit-tested with injected deps; real PNG export including the portrait needs deployed/manual verification. Legacy sheets whose equipment only has aggregate items/weapons will show empty slots until regenerated/imported (classifier runs on generation/import).
- Risk: Low-medium — display-only slot change; portrait downscale is additive with sigil fallback preserved on decode failure.
- Recurrence Count: 1
- Status: Active

## [2026-12-11] Full-width dragon banner replaces centered square hero plate
- Category: brand-ui
- Persona: frontend
- File(s): src/components/BrandHeroBanner.tsx, public/brand/worldvision-summons-banner.svg
- Root Cause: Hero rendered the square logo as a centered object-contain plate over a blurred backdrop; Jonathan wants the artwork stretching across the entire top of the page, with new approved wide art (yellow/orange vampire spirit beside the angel, white spectral dragons in the smoke on both sides).
- Patch: New 2736x912 (3:1) banner asset: WebP (732KB) embedded as base64 inside an SVG text file (~976KB) because the GitHub connector cannot push binary files (UTF-8 snapshot only, no blob API, no git push auth) — replace with a plain .webp via direct git commit when convenient and update BANNER_SRC; onError fallback is the existing square logo WebP; BrandHeroBanner now renders it edge-to-edge full-viewport-width with object-cover, height clamp(200px, 33.333vw, 520px), object-position 50% 38% so title/figures survive ultrawide and mobile crops; parallax (overscaled) and reduced-motion behavior preserved; theme glow + top/bottom page blends retained. Square logo assets, favicons, and OG image untouched.
- Red Test: N/A — approved art/layout change, no prior failing test; no existing BrandHeroBanner tests.
- Green Test: Full test/lint/build evidence in draft PR #29.
- Regression Guard: Existing suites unchanged; productionServer brand-asset serving test still covers /brand/* static files.
- Residual Risk: Exact crop on ultrawide/mobile needs deployed visual check; Base64-in-SVG asset is ~976KB and relies on browser support for data-URI images inside SVG-as-img (universal in modern browsers); verify visually after deploy.
- Risk: Low — presentational component + additive assets; no data/API change.
- Recurrence Count: 1
- Status: Active

## [2026-12-11] Banner title clipped at header — top-anchor crop, drop parallax/overscale/top blend
- Category: brand-ui
- Persona: frontend
- File(s): src/components/BrandHeroBanner.tsx
- Root Cause: Title top strokes sit at ~5.0% of the 2736x912 art height (measured). At viewport >1560px the 520px height ceiling made the band wider than 3:1, and object-position 50% 38% cropped ~7.1% off the top at 1920px — past the title margin. At narrower widths the scale(1.05) overscale (~2.4% top crop), negative parallax shift at load (up to -10px), and the 32px top blend gradient ate the same margin, fading/clipping upper strokes at the header.
- Patch: object-position 50% 0% (top-anchored; vertical trim only from bottom stairs/smoke); height clamp(160px, 33.333vw, 600px) — exact 3:1 from 480-1800px viewport, ~6% bottom-only crop at 1920px, mobile floor lowered so the title stays inside the side crop; parallax/overscale transform and its hooks removed; top blend gradient removed (bottom blend + theme glow retained). Edge-to-edge stretch and dragons unchanged; no asset changes.
- Red Test: Geometry proof — measured title top 5.0% vs computed top crop 7.1% at 1920px pre-patch (plus overscale/parallax/gradient at <=1560px); 0% top crop at every width post-patch by construction (top anchor, no transform).
- Green Test: Full test/lint/build evidence in draft PR.
- Regression Guard: Existing suites unchanged; no BrandHeroBanner unit tests exist — crop behavior is CSS geometry, verified by the measurements above; visual check after deploy.
- Residual Risk: Ultrawide (>1800px) trims increasing amounts from the bottom only — at 2560px ~30% of art height (stairs, portal base, dragon lower bodies; title/dragon heads/figures safe). Mobile <480px trims sides (dragons out of frame, title/portal centered). Fallback square logo (onError only) would top-anchor its title similarly.
- Risk: Low — presentational component only; removes motion (also removes reduced-motion branch need).
- Recurrence Count: 1
- Status: Active

## [2026-12-15] Visible Portrait Style entry, Noir, and Liacorian Bibori — World Master
- Category: brand-ui / portrait-studio / chat
- Persona: frontend
- File(s): src/App.tsx, src/components/ImageEditorModal.tsx, src/components/GeminiChatModal.tsx, src/lib/portraitPresets.ts, public/brand/liacorian-bibori-world-master.svg, src/__tests__/portraitPresets.test.ts, src/__tests__/portraitStyleEntry.test.ts
- Root Cause: The 16 named portrait styles were only reachable through Physical → Hero Portrait → Edit → scroll, so Jonathan could not find the picker from the summoner sheet; Noir was missing. The chat entry still carried the old Ask Federov AI name and no Liacorian artwork.
- Patch: Add a full-width Portrait Style entry directly under the summoner controls, deriving its count from STYLE_PRESETS (17 named styles); it opens the existing Portrait Studio with initialSection="style" and scrolls the STYLE row into view, while the hero Edit button opens the studio exactly as before. Add Noir (high-contrast monochrome, hard shadows, venetian-blind light, identity wording). Rename the chat entry/panel to Liacorian Bibori — World Master and layer Jonathan's supplied library artwork behind a dark readability gradient; the 15 personas, Idea Coach, suggestion cards, and Apply Blueprint flow are unchanged. Artwork is a quality-82 WebP embedded in an SVG text asset because the GitHub connector snapshot path is UTF-8-only.
- Red Test: Updated portraitPresets suite failed 2/10 before the preset existed (missing noir id and prompt).
- Green Test: Targeted portrait suites pass; full test/lint/build evidence is recorded in the PR.
- Regression Guard: portraitPresets.test.ts pins all 17 named style ids and Noir prompt composition; portraitStyleEntry.test.ts pins the visible entry, style-section handoff, unchanged Edit open, rename, background asset/overlay, persona rendering, and Apply Blueprint label.
- Residual Risk: Modal scroll position and background crop/readability need deployed visual verification on desktop and mobile; live Noir generation is not exercised by unit tests.
- Risk: Low — additive entry point and preset plus presentational chat rename/background; no API, data, auth, or generation-contract change.
- Recurrence Count: 1
- Status: Active

## [2026-12-15] Instant detailed categories + per-category manual auto-fill
- Category: summon / manual-creation / autofill
- Persona: frontend + API
- File(s): src/App.tsx, server.ts, src/lib/categoryAutofill.ts, src/lib/fedorovInstantGenerator.ts, src/__tests__/categoryAutofill.test.ts
- Root Cause: Instant Summon filled every field but many narrative categories were one thin line; manual creation had no selective way to randomize one category (e.g. Secrets or Motivations) without regenerating the whole character.
- Patch: Instant enrichment expands lore, motivations, secrets, world, weaknesses, magic, abilities, stats, passives, signature, personality, relationships, equipment, and physical detail contextually. Shared category registry covers summon inputs plus every dossier text category; each field gets an explicit Auto-fill button calling gated POST /api/autofill-category (allowlisted category, Gemini detailed generation, procedural detailed fallback). Click replaces only that category; loading and error states leave user text unchanged on failure.
- Red Test: categoryAutofill.test.ts failed on missing module, then on missing UI wiring and short equipment fields.
- Green Test: 136/136 tests, lint, and build pass (recorded in PR).
- Regression Guard: categoryAutofill.test.ts pins registry coverage, detailed contextual fallback, Instant completeness/detail thresholds, button wiring, and endpoint allowlist.
- Residual Risk: Live Gemini per-category quality and deployed button layout density need visual verification; procedural fallback is template-based.
- Risk: Medium-low — new gated AI endpoint reuses existing budget/auth gate; no merge/deploy in this change.
- Recurrence Count: 1
- Status: Active

## [2026-12-15] Theme Engine final-image backgrounds
- Category: portrait / theme-engine
- Persona: frontend + API
- File(s): src/lib/themeBackgrounds.ts, src/lib/prompts/generators.ts, src/lib/portraitPresets.ts, src/App.tsx, server.ts, src/__tests__/themeBackground.test.ts
- Root Cause: Portrait prompts carried palette/lighting but no explicit scene background, so final images could land on plain or genre-mismatched backdrops.
- Patch: Varied scene library for all 13 Theme Engine styles (Samurai: battlefield/village/bamboo/castle/camp/rice terraces with ashigaru, villagers, patrols; 8-Bit: tile-based pixel village/dungeon/overworld/battle with NPC/monster sprites), deterministic by character seed. compilePortraitPrompt, Portrait Studio compose, server image quality directive, and generate-sheet visual prompt all require theme-matched background. Explicit user background instruction overrides theme default; turnaround reference sheet stays plain by design.
- Red Test: themeBackground.test.ts failed on missing module before implementation.
- Green Test: 140/140 tests, lint, build pass (recorded in PR).
- Regression Guard: themeBackground.test.ts pins Samurai variety, 8-Bit pixel background/figures, explicit override in compiler and Studio compose.
- Residual Risk: Live image-model adherence to background directive unverified until deployed generation; explicit-instruction detection is keyword-based.
- Risk: Low — prompt composition only.
- Recurrence Count: 1
- Status: Active

## [2026-12-15] Quick preset full populate + blank portrait + Liacorian brighten
- Category: preset-library / portrait / chat-background
- File(s): src/lib/quickPreset.ts, src/App.tsx, src/components/GeminiChatModal.tsx, src/components/ImageEditorModal.tsx, src/__tests__/quickPreset.test.ts
- Root Cause: Quick-preset selection filled only summoner inputs, leaving the previous character's sheet sections and generated portrait on screen; Liacorian chat background as coded (35% opacity, 88/82/94 gradient) was nearly invisible.
- Patch: buildQuickPresetSheet deterministically expands the preset into every section/category anchored to its name/class/lore/items/style; applyPreset replaces the whole sheet, clears imageUrl/variants/identity-lock/codex, and sets portraitAwaitingSummon so hero + cameo stay blank (no procedural fallback, token/download disabled) until Summon/Generate. Liacorian background brightened to 75% opacity, 55/45/72 gradient per Jonathan's ruling.
- Red Test: quickPreset.test.ts failed on missing module, then on missing applyPreset wiring.
- Green Test: 143/143 tests, lint, build pass.
- Regression Guard: quickPreset.test.ts pins no-blank-category expansion, preset anchoring, determinism, and blank-portrait wiring; portraitStyleEntry.test.ts pins brightened values.
- Residual Risk: Deployed visual check of blank portrait, background crop/readability, and live generation still required after deploy.
- Risk: Low-medium — preset selection now intentionally overwrites all sections per Jonathan's explicit request.
- Recurrence Count: 1
- Status: Active

## [2026-12-15] Layer 3 security gate + secret out of browser bundle
- Category: security / deploy-pipeline
- Root Cause: WVS_API_SECRET was mirrored as VITE_WVS_API_SECRET build arg/substitution, visible in Cloud Build config and the browser bundle; no SAST/secret/dependency scanning in CI.
- Patch: Server issues HttpOnly SameSite=Strict session cookie HMAC-signed with runtime WVS_API_SECRET (12h); gated routes accept cookie or header secret; cross-origin cookie calls rejected; security headers + x-powered-by off; VITE secret + VITE_NANO_BANANA_API_KEY removed; cloudbuild runtime-only --set-secrets; .github/workflows/security.yml Semgrep/Gitleaks/OSV fail-on-findings.
- Red Test: apiAuth session-cookie tests failed (missing exports) before implementation.
- Green Test: 146/146 tests, lint, build pass; bundle grep clean.
- Residual Risk: Session cookie is a casual-abuse gate, not user auth (any visitor gets one; rate limit 60/min/IP per instance is the cost control). Backlog: CSP, distributed rate limiting, 16mb JSON body, Firebase/Prisma transitive advisories, actual secret rotation at deploy.
- Status: Active

## [2026-12-16] Genre flavor lock for all 13 Visual Codex genres
- Category: other
- Persona: frontend
- File(s): src/lib/genreFlavor.ts, src/lib/fedorovInstantGenerator.ts, src/lib/categoryAutofill.ts, src/lib/sheetConsistency.ts, src/lib/prompts/archChronologer.ts, src/__tests__/genreFlavor.test.ts, evals/promptfoo/promptfooconfig.yaml, evals/promptfoo/providers/mockProvider.cjs, evals/promptfoo/README.md
- Requester / Rationale: Jonathan, 2026-12-16. Recreation from description after PR #46 (8da5534). Core identity held; flavor still leaked a shared fantasy pool onto other genres. The missing flavor-lock commit was not fetched or cherry-picked.
- Root Cause: Instant summon and the shared autofill fallback filled currency, consumables, marks, age, and speech from one fantasy pool (Imperial Gold Crowns, class kegs, tribal marks, winters, wilderness/sky). Race weight caps were independent of STR, and consistency raised only null or giant masses, so a STR-19 body could stay at 150 lbs.
- Patch: Typed per-genre pools for all 13 styles. Instant generator, category fallback, and quick-preset/proposal fills read the sheet's own genre. Consistency rewrites ancient age in that genre's unit and raises human-scale weight when STR >= 16 and the listed pounds sit under 0.92 of the strength target. Autofill and Arch-Chronologer prompts append the same guidance. No new model call.
- Red Test: On main 8da5534, before this patch, `fedorovInstantGenerator.ts` hardcoded Imperial Gold Crowns, winters, a tribal-mark pool, wilderness/sky speech, and the Berserker keg. No failing CLI was re-run after the patch replaced that source; the defect is that inspected source. An intermediate assertion in this session failed because it required the substring stim/med-gel/synth while the other Cyberpunk consumable had rolled; the assertion was widened to any pool item. That failure was the test, not the lock.
- Green Test: 2026-12-16 — `npm run lint` exit 0; `npm test` 157 passed (152 on 8da5534 + 5); `npm run build` exit 0; `npx -y promptfoo@0.127.0 eval -c evals/promptfoo/promptfooconfig.yaml --no-cache --no-share` 22 passed, 0 failed, 0 errors (19 on main + 3).
- Regression Guard: `src/__tests__/genreFlavor.test.ts` loops all 13 genres for seeded flavor, forbidden leakage, prompt guidance, age units, and extra seeds, and pins the Cyberpunk leak list plus the 6'1"/STR 19 weight repair. Promptfoo pins Cyberpunk credchips, Samurai ryo/mon, and 8-Bit loops.
- Residual Risk: Instant races only cover five of the thirteen styles. Class weapons, armor, hair, posture, and most lore prose are not flavor-locked. A build containing "synthetic" can still be relabeled Android. Promptfoo mock does not import app code. No live model was graded.
- Recurrence Count: 1
- Status: Active
- Risk: Low — deterministic pools and existing canon anchors; no secret, no network on the instant path.
