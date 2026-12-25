# Novel Clean-Room Finding: `Kamino-Finance/klend` (`412225a`)

- **Trigger:** `scanner_delta:2026-12-21.2->2026-12-25.1`
- **Scanner Version:** `2026-12-25.1`
- **Novel Findings:** 1

## Evidence
1. **`[rust-sec:ANCHOR_INIT_IF_NEEDED]`** `programs/klend/src/handlers/handler_enqueue_to_withdraw.rs:242` — Anchor init_if_needed attribute can enable re-initialization / account-takeover attacks if not guarded
   - Snippet: `#[account(init_if_needed,`
   - Suggested Fix: Replace init_if_needed with explicit init + separate update instruction, or enforce strict discriminator/owner checks.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo Kamino-Finance/klend`).
2. Reproduce in fresh `/tmp` clone at `412225a7feb01dde9eca7bb282279b21228ae595` with upstream test suite.
3. Fork `Kamino-Finance/klend`, apply minimal fix + regression test, verify 100% green, open clean PR.
