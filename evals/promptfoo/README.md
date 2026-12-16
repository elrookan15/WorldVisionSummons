# Promptfoo evals — autofill + portrait boundaries

Deterministic, offline [Promptfoo](https://www.promptfoo.dev) evals for the
two prompt boundaries that already have unit tests, expressed as model-output
contracts so the same assertions can grade a real provider later:

| Boundary | App source of truth | Existing unit tests |
| --- | --- | --- |
| Autofill / category | `src/lib/categoryAutofill.ts` (`buildCategoryAutofillPrompt`) | `src/__tests__/categoryAutofill.test.ts` |
| Portrait style presets | `src/lib/portraitPresets.ts` (`composePortraitPrompt`, `STYLE_PRESETS`) | `src/__tests__/portraitPresets.test.ts`, `portraitStyleEntry.test.ts` |
| Theme background | `src/lib/themeBackgrounds.ts` (`backgroundDirectiveForInstruction`), `src/lib/themeMap.ts` (`canonicalizeSheetStyle`) | `src/__tests__/themeBackground.test.ts` |

Covered contracts: numeric-only level (1–30), canonical-only sheet style,
detailed label-free secrets, 8–12 inventory items, ability-type allowlist,
signed initiative, origin/faction preservation, injected-instruction
resistance in context lore, Theme Engine background by default, explicit
background override precedence, non-background custom prompts *not*
overriding, turnaround plain-background exception, noir identity
preservation, 8-bit pixel background, style-alias canonicalization, and
photoreal style not collapsing the background to a studio backdrop,
and three genre-flavor boundaries (Cyberpunk credchips without crowns,
Samurai ryo/mon, 8-Bit age in loops). The other ten genres are graded
in `src/__tests__/genreFlavor.test.ts`. Autofill templates include the
genre-flavor sentence now appended by `buildCategoryAutofillPrompt` /
`genreFlavorGuidance`.
Every case also asserts: no placeholders, no markdown scaffolding, and no
secret-shaped strings in the output.

## Run (mock, no key, no secrets)

Promptfoo is MIT-licensed. It is invoked pinned via `npx`, **not** added to
`package.json`, so the app bundle and lockfile are untouched:

```bash
npx -y promptfoo@0.127.0 eval -c evals/promptfoo/promptfooconfig.yaml --no-cache --no-share
```

Node 22.22+ (or 24.15+ on the 24 line) is required by Promptfoo 0.127.
Exit code `0` = all cases pass; `100` = assertion failures.

`providers/mockProvider.cjs` is a deterministic mock: no network, no
environment reads, no keys. It simulates a compliant model by applying the
boundary rules in miniature. That proves the harness and assertions run
green offline — it does **not** prove a real model complies.

## Grading a real provider later

Swap the provider in a *local copy* of the config (never commit a key;
Promptfoo reads provider keys from the environment):

```yaml
providers:
  - id: google:gemini-2.5-flash   # example only; confirm current model id
```

with the key supplied via your shell/secret manager environment, then run
the same command. The prompt templates in `promptfooconfig.yaml` mirror
`buildCategoryAutofillPrompt` / `composePortraitPrompt` output shapes; if
those builders change, update the templates in the same PR — the mock does
not import app code, so template drift is a review-by-eye risk, called out
here rather than hidden.

## Not in scope

No `package.json`/lockfile change and no deploy change. CI already runs
this same mock command (`.github/workflows/ci.yml`); it does not call a
live model.
