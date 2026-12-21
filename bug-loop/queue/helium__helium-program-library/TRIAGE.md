# Novel Clean-Room Finding: `helium/helium-program-library` (`abf491d`)

- **Trigger:** `initial_seed`
- **Scanner Version:** `2026-12-21.1`
- **Novel Findings:** 15

## Evidence
1. **`[pq:off_curve]`** `packages/blockchain-api/src/server/api/routers/migration/procedures/migrate.ts:182` — Explicitly rejects off-curve owners (breaks PDA & ML-DSA-44 PQ keys)
   - Snippet: `if (!PublicKey.isOnCurve(destPubkey.toBytes())) {`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
2. **`[pq:off_curve]`** `packages/helium-admin-cli/src/mint-dc.ts:55` — getAssociatedTokenAddress call without allowOwnerOffCurve = true
   - Snippet: `const destAta = await getAssociatedTokenAddress(dcKey, destination);`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
3. **`[pq:off_curve]`** `packages/helium-admin-cli/src/swap-carrier-stake.ts:78` — getAssociatedTokenAddress call without allowOwnerOffCurve = true
   - Snippet: `newStakeSource: getAssociatedTokenAddressSync(HNT_MINT, authority),`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
4. **`[pq:off_curve]`** `packages/helium-admin-cli/src/swap-carrier-stake.ts:83` — getAssociatedTokenAddress call without allowOwnerOffCurve = true
   - Snippet: `originalStake: getAssociatedTokenAddressSync(MOBILE_MINT, carrier),`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
5. **`[pq:off_curve]`** `packages/helium-admin-cli/src/swap-carrier-stake.ts:84` — getAssociatedTokenAddress call without allowOwnerOffCurve = true
   - Snippet: `newEscrow: getAssociatedTokenAddressSync(HNT_MINT, carrier),`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
6. **`[pq:wire_1232]`** `packages/blockchain-api/tests/unit/batcher-input-mutation.test.ts:96` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `"failed to simulate transaction: base64 encoded solana_transaction::versioned::VersionedTransac…`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
7. **`[pq:wire_1232]`** `packages/blockchain-api/tests/unit/claim-transaction.test.ts:74` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `expect(tx.serialize().length).to.eq(1232);`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
8. **`[pq:wire_1232]`** `packages/blockchain-api/tests/unit/claim-transaction.test.ts:81` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `/1233 bytes.*1232/,`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
9. **`[pq:wire_1232]`** `packages/blockchain-api/tests/unit/claim-transaction.test.ts:88` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `/1491 bytes.*1232/,`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
10. **`[pq:wire_1232]`** `packages/spl-utils/tests/batchers.test.ts:145` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `it("packs a v0 tx of exactly 1232 bytes into one tx", async () => {`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
11. **`[pq:crypto_64b]`** `packages/sus/src/index.ts:32` — Hardcodes 64-byte Ed25519 signature check or direct Ed25519 program coupling
   - Snippet: `Ed25519Program,`
   - Suggested Fix: Abstract signature verification behind a scheme-aware interface accepting 2,420 B ML-DSA-44 or hash-based WOTS+ signatures alongside 64 B Ed25519.
12. **`[pq:crypto_64b]`** `packages/sus/src/index.ts:721` — Hardcodes 64-byte Ed25519 signature check or direct Ed25519 program coupling
   - Snippet: `programId.equals(Ed25519Program.programId) ||`
   - Suggested Fix: Abstract signature verification behind a scheme-aware interface accepting 2,420 B ML-DSA-44 or hash-based WOTS+ signatures alongside 64 B Ed25519.
13. **`[pq:crypto_64b]`** `packages/sus/tests/sus.test.ts:4` — Hardcodes 64-byte Ed25519 signature check or direct Ed25519 program coupling
   - Snippet: `Ed25519Program,`
   - Suggested Fix: Abstract signature verification behind a scheme-aware interface accepting 2,420 B ML-DSA-44 or hash-based WOTS+ signatures alongside 64 B Ed25519.
14. **`[pq:crypto_64b]`** `packages/sus/tests/sus.test.ts:135` — Hardcodes 64-byte Ed25519 signature check or direct Ed25519 program coupling
   - Snippet: `programId: Ed25519Program.programId,`
   - Suggested Fix: Abstract signature verification behind a scheme-aware interface accepting 2,420 B ML-DSA-44 or hash-based WOTS+ signatures alongside 64 B Ed25519.
15. **`[pq:crypto_64b]`** `packages/tuktuk-dca-service/src/crank.ts:5` — Hardcodes 64-byte Ed25519 signature check or direct Ed25519 program coupling
   - Snippet: `Ed25519Program,`
   - Suggested Fix: Abstract signature verification behind a scheme-aware interface accepting 2,420 B ML-DSA-44 or hash-based WOTS+ signatures alongside 64 B Ed25519.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo helium/helium-program-library`).
2. Reproduce in fresh `/tmp` clone at `abf491d032c769bc94779b41d17cd9923527c479` with upstream test suite.
3. Fork `helium/helium-program-library`, apply minimal fix + regression test, verify 100% green, open clean PR.
