# Novel Clean-Room Finding: `orca-so/whirlpools` (`044d082`)

- **Trigger:** `initial_seed`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 7

## Evidence
1. **`[pq:off_curve]`** `legacy-sdk/common/src/web3/token-util.ts:193` — getAssociatedTokenAddress call without allowOwnerOffCurve = true
   - Snippet: `const tempAccount = getAssociatedTokenAddressSync(NATIVE_MINT, owner);`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
2. **`[pq:off_curve]`** `legacy-sdk/common/tests/web3/ata-util.test.ts:437` — Explicitly rejects off-curve owners via TokenOwnerOffCurveError
   - Snippet: `expect(e.name).toMatch("TokenOwnerOffCurveError");`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
3. **`[pq:off_curve]`** `legacy-sdk/whirlpool/tests/sdk/whirlpools/client-impl/whirlpool-impl-collectFeesAndRewardsForPositions.test.ts:214` — getAssociatedTokenAddress call without allowOwnerOffCurve = true
   - Snippet: `const ataA = getAssociatedTokenAddressSync(mintA, ctx.wallet.publicKey);`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
4. **`[pq:off_curve]`** `legacy-sdk/whirlpool/tests/sdk/whirlpools/client-impl/whirlpool-impl-collectFeesAndRewardsForPositions.test.ts:215` — getAssociatedTokenAddress call without allowOwnerOffCurve = true
   - Snippet: `const ataB = getAssociatedTokenAddressSync(mintB, ctx.wallet.publicKey);`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
5. **`[pq:off_curve]`** `legacy-sdk/whirlpool/tests/sdk/whirlpools/utils/ata-creation-method.test.ts:118` — getAssociatedTokenAddress call without allowOwnerOffCurve = true
   - Snippet: `assert.ok(ata.equals(getAssociatedTokenAddressSync(mint, owner)));`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
6. **`[pq:wire_1232]`** `legacy-sdk/common/src/web3/transactions/constants.ts:4` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `export const TX_SIZE_LIMIT = PACKET_DATA_SIZE; // 1232`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
7. **`[pq:wire_1232]`** `legacy-sdk/common/tests/web3/transactions/constants.test.ts:6` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `expect(TX_SIZE_LIMIT).toEqual(1232);`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo orca-so/whirlpools`).
2. Reproduce in fresh `/tmp` clone at `044d08286c12eff1948b78f8cb692bb9e05ebdcd` with upstream test suite.
3. Fork `orca-so/whirlpools`, apply minimal fix + regression test, verify 100% green, open clean PR.
