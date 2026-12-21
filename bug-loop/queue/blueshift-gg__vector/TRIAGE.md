# Novel Clean-Room Finding: `blueshift-gg/vector` (`a4b38f5`)

- **Trigger:** `initial_seed`
- **Scanner Version:** `2026-12-21.1`
- **Novel Findings:** 5

## Evidence
1. **`[pq:off_curve]`** `sdk/ts/src/execute.ts:277` — Explicitly rejects off-curve owners (breaks PDA & ML-DSA-44 PQ keys)
   - Snippet: `if (!PublicKey.isOnCurve(pubkey.toBytes())) {`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
2. **`[pq:off_curve]`** `sdk/ts/test/helpers.ts:85` — Explicitly rejects off-curve owners (breaks PDA & ML-DSA-44 PQ keys)
   - Snippet: `if (!isOnCurve(hash)) {`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
3. **`[pq:off_curve]`** `sdk/ts/test/helpers.ts:190` — getAssociatedTokenAddress call without allowOwnerOffCurve = true
   - Snippet: `const destination = getAssociatedTokenAddressSync(mint.publicKey, feePayer.publicKey);`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
4. **`[pq:crypto_64b]`** `tests/execute.rs:16` — Hardcodes 64-byte Ed25519 signature check or direct Ed25519 program coupling
   - Snippet: `compute_budget, config, ed25519_program, feature, loader_v4, native_loader, secp256k1_program,`
   - Suggested Fix: Abstract signature verification behind a scheme-aware interface accepting 2,420 B ML-DSA-44 or hash-based WOTS+ signatures alongside 64 B Ed25519.
5. **`[pq:crypto_64b]`** `tests/execute.rs:269` — Hardcodes 64-byte Ed25519 signature check or direct Ed25519 program coupling
   - Snippet: `ed25519_program::ID,`
   - Suggested Fix: Abstract signature verification behind a scheme-aware interface accepting 2,420 B ML-DSA-44 or hash-based WOTS+ signatures alongside 64 B Ed25519.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo blueshift-gg/vector`).
2. Reproduce in fresh `/tmp` clone at `a4b38f550c9d491dad9927ad96decc146879ed53` with upstream test suite.
3. Fork `blueshift-gg/vector`, apply minimal fix + regression test, verify 100% green, open clean PR.
