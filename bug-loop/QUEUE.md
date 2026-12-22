# Ratum Autonomous Delta Bug-Loop Status

- **Updated:** `2026-12-22T19:00:35.243Z`
- **Scanner Version:** `2026-12-21.2`
- **Model Generation:** `frontier-2026-q4`
- **Last Run:** Checked **33** repos · **25 scanned** · **8 skipped (unchanged SHA)** · **5 novel findings**
- **Stage 2 Escalation Triggers:** `prover_delta:aeyakovenko/lean-svm@8f80711`, `prover_delta:aeyakovenko/percolator-lean@ff88e13`, `prover_delta:Solizardking/Crust@8e7775e`, `prover_delta:emberian/trjitt@111a40f`, `prover_delta:anza-xyz/sbpf@28af9bd`, `prover_delta:blueshift-gg/sbpf@c8bd520`, `novel_findings:aeyakovenko/lean-svm(2)`, `novel_findings:firedancer-io/firedancer(1)`, `novel_findings:0xNyk/solana-pq-readiness(2)`

## Live PQ / TxV2 / Crypto SIMD Radar (1 open PRs)
| SIMD PR | Title | Updated |
| :--- | :--- | :--- |
| [#772](https://github.com/solana-foundation/solana-improvement-documents/pull/772) | SIMD 0772: Post Quantum Consensus Safety | `2026-12-22` |

## Tracked Repositories (33)
| Repo | Track | Mode | Pinned SHA | Last Action | Findings |
| :--- | :--- | :--- | :--- | :--- | ---: |
| [`0xNyk/solana-pq-oracle-quorum`](https://github.com/0xNyk/solana-pq-oracle-quorum) | PQC Oracle | `clone` | `cfd7541` | `scanned (prover_delta)` | 0 |
| [`0xNyk/solana-pq-readiness`](https://github.com/0xNyk/solana-pq-readiness) | PQC Index | `clone` | `02e669a` | `scanned (code_delta:34751ff->02e669a)` | 15 |
| [`0xNyk/solana-pq-recovery-vault`](https://github.com/0xNyk/solana-pq-recovery-vault) | PQC Vault | `clone` | `1279aa6` | `scanned (prover_delta)` | 0 |
| [`aeyakovenko/lean-svm`](https://github.com/aeyakovenko/lean-svm) | Prover · Lean 4 | `clone` | `8f80711` | `scanned (code_delta:36fa0c3->8f80711)` | 16 |
| [`aeyakovenko/percolator-antt`](https://github.com/aeyakovenko/percolator-antt) | Prover · AnTT/Rattle | `clone` | `1c1f941` | `scanned (initial_seed)` | 0 |
| [`aeyakovenko/percolator-lean`](https://github.com/aeyakovenko/percolator-lean) | Prover · Lean DSL | `clone` | `ff88e13` | `scanned (code_delta:0406e88->ff88e13)` | 15 |
| [`anza-xyz/agave`](https://github.com/anza-xyz/agave) | Core · Validator | `api-watch` | `93cf9a5` | `scanned (code_delta:1336c90->93cf9a5)` | 0 |
| [`anza-xyz/kit`](https://github.com/anza-xyz/kit) | Core · Kit v2 SDK | `api-watch` | `eebc608` | `scanned (code_delta:f905808->eebc608)` | 2 |
| [`anza-xyz/pinocchio`](https://github.com/anza-xyz/pinocchio) | Core · Pinocchio | `clone` | `545b17e` | `scanned (prover_delta)` | 0 |
| [`anza-xyz/sbpf`](https://github.com/anza-xyz/sbpf) | Core · sBPF VM | `clone` | `28af9bd` | `scanned (code_delta:3856390->28af9bd)` | 0 |
| [`anza-xyz/solana-sdk`](https://github.com/anza-xyz/solana-sdk) | Core · Rust SDK | `clone` | `05d5c16` | `scanned (prover_delta)` | 10 |
| [`blueshift-gg/sbpf`](https://github.com/blueshift-gg/sbpf) | Core · sBPF ASM | `clone` | `c8bd520` | `scanned (code_delta:66c9cff->c8bd520)` | 1 |
| [`blueshift-gg/solana-winternitz-vault`](https://github.com/blueshift-gg/solana-winternitz-vault) | PQC Vault | `clone` | `beb312c` | `scanned (prover_delta)` | 4 |
| [`blueshift-gg/vector`](https://github.com/blueshift-gg/vector) | PQC Signing | `clone` | `e23310e` | `scanned (code_delta:a4b38f5->e23310e)` | 5 |
| [`Ellipsis-Labs/phoenix-sdk`](https://github.com/Ellipsis-Labs/phoenix-sdk) | DEX SDK | `clone` | `d722fc1` | `scanned (prover_delta)` | 0 |
| [`emberian/dregg`](https://github.com/emberian/dregg) | Prover · Dregg | `api-watch` | `83908ef` | `scanned (initial_seed)` | 1 |
| [`emberian/trjitt`](https://github.com/emberian/trjitt) | Prover · sBPF JIT | `clone` | `111a40f` | `scanned (code_delta:07b430f->111a40f)` | 7 |
| [`firedancer-io/firedancer`](https://github.com/firedancer-io/firedancer) | Core · Validator C | `api-watch` | `c27b667` | `scanned (code_delta:606260d->c27b667)` | 1 |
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
| [`Solizardking/Crust`](https://github.com/Solizardking/Crust) | Prover · CRUST | `clone` | `8e7775e` | `scanned (code_delta:13011dc->8e7775e)` | 0 |
| [`Squads-Protocol/v4`](https://github.com/Squads-Protocol/v4) | Multisig | `clone` | `8c41b25` | `scanned (prover_delta)` | 3 |
| [`SrMessiSOL/rootbit`](https://github.com/SrMessiSOL/rootbit) | Prover · Rootbit Z3 | `clone` | `ec5fd4d` | `scanned (scanner_delta:2026-12-21.1->2026-12-21.2)` | 1 |
| [`wormhole-foundation/wormhole`](https://github.com/wormhole-foundation/wormhole) | Bridge | `api-watch` | `6c77a63` | `scanned (initial_seed)` | 2 |
