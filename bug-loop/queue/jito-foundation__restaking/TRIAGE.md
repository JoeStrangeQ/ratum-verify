# Novel Clean-Room Finding: `jito-foundation/restaking` (`3ca6718`)

- **Trigger:** `scanner_delta:2026-12-21.2->2026-12-25.1`
- **Scanner Version:** `2026-12-25.1`
- **Novel Findings:** 2

## Evidence
1. **`[rust-sec:RAW_DESER_WITHOUT_OWNER_CHECK]`** `restaking_program/src/lib.rs:87` — Deserializing raw AccountInfo bytes via try_from_slice without visible nearby .owner check
   - Snippet: `let instruction = RestakingInstruction::try_from_slice(instruction_data)?;`
   - Suggested Fix: Verify account.owner == program_id (or expected SPL program ID) before deserializing raw account data.
2. **`[rust-sec:RAW_DESER_WITHOUT_OWNER_CHECK]`** `vault_program/src/lib.rs:98` — Deserializing raw AccountInfo bytes via try_from_slice without visible nearby .owner check
   - Snippet: `let instruction = VaultInstruction::try_from_slice(instruction_data)?;`
   - Suggested Fix: Verify account.owner == program_id (or expected SPL program ID) before deserializing raw account data.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo jito-foundation/restaking`).
2. Reproduce in fresh `/tmp` clone at `3ca67182bc6294edf996dc13508555a80bc1fbe1` with upstream test suite.
3. Fork `jito-foundation/restaking`, apply minimal fix + regression test, verify 100% green, open clean PR.
