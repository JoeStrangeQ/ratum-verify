# Novel Clean-Room Finding: `igneous-labs/sanctum-spl-stake-pool` (`81f7e92`)

- **Trigger:** `initial_seed`
- **Scanner Version:** `2026-12-21.1`
- **Novel Findings:** 4

## Evidence
1. **`[pq:off_curve]`** `stake-pool/js/src/index.ts:212` — getAssociatedTokenAddress call without allowOwnerOffCurve = true
   - Snippet: `const associatedAddress = getAssociatedTokenAddressSync(poolMint, authorizedPubkey);`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
2. **`[pq:off_curve]`** `stake-pool/js/src/index.ts:304` — getAssociatedTokenAddress call without allowOwnerOffCurve = true
   - Snippet: `const associatedAddress = getAssociatedTokenAddressSync(stakePool.poolMint, from);`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
3. **`[pq:off_curve]`** `stake-pool/js/src/index.ts:360` — getAssociatedTokenAddress call without allowOwnerOffCurve = true
   - Snippet: `poolTokenAccount = getAssociatedTokenAddressSync(stakePool.account.data.poolMint, tokenOwner);`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
4. **`[pq:txv2_config]`** `stake-pool/program/tests/helpers/mod.rs:2067` — Relies on legacy ComputeBudgetProgram instruction (silently pays 0 priority fee inside Edgenet TxV2)
   - Snippet: `ComputeBudgetInstruction::set_compute_unit_limit(compute_unit_limit),`
   - Suggested Fix: Emit native TxV2 header priority-fee & CU config (TransactionV2.setConfig) for PQ transactions; legacy ComputeBudgetProgram pays 0 priority fee inside TxV2.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo igneous-labs/sanctum-spl-stake-pool`).
2. Reproduce in fresh `/tmp` clone at `81f7e922a4cad340da8347a2ef244445d0cc3e26` with upstream test suite.
3. Fork `igneous-labs/sanctum-spl-stake-pool`, apply minimal fix + regression test, verify 100% green, open clean PR.
