# Demo Final Check (Phase A verification)

Not committed. Produced at the end of the Phase A cleanup pass (items 1-8 from the task).

## 1. Models page crash — FIXED
`src/pages/Models.tsx` now branches on whether a model's `comparison.json` has a
`results[]` array (the auto-generated multi-candidate shape) or the flat
`{test_auc, test_metrics, threshold}` shape (`diabetes_combined`'s verified-model
format). Verified live: all 4 condition groups (TB, malaria, diabetes x3, hypertension)
render with real numbers, no crash, no console error on a fresh page load. Hypertension
group title is now "Hypertension risk (clinical proxy: age, BMI, heart disease, sex,
smoking)" with no ECG mention.

## 2. Demo-case boolean round-trip — FIXED
Root cause: the native `<select>` fields for "Known Hypertension"/"Known Heart Disease"
were registered uncontrolled (`register(...)` with no `value` prop), so a value set via
`reset()` (loading a demo case) didn't reliably survive to submission, while manual
clicks (which fire a real `onChange`) did. Fixed by switching both fields to
`Controller`-wrapped, fully controlled selects.

Added `src/pages/__tests__/NewAnalysis.test.tsx`: loads each of the 6 real demo cases
through the actual UI flow and asserts the `clinical`/`lab` payload handed to
`runAnalysis()` matches `demo_cases.json` exactly, field for field. All 6 pass.

Live-verified in the browser: demo case 1 (`hypertension: true, heartDisease: false`)
and case 6 (`hypertension: true, heartDisease: true`) both now echo the correct values
in "What Was Entered", and the resulting scores match a direct `/analyze` call with
the identical JSON byte-for-byte (diabetes 0.8986→displayed 0.90, hypertension
0.8218→displayed 0.82 for case 6; diabetes 1.00, hypertension 0.70 for case 1).

## 3. Leukemia / ECG purge
Removed from: backend registry slots + empty `artifacts/leukemia`/`artifacts/ecg`
folders, `/health`, `/models`, `fusion.py` (`ALL_CONDITIONS`/`ALL_MODALITIES`),
`schemas.py` (`Condition`/`ModalityType` literals), `narrative.py`, `flags.py`,
`final_summary.py`, `config/fusion.json`, `make_fake_artifacts.py`, all affected
backend tests; frontend `types/index.ts`, mock engine (`lateFusionSim.ts`,
`modalityModelSim.ts`, `flags.ts`, `mockInferenceService.ts`, `mockPatients.ts`,
`scenarios.ts`), `NewAnalysis.tsx`, `AnalysisResult.tsx` (dropped the `EcgWaveform`
component entirely), `PatientProfile.tsx`, `demoCases.ts`/`analysisForm.ts`
(`AnalysisFiles` type), `realInferenceService.ts`. Deleted
`public/demo/replays/ecg-hypertension-fusion.json` (confirmed gone from a fresh `dist/`
build too). `backend/app/predictors/ecg.py` and the training scripts
(`train_ecg.py`/`train_image.py`) were left alone per instruction - they're reusable
code the registry no longer wires up to anything, not something visible in the app.

**Grep sweep result** (`leukemia|leukaemia|ecg|electrocardio`, case-insensitive, over
`src`, `public`, `backend/app`, `backend/scripts`, `backend/tests`, and a fresh
`dist/`): zero hits in `dist/` after deleting the stale replay; all remaining hits in
source are in (a) backend tests/scripts that exercise the "not loaded" path by name
(code only, never reachable from the UI), (b) `backend/app/predictors/ecg.py` and
`training/*.py` (deliberately kept, per instruction), and (c) root docs
(`README.md`, `DEMO_SCRIPT.md`, `DECISIONS.md`, the audit/diagnosis `.md` files) which
are historical/reference documents, not live app content.

## 4. Dead/misleading UI removed
- `src/pages/FusionAnalysis.tsx` deleted; `/fusion` route removed from `App.tsx`.
  Visiting `/fusion` directly now falls through to the `*` → `/` redirect (verified
  live - lands cleanly on the Dashboard, no error).
- `DEMO_WEIGHTS` kept (it's still load-bearing for the mock engine's own internal
  simulation logic in `uncertainty.ts`/`modalityModelSim.ts`, only reachable with
  `VITE_INFERENCE_MODE=mock`, never the default) - just no longer displayed anywhere
  as if it were the real fitted weights.
- Settings' dead "Enable Demo Mode"/"Simulate Network Error" toggles removed
  (`useAppStore` was never read by `RealInferenceService` - confirmed zero other
  importers). Settings is now a single honest disclaimer line.
- Login rewritten: one "Enter dashboard" button, no fake credential fields, no "Demo
  Mode" wording.
