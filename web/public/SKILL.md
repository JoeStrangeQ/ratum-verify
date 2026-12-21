---
name: ratum
description: Clean-room audit of any Solana Mainnet/Devnet program or repo across live RPC, ELF64/PQC forensics, and upstream provers (Lean 4, AnTT/Rattle, Rootbit Z3, trjitt, Kani, Radar), emitting reproducible upstream PR/Issue bug-loop packets.
---

# `ratum` — Clean-Room Solana Verification & Upstream Bug-Loop Skill

## Non-Negotiable Rules
1. **Clean-room checks ALWAYS — never trust dirty trees or cached artifacts.**
   - Run every verification in a fresh isolated directory (`/tmp/ratum-clean-<ts>` or clean `git worktree` / `git clone --depth 1` pinned to an exact commit SHA).
   - Never rely on pre-built `.so` files, stale `target/` / `.lake/` caches, or uncommitted local patches. Rebuild from scratch and verify bit-for-bit ELF SHA-256 parity against the live on-chain program when deployed.
   - Zero `sorry`, zero custom axioms, zero unpinned git dependencies.
2. **Always run canonical upstream `main` — never stale forks.**
   - Clone or `git pull --ff-only` every prover fresh from upstream (`aeyakovenko/lean-svm`, `anthropics/rattle` + `aeyakovenko/svm-antt`, `SrMessiSOL/rootbit`, `emberian/trjitt`, `Solizardking/Crust`) in a clean checkout with `git status --porcelain` empty.
3. **Every failure emits a clean-room upstream PR/Issue packet.**
   - Run with `--bug-loop ./bug-loop-out` so every failed prover emits `ISSUE.md`, `PR_TEMPLATE.md`, and a standalone `repro/` pinned to the exact upstream repo & commit SHA.

## Commands

```bash
# 0. Start in a fresh clean-room workspace (mandatory)
CLEAN_DIR=$(mktemp -d /tmp/ratum-clean.XXXXXX)
git clone --depth 1 <TARGET_REPO_URL> "$CLEAN_DIR/target"
git clone --depth 1 https://github.com/JoeStrangeQ/ratum-verify.git "$CLEAN_DIR/ratum"

# 1. Audit any live Solana program (immutability + ELF64 + 0-5 PQC scorecard + .so SHA-256 parity)
node "$CLEAN_DIR/ratum/cli/bin/ratum-verify.mjs" check <PROGRAM_ID> --local "$CLEAN_DIR/target/build/program.so"

# 2. Run all upstream provers in clean-room mode & emit upstream PR/Issue packets
node "$CLEAN_DIR/ratum/cli/bin/ratum-verify.mjs" check "$CLEAN_DIR/target" --report "$CLEAN_DIR/findings.md" --bug-loop "$CLEAN_DIR/bug-loop-out"
```

## Autonomous Agent Clean-Room Bug-Loop Protocol
1. **Isolate & sync:** Verify both target repo and upstream provers (`lean-svm`, `rattle`, `rootbit`, `trjitt`) are clean checkouts at exact commit SHAs (`git status --porcelain` empty).
2. **Verify from scratch:** Rebuild binaries/proofs cleanly (no reused caches) and verify bit-for-bit on-chain ELF SHA-256 parity when a Program ID exists.
3. **Triage every failure:**
   - **Program bug** (missing signer/owner check, overflow, classical precompile lock-in, mutable upgrade key) → fix in the program repo and re-run a fresh clean-room pass until green.
   - **Upstream compiler / prover bug** (valid Solana pattern rejected by verifier or compiler) → verify the minimal `repro/` reproduces in a fresh clean-room checkout, then inspect `ISSUE.md` and `PR_TEMPLATE.md`.
4. **Open a clean upstream PR (never direct-push, never commit build artifacts):**
   - Fork the canonical upstream repo (`gh repo fork <upstream>`), branch cleanly off `main`, apply the minimal fix + positive & rejecting regression tests, run the full upstream test suite from scratch, and open the PR using the generated `PR_TEMPLATE.md`.
