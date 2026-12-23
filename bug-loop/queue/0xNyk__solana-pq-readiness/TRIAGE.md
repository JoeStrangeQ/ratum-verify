# Novel Clean-Room Finding: `0xNyk/solana-pq-readiness` (`e5fe6b1`)

- **Trigger:** `code_delta:02e669a->e5fe6b1`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 2

## Evidence
1. **`[pq:off_curve]`** `compat/wallets/probe.mjs:85` — getAssociatedTokenAddress call without allowOwnerOffCurve = true
   - Snippet: `token.getAssociatedTokenAddressSync(mint, owner).toBase58() === same`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
2. **`[pq:wire_1232]`** `audit.py:252` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `("modules/sdk-coin-sol/src/lib/constants.ts", "export const SOLANA_TRANSACTION_MAX_SIZE = 1232;…`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo 0xNyk/solana-pq-readiness`).
2. Reproduce in fresh `/tmp` clone at `e5fe6b164d04d1259476c47c37cb49378c650fb0` with upstream test suite.
3. Fork `0xNyk/solana-pq-readiness`, apply minimal fix + regression test, verify 100% green, open clean PR.
