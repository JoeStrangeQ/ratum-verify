---
name: ratum-verify
description: Audit any Solana Mainnet/Devnet program or local repo across live RPC, ELF64/PQC forensics, and upstream provers (Lean 4, AnTT/Rattle, Rootbit Z3, trjitt), and auto-generate clean upstream PR/Issue bug-loop packets.
---

# `ratum-verify` — Autonomous Solana Verification & Upstream Bug-Loop Skill

## Core Principles
1. **Always run upstream `main` — never stale forks.** Agents must install or `git pull --ff-only` each prover directly from its canonical upstream repository (`aeyakovenko/lean-svm`, `anthropics/rattle` + `aeyakovenko/svm-antt`, `SrMessiSOL/rootbit`, `emberian/trjitt`, `Solizardking/Crust`).
2. **Every failure produces a clean, reproducible PR/Issue packet.** Using `--bug-loop ./bug-loop-out`, every failed prover emits `ISSUE.md`, `PR_TEMPLATE.md`, and `repro/` pinned to the exact upstream repo & commit SHA.

## Commands

```bash
# 1. Audit any live Solana program (immutability + ELF64 + 0-5 PQC scorecard)
node cli/bin/ratum-verify.mjs check <PROGRAM_ID> --local build/program.so

# 2. Run all installed upstream provers on a repo & emit upstream PR/Issue packets
node cli/bin/ratum-verify.mjs check . --report findings.md --bug-loop ./bug-loop-out
```

## Autonomous Agent Bug-Loop Protocol
When an agent runs `ratum-verify check . --bug-loop ./bug-loop-out`:
1. **Sync upstream provers first:** Ensure local `lean-svm`, `rattle`, `rootbit`, and `trjitt` checkouts are synced to upstream `main` before verifying.
2. **Triage every failure:**
   - **Program bug** (missing signer check, overflow, classical precompile lock-in, mutable upgrade key) → fix the Solana program and re-run until green.
   - **Upstream compiler / prover bug** (valid Solana pattern rejected by verifier or compiler) → inspect `./bug-loop-out/<checker>/ISSUE.md` and `PR_TEMPLATE.md`.
3. **Open a clean upstream PR (never direct-push, never commit build artifacts):**
   - Fork the canonical upstream repo (`gh repo fork <upstream>`), branch cleanly off `main`, apply the minimal fix + positive & rejecting regression tests, run the full upstream test suite, and open the PR using the generated `PR_TEMPLATE.md`.
