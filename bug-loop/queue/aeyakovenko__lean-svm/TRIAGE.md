# Novel Clean-Room Finding: `aeyakovenko/lean-svm` (`74adc5b`)

- **Trigger:** `code_delta:35609a3->74adc5b`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 1

## Evidence
1. **`[lean-hygiene]`** `LeanSVM/Verify/OfferCall.lean:168` — Lean hygiene violation: admit

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo aeyakovenko/lean-svm`).
2. Reproduce in fresh `/tmp` clone at `74adc5bc1ecd9956ddeb81448785620766bfd12a` with upstream test suite.
3. Fork `aeyakovenko/lean-svm`, apply minimal fix + regression test, verify 100% green, open clean PR.
