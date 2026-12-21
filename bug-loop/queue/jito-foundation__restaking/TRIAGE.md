# Novel Clean-Room Finding: `jito-foundation/restaking` (`3ca6718`)

- **Trigger:** `initial_seed`
- **Scanner Version:** `2026-12-21.1`
- **Novel Findings:** 1

## Evidence
1. **`[pq:wire_1232]`** `crankers/src/vault_handler.rs:560` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `.split_instructions_by_size(&instructions, payer, 1232)`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo jito-foundation/restaking`).
2. Reproduce in fresh `/tmp` clone at `3ca67182bc6294edf996dc13508555a80bc1fbe1` with upstream test suite.
3. Fork `jito-foundation/restaking`, apply minimal fix + regression test, verify 100% green, open clean PR.
