# Working Notes

## Goal
FEATURE: Genre flavor lock for all 13 Visual Codex genres. Recreation from description. No merge, no deploy.

## Constraints
- Start from main `8da5534` (PR #46). Do not search for or cherry-pick the missing flavor commit.
- Deterministic pools only. No AI/network/keys on instant or autofill fallback paths.
- Do not reintroduce Federov/Fedorov in UI or generated fields. Legacy filenames stay.
- Preserve name/class/level/origin/faction/keeper/stats anchors from the consistency engine.
- Do not weaken existing tests.
- Exact totals after the count clarification: 157 unit tests (152 + 5) and 22 Promptfoo cases (19 + 3). Cover all 13 genres inside those five unit tests.

## Plan
1. Add `src/lib/genreFlavor.ts` (13 distinct pools + STR/height weight band).
2. Wire instant generator, category autofill fallback, consistency mass/age repair, and Arch-Chronologer / autofill prompts.
3. Five unit tests: all-genre seeded lock, prompt guidance, Cyberpunk regression, age/weight coherence, instant sheets plus other seeds.
4. Three Promptfoo cases: Cyberpunk credchips, Samurai ryo/mon, 8-Bit loops.
5. Gates: lint, unit tests, build, pinned Promptfoo command. Then PR, no merge.

## Confirmed facts
- Baseline on `8da5534` before this patch: 152 unit tests, 19 Promptfoo cases. The earlier 143/16 figure was a stale checkout.
- Instant summon on that commit hardcoded Imperial Gold Crowns, winters, a tribal-mark pool, wilderness/sky speech, and the Berserker keg.
- `repairSheetConsistency` relabels a build containing "synthetic" to Android. Weight is now raised for human-scale STR >= 16 when the listed pounds sit under 0.92 of the strength target.
- App copies generator fields then runs `repairSheetConsistency`. Player label is already "Liacorian Bibori Instant Summon".
- Quick presets and proposals fill flavor fields through `generateCategoryFallback`.
- Gates on this branch, 2026-12-16: lint exit 0; `npm test` 157 passed; build exit 0; Promptfoo 22 passed, 0 failed, 0 errors.

## Next step
PR is the delivery. Do not merge or deploy. Wait for Jonathan's go-ahead after check review.
