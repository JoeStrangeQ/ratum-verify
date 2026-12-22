# Novel Clean-Room Finding: `0xNyk/solana-pq-readiness` (`02e669a`)

- **Trigger:** `code_delta:34751ff->02e669a`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 2

## Evidence
1. **`[pq:wire_1232]`** `audit.py:482` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `_OFFCHAIN_LIMIT = re.compile(r"\bconst\s+MAX_HARDWARE_WALLET_SIGNABLE_MESSAGE_BYTES\s*=\s*1232\…`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
2. **`[pq:wire_1232]`** `audit.py:483` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `_JS_LEGACY_LIMIT = re.compile(r"\bexport\s+const\s+LEGACY_TRANSACTION_SIZE_LIMIT\s*=\s*1232\s*;…`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo 0xNyk/solana-pq-readiness`).
2. Reproduce in fresh `/tmp` clone at `02e669a66b8ede602316431ce6aeaa96d797b43e` with upstream test suite.
3. Fork `0xNyk/solana-pq-readiness`, apply minimal fix + regression test, verify 100% green, open clean PR.
