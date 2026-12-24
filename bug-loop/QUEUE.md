# Ratum Autonomous Delta Bug-Loop Status

- **Updated:** `2026-12-24T16:38:30.974Z`
- **Scanner Version:** `2026-12-21.2`
- **Model Generation:** `frontier-2026-q4`
- **Last Run:** Checked **34** repos · **29 scanned** · **5 skipped (unchanged SHA)** · **39 novel findings**
- **Stage 2 Escalation Triggers:** `prover_delta:aeyakovenko/lean-svm@1285f53`, `prover_delta:aeyakovenko/percolator-lean@8da58b8`, `prover_delta:SrMessiSOL/rootbit@8a33acc`, `prover_delta:Solizardking/Crust@9b56255`, `prover_delta:emberian/trjitt@966aca8`, `prover_delta:pae-labs/Refuto@9dc763b`, `prover_delta:anza-xyz/sbpf@a8f6c34`, `prover_delta:blueshift-gg/sbpf@c8bd520`, `novel_findings:aeyakovenko/lean-svm(6)`, `novel_findings:aeyakovenko/percolator-lean(14)`, `novel_findings:Solizardking/Crust(5)`, `novel_findings:emberian/trjitt(1)`, `novel_findings:verse-lab/Lasso(2)`, `novel_findings:solana-foundation/solana-improvement-documents(1)`, `novel_findings:anza-xyz/agave(1)`, `novel_findings:firedancer-io/firedancer(1)`, `novel_findings:0xNyk/solana-pq-readiness(8)`

