# ratum-verify

Check any Solana program: who can upgrade it, what is in its bytecode, whether it matches your build, and whether its proofs actually run. Apache-2.0, Node 18+, no npm dependencies.

[Website](https://ratum.xyz) · [Mainnet report](index/MAINNET_EXPOSURE.md) · [Agent skill](SKILL.md)

## Quickstart

```bash
git clone https://github.com/JoeStrangeQ/ratum-verify.git
cd ratum-verify

# Inspect a live program
node cli/bin/ratum-verify.mjs check raTm2F2agsf3k66D9daJbbF65LcdYvopt166dasnWGe

# Check that the live program is exactly your build
node cli/bin/ratum-verify.mjs check <PROGRAM_ID> --local build/program.so

# Run the proof tools a repository uses
node cli/bin/ratum-verify.mjs check path/to/repo --report report.md
```

## Verdicts

| Verdict | Meaning | Exit code |
|---|---|---|
| `PASS` | Something was verified, and nothing failed | 0 |
| `FAIL` | A check ran and found a problem | 1 |
| `NOT RUN` | Nothing was verified, or a check the project needs did not run | 0, or 2 with `--strict` |

- A tool that is missing, crashes or times out is `NOT RUN`, never a pass or a fail, and the reason is printed.
- For a live program, `PASS` means its bytes match your local file, or OtterSec has a verified build. It does not mean the program is safe.
- For a repository, `PASS` means its proofs or proof tool ran and passed. It does not mean the theorems say anything useful: read the statements.
- Pattern scans are listed separately as "worth a look". They are leads for a person to check, not bugs, and never change the verdict.

In CI, use `--strict` so that a missing tool fails the job.

## What it runs

| Target | Checks |
|---|---|
| Any repository | Unpinned git dependencies; post-quantum source patterns |
| Lean 4 | `lake build`; `sorry`, `axiom`, `unsafe`, `native_decide` scan; [Refuto](https://github.com/pae-labs/Refuto) on Linux |
| Rust | [Kani](https://github.com/model-checking/kani) if the project has Kani proofs; `cargo audit`; [Radar](https://github.com/Auditware/radar); risky-pattern scan |
| AnTT / Rootbit | [`antt check`](https://github.com/anthropics/rattle); [`rootbit verify`](https://github.com/SrMessiSOL/rootbit) |
| Live program | Match against your local build; OtterSec verified build |

External tools run only if you have installed them. [Diffo](https://github.com/pae-labs/Diffo) projects are detected but reported as `NOT RUN`, because Diffo needs a unit name from you.

Other commands: `pqc` (post-quantum readiness only), `bench` and `validate-bench` (see [`benchmarks/SCHEMA.md`](benchmarks/SCHEMA.md)).

## Post-quantum readiness score (0–5)

Solana Mainnet L1 transactions are still signed with Ed25519 today — so claiming any non-PQC program is "Quantum-Safe (A+)" is dishonest. Ratum grades **migration readiness** honestly:

| Score | Tier | Status | Meaning |
|---|---|---|---|
| **`5/5`** | `P5` | `PQC-NATIVE` | Actively verifies post-quantum signatures on-chain (e.g., Blueshift Vector ML-DSA-44 / Falcon-512 / Winternitz / XMSS). |
| **`3/5`** | `P3` | `ZERO-MIGRATION` | **Max achievable on Mainnet today without on-chain PQC:** immutable (`upgradeAuthority = null`) + zero hardcoded classical crypto in ELF. Still Ed25519-gated at L1 today, but inherits L1 or Vector PQC with zero redeployment. |
| **`2/5`** | `P2` | `UPGRADE-KEY-RISK` | Bytecode delegates cleanly to native `isSigner`, **but** a mutable Ed25519 upgrade authority is a quantum program-takeover vector. |
| **`1/5`** | `P1` | `CURVE-EXPOSED` | Invokes elliptic-curve or ElGamal syscalls vulnerable to Shor's algorithm — requires cryptographic review. |
| **`0/5`** | `P0` | `CLASSICAL-LOCKED` | Hardcodes `Ed25519SigVerify`, `KeccakSecp256k1`, `Secp256r1SigVerify`, `sol_secp256k1_recover`, or `alt_bn128` directly inside the ELF — remains broken even after L1 upgrades to PQC. |

## Quantum readiness rankings

The Quantum window on [ratum.xyz](https://ratum.xyz) ranks Solana projects using the checks and scores published by [nyk](https://github.com/0xNyk) at [solpq.xyz](https://solpq.xyz) (MIT). We copy the scores and do not recalculate them. The page loads the live feed and falls back to a weekly copy in [`web/public/solpq.json`](web/public/solpq.json).

- Wallets, SDKs and apps are ranked separately from programs and tools, because the two are scored differently.
- These scores (0-100) are about source code and test runs. Our own 0-5 score above is about the program that is live on mainnet.

## Mainnet data

[`web/public/index.json`](web/public/index.json) (served at [ratum.xyz/index.json](https://ratum.xyz/index.json)) covers 100 mainnet programs and is refreshed weekly. The summary is in [`index/MAINNET_EXPOSURE.md`](index/MAINNET_EXPOSURE.md).

## Upstream fixes that came out of this
- **[`SrMessiSOL/rootbit` PR #2](https://github.com/SrMessiSOL/rootbit/pull/2)** — Added `clockvar` support to Z3 verifier + `--equivalence` entry loader (fixed `mov64 imm` on `SysvarC1ock` word 3).
- **[`SrMessiSOL/rootbit` PR #3](https://github.com/SrMessiSOL/rootbit/pull/3)** — Exposed SPL Token `delegate_option` (`160`) and `close_authority_option` (`217`) to block Trojan token accounts.
- **[`SrMessiSOL/rootbit` Issue #4](https://github.com/SrMessiSOL/rootbit/issues/4)** — Documented 3-seed PDA & 64-bit `lddw` `--equivalence` gaps, Z3 `pubkey` stores for `Init`, and `O(1)` stored-bump PDA CU.
- **[`JoeStrangeQ/ratum` Issue #1](https://github.com/JoeStrangeQ/ratum/issues/1)** — Tracked `lean-svm#60` (`--certify-strict` `fillTable`) and upstream `[init]` import narrowing.

## Limits

- Static ELF scanning proves the absence of hardcoded classical precompile addresses and syscalls inside the binary, not dynamic CPI targets supplied at runtime.
- `SYS-AUTH (EOA/PDA)` indicates a System-owned (`1111...`, 0-byte) upgrade authority, which can be either a single Ed25519 hot keypair or an off-curve Squads v4 vault PDA — always inspect custody governance separately.
- Live RPC checks trust your configured RPC endpoint (override via `--rpc` in the CLI or the RPC popover in the web app).

## Development

```bash
cd cli && npm test
cd web && npm ci && npm run build
```

## License

Apache-2.0
