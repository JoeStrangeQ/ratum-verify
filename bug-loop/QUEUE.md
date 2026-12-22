# Ratum Autonomous Delta Bug-Loop Status

- **Updated:** `2026-12-22T00:12:16.813Z`
- **Scanner Version:** `2026-12-21.2`
- **Model Generation:** `frontier-2026-q4`
- **Last Run:** Checked **33** repos · **23 scanned** · **10 skipped (unchanged SHA)** · **1 novel findings**
- **Stage 2 Escalation Triggers:** `prover_delta:aeyakovenko/lean-svm@32966ce`, `prover_delta:aeyakovenko/percolator-lean@5a6f75c`, `prover_delta:Solizardking/Crust@8e31d17`, `novel_findings:aeyakovenko/percolator-lean(1)`

## Live PQ / TxV2 / Crypto SIMD Radar (5 open PRs)
| SIMD PR | Title | Updated |
| :--- | :--- | :--- |
| [#788](https://github.com/solana-foundation/solana-improvement-documents/pull/788) | SIMD-0788: SHAKE256 Syscall | `2026-12-21` |
| [#784](https://github.com/solana-foundation/solana-improvement-documents/pull/784) | SIMD-0784: Increase TxV1/TxV2 Size Limit to 12288 Bytes | `2026-12-20` |
| [#782](https://github.com/solana-foundation/solana-improvement-documents/pull/782) | SIMD-0782: Q-Day Cutover and Two-Stage Recovery Verify | `2026-12-21` |
| [#781](https://github.com/solana-foundation/solana-improvement-documents/pull/781) | SIMD-0781: PQ Witness Separation and Byte-Weighted Fees | `2026-12-20` |
| [#772](https://github.com/solana-foundation/solana-improvement-documents/pull/772) | SIMD 0772: Post Quantum Consensus Safety | `2026-12-21` |

## Tracked Repositories (33)
| Repo | Track | Mode | Pinned SHA | Last Action | Findings |
| :--- | :--- | :--- | :--- | :--- | ---: |
| [`0xNyk/solana-pq-oracle-quorum`](https://github.com/0xNyk/solana-pq-oracle-quorum) | PQC Oracle | `clone` | `cfd7541` | `scanned (prover_delta)` | 0 |
| [`0xNyk/solana-pq-readiness`](https://github.com/0xNyk/solana-pq-readiness) | PQC Index | `clone` | `ffb6a3d` | `scanned (code_delta:4f657f7->ffb6a3d)` | 15 |
| [`0xNyk/solana-pq-recovery-vault`](https://github.com/0xNyk/solana-pq-recovery-vault) | PQC Vault | `clone` | `1279aa6` | `scanned (prover_delta)` | 0 |
| [`aeyakovenko/lean-svm`](https://github.com/aeyakovenko/lean-svm) | Prover · Lean 4 | `clone` | `32966ce` | `scanned (code_delta:20339d6->32966ce)` | 14 |
| [`aeyakovenko/percolator-antt`](https://github.com/aeyakovenko/percolator-antt) | Prover · AnTT/Rattle | `clone` | `1c1f941` | `scanned (initial_seed)` | 0 |
| [`aeyakovenko/percolator-lean`](https://github.com/aeyakovenko/percolator-lean) | Prover · Lean DSL | `clone` | `5a6f75c` | `scanned (code_delta:952e58c->5a6f75c)` | 14 |
| [`anza-xyz/agave`](https://github.com/anza-xyz/agave) | Core · Validator | `api-watch` | `0b6de5d` | `scanned (code_delta:b2b6b06->0b6de5d)` | 0 |
| [`anza-xyz/kit`](https://github.com/anza-xyz/kit) | Core · Kit v2 SDK | `api-watch` | `f905808` | `scanned (initial_seed)` | 2 |
| [`anza-xyz/pinocchio`](https://github.com/anza-xyz/pinocchio) | Core · Pinocchio | `clone` | `545b17e` | `scanned (prover_delta)` | 0 |
| [`anza-xyz/sbpf`](https://github.com/anza-xyz/sbpf) | Core · sBPF VM | `clone` | `8db5308` | `scanned (initial_seed)` | 0 |
| [`anza-xyz/solana-sdk`](https://github.com/anza-xyz/solana-sdk) | Core · Rust SDK | `clone` | `05d5c16` | `scanned (prover_delta)` | 10 |
| [`blueshift-gg/sbpf`](https://github.com/blueshift-gg/sbpf) | Core · sBPF ASM | `clone` | `66c9cff` | `scanned (scanner_delta:2026-12-21.1->2026-12-21.2)` | 1 |
| [`blueshift-gg/solana-winternitz-vault`](https://github.com/blueshift-gg/solana-winternitz-vault) | PQC Vault | `clone` | `beb312c` | `scanned (prover_delta)` | 4 |
| [`blueshift-gg/vector`](https://github.com/blueshift-gg/vector) | PQC Signing | `clone` | `a4b38f5` | `scanned (prover_delta)` | 5 |
| [`Ellipsis-Labs/phoenix-sdk`](https://github.com/Ellipsis-Labs/phoenix-sdk) | DEX SDK | `clone` | `d722fc1` | `scanned (prover_delta)` | 0 |
| [`emberian/dregg`](https://github.com/emberian/dregg) | Prover · Dregg | `api-watch` | `83908ef` | `scanned (initial_seed)` | 1 |
| [`emberian/trjitt`](https://github.com/emberian/trjitt) | Prover · sBPF JIT | `clone` | `07b430f` | `scanned (scanner_delta:2026-12-21.1->2026-12-21.2)` | 15 |
| [`firedancer-io/firedancer`](https://github.com/firedancer-io/firedancer) | Core · Validator C | `api-watch` | `606260d` | `scanned (code_delta:4e2417a->606260d)` | 0 |
| [`helium/helium-program-library`](https://github.com/helium/helium-program-library) | DePIN | `clone` | `abf491d` | `scanned (prover_delta)` | 15 |
| [`igneous-labs/sanctum-spl-stake-pool`](https://github.com/igneous-labs/sanctum-spl-stake-pool) | LST Protocol | `clone` | `81f7e92` | `scanned (prover_delta)` | 4 |
| [`jito-foundation/restaking`](https://github.com/jito-foundation/restaking) | Restaking | `clone` | `3ca6718` | `scanned (prover_delta)` | 1 |
| [`Kamino-Finance/klend`](https://github.com/Kamino-Finance/klend) | Lending | `clone` | `412225a` | `scanned (prover_delta)` | 0 |
| [`Lightprotocol/light-protocol`](https://github.com/Lightprotocol/light-protocol) | ZK Compression | `api-watch` | `bec7b83` | `scanned (initial_seed)` | 1 |
| [`marinade-finance/marinade-ts-sdk`](https://github.com/marinade-finance/marinade-ts-sdk) | LST SDK | `clone` | `2efdde6` | `scanned (prover_delta)` | 1 |
| [`orca-so/whirlpools`](https://github.com/orca-so/whirlpools) | DEX CLMM | `clone` | `044d082` | `scanned (prover_delta)` | 7 |
| [`pae-labs/Diffo`](https://github.com/pae-labs/Diffo) | Prover · Lean Diff Fuzz | `api-watch` | `4dcbcbe` | `scanned (initial_seed)` | 0 |
| [`pae-labs/Refuto`](https://github.com/pae-labs/Refuto) | Prover · Lean Refuter | `api-watch` | `7fa4b50` | `scanned (initial_seed)` | 0 |
| [`solana-foundation/solana-improvement-documents`](https://github.com/solana-foundation/solana-improvement-documents) | Core · SIMDs | `api-watch` | `a435124` | `scanned (initial_seed)` | 5 |
| [`solana-program/token-2022`](https://github.com/solana-program/token-2022) | Core · SPL Token-2022 | `clone` | `2305000` | `scanned (prover_delta)` | 12 |
| [`Solizardking/Crust`](https://github.com/Solizardking/Crust) | Prover · CRUST | `clone` | `8e31d17` | `scanned (code_delta:431693b->8e31d17)` | 0 |
| [`Squads-Protocol/v4`](https://github.com/Squads-Protocol/v4) | Multisig | `clone` | `8c41b25` | `scanned (prover_delta)` | 3 |
| [`SrMessiSOL/rootbit`](https://github.com/SrMessiSOL/rootbit) | Prover · Rootbit Z3 | `clone` | `ec5fd4d` | `scanned (scanner_delta:2026-12-21.1->2026-12-21.2)` | 1 |
| [`wormhole-foundation/wormhole`](https://github.com/wormhole-foundation/wormhole) | Bridge | `api-watch` | `6c77a63` | `scanned (initial_seed)` | 2 |
