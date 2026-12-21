# Novel Clean-Room Finding: `Squads-Protocol/v4` (`8c41b25`)

- **Trigger:** `initial_seed`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 3

## Evidence
1. **`[pq:wire_1232]`** `sdk/multisig/src/utils.ts:43` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `const MAX_TX_SIZE_BYTES = 1232;`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
2. **`[pq:wire_1232]`** `tests/suites/multisig-sdk.ts:2397` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `assert.strictEqual(createMultisigTxWithMemo.serialize().length, 1232);`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
3. **`[pq:sdk_compat]`** `package.json:26` — Locked to @solana/web3.js v1.x (no native TxV2 / ML-DSA-44 builder)
   - Snippet: `"@solana/web3.js": "1.70.3",`
   - Suggested Fix: Add @solana/kit (or Web3.js v2+) compatibility alongside @solana/web3.js v1 for native TxV2 transaction encoding.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo Squads-Protocol/v4`).
2. Reproduce in fresh `/tmp` clone at `8c41b259aea113d2160f2581498262e32c440dba` with upstream test suite.
3. Fork `Squads-Protocol/v4`, apply minimal fix + regression test, verify 100% green, open clean PR.
