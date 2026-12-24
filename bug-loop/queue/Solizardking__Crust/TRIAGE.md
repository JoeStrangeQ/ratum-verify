# Novel Clean-Room Finding: `Solizardking/Crust` (`4056fca`)

- **Trigger:** `code_delta:9b56255->4056fca`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 1

## Evidence
1. **`[pq:wire_1232]`** `crypto-notes/notes/svm-000003-pq-key-vault/client/src/main.rs:80` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `if bytes.len() > 1232 {`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo Solizardking/Crust`).
2. Reproduce in fresh `/tmp` clone at `4056fca86b2b4eec3fa06daf40b34d0c0de42a72` with upstream test suite.
3. Fork `Solizardking/Crust`, apply minimal fix + regression test, verify 100% green, open clean PR.
