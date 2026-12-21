# Solana Live Mainnet Bytecode & Q-Day Exposure Report (100 Programs)

- **Synced:** `2026-12-21T16:47:58.312Z` (100% live Solana Mainnet JSON-RPC ELF64 inspection — includes closed-source programs)
- **Immutable (`upgradeAuthority = null`):** **9 / 100** (9%)
- **Mutable Upgrade-Key Exposure:** **91 / 100** (91%)
- **OtterSec Verifiable Build Match:** **9 / 100** (9%)
- **sBPF v3 Adoption:** **14 / 100** (14%)
- **Zero Bytecode & Governance Risk Flags:** **1 / 100**
- **Total Deployed ELF Surface:** **93.34 MiB** (**681.29 SOL** ProgramData rent)

## Honest 0–5 PQC Migration Breakdown
- **`3/5 ZERO-MIGRATION`** (immutable + zero classical crypto in ELF): **9**
- **`2/5 UPGRADE-KEY-RISK`** (clean bytecode, mutable classical upgrade key): **79**
- **`1/5 CURVE-EXPOSED`** (Shor-vulnerable elliptic-curve syscalls in ELF): **3**
- **`0/5 CLASSICAL-LOCKED`** (hardcoded Ed25519/Secp256k1 verification in ELF): **9**
- **`5/5 PQC-NATIVE`** (live on-chain Mainnet PQC): **0** *(2 live Edgenet programs by @nykdotdev pinned in Benchmark Arena)*

## Classical-Locked (`0/5 P0`) Live Mainnet Programs (9)
- **Jupiter v6** (`JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4`) — 2138.5 KiB · sol_secp256k1_recover
- **Pyth Receiver** (`rec5EKMGg6MxZYaMdyBfgwp4d5rB9T1VQH5pJv5LtFJ`) — 470.2 KiB · sol_secp256k1_recover
- **Flash Trade Perps** (`FLASH6Lo6h3iasJKWDs2F8TkW2UKf3s15C8PMGuVfgBn`) — 5894.5 KiB · sol_secp256k1_recover
- **Adrena Perps** (`13gDzEXCdocbj8iAiqrScGo47NiSuYENGsRqi3SEAwet`) — 3622.0 KiB · sol_secp256k1_recover
- **Switchboard On-Demand** (`SBondMDrcV3K4kxZR1HNVT7osZxAHVHgYXL5Ze1oMUv`) — 1040.9 KiB · KeccakSecp256k1, sol_secp256k1_recover
- **Switchboard v2** (`SW1TCH7qEPTdLsDHRgPuMQjbQxKdH2aBStViMFnt64f`) — 382.5 KiB · sol_secp256k1_recover
- **Chainlink Data Feeds** (`cjg3oHmg9uuPsP8D6g29NWvhySJkdYdAo9D25PRbKXJ`) — 516.3 KiB · sol_secp256k1_recover
- **Circle CCTP Message Transmitter** (`CCTPmbSD7gX1bxKPAmg77w8oFzNFpaQiQUWD43TKaecd`) — 601.8 KiB · sol_secp256k1_recover
- **Light Protocol System** (`SySTEM1eSU2p4BGQfQpimFEWWSC1XDFeun3Nqzz3rT7`) — 565.9 KiB · sol_alt_bn128_compression, sol_alt_bn128_group_op

## Curve-Exposed (`1/5 P1`) Live Mainnet Programs (3)
- **SPL Token-2022** (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) — 596.7 KiB · sol_curve_group_op
- **DFlow Aggregator v4** (`DF1ow4tspfHX9JwWJsAb9epbkA8hmpSEAtxXy1V27QBH`) — 2861.6 KiB · sol_curve_multiscalar_mul
- **ZeroFi AMM** (`ZERor4xhbUycZ6gb9ntrhqscUcZmAbQDjEAtCf4hbZY`) — 333.4 KiB · sol_curve_multiscalar_mul
