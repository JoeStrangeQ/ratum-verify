# Canonical Apples-to-Apples Solana Compiler Corpus (`benchmarks/corpus`)

Comparing a `880 B` bare token transfer against a `980 KiB` multisig is **not** an apples-to-apples compiler benchmark. This corpus defines **5 identical minimal Solana instructions** (same account layout, wire format, error codes, and rejection semantics) so any compiler (**Lean 4 `lean-svm`**, **Rootbit**, **AnTT/Rattle**, **CRUST**, **Pinocchio**, **Anchor**) can be measured fairly in clean-room CI:

| # | Instruction | Exact Scope |
| :--- | :--- | :--- |
| 1 | `dispatch_signer` | 8-byte discriminator + verify `accounts[0].is_signer == true` (measures pure entrypoint floor) |
| 2 | `pda_init` | `sol_create_program_address` + 81-byte state init with discriminator & owner pubkey |
| 3 | `vault_withdraw` | Ratum v0.2 81-byte SPL Token vault withdraw (`Clock` timelock + owner signer + SPL Token CPI + Trojan delegate/close-authority checks) |
| 4 | `checked_u128_swap` | Constant-product `u128` mul-div with overflow & zero-output rejection |
| 5 | `pqc_hash_verify` | Tight SHA-256 / Winternitz hash chain loop (zero classical Ed25519/Secp256k1 precompiles) |

Every clean-room CI run records:
- Exact Agave/LiteSVM/Mollusk **CU** (success + rejection paths)
- Canonical trimmed **ELF bytes**, **`.text` sBPF slots**, **syscalls**, and **SHA-256**
- Pinned upstream compiler **commit SHA** & public GitHub Actions **run URL**
