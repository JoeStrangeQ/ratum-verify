# Novel Clean-Room Finding: `aeyakovenko/percolator-lean` (`8da58b8`)

- **Trigger:** `code_delta:5a6f75c->8da58b8`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 14

## Evidence
1. **`[pq:wire_1232]`** `Percolator/Core/Proofs/TradeWithMatcherAsk.lean:550` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `have t := touch_words (run := run) (o := 1232) (size := 72) s1 (outWords r) outFits (by omega)`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
2. **`[lean-hygiene]`** `Percolator/Core/Proofs/BeforeWorks.lean:339` — Lean hygiene violation: admit
3. **`[lean-hygiene]`** `Percolator/Core/Proofs/CheckedCall.lean:71` — Lean hygiene violation: admit
4. **`[lean-hygiene]`** `Percolator/Core/Proofs/KernelRead.lean:119` — Lean hygiene violation: admit
5. **`[lean-hygiene]`** `Percolator/Core/Proofs/PortfolioAttempt.lean:86` — Lean hygiene violation: admit
6. **`[lean-hygiene]`** `Percolator/Core/Proofs/PortfolioWorks.lean:56` — Lean hygiene violation: admit
7. **`[lean-surface]`** `Percolator/Audit/ChecksInside.lean:1` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals
8. **`[lean-surface]`** `Percolator/Core/Audit/Accounts.lean:1` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals
9. **`[lean-surface]`** `Percolator/Core/Audit/ClearPosition.lean:1` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals
10. **`[lean-surface]`** `Percolator/Core/Audit/Cranks.lean:1` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals
11. **`[lean-surface]`** `Percolator/Core/Audit/CreateMarket.lean:1` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals
12. **`[lean-surface]`** `Percolator/Core/Audit/Exit.lean:5` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals
13. **`[lean-surface]`** `Percolator/Core/Audit/Headline.lean:1` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals
14. **`[lean-surface]`** `Percolator/Core/Audit/InitDex.lean:1` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo aeyakovenko/percolator-lean`).
2. Reproduce in fresh `/tmp` clone at `8da58b8e6fd79b4d36fb8136b7526a6e6588c472` with upstream test suite.
3. Fork `aeyakovenko/percolator-lean`, apply minimal fix + regression test, verify 100% green, open clean PR.
