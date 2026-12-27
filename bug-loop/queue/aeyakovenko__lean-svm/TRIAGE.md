# Novel Clean-Room Finding: `aeyakovenko/lean-svm` (`a7d72d0`)

- **Trigger:** `code_delta:3ce73c7->a7d72d0`
- **Scanner Version:** `2026-12-25.1`
- **Novel Findings:** 1

## Evidence
1. **`[pq:wire_1232]`** `LeanSVM/Verify/MessageLayer.lean:99` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `/-- A transaction that Agave accepts: Agave's message-sanitization, Ed25519 verification, packe…`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo aeyakovenko/lean-svm`).
2. Reproduce in fresh `/tmp` clone at `a7d72d084c0b8cf25203b760559d4c8c485a5043` with upstream test suite.
3. Fork `aeyakovenko/lean-svm`, apply minimal fix + regression test, verify 100% green, open clean PR.
