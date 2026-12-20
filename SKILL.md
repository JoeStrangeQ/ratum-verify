---
name: ratum-verify
description: Audit any Solana Mainnet/Devnet program or local sBPF ELF for immutability, canonical SHA-256 parity, syscall surface, Post-Quantum Cryptography (PQC) readiness, and multi-prover formal verification (Lean 4, AnTT/Rattle, Rootbit Z3, trjitt).
---

# `ratum-verify` — Solana Program Verification & PQC-Readiness Skill

Use this skill whenever a user or agent wants to:
1. Verify whether a live Solana program is **immutable** (`upgradeAuthority == null`) and matches a local `.so` build **bit-for-bit** (canonical ELF64 SHA-256).
2. Inspect a Solana program's **sBPF version, `.text` instruction slots, writable `.data`/`.bss` bytes, and exact syscall surface** (works across sBPF v0, v1, v2, and v3 via both `.dynsym` and Murmur3 `.text` decoding).
3. Audit **Post-Quantum Cryptography (PQC) readiness** — detecting hardcoded `Ed25519SigVerify`, `KeccakSecp256k1`, `Secp256r1SigVerify` precompiles or `sol_secp256k1_recover` / `alt_bn128` calls vs. pure native `isSigner` / PDA delegation (compatible with Blueshift Vector's ML-DSA-44, Falcon-512, Winternitz, and XMSS).
4. Run available **formal proof checkers** in a local repo (`Lean 4` hygiene + `lake build`, `AnTT/Rattle` `antt check --no-cache`, `Rootbit` Z3 `rootbit verify`, and `emberian/trjitt` ELF + dual-ISA JIT verification).

## Commands

```bash
# Audit any live Solana Mainnet program (immutability + ELF + syscalls + PQC grade)
node cli/bin/ratum-verify.mjs check <PROGRAM_ID>

# Compare a live Mainnet program against a local compiled .so binary
node cli/bin/ratum-verify.mjs check <PROGRAM_ID> --local build/program.so --passport passport.json

# Audit a local .so binary offline (zero RPC calls)
node cli/bin/ratum-verify.mjs pqc path/to/program.so --json

# Run auto-detected formal provers & hygiene checks on a local repo
node cli/bin/ratum-verify.mjs check . --json

# Use a custom or private Solana RPC endpoint
node cli/bin/ratum-verify.mjs check <PROGRAM_ID> --rpc https://your-private-rpc.example
```

## Interpreting PQC Grades
- **Grade A (`PQC-READY`)**: Zero hardcoded Ed25519/Secp256k1/Secp256r1 precompiles and zero `sol_secp256k1_recover` / `alt_bn128` syscalls. Signing delegates purely to Solana's native `isSigner` / PDA checks, so PQC signers (e.g., Blueshift Vector PDA authorities) work without modifying the program.
- **Grade B (`REVIEW-CURVE-OPS`)**: No hardcoded signature precompiles, but invokes elliptic-curve syscalls (`sol_curve_*`). Inspect whether curve ops are used for authentication or non-auth math.
- **Grade C (`CLASSICAL-LOCKED`)**: Embeds `Ed25519SigVerify`, `KeccakSecp256k1`, `Secp256r1SigVerify`, or `sol_secp256k1_recover` / `alt_bn128`. Requires program migration/upgrade for post-quantum security.

## Trust Boundaries
- Static ELF + syscall analysis proves the absence of hardcoded classical precompile keys and syscalls in the binary, not dynamic CPI targets passed at runtime.
- On-chain RPC checks trust the configured Solana RPC endpoint (override with `--rpc` for self-hosted/private nodes).
- Formal verification results reflect the sound scope of each underlying checker (`lean-svm`, `AnTT/Rattle`, `Rootbit Z3`, `trjitt`).
