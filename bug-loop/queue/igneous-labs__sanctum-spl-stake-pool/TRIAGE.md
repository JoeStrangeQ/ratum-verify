# Novel Clean-Room Finding: `igneous-labs/sanctum-spl-stake-pool` (`81f7e92`)

- **Trigger:** `scanner_delta:2026-12-21.2->2026-12-25.1`
- **Scanner Version:** `2026-12-25.1`
- **Novel Findings:** 3

## Evidence
1. **`[rust-sec:RAW_DESER_WITHOUT_OWNER_CHECK]`** `associated-token-account/program/src/processor.rs:46` — Deserializing raw AccountInfo bytes via try_from_slice without visible nearby .owner check
   - Snippet: `AssociatedTokenAccountInstruction::try_from_slice(input)`
   - Suggested Fix: Verify account.owner == program_id (or expected SPL program ID) before deserializing raw account data.
2. **`[rust-sec:RAW_DESER_WITHOUT_OWNER_CHECK]`** `libraries/math/src/processor.rs:59` — Deserializing raw AccountInfo bytes via try_from_slice without visible nearby .owner check
   - Snippet: `let instruction = MathInstruction::try_from_slice(input).unwrap();`
   - Suggested Fix: Verify account.owner == program_id (or expected SPL program ID) before deserializing raw account data.
3. **`[rust-sec:RAW_DESER_WITHOUT_OWNER_CHECK]`** `stake-pool/program/src/processor.rs:3844` — Deserializing raw AccountInfo bytes via try_from_slice without visible nearby .owner check
   - Snippet: `let instruction = StakePoolInstruction::try_from_slice(input)?;`
   - Suggested Fix: Verify account.owner == program_id (or expected SPL program ID) before deserializing raw account data.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo igneous-labs/sanctum-spl-stake-pool`).
2. Reproduce in fresh `/tmp` clone at `81f7e922a4cad340da8347a2ef244445d0cc3e26` with upstream test suite.
3. Fork `igneous-labs/sanctum-spl-stake-pool`, apply minimal fix + regression test, verify 100% green, open clean PR.
