<div align="center">

# Ratum

### Audits don't scale. Prove your Solana code — and fix the provers that break.

**Universal, zero-dependency Solana sBPF verifier, honest Post-Quantum (PQC) scorecard, and autonomous multi-prover bug-loop engine.**

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-10b981.svg)](LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/CLI_Deps-0-10b981.svg)](cli/package.json)
[![Node 18+](https://img.shields.io/badge/Node-18%2B-10b981.svg)](cli/package.json)
[![Auto-Sync 6h](https://img.shields.io/badge/Mainnet_Sync-Every_6h-10b981.svg)](.github/workflows/auto-sync.yml)
[![Provers](https://img.shields.io/badge/Provers_%26_Tools-18-10b981.svg)](web/src/data/provers.ts)

[Quickstart](#quickstart) · [0–5 PQC Scorecard](#honest-05-pqc-migration-scorecard) · [Live Mainnet Exposure (100 Programs)](index/MAINNET_EXPOSURE.md) · [Recursive Bug Loop](#the-recursive-bug-loop) · [18 Provers & Tools](#supported-provers-compilers--auditors-18) · [Agent Skill](SKILL.md)

</div>

---

## Why Ratum Exists

$150K PDF audits take six weeks, go stale on the very next commit, and cannot keep up with AI-accelerated contract deployment or incoming Post-Quantum (Q-Day) upgrade-key threats.

**Ratum** is an Apache-2.0 open-source public good built for **every** Solana builder — whether you write in **Rust / Pinocchio / Anchor**, **Lean 4 (`lean-svm`)**, **Anthropic AnTT / Rattle (`svm-antt`)**, **Rootbit (Z3)**, or **CRUST**:

1. **Works on *any* Solana Program ID or `.so` binary in 3 seconds** — zero language lock-in, zero npm dependencies, zero wallet required.
2. **Runs every installed prover directly from upstream `main`** (never stale forks) — and when a prover chokes on real production code, automatically emits a clean upstream `ISSUE.md`, `PR_TEMPLATE.md`, and `repro/` packet so you (or your AI agent) can **fix the prover retroactively for the whole ecosystem**.
3. **Auto-updates every 6 hours without manual input** — re-scanning Solana Mainnet RPC for program upgrades, authority burns, and PQC score shifts alongside live commits from key Solana PQC & prover repos.

---

## Quickstart

### 1. Audit Any Live Solana Program (Zero npm Dependencies)

```bash
git clone https://github.com/JoeStrangeQ/ratum-verify.git
cd ratum-verify

# Live Mainnet audit: immutability, upgrade governance, OtterSec, ELF64, syscalls, bytecode risks & PQC score
node cli/bin/ratum-verify.mjs check raTm2F2agsf3k66D9daJbbF65LcdYvopt166dasnWGe

# Verify bit-for-bit SHA-256 parity between live Mainnet ELF and your local build
node cli/bin/ratum-verify.mjs check <PROGRAM_ID> --local build/program.so --passport passport.json

# Use a custom / private Solana RPC endpoint
node cli/bin/ratum-verify.mjs check <PROGRAM_ID> --rpc https://your-private-rpc.example
```

### 2. Run All Installed Upstream Provers + Emit Upstream Bug-Loop Packets

```bash
# Auto-detects Lean 4, AnTT/Rattle, Rootbit Z3, trjitt, Kani, Radar + supply-chain + Edgenet TxV2 / off-curve source audit
# Computes Dual-Layer Metered 0-100 Scorecard (60 on-chain + 30 source TxV2/PQ + 10 reserved active PQC)
# Emits structured ISSUE.md + PR_TEMPLATE.md + repro/ per failed upstream prover
node cli/bin/ratum-verify.mjs check . --report findings.md --bug-loop ./bug-loop-out
```

### 2b. Agnostic Benchmark Arena (`ratum-bench/v1`)

Compare **any** Solana `.so` binaries or live Program IDs (ELF bytes, `.text` sBPF slots, syscalls, Mainnet rent SOL, PQC score, optional `--cu`), then import the resulting JSON directly into the interactive **Benchmark Arena** at **`https://ratum.xyz`** (alongside the Layer B VM/JIT Arena comparing Agave JIT vs Rattlesnake vs `trjitt` vs Firedancer):

```bash
node cli/bin/ratum-verify.mjs bench build/program.so TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA --cu 735 --out bench.json
```

### 2c. Optional Continuous Bug-Mining Mode (`mine`)

> **⚠️ Token & Compute Warning:** Continuous bug-mining runs bounded multi-round adversarial passes on **your own machine & LLM account** (zero compute on Ratum). Always start with a hard cap (`--rounds 3` to `5`) — default `check` remains single-pass.

```bash
node cli/bin/ratum-verify.mjs mine . --rounds 5 --out ./bug-mining-out
```

Writes a persistent `MINING_LOG.md` + `MINING_LOG.json` deduplicating previously surfaced findings and rotating across 5 adversarial angles so agents compound coverage across rounds, model upgrades, and upstream prover commits.

### 3. Install as an AI Agent Skill (`SKILL.md`)

Works natively in **Claude Code, Cursor, Codex, Antigravity, and OpenClaw**:

```bash
curl -fsSL https://ratum.xyz/SKILL.md -o ~/.agents/skills/ratum/SKILL.md
```

### 4. Drop-In GitHub Actions Verification Gate

```yaml
- name: Ratum (ELF + Governance + PQC + Multi-Prover)
  run: |
    git clone --depth 1 https://github.com/JoeStrangeQ/ratum-verify.git /tmp/rv
    node /tmp/rv/cli/bin/ratum-verify.mjs check <PROGRAM_ID> \
      --local build/program.so \
      --passport passport.json \
      --report findings.md \
      --bug-loop ./bug-loop-out
```

### 5. Run the Verification Desktop Web App Locally

```bash
cd web && npm install && npm run dev
```

---

## Live Mainnet Snapshot (100 Programs · 93.34 MiB · 681.29 SOL Rent)

Auto-synced every 6h from live Solana Mainnet JSON-RPC (`cli/scripts/auto-sync.mjs`) — full exposure report in [`index/MAINNET_EXPOSURE.md`](index/MAINNET_EXPOSURE.md) and raw dataset in [`index/mainnet-index.json`](index/mainnet-index.json):
- **91 / 100 (91%)** mutable upgrade authority (`9 / 100` immutable) · **9 / 100 (9%)** OtterSec verifiable build · **14 / 100 (14%)** sBPF v3
- **9 `0/5 CLASSICAL-LOCKED`** (Jupiter v6, Pyth, Circle CCTP, Chainlink, Switchboard On-Demand/v2, Flash, Adrena, Light Protocol) · **3 `1/5 CURVE-EXPOSED`** (SPL Token-2022, DFlow, ZeroFi) · **79 `2/5 UPGRADE-KEY-RISK`** · **9 `3/5 ZERO-MIGRATION`** · **0 `5/5` on Mainnet** *(2 live Edgenet `5/5 PQC-NATIVE` builds pinned in Arena)*

| Program | ELF Size | ISA | Toolchain | Upgrade Authority | OtterSec | PQC Score | Bytecode Risk Flags |
|---|---:|---|---|---|---|---|---|
| **Ratum Vault** | `9,880 B` | `sBPF v3` | Lean 4 (`lean-svm`) | `BURNED` | No | **`3/5` ZERO-MIGRATION** | **`0` (`CLEAN`)** |
| **SPL Token** | `108.6 KiB` | `sBPF v0` | Rust / Pinocchio | `BURNED` | Yes ✓ | **`3/5` ZERO-MIGRATION** | `WRITABLE_GLOBALS`, `PANIC_SURFACE` |
| **Squads v4** | `980.2 KiB` | `sBPF v0` | Rust / Anchor | `BURNED` | No | **`3/5` ZERO-MIGRATION** | `WRITABLE_GLOBALS`, `PANIC_SURFACE` |
| **OpenBook v2** | `1,011.7 KiB` | `sBPF v0` | Rust / Anchor | `SPL-GOVERNANCE` | No | `2/5` UPGRADE-KEY-RISK | `WRITABLE_GLOBALS`, `PANIC_SURFACE` |
| **Kamino Lending** | `2.44 MiB` | `sBPF v0` | Rust / Anchor | `SYS-AUTH (EOA/PDA)` | Yes ✓ | `2/5` UPGRADE-KEY-RISK | `SYSTEM_OWNED_UPGRADE_AUTH`, `WRITABLE_GLOBALS`, `PANIC_SURFACE` |
| **SPL Token-2022** | `596.7 KiB` | `sBPF v0` | Rust / Native sBPF | `SYS-AUTH (EOA/PDA)` | Yes ✓ | **`1/5` CURVE-EXPOSED** | `INTROSPECTION_SURFACE`, `PDA_LOOP_CU_RISK`, `WRITABLE_GLOBALS` |
| **Jupiter v6** | `2.07 MiB` | `sBPF v3` | Stripped sBPF v3 | `SYS-AUTH (EOA/PDA)` | No | **`0/5` CLASSICAL-LOCKED** | `SYSTEM_OWNED_UPGRADE_AUTH`, `PDA_LOOP_CU_RISK`, `WRITABLE_GLOBALS` |
| **Pyth Receiver** | `470.2 KiB` | `sBPF v0` | Rust / Anchor | `SYS-AUTH (EOA/PDA)` | No | **`0/5` CLASSICAL-LOCKED** | `SYSTEM_OWNED_UPGRADE_AUTH`, `PDA_LOOP_CU_RISK`, `WRITABLE_GLOBALS` |

> **Key Live Findings across 27 Top Mainnet Programs:**
> - **0 / 27** earn `5/5 PQC-NATIVE` (post-quantum signing is not yet active on Solana Mainnet L1).
> - **Only 1 / 27** (`Ratum Vault`) passes with **0 bytecode & governance risk flags**.
> - **Only 5 / 27** currently have a passing OtterSec verifiable build.
> - **18 / 27** have clean `isSigner` bytecode but remain exposed to a **mutable Ed25519 upgrade authority**.

---

## Honest 0–5 PQC Migration Scorecard

Solana Mainnet L1 transactions are still signed with Ed25519 today — so claiming any non-PQC program is "Quantum-Safe (A+)" is dishonest. Ratum grades **migration readiness** honestly:

| Score | Tier | Status | Meaning |
|---|---|---|---|
| **`5/5`** | `P5` | `PQC-NATIVE` | Actively verifies post-quantum signatures on-chain (e.g., Blueshift Vector ML-DSA-44 / Falcon-512 / Winternitz / XMSS). |
| **`3/5`** | `P3` | `ZERO-MIGRATION` | **Max achievable on Mainnet today without on-chain PQC:** immutable (`upgradeAuthority = null`) + zero hardcoded classical crypto in ELF. Still Ed25519-gated at L1 today, but inherits L1 or Vector PQC with zero redeployment. |
| **`2/5`** | `P2` | `UPGRADE-KEY-RISK` | Bytecode delegates cleanly to native `isSigner`, **but** a mutable Ed25519 upgrade authority is a quantum program-takeover vector. |
| **`1/5`** | `P1` | `CURVE-EXPOSED` | Invokes elliptic-curve or ElGamal syscalls vulnerable to Shor's algorithm — requires cryptographic review. |
| **`0/5`** | `P0` | `CLASSICAL-LOCKED` | Hardcodes `Ed25519SigVerify`, `KeccakSecp256k1`, `Secp256r1SigVerify`, `sol_secp256k1_recover`, or `alt_bn128` directly inside the ELF — remains broken even after L1 upgrades to PQC. |

---

## 5-Layer Verification Architecture

1. **Layer 1 — Pure-JS ELF64 sBPF Forensics (`cli/src/elf.mjs`):**
   - Canonical ELF64 boundary trimming (strips trailing RPC zero padding for bit-for-bit local `.so` SHA-256 parity).
   - Decodes exact Solana syscalls across **all sBPF versions (`v0`–`v3`)** using both `.dynsym` AND direct `.text` `0x85` Murmur3-32 hash decoding.
   - Measures `.text` instruction slots, `.rodata` size, writable `.data`/`.bss` globals, ELF relocations, toolchain fingerprint, and **6 static bytecode risk heuristics** (`ARBITRARY_CPI_SURFACE`, `INTROSPECTION_SURFACE`, `PDA_LOOP_CU_RISK`, `WRITABLE_GLOBALS`, `PANIC_SURFACE`, `CU_BRANCHING`).
2. **Layer 2 — On-Chain Governance & Verifiable Build Audit (`cli/src/rpc.mjs`):**
   - Supports BPF Loader v1, v2, v3 (Upgradeable), and v4.
   - Resolves the live owner of `upgradeAuthority` (`BURNED`, `SPL-GOVERNANCE`, `SQUADS-MULTISIG`, `PROGRAM-PDA`, or `SYS-AUTH (EOA/PDA)`).
   - Queries OtterSec verifiable build status (`https://verify.osec.io/status/<PROGRAM_ID>`).
3. **Layer 3 — Zero-Dep Supply-Chain Audit (`cli/src/provers.mjs`):**
   - Flags unpinned floating-branch `git =` dependencies (missing `rev`/`tag`) in `Cargo.toml` and `lakefile.toml`, detects custom `build.rs` compile-time scripts, and runs `cargo audit` when installed.
4. **Layer 4 — Upstream Multi-Prover Runner (`cli/src/provers.mjs`):**
   - Runs installed upstream provers directly from their canonical `main` repos, pinning each run to exact upstream repo, tool `--version`, and git commit SHA.
5. **Layer 5 — Deterministic Passport & Recursive Bug Loop (`--passport` / `--bug-loop`):**
   - Emits `passport.json`, `findings.md`, and clean upstream PR/Issue packets (`ISSUE.md`, `PR_TEMPLATE.md`, `repro/`).

---

## The Recursive Bug Loop

```text
  Your Solana Program (.so / repo)
               │
               ▼
  ratum-verify check . --bug-loop ./bug-loop-out
               │
       ┌───────┴───────┐
       ▼               ▼
  Program Bug     Prover / Compiler Gap (on upstream main)
  Fix contract    Auto-emits ISSUE.md + PR_TEMPLATE.md + repro/
  & re-verify     Fork upstream → Add regression test → Open PR
```

### Real Upstream Fixes Already Produced by This Loop
- **[`SrMessiSOL/rootbit` PR #2](https://github.com/SrMessiSOL/rootbit/pull/2)** — Added `clockvar` support to Z3 verifier + `--equivalence` entry loader (fixed `mov64 imm` on `SysvarC1ock` word 3).
- **[`SrMessiSOL/rootbit` PR #3](https://github.com/SrMessiSOL/rootbit/pull/3)** — Exposed SPL Token `delegate_option` (`160`) and `close_authority_option` (`217`) to block Trojan token accounts.
- **[`SrMessiSOL/rootbit` Issue #4](https://github.com/SrMessiSOL/rootbit/issues/4)** — Documented 3-seed PDA & 64-bit `lddw` `--equivalence` gaps, Z3 `pubkey` stores for `Init`, and `O(1)` stored-bump PDA CU.
- **[`JoeStrangeQ/ratum` Issue #1](https://github.com/JoeStrangeQ/ratum/issues/1)** — Tracked `lean-svm#60` (`--certify-strict` `fillTable`) and upstream `[init]` import narrowing.

---

## Supported Provers, Compilers & Auditors (18)

| Category | Tools Tracked & Supported |
|---|---|
| **Proof-First Solana Compilers** | **Lean 4 + `lean-svm`**, **Anthropic AnTT / Rattle + `svm-antt`**, **Rootbit 2.5 (Z3)**, **CRUST (`Solizardking/Crust`)**, **Sated / Pinocchio** |
| **Independent Proof Kernels** | **Lean 4 C++ (`leanchecker --fresh`)**, **`nanoda` (Rust)**, **`lean4lean`**, **`con-leche` (Lean FRO)**, **`con-ron` (Aeneas Rust)** |
| **Rust Formal Verifiers** | **Kani (AWS CBMC)**, **Verus (SMT)**, **Aeneas (Rust → Lean 4)**, **Formal Land `coq-of-rust` (Rocq)**, **Certora SCP / Lusterna** |
| **Runtime, JIT, Fuzzing & Hygiene** | **`emberian/trjitt` (Dual-ISA sBPF JIT)**, **Auditware Radar**, **`for-all-dev/forensics`**, **Trident + LiteSVM**, **Blueshift Vector (PQC)** |

---

## Autonomous Zero-Manual-Input Sync

[`.github/workflows/auto-sync.yml`](.github/workflows/auto-sync.yml) runs [`cli/scripts/auto-sync.mjs`](cli/scripts/auto-sync.mjs) every **6 hours**:
1. Re-scans all 27 indexed Mainnet programs directly via Solana RPC (detecting ELF upgrades, authority burns, and PQC score shifts).
2. Pulls latest commits & stars from 10 key-figure Solana PQC & prover repositories (`blueshift-gg/vector`, `blueshift-gg/solana-winternitz-vault`, `blueshift-gg/sbpf`, `aeyakovenko/lean-svm`, `aeyakovenko/svm-antt`, `aeyakovenko/percolator-rattle`, `anthropics/rattle`, `SrMessiSOL/rootbit`, `Solizardking/Crust`, `emberian/trjitt`).
3. Commits updates **only** when real on-chain or repository changes occur.

---

## Testing & Verification

```bash
# Run all CLI unit tests (base58, ELF64 sBPF v3, PQC precompile detection, Lean hygiene, supply-chain audit, bug-loop packets)
cd cli && npm test

# Type-check & build the web desktop app
cd web && npm install && npm run build
```

## Honest Trust Boundaries

- Static ELF scanning proves the absence of hardcoded classical precompile addresses and syscalls inside the binary, not dynamic CPI targets supplied at runtime.
- `SYS-AUTH (EOA/PDA)` indicates a System-owned (`1111...`, 0-byte) upgrade authority, which can be either a single Ed25519 hot keypair or an off-curve Squads v4 vault PDA — always inspect custody governance separately.
- Live RPC checks trust your configured RPC endpoint (override via `--rpc` in the CLI or the RPC popover in the web app).

## License

Apache-2.0 — free to fork, audit, embed in CI, and build on forever. Built by [Ratum](https://ratum.xyz) (`@ratum_xyz`).
