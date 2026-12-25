# Novel Clean-Room Finding: `aeyakovenko/lean-svm` (`b9a13f7`)

- **Trigger:** `code_delta:1285f53->b9a13f7`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 8

## Evidence
1. **`[pq:wire_1232]`** `LeanSVM/Verify/MessageLayer.lean:15` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `/-- Agave network packet payload limit (`PACKET_DATA_SIZE = 1232` bytes). -/`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
2. **`[pq:wire_1232]`** `LeanSVM/Verify/MessageLayer.lean:16` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `abbrev PACKET_DATA_SIZE : Nat := 1232`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
3. **`[pq:wire_1232]`** `LeanSVM/Verify/MessageLayer.lean:102` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `Captures Agave's message-sanitization, Ed25519 verification, packet-size (`1232` B),`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
4. **`[lean-hygiene]`** `LeanSVM/Compiler/ReplacedCode.lean:92` — Lean hygiene violation: implemented_by
5. **`[lean-hygiene]`** `LeanSVM/Svm/CheckerImplTest.lean:46` — Lean hygiene violation: implemented_by
6. **`[lean-hygiene]`** `LeanSVM/Svm/CheckerReplacedFixtures/Impl.lean:12` — Lean hygiene violation: implemented_by
7. **`[lean-hygiene]`** `LeanSVM/Svm/CheckerReplacedFixtures/Impl.lean:18` — Lean hygiene violation: unsafe
8. **`[lean-hygiene]`** `LeanSVM/Svm/CheckerReplacedFixtures/Program.lean:12` — Lean hygiene violation: implemented_by

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo aeyakovenko/lean-svm`).
2. Reproduce in fresh `/tmp` clone at `b9a13f751c8845757462a0cb00cacdb56a36931d` with upstream test suite.
3. Fork `aeyakovenko/lean-svm`, apply minimal fix + regression test, verify 100% green, open clean PR.
