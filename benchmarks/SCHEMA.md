# Ratum Benchmark Arena — Veracity & Submission Schema (`ratum-bench/v1`)

Every single number displayed in the Ratum Benchmark Arena carries an explicit **Provenance Tier** so engineers can immediately distinguish cryptographically reproduced numbers from self-reported claims:

| Provenance Tier | Meaning | Verification Requirement |
| :--- | :--- | :--- |
| **`LIVE-RPC`** | Dumped & parsed directly from Solana Mainnet JSON-RPC (`auto-sync.mjs`) | Bit-for-bit reproducible via `ratum-verify check <PROGRAM_ID>` |
| **`CLEAN-ROOM-CI`** | Compiled & metered from scratch in public GitHub Actions (`benchmark-arena.yml`) | Pinned upstream commit SHA + public GitHub Actions run URL + ELF SHA-256 |
| **`LOCAL-MEASURED`** | Independently compiled & verified by Ratum on pinned upstream checkout | Pinned commit SHA + exact repro command + ELF SHA-256 |
| **`AUTHOR-REPORTED`** | Published by upstream compiler/VM team; not yet re-executed in Ratum CI | Source URL + pinned commit SHA + repro command (upgrades to `CLEAN-ROOM-CI` once reproduced) |

## Submitting a Benchmark PR (Compilers or VM/JIT Runtimes)

1. Generate a canonical `ratum-bench/v1` file:
   ```bash
   node cli/bin/ratum-verify.mjs bench build/program.so --label "My Program" --cu 735 --out benchmarks/submissions/my-bench.json
   ```
2. Add the required `provenance` and `source` fields (`repo`, `commitSha`, `reproCommand`, `hardware`). External PRs **must** start with `"provenance": "AUTHOR-REPORTED"` unless verified directly against Mainnet RPC (`"LIVE-RPC"`).
3. Validate locally (add `--verify-chain` to cryptographically check on-chain SHA-256 parity):
   ```bash
   node cli/bin/ratum-verify.mjs validate-bench benchmarks/submissions/my-bench.json --verify-chain
   ```
4. Open a PR touching `benchmarks/submissions/`. Our public GitHub Actions gate (`.github/workflows/benchmark-arena.yml`) automatically validates every submission JSON and verifies on-chain SHA-256 parity.
