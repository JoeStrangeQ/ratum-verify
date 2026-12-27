# Ratum Autonomous Delta Bug-Loop Status

- **Updated:** `2026-12-27T05:12:06.734Z`
- **Scanner Version:** `2026-12-25.1`
- **Model Generation:** `frontier-2026-q4`
- **Last Run:** Checked **35** repos · **5 scanned** · **30 skipped (unchanged SHA)** · **2 novel findings**
- **Stage 2 Escalation Triggers:** `prover_delta:aeyakovenko/lean-svm@a7d72d0`, `prover_delta:aeyakovenko/lean-svm-jit@1e990a4`, `prover_delta:Solizardking/Crust@eeb1c2c`, `prover_delta:emberian/trjitt@60f8e76`, `novel_findings:aeyakovenko/lean-svm(1)`, `novel_findings:emberian/trjitt(1)`

## Live PQ / TxV2 / Crypto SIMD Radar (1 open PRs)
| SIMD PR | Title | Updated |
| :--- | :--- | :--- |
| [#791](https://github.com/solana-foundation/solana-improvement-documents/pull/791) | SIMD-0791: Increase TxV1 and TxV2 Size Limit to 12 KiB | `2026-12-25` |

## Tracked Repositories (35)
| Repo | Track | Mode | Pinned SHA | Last Action | Findings |
| :--- | :--- | :--- | :--- | :--- | ---: |
| [`0xNyk/solana-pq-oracle-quorum`](https://github.com/0xNyk/solana-pq-oracle-quorum) | PQC Oracle | `clone` | `748e1fb` | `scanned (code_delta:cfd7541->748e1fb)` | 0 |
| [`0xNyk/solana-pq-readiness`](https://github.com/0xNyk/solana-pq-readiness) | PQC Index | `clone` | `d4daba8` | `scanned (code_delta:7539753->d4daba8)` | 14 |
| [`0xNyk/solana-pq-recovery-vault`](https://github.com/0xNyk/solana-pq-recovery-vault) | PQC Vault | `clone` | `1279aa6` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 0 |
| [`aeyakovenko/lean-svm`](https://github.com/aeyakovenko/lean-svm) | Prover · Lean 4 | `clone` | `a7d72d0` | `scanned (code_delta:3ce73c7->a7d72d0)` | 25 |
| [`aeyakovenko/lean-svm-jit`](https://github.com/aeyakovenko/lean-svm-jit) | Prover · Lean JIT | `api-watch` | `1e990a4` | `scanned (code_delta:15ff460->1e990a4)` | 0 |
| [`aeyakovenko/percolator-antt`](https://github.com/aeyakovenko/percolator-antt) | Prover · AnTT/Rattle | `clone` | `1c1f941` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 0 |
| [`aeyakovenko/percolator-lean`](https://github.com/aeyakovenko/percolator-lean) | Prover · Lean DSL | `clone` | `8504f03` | `scanned (code_delta:ee48b34->8504f03)` | 20 |
| [`anza-xyz/agave`](https://github.com/anza-xyz/agave) | Core · Validator | `api-watch` | `f38fae5` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 1 |
| [`anza-xyz/kit`](https://github.com/anza-xyz/kit) | Core · Kit v2 SDK | `api-watch` | `68a7650` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 2 |
| [`anza-xyz/pinocchio`](https://github.com/anza-xyz/pinocchio) | Core · Pinocchio | `clone` | `545b17e` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 0 |
| [`anza-xyz/sbpf`](https://github.com/anza-xyz/sbpf) | Core · sBPF VM | `clone` | `a8f6c34` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 0 |
| [`anza-xyz/solana-sdk`](https://github.com/anza-xyz/solana-sdk) | Core · Rust SDK | `clone` | `939e824` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 15 |
| [`blueshift-gg/sbpf`](https://github.com/blueshift-gg/sbpf) | Core · sBPF ASM | `clone` | `881451e` | `scanned (code_delta:c8bd520->881451e)` | 2 |
| [`blueshift-gg/solana-winternitz-vault`](https://github.com/blueshift-gg/solana-winternitz-vault) | PQC Vault | `clone` | `beb312c` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 4 |
| [`blueshift-gg/vector`](https://github.com/blueshift-gg/vector) | PQC Signing | `clone` | `cff2daf` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 5 |
| [`Ellipsis-Labs/phoenix-sdk`](https://github.com/Ellipsis-Labs/phoenix-sdk) | DEX SDK | `clone` | `d722fc1` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 0 |
| [`emberian/dregg`](https://github.com/emberian/dregg) | Prover · Dregg | `api-watch` | `83908ef` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 1 |
| [`emberian/trjitt`](https://github.com/emberian/trjitt) | Prover · sBPF JIT | `clone` | `60f8e76` | `scanned (code_delta:c8d25d7->60f8e76)` | 18 |
| [`firedancer-io/firedancer`](https://github.com/firedancer-io/firedancer) | Core · Validator C | `api-watch` | `4f0b9ce` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 1 |
| [`helium/helium-program-library`](https://github.com/helium/helium-program-library) | DePIN | `clone` | `abf491d` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 21 |
| [`igneous-labs/sanctum-spl-stake-pool`](https://github.com/igneous-labs/sanctum-spl-stake-pool) | LST Protocol | `clone` | `81f7e92` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 7 |
| [`jito-foundation/restaking`](https://github.com/jito-foundation/restaking) | Restaking | `clone` | `3ca6718` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 3 |
| [`Kamino-Finance/klend`](https://github.com/Kamino-Finance/klend) | Lending | `clone` | `412225a` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 1 |
| [`Lightprotocol/light-protocol`](https://github.com/Lightprotocol/light-protocol) | ZK Compression | `api-watch` | `bec7b83` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 1 |
| [`marinade-finance/marinade-ts-sdk`](https://github.com/marinade-finance/marinade-ts-sdk) | LST SDK | `clone` | `2efdde6` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 1 |
| [`orca-so/whirlpools`](https://github.com/orca-so/whirlpools) | DEX CLMM | `clone` | `044d082` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 12 |
| [`pae-labs/Diffo`](https://github.com/pae-labs/Diffo) | Prover · Lean Diff Fuzz | `api-watch` | `61790c6` | `scanned (code_delta:4dcbcbe->61790c6)` | 0 |
| [`pae-labs/Refuto`](https://github.com/pae-labs/Refuto) | Prover · Lean Refuter | `api-watch` | `5abbb99` | `scanned (code_delta:9dc763b->5abbb99)` | 0 |
| [`solana-foundation/solana-improvement-documents`](https://github.com/solana-foundation/solana-improvement-documents) | Core · SIMDs | `api-watch` | `eeeeb96` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 1 |
| [`solana-program/token-2022`](https://github.com/solana-program/token-2022) | Core · SPL Token-2022 | `clone` | `2305000` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 12 |
| [`Solizardking/Crust`](https://github.com/Solizardking/Crust) | Prover · CRUST | `clone` | `eeb1c2c` | `scanned (code_delta:3c7cf77->eeb1c2c)` | 5 |
| [`Squads-Protocol/v4`](https://github.com/Squads-Protocol/v4) | Multisig | `clone` | `8c41b25` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 3 |
| [`SrMessiSOL/rootbit`](https://github.com/SrMessiSOL/rootbit) | Prover · Rootbit Z3 | `clone` | `edb5bdb` | `scanned (code_delta:33beeb1->edb5bdb)` | 1 |
| [`verse-lab/Lasso`](https://github.com/verse-lab/Lasso) | Prover · Lean LTL | `api-watch` | `221eed6` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 2 |
| [`wormhole-foundation/wormhole`](https://github.com/wormhole-foundation/wormhole) | Bridge | `api-watch` | `6c77a63` | `scanned (scanner_delta:2026-12-21.2->2026-12-25.1)` | 2 |
