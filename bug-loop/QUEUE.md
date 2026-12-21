# Ratum Autonomous Delta Bug-Loop Status

- **Updated:** `2026-12-21T21:23:29.519Z`
- **Scanner Version:** `2026-12-21.2`
- **Model Generation:** `frontier-2026-q4`
- **Last Run:** Checked **31** repos · **31 scanned** · **0 skipped (unchanged SHA)** · **57 novel findings**
- **Stage 2 Escalation Triggers:** `prover_delta:aeyakovenko/percolator-lean@952e58c`, `prover_delta:Solizardking/Crust@431693b`, `novel_findings:aeyakovenko/percolator-lean(1)`, `novel_findings:emberian/dregg(1)`, `novel_findings:solana-foundation/solana-improvement-documents(5)`, `novel_findings:anza-xyz/kit(2)`, `novel_findings:anza-xyz/solana-sdk(9)`, `novel_findings:solana-program/token-2022(11)`, `novel_findings:0xNyk/solana-pq-readiness(15)`, `novel_findings:Squads-Protocol/v4(3)`, `novel_findings:orca-so/whirlpools(7)`, `novel_findings:Lightprotocol/light-protocol(1)`, `novel_findings:wormhole-foundation/wormhole(2)`

## Live PQ / TxV2 / Crypto SIMD Radar (5 open PRs)
| SIMD PR | Title | Updated |
| :--- | :--- | :--- |
| [#788](https://github.com/solana-foundation/solana-improvement-documents/pull/788) | SIMD-0788: SHAKE256 Syscall | `2026-12-21` |
| [#784](https://github.com/solana-foundation/solana-improvement-documents/pull/784) | SIMD-0784: Increase TxV1/TxV2 Size Limit to 12288 Bytes | `2026-12-20` |
| [#782](https://github.com/solana-foundation/solana-improvement-documents/pull/782) | SIMD-0782: Q-Day Cutover and Two-Stage Recovery Verify | `2026-12-21` |
| [#781](https://github.com/solana-foundation/solana-improvement-documents/pull/781) | SIMD-0781: PQ Witness Separation and Byte-Weighted Fees | `2026-12-20` |
| [#772](https://github.com/solana-foundation/solana-improvement-documents/pull/772) | SIMD 0772: Post Quantum Consensus Safety | `2026-12-21` |

## Tracked Repositories (31)
| Repo | Track | Mode | Pinned SHA | Last Action | Findings |
| :--- | :--- | :--- | :--- | :--- | ---: |
| [`0xNyk/solana-pq-oracle-quorum`](https://github.com/0xNyk/solana-pq-oracle-quorum) | PQC Oracle | `clone` | `cfd7541` | `scanned (scanner_delta:2026-12-21.1->2026-12-21.2)` | 0 |
| [`0xNyk/solana-pq-readiness`](https://github.com/0xNyk/solana-pq-readiness) | PQC Index | `clone` | `4f657f7` | `scanned (initial_seed)` | 15 |
| [`0xNyk/solana-pq-recovery-vault`](https://github.com/0xNyk/solana-pq-recovery-vault) | PQC Vault | `clone` | `1279aa6` | `scanned (scanner_delta:2026-12-21.1->2026-12-21.2)` | 0 |
| [`aeyakovenko/lean-svm`](https://github.com/aeyakovenko/lean-svm) | Prover · Lean 4 | `clone` | `20339d6` | `scanned (scanner_delta:2026-12-21.1->2026-12-21.2)` | 14 |
| [`aeyakovenko/percolator-antt`](https://github.com/aeyakovenko/percolator-antt) | Prover · AnTT/Rattle | `clone` | `1c1f941` | `scanned (initial_seed)` | 0 |
| [`aeyakovenko/percolator-lean`](https://github.com/aeyakovenko/percolator-lean) | Prover · Lean DSL | `clone` | `952e58c` | `scanned (code_delta:97abf93->952e58c)` | 12 |
| [`anza-xyz/agave`](https://github.com/anza-xyz/agave) | Core · Validator | `api-watch` | `b2b6b06` | `scanned (initial_seed)` | 0 |
| [`anza-xyz/kit`](https://github.com/anza-xyz/kit) | Core · Kit v2 SDK | `api-watch` | `f905808` | `scanned (initial_seed)` | 2 |
| [`anza-xyz/pinocchio`](https://github.com/anza-xyz/pinocchio) | Core · Pinocchio | `clone` | `545b17e` | `scanned (initial_seed)` | 0 |
| [`anza-xyz/sbpf`](https://github.com/anza-xyz/sbpf) | Core · sBPF VM | `clone` | `8db5308` | `scanned (initial_seed)` | 0 |
| [`anza-xyz/solana-sdk`](https://github.com/anza-xyz/solana-sdk) | Core · Rust SDK | `clone` | `05d5c16` | `scanned (initial_seed)` | 10 |
| [`blueshift-gg/sbpf`](https://github.com/blueshift-gg/sbpf) | Core · sBPF ASM | `clone` | `66c9cff` | `scanned (scanner_delta:2026-12-21.1->2026-12-21.2)` | 1 |
| [`blueshift-gg/solana-winternitz-vault`](https://github.com/blueshift-gg/solana-winternitz-vault) | PQC Vault | `clone` | `beb312c` | `scanned (scanner_delta:2026-12-21.1->2026-12-21.2)` | 4 |
| [`blueshift-gg/vector`](https://github.com/blueshift-gg/vector) | PQC Signing | `clone` | `a4b38f5` | `scanned (scanner_delta:2026-12-21.1->2026-12-21.2)` | 5 |
| [`Ellipsis-Labs/phoenix-sdk`](https://github.com/Ellipsis-Labs/phoenix-sdk) | DEX SDK | `clone` | `d722fc1` | `scanned (scanner_delta:2026-12-21.1->2026-12-21.2)` | 0 |
| [`emberian/dregg`](https://github.com/emberian/dregg) | Prover · Dregg | `api-watch` | `83908ef` | `scanned (initial_seed)` | 1 |
| [`emberian/trjitt`](https://github.com/emberian/trjitt) | Prover · sBPF JIT | `clone` | `07b430f` | `scanned (scanner_delta:2026-12-21.1->2026-12-21.2)` | 15 |
| [`firedancer-io/firedancer`](https://github.com/firedancer-io/firedancer) | Core · Validator C | `api-watch` | `4e2417a` | `scanned (initial_seed)` | 0 |
| [`helium/helium-program-library`](https://github.com/helium/helium-program-library) | DePIN | `clone` | `abf491d` | `scanned (scanner_delta:2026-12-21.1->2026-12-21.2)` | 15 |
| [`igneous-labs/sanctum-spl-stake-pool`](https://github.com/igneous-labs/sanctum-spl-stake-pool) | LST Protocol | `clone` | `81f7e92` | `scanned (scanner_delta:2026-12-21.1->2026-12-21.2)` | 4 |
| [`jito-foundation/restaking`](https://github.com/jito-foundation/restaking) | Restaking | `clone` | `3ca6718` | `scanned (scanner_delta:2026-12-21.1->2026-12-21.2)` | 1 |
| [`Kamino-Finance/klend`](https://github.com/Kamino-Finance/klend) | Lending | `clone` | `412225a` | `scanned (initial_seed)` | 0 |
| [`Lightprotocol/light-protocol`](https://github.com/Lightprotocol/light-protocol) | ZK Compression | `api-watch` | `bec7b83` | `scanned (initial_seed)` | 1 |
| [`marinade-finance/marinade-ts-sdk`](https://github.com/marinade-finance/marinade-ts-sdk) | LST SDK | `clone` | `2efdde6` | `scanned (scanner_delta:2026-12-21.1->2026-12-21.2)` | 1 |
| [`orca-so/whirlpools`](https://github.com/orca-so/whirlpools) | DEX CLMM | `clone` | `044d082` | `scanned (initial_seed)` | 7 |
| [`solana-foundation/solana-improvement-documents`](https://github.com/solana-foundation/solana-improvement-documents) | Core · SIMDs | `api-watch` | `a435124` | `scanned (initial_seed)` | 5 |
| [`solana-program/token-2022`](https://github.com/solana-program/token-2022) | Core · SPL Token-2022 | `clone` | `2305000` | `scanned (initial_seed)` | 12 |
| [`Solizardking/Crust`](https://github.com/Solizardking/Crust) | Prover · CRUST | `clone` | `431693b` | `scanned (code_delta:3c946bc->431693b)` | 0 |
| [`Squads-Protocol/v4`](https://github.com/Squads-Protocol/v4) | Multisig | `clone` | `8c41b25` | `scanned (initial_seed)` | 3 |
| [`SrMessiSOL/rootbit`](https://github.com/SrMessiSOL/rootbit) | Prover · Rootbit Z3 | `clone` | `ec5fd4d` | `scanned (scanner_delta:2026-12-21.1->2026-12-21.2)` | 1 |
| [`wormhole-foundation/wormhole`](https://github.com/wormhole-foundation/wormhole) | Bridge | `api-watch` | `6c77a63` | `scanned (initial_seed)` | 2 |
