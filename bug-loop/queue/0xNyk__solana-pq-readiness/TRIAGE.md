# Novel Clean-Room Finding: `0xNyk/solana-pq-readiness` (`f6630f7`)

- **Trigger:** `code_delta:ffb6a3d->f6630f7`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 8

## Evidence
1. **`[pq:off_curve]`** `audit.py:1687` — Explicitly rejects off-curve owners (breaks PDA & ML-DSA-44 PQ keys)
   - Snippet: `("packages/mcp-server/src/protocol.ts", "if (authority.length !== 32 || !PublicKey.isOnCurve(au…`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
2. **`[pq:off_curve]`** `audit.py:1692` — Explicitly rejects off-curve owners (breaks PDA & ML-DSA-44 PQ keys)
   - Snippet: `"blueshift-gg/vector": {("sdk/ts/src/execute.ts", "if (!PublicKey.isOnCurve(pubkey.toBytes())) …`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
3. **`[pq:off_curve]`** `compat/wallets/probe.mjs:85` — getAssociatedTokenAddress call without allowOwnerOffCurve = true
   - Snippet: `token.getAssociatedTokenAddressSync(mint, owner).toBase58() === same`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
4. **`[pq:wire_1232]`** `audit.py:462` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `("modules/sdk-coin-sol/src/lib/constants.ts", "export const SOLANA_TRANSACTION_MAX_SIZE = 1232;…`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
5. **`[pq:wire_1232]`** `audit.py:479` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `("packages/connector/src/lib/transaction/transaction-validator.ts", "export const MAX_TRANSACTI…`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
6. **`[pq:wire_1232]`** `audit.py:482` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `("apps/app/src/features/confidential/lib/execute-confidential-plan.ts", r"/unsupported (transac…`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
7. **`[pq:wire_1232]`** `audit.py:486` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `("go/paycore/txv1/policy.go", "PacketDataBytes = 1232"),`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
8. **`[pq:wire_1232]`** `audit.py:490` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `("clients/rust/src/transaction.rs", "pub const MAX_LEGACY_TRANSACTION_SIZE: usize = 1232;"),`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo 0xNyk/solana-pq-readiness`).
2. Reproduce in fresh `/tmp` clone at `f6630f721633544138936c501f114965e0f47d56` with upstream test suite.
3. Fork `0xNyk/solana-pq-readiness`, apply minimal fix + regression test, verify 100% green, open clean PR.
