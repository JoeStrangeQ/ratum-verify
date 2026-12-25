# Ratum Autonomous Delta Bug-Loop Status

- **Updated:** `2026-12-25T18:18:57.928Z`
- **Scanner Version:** `2026-12-25.1`
- **Model Generation:** `frontier-2026-q4`
- **Last Run:** Checked **34** repos · **34 scanned** · **0 skipped (unchanged SHA)** · **23 novel findings**
- **Stage 2 Escalation Triggers:** `prover_delta:aeyakovenko/lean-svm@f047c16`, `prover_delta:aeyakovenko/percolator-lean@be0d1cf`, `prover_delta:SrMessiSOL/rootbit@45fe002`, `prover_delta:Solizardking/Crust@6818c82`, `prover_delta:emberian/trjitt@45c342b`, `novel_findings:emberian/trjitt(2)`, `novel_findings:blueshift-gg/sbpf(1)`, `novel_findings:anza-xyz/solana-sdk(5)`, `novel_findings:Kamino-Finance/klend(1)`, `novel_findings:orca-so/whirlpools(5)`, `novel_findings:igneous-labs/sanctum-spl-stake-pool(3)`, `novel_findings:jito-foundation/restaking(2)`, `novel_findings:helium/helium-program-library(4)`

## Live PQ / TxV2 / Crypto SIMD Radar (1 open PRs)
| SIMD PR | Title | Updated |
| :--- | :--- | :--- |
| [#791](https://github.com/solana-foundation/solana-improvement-documents/pull/791) | SIMD-0791: Increase TxV1 and TxV2 Size Limit to 12 KiB | `2026-12-25` |

## Tracked Repositories (34)
| Repo | Track | Mode | Pinned SHA | Last Action | Findings |
| :--- | :--- | :--- | :--- | :--- | ---: |
| [`0xNyk/solana-pq-oracle-quorum`](https://github.com/0xNyk/solana-pq-oracle-quorum) | PQC Oracle | `clone` | `cfd7541` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 0 |
| [`0xNyk/solana-pq-readiness`](https://github.com/0xNyk/solana-pq-readiness) | PQC Index | `clone` | `fdf85de` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 14 |
| [`0xNyk/solana-pq-recovery-vault`](https://github.com/0xNyk/solana-pq-recovery-vault) | PQC Vault | `clone` | `1279aa6` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 0 |
| [`aeyakovenko/lean-svm`](https://github.com/aeyakovenko/lean-svm) | Prover · Lean 4 | `clone` | `f047c16` | `scanned (code_delta:b9a13f7->f047c16)` | 25 |
| [`aeyakovenko/percolator-antt`](https://github.com/aeyakovenko/percolator-antt) | Prover · AnTT/Rattle | `clone` | `1c1f941` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 0 |
| [`aeyakovenko/percolator-lean`](https://github.com/aeyakovenko/percolator-lean) | Prover · Lean DSL | `clone` | `be0d1cf` | `scanned (code_delta:208e192->be0d1cf)` | 20 |
| [`anza-xyz/agave`](https://github.com/anza-xyz/agave) | Core · Validator | `api-watch` | `f38fae5` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 1 |
| [`anza-xyz/kit`](https://github.com/anza-xyz/kit) | Core · Kit v2 SDK | `api-watch` | `68a7650` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 2 |
| [`anza-xyz/pinocchio`](https://github.com/anza-xyz/pinocchio) | Core · Pinocchio | `clone` | `545b17e` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 0 |
| [`anza-xyz/sbpf`](https://github.com/anza-xyz/sbpf) | Core · sBPF VM | `clone` | `a8f6c34` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 0 |
| [`anza-xyz/solana-sdk`](https://github.com/anza-xyz/solana-sdk) | Core · Rust SDK | `clone` | `939e824` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 15 |
| [`blueshift-gg/sbpf`](https://github.com/blueshift-gg/sbpf) | Core · sBPF ASM | `clone` | `c8bd520` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 2 |
| [`blueshift-gg/solana-winternitz-vault`](https://github.com/blueshift-gg/solana-winternitz-vault) | PQC Vault | `clone` | `beb312c` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 4 |
| [`blueshift-gg/vector`](https://github.com/blueshift-gg/vector) | PQC Signing | `clone` | `cff2daf` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 5 |
| [`Ellipsis-Labs/phoenix-sdk`](https://github.com/Ellipsis-Labs/phoenix-sdk) | DEX SDK | `clone` | `d722fc1` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 0 |
| [`emberian/dregg`](https://github.com/emberian/dregg) | Prover · Dregg | `api-watch` | `83908ef` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 1 |
| [`emberian/trjitt`](https://github.com/emberian/trjitt) | Prover · sBPF JIT | `clone` | `45c342b` | `scanned (code_delta:5be8e7b->45c342b)` | 10 |
| [`firedancer-io/firedancer`](https://github.com/firedancer-io/firedancer) | Core · Validator C | `api-watch` | `4f0b9ce` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 1 |
| [`helium/helium-program-library`](https://github.com/helium/helium-program-library) | DePIN | `clone` | `abf491d` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 21 |
| [`igneous-labs/sanctum-spl-stake-pool`](https://github.com/igneous-labs/sanctum-spl-stake-pool) | LST Protocol | `clone` | `81f7e92` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 7 |
| [`jito-foundation/restaking`](https://github.com/jito-foundation/restaking) | Restaking | `clone` | `3ca6718` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 3 |
| [`Kamino-Finance/klend`](https://github.com/Kamino-Finance/klend) | Lending | `clone` | `412225a` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 1 |
| [`Lightprotocol/light-protocol`](https://github.com/Lightprotocol/light-protocol) | ZK Compression | `api-watch` | `bec7b83` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 1 |
| [`marinade-finance/marinade-ts-sdk`](https://github.com/marinade-finance/marinade-ts-sdk) | LST SDK | `clone` | `2efdde6` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 1 |
| [`orca-so/whirlpools`](https://github.com/orca-so/whirlpools) | DEX CLMM | `clone` | `044d082` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 12 |
| [`pae-labs/Diffo`](https://github.com/pae-labs/Diffo) | Prover · Lean Diff Fuzz | `api-watch` | `4dcbcbe` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 0 |
| [`pae-labs/Refuto`](https://github.com/pae-labs/Refuto) | Prover · Lean Refuter | `api-watch` | `9dc763b` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 0 |
| [`solana-foundation/solana-improvement-documents`](https://github.com/solana-foundation/solana-improvement-documents) | Core · SIMDs | `api-watch` | `eeeeb96` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 1 |
| [`solana-program/token-2022`](https://github.com/solana-program/token-2022) | Core · SPL Token-2022 | `clone` | `2305000` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 12 |
| [`Solizardking/Crust`](https://github.com/Solizardking/Crust) | Prover · CRUST | `clone` | `6818c82` | `scanned (code_delta:70cb54b->6818c82)` | 5 |
| [`Squads-Protocol/v4`](https://github.com/Squads-Protocol/v4) | Multisig | `clone` | `8c41b25` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 3 |
| [`SrMessiSOL/rootbit`](https://github.com/SrMessiSOL/rootbit) | Prover · Rootbit Z3 | `clone` | `45fe002` | `scanned (code_delta:8a33acc->45fe002)` | 1 |
| [`verse-lab/Lasso`](https://github.com/verse-lab/Lasso) | Prover · Lean LTL | `api-watch` | `221eed6` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 2 |
| [`wormhole-foundation/wormhole`](https://github.com/wormhole-foundation/wormhole) | Bridge | `api-watch` | `6c77a63` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 2 |
