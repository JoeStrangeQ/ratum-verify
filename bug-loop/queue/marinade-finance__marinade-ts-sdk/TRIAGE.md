# Novel Clean-Room Finding: `marinade-finance/marinade-ts-sdk` (`2efdde6`)

- **Trigger:** `initial_seed`
- **Scanner Version:** `2026-12-21.1`
- **Novel Findings:** 1

## Evidence
1. **`[pq:sdk_compat]`** `package.json:42` — Locked to @solana/web3.js v1.x (no native TxV2 / ML-DSA-44 builder)
   - Snippet: `"@solana/web3.js": "^1.98.4",`
   - Suggested Fix: Add @solana/kit (or Web3.js v2+) compatibility alongside @solana/web3.js v1 for native TxV2 transaction encoding.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo marinade-finance/marinade-ts-sdk`).
2. Reproduce in fresh `/tmp` clone at `2efdde6bc558789d73844eedd43ed8755cb786c9` with upstream test suite.
3. Fork `marinade-finance/marinade-ts-sdk`, apply minimal fix + regression test, verify 100% green, open clean PR.
