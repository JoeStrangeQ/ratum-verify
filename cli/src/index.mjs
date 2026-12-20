import fs from 'node:fs';
import path from 'node:path';
import { isValidPubkey } from './base58.mjs';
import { analyzeElf } from './elf.mjs';
import { runLocalProvers } from './provers.mjs';
import { DEFAULT_MAINNET_RPC, inspectOnChainProgram } from './rpc.mjs';

export { analyzeElf, detectSbpfVersion, sha256Hex } from './elf.mjs';
export { DEFAULT_DEVNET_RPC, DEFAULT_MAINNET_RPC, inspectOnChainProgram } from './rpc.mjs';
export { auditLeanHygiene, runLocalProvers } from './provers.mjs';
export { decodeBase58, encodeBase58, isValidPubkey } from './base58.mjs';

/**
 * Build a deterministic, machine-readable Solana Verification & PQC Passport
 * for any Mainnet/Devnet Program ID, local .so binary, or local repository.
 */
export async function buildPassport({
  target,
  rpcUrl = DEFAULT_MAINNET_RPC,
  localElfPath = null,
  runProvers = true,
}) {
  const passport = {
    schema: 'ratum-verify/passport/v1',
    generatedAt: new Date().toISOString(),
    target,
    onChain: null,
    localElf: null,
    parity: null,
    pqc: null,
    provers: [],
    verdict: 'UNKNOWN',
  };

  let elfForProvers = localElfPath;

  if (isValidPubkey(target)) {
    const chain = await inspectOnChainProgram(target, rpcUrl);
    passport.onChain = chain;
    passport.pqc = chain.elf.pqc;
  } else if (fs.existsSync(target) && fs.statSync(target).isFile()) {
    const elf = await analyzeElf(fs.readFileSync(target));
    passport.localElf = { path: path.resolve(target), ...elf };
    passport.pqc = elf.pqc;
    elfForProvers = path.resolve(target);
  } else if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
    if (runProvers) {
      passport.provers = runLocalProvers(target, elfForProvers);
    }
  } else {
    throw new Error(`Target is neither a valid Solana Program ID nor an existing local path: ${target}`);
  }

  if (localElfPath && !passport.localElf) {
    const elf = await analyzeElf(fs.readFileSync(localElfPath));
    passport.localElf = { path: path.resolve(localElfPath), ...elf };
    if (!passport.pqc) passport.pqc = elf.pqc;
  }

  if (passport.onChain && passport.localElf) {
    const match = passport.onChain.elf.sha256 === passport.localElf.sha256;
    passport.parity = {
      sha256Match: match,
      onChainSha256: passport.onChain.elf.sha256,
      localSha256: passport.localElf.sha256,
    };
  }

  const anyProverFailed = passport.provers.some((p) => p.status === 'failed');
  const parityFailed = passport.parity && !passport.parity.sha256Match;
  if (anyProverFailed || parityFailed) {
    passport.verdict = 'FAIL';
  } else if (passport.onChain) {
    passport.verdict = passport.onChain.immutable && passport.pqc?.grade === 'A' ? 'VERIFIED-PQC-IMMUTABLE' : 'AUDITED';
  } else {
    passport.verdict = 'AUDITED';
  }

  return passport;
}
