# Novel Clean-Room Finding: `emberian/trjitt` (`bc95752`)

- **Trigger:** `code_delta:3f3078f->bc95752`
- **Scanner Version:** `2026-12-25.1`
- **Novel Findings:** 2

## Evidence
1. **`[pq:crypto_64b]`** `scripts/complected-defi-race/generator/src/parent.rs:35` — Hardcodes 64-byte Ed25519 signature check or direct Ed25519 program coupling
   - Snippet: `compute_budget, config, ed25519_program, feature, incinerator, loader_v4, native_loader,`
   - Suggested Fix: Abstract signature verification behind a scheme-aware interface accepting 2,420 B ML-DSA-44 or hash-based WOTS+ signatures alongside 64 B Ed25519.
2. **`[pq:crypto_64b]`** `scripts/complected-defi-race/generator/src/parent.rs:615` — Hardcodes 64-byte Ed25519 signature check or direct Ed25519 program coupling
   - Snippet: `ed25519_program::id(),`
   - Suggested Fix: Abstract signature verification behind a scheme-aware interface accepting 2,420 B ML-DSA-44 or hash-based WOTS+ signatures alongside 64 B Ed25519.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo emberian/trjitt`).
2. Reproduce in fresh `/tmp` clone at `bc95752a92e5c0cb11e0d7bc1db97c718c96b931` with upstream test suite.
3. Fork `emberian/trjitt`, apply minimal fix + regression test, verify 100% green, open clean PR.
