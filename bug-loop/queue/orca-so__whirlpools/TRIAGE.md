# Novel Clean-Room Finding: `orca-so/whirlpools` (`044d082`)

- **Trigger:** `scanner_delta:2026-12-21.2->2026-12-25.1`
- **Scanner Version:** `2026-12-25.1`
- **Novel Findings:** 5

## Evidence
1. **`[rust-sec:RAW_DESER_WITHOUT_OWNER_CHECK]`** `programs/whirlpool/src/pinocchio/instructions/decrease_liquidity.rs:33` — Deserializing raw AccountInfo bytes via try_from_slice without visible nearby .owner check
   - Snippet: `let data = crate::instruction::DecreaseLiquidity::try_from_slice(&data[8..])?;`
   - Suggested Fix: Verify account.owner == program_id (or expected SPL program ID) before deserializing raw account data.
2. **`[rust-sec:RAW_DESER_WITHOUT_OWNER_CHECK]`** `programs/whirlpool/src/pinocchio/instructions/decrease_liquidity_v2.rs:40` — Deserializing raw AccountInfo bytes via try_from_slice without visible nearby .owner check
   - Snippet: `let data = crate::instruction::DecreaseLiquidityV2::try_from_slice(&data[8..])?;`
   - Suggested Fix: Verify account.owner == program_id (or expected SPL program ID) before deserializing raw account data.
3. **`[rust-sec:RAW_DESER_WITHOUT_OWNER_CHECK]`** `programs/whirlpool/src/pinocchio/instructions/increase_liquidity.rs:33` — Deserializing raw AccountInfo bytes via try_from_slice without visible nearby .owner check
   - Snippet: `let data = crate::instruction::IncreaseLiquidity::try_from_slice(&data[8..])?;`
   - Suggested Fix: Verify account.owner == program_id (or expected SPL program ID) before deserializing raw account data.
4. **`[rust-sec:RAW_DESER_WITHOUT_OWNER_CHECK]`** `programs/whirlpool/src/pinocchio/instructions/increase_liquidity_by_token_amounts_v2.rs:44` — Deserializing raw AccountInfo bytes via try_from_slice without visible nearby .owner check
   - Snippet: `let data = crate::instruction::IncreaseLiquidityByTokenAmountsV2::try_from_slice(&data[8..])?;`
   - Suggested Fix: Verify account.owner == program_id (or expected SPL program ID) before deserializing raw account data.
5. **`[rust-sec:RAW_DESER_WITHOUT_OWNER_CHECK]`** `programs/whirlpool/src/pinocchio/instructions/increase_liquidity_v2.rs:39` — Deserializing raw AccountInfo bytes via try_from_slice without visible nearby .owner check
   - Snippet: `let data = crate::instruction::IncreaseLiquidityV2::try_from_slice(&data[8..])?;`
   - Suggested Fix: Verify account.owner == program_id (or expected SPL program ID) before deserializing raw account data.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo orca-so/whirlpools`).
2. Reproduce in fresh `/tmp` clone at `044d08286c12eff1948b78f8cb692bb9e05ebdcd` with upstream test suite.
3. Fork `orca-so/whirlpools`, apply minimal fix + regression test, verify 100% green, open clean PR.