- About page rewritten to list only what's built (TB/malaria/diabetes/hypertension,
  late fusion, plain-English narrative) and dropped the false "BO-ALLCNN" leukemia
  claim.

## 5. Data cleanliness
- `backend/app/main.py`'s `_run_analysis()` now computes `available_modalities` as the
  union of a patient's historical `modalitiesUsed` across all their analyses, restricted
  to real input modalities (never `clinicalLab`), and passes it to `store.update_patient`.
  Verified live: Patients list shows real counts ("4/6", "2/6", "1/6" - was always "0/6"
  before).
- Found and fixed two now-wrong hardcoded denominators the purge exposed:
  `src/pages/Patients.tsx` ("X/6" → "X/4") and `src/pages/History.tsx` ("X / 6" →
  "X / 4") - neither was in the task's explicit list, but both became incorrect once
  `ModalityType` dropped from 6 to 4 members.
- `PatientProfile.tsx` now filters `perCondition` to `conditionsInScope` and shows
  "N of 4" dynamically (falls back gracefully for any old record with no
  `conditionsInScope`). Verified live: "4/4 Modalities Available", "4 of 4 conditions
  assessed", exactly 4 condition rows, no leukemia row.
- `backend/data/store.json` backed up to `backend/data/store.json.bak` (confirmed
  gitignored via `backend/data/` in `.gitignore`) and reset to empty
  (`{"patients": [], "analyses": [], "flags": []}`). The patients visible in the
  screenshots below are from this session's own `preflight.py`/`smoke_real.py` runs
  against the freshly-emptied store, not leftover clutter.

## 6. finalSummary in the UI — ADDED
`conditionsInScope`/`finalSummary` added to the frontend `Analysis` type (and
`conditionsInScope` to `HealthStatus`). `AnalysisResult.tsx` now shows
`finalSummary.summary` as a prominent banner at the very top (icon + color matching
the overall priority), with a collapsible "Show summary JSON" block underneath showing
the `finalSummary` object verbatim - confirmed live for demo case 3: banner read
*"diabetes flagged (score 1.00 vs flag 0.50); TB flagged (score 0.99 vs flag 0.98);
hypertension and malaria not assessed (...)."*, and the JSON box expanded to show the
same object pretty-printed. The frontend computes nothing - both are rendered as-is
from the backend response.

## 7. Verification

**a) grep sweep** - see section 3 above.

**b) Test/build counts (exact, this run):**
```
backend: pytest -q -m "not slow"   -> 74 passed, 5 deselected
frontend: npx tsc -b                -> clean, no output
frontend: npm run test -- --run     -> 8 test files, 59 passed
frontend: npm run build             -> built in 644ms
```

**c) Servers restarted, scripts re-run:**
- `scripts/preflight.py` was already correct for the new state (6 models,
  `conditionsInScope` = diabetes/hypertension/malaria/tuberculosis) from an earlier
  pass - re-ran it fresh: **18/18 PASSED**.
- `backend/scripts/smoke_real.py --save-replays`: all 6 demo cases, **0 violations**,
  replays re-recorded to match the current 4-condition response shape.

**d) Browser walkthrough** (all via the built-in browser pane against the real running
app, backend `:8000` + frontend `:5173`):
- Dashboard: loads, "Backend connected — 6 of 6 models loaded" (green - no model is in
  an error state), "System Integration Status" lists only the 6 real models.
- Patients: loads, real non-zero modality counts, no console errors on fresh load.
- Patient profile: loads, 4 condition rows, no leukemia, "4/4"/"4 of 4" everywhere.
- New Analysis → demo case 1 (full work-up) and case 3 (X-ray + lab) run end-to-end
  through the real UI; result page shows exactly 4 condition cards, the finalSummary
  banner, the JSON box, and scores that match a direct `/analyze` call with identical
  inputs exactly (confirmed by raw-probability comparison, not just visual match).
- Flags: loads, Acknowledge button works (tested in an earlier pass, unaffected by
  this phase's changes).
- History: loads, correct "/4" modality fraction.
- Models: loads fully, no crash, 4 condition groups, no leukemia/ECG.
- About: rewritten content, no BO-ALLCNN/leukemia claim.
- Settings: single disclaimer line, no dead toggles.
- Login: single "Enter dashboard" button.
- `/fusion` (direct URL): redirects to `/` cleanly (route deleted).
- Console: no *new* errors found on any fresh page load in this session. The browser
  pane's console buffer does carry a handful of stale entries from mid-edit hot-reloads
  earlier in this session (a transient `FusionAnalysis is not defined` from the moment
  between deleting the file and fixing `App.tsx`, and the original `Models.tsx` crash
  before it was fixed) - every one of them is tagged "(from an earlier page load)" by
  the tool itself and does not reproduce on a fresh navigation; noting this for
  transparency rather than silently omitting it.
