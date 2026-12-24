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
4. **Minimal Human Audit Surface & Anti-Vacuity (`Impl/` + `Audit/` vs `Proofs/`, `lean-svm#128` + `pae-labs/Refuto`):**
   - For Lean 4 / AnTT programs, strictly isolate tiny declarative `Impl/` + human-readable `Audit/` promises (with 1-to-1 `*NV` non-vacuity existential witnesses) away from machine-checked `Proofs/`.
   - Never import `Proofs/` or `LeanSVM.Verify.*` inside `Impl/` or `Audit/`, and reject vacuous `True` / `False ->` promises. On Linux CI (`bwrap`), run **`pae-labs/Refuto`** (`refuto test . --steps hypotheses`) to catch contradictory hypotheses via fresh Lean kernel replay, pair executable Lean models with **`pae-labs/Diffo`** differential fuzzing, and certify multi-transaction temporal safety & fair liveness (timelocks, PQ recovery, anti-bricking) with **`verse-lab/Lasso`**.

## Commands

```bash
# 0. Start in a fresh clean-room workspace (mandatory)
CLEAN_DIR=$(mktemp -d /tmp/ratum-clean.XXXXXX)
git clone --depth 1 <TARGET_REPO_URL> "$CLEAN_DIR/target"
git clone --depth 1 https://github.com/JoeStrangeQ/ratum-verify.git "$CLEAN_DIR/ratum"

# 1. Audit any live Solana program (immutability + ELF64 + 0-5 PQC scorecard + .so SHA-256 parity)
node "$CLEAN_DIR/ratum/cli/bin/ratum-verify.mjs" check <PROGRAM_ID> --local "$CLEAN_DIR/target/build/program.so"

# 2. Run all upstream provers + Edgenet TxV2 / off-curve source audit & emit upstream PR/Issue packets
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

## Optional Mode: Continuous Bug-Mining (`--mine` / Persistent Adversarial Loop)
Agent-driven bug discovery is **probabilistic** — an agent can miss an invariant on Pass 1 and catch it on Pass 12, on a newer model, or after an upstream prover update. By default, `ratum` runs a **single clean-room pass**. Developers may explicitly opt into **Continuous Bug-Mining Mode** to converge toward higher coverage over time:

> **⚠️ TOKEN & COMPUTE CONSUMPTION WARNING:** Continuous Bug-Mining runs multiple adversarial rounds and **consumes significant LLM tokens and local CPU on YOUR account** (zero compute runs on Ratum). **NEVER activate this mode without explicit user opt-in and a hard cap** (`max_rounds`, `max_hours`, or a fixed USD/token budget). Stop immediately when the cap is hit and checkpoint all green findings via ZTS.

### Self-Improving Mining Loop Protocol (Opt-In Only)
1. **Confirm hard budget upfront:** Ask the user for `max_rounds` (recommended starter: `3–5`) and/or a token/USD ceiling before starting Round 1.
2. **Maintain persistent memory (`MINING_LOG.md` + `MINING_LOG.json`):** Record `{round, model, targetSha, proverShas, angle, hypothesis, outcome}` in your local workspace (never commit into third-party upstream PRs). Before each new round, read `MINING_LOG.md` so the agent **never wastes tokens repeating already-exhausted hypotheses**.
3. **Rotate adversarial angles across rounds:**
   - **Angle 1:** Live ELF / PQC / upgrade-governance & Edgenet TxV2 / off-curve source audit.
   - **Angle 2:** Account confusion, PDA seed collisions, signer/owner/delegate/close-authority Trojan paths.
   - **Angle 3:** Arithmetic overflow, rounding bias, dust/zero-amount edge cases, CPI re-entrancy & privilege escalation.
   - **Angle 4:** Cross-prover differential checks (`lean-svm` vs `AnTT` vs `Rootbit Z3` vs `trjitt` vs `Kani` vs `Radar` + `pae-labs/Refuto` vacuity refutation + `pae-labs/Diffo` model-vs-runtime fuzzing + `verse-lab/Lasso` multi-tx LTL liveness) — any disagreement surfaces either a program bug, a vacuous spec, a liveness deadlock, or an upstream prover bug.
   - **Angle 5:** Re-sync canonical upstream prover `main` checkouts (`git pull --ff-only`) and re-mine when a new prover commit or newer LLM model drops.
4. **Zero-hallucination gate:** Only promote a surfaced hypothesis into `MINING_LOG.md` or `--bug-loop` PR packets after reproducing it cleanly from scratch (`0 sorry`, failing test, or minimal standalone repro).

```bash
# Optional bounded CLI bug-mining loop (tracks novel findings across rounds in MINING_LOG.md)
node "$CLEAN_DIR/ratum/cli/bin/ratum-verify.mjs" mine "$CLEAN_DIR/target" --rounds 5 --out "$CLEAN_DIR/mining-out"
```