## Live PQ / TxV2 / Crypto SIMD Radar (1 open PRs)
| SIMD PR | Title | Updated |
| :--- | :--- | :--- |
| [#791](https://github.com/solana-foundation/solana-improvement-documents/pull/791) | SIMD-0791: Increase TxV1 and TxV2 Size Limit to 12 KiB | `2026-12-23` |

## Tracked Repositories (34)
| Repo | Track | Mode | Pinned SHA | Last Action | Findings |
| :--- | :--- | :--- | :--- | :--- | ---: |
| [`0xNyk/solana-pq-oracle-quorum`](https://github.com/0xNyk/solana-pq-oracle-quorum) | PQC Oracle | `clone` | `cfd7541` | `scanned (prover_delta)` | 0 |
| [`0xNyk/solana-pq-readiness`](https://github.com/0xNyk/solana-pq-readiness) | PQC Index | `clone` | `f6630f7` | `scanned (code_delta:ffb6a3d->f6630f7)` | 14 |
| [`0xNyk/solana-pq-recovery-vault`](https://github.com/0xNyk/solana-pq-recovery-vault) | PQC Vault | `clone` | `1279aa6` | `scanned (prover_delta)` | 0 |
| [`aeyakovenko/lean-svm`](https://github.com/aeyakovenko/lean-svm) | Prover · Lean 4 | `clone` | `1285f53` | `scanned (code_delta:32966ce->1285f53)` | 25 |
| [`aeyakovenko/percolator-antt`](https://github.com/aeyakovenko/percolator-antt) | Prover · AnTT/Rattle | `clone` | `1c1f941` | `scanned (initial_seed)` | 0 |
| [`aeyakovenko/percolator-lean`](https://github.com/aeyakovenko/percolator-lean) | Prover · Lean DSL | `clone` | `8da58b8` | `scanned (code_delta:5a6f75c->8da58b8)` | 21 |
| [`anza-xyz/agave`](https://github.com/anza-xyz/agave) | Core · Validator | `api-watch` | `f38fae5` | `scanned (code_delta:0b6de5d->f38fae5)` | 1 |
| [`anza-xyz/kit`](https://github.com/anza-xyz/kit) | Core · Kit v2 SDK | `api-watch` | `68a7650` | `scanned (code_delta:f905808->68a7650)` | 2 |
| [`anza-xyz/pinocchio`](https://github.com/anza-xyz/pinocchio) | Core · Pinocchio | `clone` | `545b17e` | `scanned (prover_delta)` | 0 |
| [`anza-xyz/sbpf`](https://github.com/anza-xyz/sbpf) | Core · sBPF VM | `clone` | `a8f6c34` | `scanned (code_delta:8db5308->a8f6c34)` | 0 |
| [`anza-xyz/solana-sdk`](https://github.com/anza-xyz/solana-sdk) | Core · Rust SDK | `clone` | `939e824` | `scanned (code_delta:05d5c16->939e824)` | 10 |
| [`blueshift-gg/sbpf`](https://github.com/blueshift-gg/sbpf) | Core · sBPF ASM | `clone` | `c8bd520` | `scanned (code_delta:66c9cff->c8bd520)` | 1 |
| [`blueshift-gg/solana-winternitz-vault`](https://github.com/blueshift-gg/solana-winternitz-vault) | PQC Vault | `clone` | `beb312c` | `scanned (prover_delta)` | 4 |
| [`blueshift-gg/vector`](https://github.com/blueshift-gg/vector) | PQC Signing | `clone` | `cff2daf` | `scanned (code_delta:a4b38f5->cff2daf)` | 5 |
| [`Ellipsis-Labs/phoenix-sdk`](https://github.com/Ellipsis-Labs/phoenix-sdk) | DEX SDK | `clone` | `d722fc1` | `scanned (prover_delta)` | 0 |
| [`emberian/dregg`](https://github.com/emberian/dregg) | Prover · Dregg | `api-watch` | `83908ef` | `scanned (initial_seed)` | 1 |
| [`emberian/trjitt`](https://github.com/emberian/trjitt) | Prover · sBPF JIT | `clone` | `966aca8` | `scanned (code_delta:07b430f->966aca8)` | 8 |
| [`firedancer-io/firedancer`](https://github.com/firedancer-io/firedancer) | Core · Validator C | `api-watch` | `b03ce70` | `scanned (code_delta:606260d->b03ce70)` | 1 |
| [`helium/helium-program-library`](https://github.com/helium/helium-program-library) | DePIN | `clone` | `abf491d` | `scanned (prover_delta)` | 15 |
| [`igneous-labs/sanctum-spl-stake-pool`](https://github.com/igneous-labs/sanctum-spl-stake-pool) | LST Protocol | `clone` | `81f7e92` | `scanned (prover_delta)` | 4 |
| [`jito-foundation/restaking`](https://github.com/jito-foundation/restaking) | Restaking | `clone` | `3ca6718` | `scanned (prover_delta)` | 1 |
| [`Kamino-Finance/klend`](https://github.com/Kamino-Finance/klend) | Lending | `clone` | `412225a` | `scanned (prover_delta)` | 0 |
| [`Lightprotocol/light-protocol`](https://github.com/Lightprotocol/light-protocol) | ZK Compression | `api-watch` | `bec7b83` | `scanned (initial_seed)` | 1 |
| [`marinade-finance/marinade-ts-sdk`](https://github.com/marinade-finance/marinade-ts-sdk) | LST SDK | `clone` | `2efdde6` | `scanned (prover_delta)` | 1 |
| [`orca-so/whirlpools`](https://github.com/orca-so/whirlpools) | DEX CLMM | `clone` | `044d082` | `scanned (prover_delta)` | 7 |
| [`pae-labs/Diffo`](https://github.com/pae-labs/Diffo) | Prover · Lean Diff Fuzz | `api-watch` | `4dcbcbe` | `scanned (initial_seed)` | 0 |
| [`pae-labs/Refuto`](https://github.com/pae-labs/Refuto) | Prover · Lean Refuter | `api-watch` | `9dc763b` | `scanned (code_delta:7fa4b50->9dc763b)` | 0 |
| [`solana-foundation/solana-improvement-documents`](https://github.com/solana-foundation/solana-improvement-documents) | Core · SIMDs | `api-watch` | `eeeeb96` | `scanned (code_delta:a435124->eeeeb96)` | 1 |
| [`solana-program/token-2022`](https://github.com/solana-program/token-2022) | Core · SPL Token-2022 | `clone` | `2305000` | `scanned (prover_delta)` | 12 |
| [`Solizardking/Crust`](https://github.com/Solizardking/Crust) | Prover · CRUST | `clone` | `9b56255` | `scanned (code_delta:8e31d17->9b56255)` | 5 |
| [`Squads-Protocol/v4`](https://github.com/Squads-Protocol/v4) | Multisig | `clone` | `8c41b25` | `scanned (prover_delta)` | 3 |
| [`SrMessiSOL/rootbit`](https://github.com/SrMessiSOL/rootbit) | Prover · Rootbit Z3 | `clone` | `8a33acc` | `scanned (code_delta:ec5fd4d->8a33acc)` | 1 |
| [`verse-lab/Lasso`](https://github.com/verse-lab/Lasso) | Prover · Lean LTL | `api-watch` | `221eed6` | `scanned (initial_seed)` | 2 |
| [`wormhole-foundation/wormhole`](https://github.com/wormhole-foundation/wormhole) | Bridge | `api-watch` | `6c77a63` | `scanned (initial_seed)` | 2 |
