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
3. **Report verdicts exactly as printed.**
   - `PASS`: something was verified and nothing failed. `FAIL`: a check ran and found a problem. `NOT RUN`: nothing was verified, or a needed check did not run. Never describe `NOT RUN` as a pass.
   - Pattern matches listed under "Worth a look" are leads, not bugs. Reproduce one before calling it a bug.
   - `--bug-loop ./bug-loop-out` writes draft issue and PR files for each failed proof tool. Rule out a bug in the checked program before sending one.
4. **Minimal Human Audit Surface (`Impl/` + `Audit/` vs `Proofs/`, `lean-svm#128` pattern):**
   - For Lean 4 / AnTT programs, strictly isolate tiny declarative `Impl/` + human-readable `Audit/` promises (with 1-to-1 `*NV` non-vacuity existential witnesses) away from machine-checked `Proofs/`.
   - Never import `Proofs/` or `LeanSVM.Verify.*` inside `Impl/` or `Audit/`, and reject vacuous `True` / `False ->` promises. Humans audit only `Impl + Audit`; agents churn out `Proofs/` verified under `[propext, Classical.choice, Quot.sound]`.

## Commands

```bash
# 0. Start in a fresh clean-room workspace (mandatory)
CLEAN_DIR=$(mktemp -d /tmp/ratum-clean.XXXXXX)
git clone --depth 1 <TARGET_REPO_URL> "$CLEAN_DIR/target"
git clone --depth 1 https://github.com/JoeStrangeQ/ratum-verify.git "$CLEAN_DIR/ratum"

# 1. Audit any live Solana program (immutability + ELF64 + 0-5 PQC scorecard + .so SHA-256 parity)
node "$CLEAN_DIR/ratum/cli/bin/ratum-verify.mjs" check <PROGRAM_ID> --local "$CLEAN_DIR/target/build/program.so"

# 2. Run the proof tools the repo uses, plus source pattern scans (add --strict to exit 2 on NOT RUN)
node "$CLEAN_DIR/ratum/cli/bin/ratum-verify.mjs" check "$CLEAN_DIR/target" --report "$CLEAN_DIR/findings.md" --bug-loop "$CLEAN_DIR/bug-loop-out"

# 3. Benchmark any .so binaries or live Program IDs into ratum-bench/v1 JSON (importable at https://ratum.xyz)
node "$CLEAN_DIR/ratum/cli/bin/ratum-verify.mjs" bench "$CLEAN_DIR/target/build/program.so" <PROGRAM_ID> --out "$CLEAN_DIR/bench.json"
```

## Autonomous Agent Clean-Room Bug-Loop Protocol
1. **Isolate & sync:** Verify both target repo and upstream provers (`lean-svm`, `rattle`, `rootbit`, `trjitt`) are clean checkouts at exact commit SHAs (`git status --porcelain` empty).
2. **Verify from scratch:** Rebuild binaries/proofs cleanly (no reused caches) and verify bit-for-bit on-chain ELF SHA-256 parity when a Program ID exists.
3. **Triage every failure:**
   - **Program bug** (missing signer/owner check, overflow, classical precompile lock-in, mutable upgrade key) → fix in the program repo and re-run a fresh clean-room pass until green.
   - **Upstream compiler / prover bug** (valid Solana pattern rejected by verifier or compiler) → verify the minimal `repro/` reproduces in a fresh clean-room checkout, then inspect `ISSUE.md` and `PR_TEMPLATE.md`.
4. **Open a clean upstream PR (never direct-push, never commit build artifacts):**
   - Fork the canonical upstream repo (`gh repo fork <upstream>`), branch cleanly off `main`, apply the minimal fix + positive & rejecting regression tests, run the full upstream test suite from scratch, and open the PR using the generated `PR_TEMPLATE.md`.

## Zeno's Task Scheduler (ZTS) for Proofs & Prover Fixes
Apply ZTS to every multi-step verification, proof port, or upstream prover patch so agents never stall on monolithic proofs or discard green work:
1. **Estimate first (`< 30m` fast-path):** Write down the estimated agent-hours before starting. Anything under ~30 minutes (ELF/PQC audit, single-lemma proof, minimal repro), execute directly in clean-room mode.
2. **Bisect anything `> 2h` into real, zero-`sorry` lemmas (never stubs):**
   - **Half 1:** A real, used simplifying lemma, shared invariant, or minimal clean-room reproducer that makes the rest easy — **never a stub, never `sorry`, never a custom axiom**. If there is no natural simplifier, Half 1 is the **riskiest piece** landed as a verified lemma or passing regression test.
   - **Half 2:** Everything remaining.
3. **Land Half 1 first:** Commit/checkpoint Half 1 the moment it passes clean-room checks (`0 sorry`, standard axioms, full test suite green) *before* touching Half 2.
4. **Recurse:** Re-estimate Half 2 after Half 1 lands and bisect again if still `> 2h`. If Half 1 overruns its budget, bisect Half 1 instead of brute-forcing.
5. **Checkpoints, not cancellation:** At every budget/time boundary, save everything that passes clean-room checks (`0 sorry`) and re-estimate the rest. Nothing verified is discarded.
6. **Calibration log (`ZTS.md`):** Keep `ZTS.md` in your own repo (or `./bug-loop-out/ZTS.md` — **never commit `ZTS.md` into third-party upstream PRs**) logging: `Task | Initial Est | Split | Actual Time & LOC | Re-Est After Half 1`. Seed priors: **~2× underestimate** on unfamiliar provers/compilers, **~0.5–1×** when threading an existing proved pattern.
