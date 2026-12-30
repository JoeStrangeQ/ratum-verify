# Novel Clean-Room Finding: `SrMessiSOL/rootbit` (`6167fde`)

- **Trigger:** `code_delta:49716e2->6167fde`
- **Scanner Version:** `2026-12-25.1`
- **Novel Findings:** 4

## Evidence
1. **`[pq:wire_1232]`** `scale/foundation/system.py:82` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `if len(bytes(tx)) > 1232:`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
2. **`[pq:wire_1232]`** `scale/foundation/token22.py:159` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `if meta.fee() != fee or meta.compute_units_consumed() <= 0 or len(bytes(tx)) > 1232:`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
3. **`[pq:wire_1232]`** `scale/matrix/composed.py:332` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `limit = next(i for i, size in enumerate(sizes) if size > 1232)`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
4. **`[pq:wire_1232]`** `scale/matrix/composed.py:372` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `or ok["wire_bytes"] > 1232 or len(ok["tags"]) != n or fail["tags"] != ok["tags"]):`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo SrMessiSOL/rootbit`).
2. Reproduce in fresh `/tmp` clone at `6167fde2b7ed0e6f98ee5539443c8be95abd6460` with upstream test suite.
3. Fork `SrMessiSOL/rootbit`, apply minimal fix + regression test, verify 100% green, open clean PR.
