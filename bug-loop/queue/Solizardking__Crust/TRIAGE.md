# Novel Clean-Room Finding: `Solizardking/Crust` (`9b56255`)

- **Trigger:** `code_delta:8e31d17->9b56255`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 5

## Evidence
1. **`[pq:wire_1232]`** `crustcli/note.py:109` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `"packet_bytes": 1232,`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
2. **`[pq:wire_1232]`** `crustcli/note.py:839` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `"pq_registry.SCHEMES / RECORD_LEN; 1232-byte legacy and v0 packet, "`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
3. **`[pq:wire_1232]`** `crustcli/note.py:1223` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `the 1232-byte packet, the 1.4M CU transaction cap, sBPF v3, the PQ key registry v1) this`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
4. **`[pq:wire_1232]`** `crustcli/note.py:1306` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `"text": "One Ed25519 signature and key fit in a 1232-byte packet.",`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
5. **`[pq:wire_1232]`** `native/launchpad_replay.py:109` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `if len(bytes(tx)) > 1232:`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo Solizardking/Crust`).
2. Reproduce in fresh `/tmp` clone at `9b56255b4fa126b54ece872a103e229ab36fdbef` with upstream test suite.
3. Fork `Solizardking/Crust`, apply minimal fix + regression test, verify 100% green, open clean PR.
