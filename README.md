# Ratum Verify (`ratum-verify`)

**Universal Solana sBPF program verifier, immutability checker, Post-Quantum Cryptography (PQC) readiness auditor, and multi-prover passport toolkit.**

Apache-2.0 open-source public good by [Ratum](https://ratum.xyz) — built for *every* Solana builder (Rust / Pinocchio / Anchor, Lean 4 `lean-svm`, Anthropic AnTT / Rattle, Rootbit Z3, and AI coding agents).

## What It Does

1. **On-Chain & ELF64 sBPF Forensics (works on *any* Solana Program ID or `.so`):**
   - Dumps live Program / ProgramData ELF via JSON-RPC (Loader v1, v2, v3 Upgradeable, v4).
   - Verifies `upgradeAuthority == null` (immutability) and bit-for-bit canonical ELF SHA-256 parity against local `.so` builds.
   - Extracts exact sBPF version (v0–v3), `.text` instruction slots, writable `.data`/`.bss` bytes, and **exact Solana syscalls** (supports both `.dynsym` and sBPF v3 Murmur3 `.text` decoding with zero native dependencies).
2. **Post-Quantum Cryptography (PQC) Readiness Audit:**
   - Scans binaries for hardcoded `Ed25519SigVerify`, `KeccakSecp256k1`, `Secp256r1SigVerify` precompiles and `sol_secp256k1_recover` / `alt_bn128` syscalls.
   - Grades programs `A` (`PQC-READY` — pure native `isSigner` / PDA delegation compatible with Blueshift Vector ML-DSA-44 / Falcon-512 / Winternitz / XMSS), `B` (`REVIEW-CURVE-OPS`), or `C` (`CLASSICAL-LOCKED`).
3. **Pluggable Multi-Prover Runner:**
   - Auto-detects and runs Lean 4 (`lean-hygiene`, `lake build`), Anthropic AnTT/Rattle (`antt check --no-cache`), Rootbit 2.5 (`rootbit verify`), and `emberian/trjitt` (`bench-mainnet --exec --full`).
4. **Agent Skill (`SKILL.md`) + Ratum Desktop Web App (`web/`):**
   - Drop-in `SKILL.md` for Claude Code, Cursor, Codex, Antigravity, and CI.
   - Browser-native inspector + live 12-program Mainnet PQC & Immutability Index (`index/mainnet-index.json`).

## Quickstart

```bash
# CLI (zero npm dependencies, Node 18+)
node cli/bin/ratum-verify.mjs check raTm2F2agsf3k66D9daJbbF65LcdYvopt166dasnWGe

# Run CLI unit tests
cd cli && npm test

# Run Web App locally
cd web && npm install && npm run dev
```

## License
Apache-2.0
