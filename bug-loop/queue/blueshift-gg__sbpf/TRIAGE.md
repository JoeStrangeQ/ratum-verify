# Novel Clean-Room Finding: `blueshift-gg/sbpf` (`66c9cff`)

- **Trigger:** `initial_seed`
- **Scanner Version:** `2026-12-21.1`
- **Novel Findings:** 1

## Evidence
1. **`[pq:sdk_compat]`** `src/commands/common.rs:190` — Locked to @solana/web3.js v1.x (no native TxV2 / ML-DSA-44 builder)
   - Snippet: `"@solana/web3.js": "^1.91.8"`
   - Suggested Fix: Add @solana/kit (or Web3.js v2+) compatibility alongside @solana/web3.js v1 for native TxV2 transaction encoding.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo blueshift-gg/sbpf`).
2. Reproduce in fresh `/tmp` clone at `66c9cffd1a1a20f770913c331982ce85904067f6` with upstream test suite.
3. Fork `blueshift-gg/sbpf`, apply minimal fix + regression test, verify 100% green, open clean PR.
