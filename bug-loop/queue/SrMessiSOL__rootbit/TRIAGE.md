# Novel Clean-Room Finding: `SrMessiSOL/rootbit` (`ec5fd4d`)

- **Trigger:** `initial_seed`
- **Scanner Version:** `2026-12-21.1`
- **Novel Findings:** 1

## Evidence
1. **`[pq:wire_1232]`** `rb/dev.py:121` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `check(0<len(raw)<=1232,'invalid transaction size')`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo SrMessiSOL/rootbit`).
2. Reproduce in fresh `/tmp` clone at `ec5fd4d5fce63b28d5b73841d6b2885266edd277` with upstream test suite.
3. Fork `SrMessiSOL/rootbit`, apply minimal fix + regression test, verify 100% green, open clean PR.
