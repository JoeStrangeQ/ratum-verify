# Novel Clean-Room Finding: `0xNyk/solana-pq-readiness` (`4f657f7`)

- **Trigger:** `initial_seed`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 15

## Evidence
1. **`[pq:off_curve]`** `app/reports/Benchmarks.tsx:598` — Explicitly rejects off-curve owners via TokenOwnerOffCurveError
   - Snippet: `<code>TokenOwnerOffCurveError</code> unless{" "}`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
2. **`[pq:off_curve]`** `audit.py:606` — getAssociatedTokenAddress call without allowOwnerOffCurve = true
   - Snippet: `and idx_call and idx_call.group().startswith("getAssociatedTokenAddress(")`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
3. **`[pq:off_curve]`** `lib/sdk/ata.ts:17` — Explicitly rejects off-curve owners via TokenOwnerOffCurveError
   - Snippet: `export class TokenOwnerOffCurveError extends Error {`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
4. **`[pq:off_curve]`** `lib/sdk/ata.ts:20` — Explicitly rejects off-curve owners via TokenOwnerOffCurveError
   - Snippet: ``TokenOwnerOffCurveError: owner ${ownerAddress} is off the Ed25519 curve (set allowOwnerOffCurv…`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
5. **`[pq:off_curve]`** `lib/sdk/ata.ts:22` — Explicitly rejects off-curve owners via TokenOwnerOffCurveError
   - Snippet: `this.name = "TokenOwnerOffCurveError";`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
6. **`[pq:wire_1232]`** `audit.py:399` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `_RUST_LEGACY_LIMIT = re.compile(r"\bconst\s+MAX_TRANSACTION_SIZE\s*:\s*usize\s*=\s*1232\s*;")`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
7. **`[pq:wire_1232]`** `audit.py:526` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `r"\b(?:PACKET_DATA_SIZE|MAX_TRANSACTION_SIZE|MAX_TX_SIZE|maxTxSize|maxTransactionSize|TX_SIZE_L…`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
8. **`[pq:wire_1232]`** `audit.py:573` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `"MAX_TRANSACTION_SIZE" in text or "1232" in text or "1280" in text or re_wire_txv2.search(text)`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
9. **`[pq:wire_1232]`** `tests/test_audit.py:223` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `"client/src/constant.rs": "pub const MAX_TRANSACTION_SIZE: usize = 1232;\n",`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
10. **`[pq:wire_1232]`** `tests/test_audit.py:242` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `for limit in ("MAX_TRANSACTION_SIZE", "1232"):`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
11. **`[pq:crypto_64b]`** `audit.py:137` — Hardcodes 64-byte Ed25519 signature check or direct Ed25519 program coupling
   - Snippet: `"Validator runtime must retain ed25519_program::id() for legacy/v0 backwards compatibility; "`
   - Suggested Fix: Abstract signature verification behind a scheme-aware interface accepting 2,420 B ML-DSA-44 or hash-based WOTS+ signatures alongside 64 B Ed25519.
12. **`[pq:crypto_64b]`** `audit.py:142` — Hardcodes 64-byte Ed25519 signature check or direct Ed25519 program coupling
   - Snippet: `"while keeping ed25519_program::id() scoped to legacy/v0 execution."`
   - Suggested Fix: Abstract signature verification behind a scheme-aware interface accepting 2,420 B ML-DSA-44 or hash-based WOTS+ signatures alongside 64 B Ed25519.
13. **`[pq:crypto_64b]`** `audit.py:767` — Hardcodes 64-byte Ed25519 signature check or direct Ed25519 program coupling
   - Snippet: `"summary": "Uses signer interfaces in parts of the codebase but still couples to Ed25519Program…`
   - Suggested Fix: Abstract signature verification behind a scheme-aware interface accepting 2,420 B ML-DSA-44 or hash-based WOTS+ signatures alongside 64 B Ed25519.
14. **`[pq:crypto_64b]`** `audit.py:775` — Hardcodes 64-byte Ed25519 signature check or direct Ed25519 program coupling
   - Snippet: `"summary": "Couples directly to 64-byte Ed25519 signatures, Ed25519Program, or tweetnacl/ed2551…`
   - Suggested Fix: Abstract signature verification behind a scheme-aware interface accepting 2,420 B ML-DSA-44 or hash-based WOTS+ signatures alongside 64 B Ed25519.
15. **`[pq:crypto_64b]`** `tests/test_audit.py:300` — Hardcodes 64-byte Ed25519 signature check or direct Ed25519 program coupling
   - Snippet: `source = "const signer: Signer = getSigner();\n" + "Ed25519Program.verify(data64, 64);\n" * 6`
   - Suggested Fix: Abstract signature verification behind a scheme-aware interface accepting 2,420 B ML-DSA-44 or hash-based WOTS+ signatures alongside 64 B Ed25519.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo 0xNyk/solana-pq-readiness`).
2. Reproduce in fresh `/tmp` clone at `4f657f77d9974d34bea9ef84f41df0a19fea1114` with upstream test suite.
3. Fork `0xNyk/solana-pq-readiness`, apply minimal fix + regression test, verify 100% green, open clean PR.
