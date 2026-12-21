import { isValidPubkey } from './base58.mjs';
import { DEFAULT_MAINNET_RPC, inspectOnChainProgram } from './rpc.mjs';

export const ALLOWED_PROVENANCE = new Set([
  'LIVE-RPC',
  'CLEAN-ROOM-CI',
  'LOCAL-MEASURED',
  'AUTHOR-REPORTED',
]);

export const ALLOWED_VERIFY_RPCS = new Set([
  DEFAULT_MAINNET_RPC,
  'https://api.devnet.solana.com',
  'https://edgenet.solana.com',
]);

const HEX_SHA256 = /^[0-9a-f]{64}$/i;
const HEX_COMMIT = /^[0-9a-f]{7,40}$/i;

/**
 * Strictly validate a ratum-bench/v1 submission artifact so unverified claims
 * can never slip into the Arena without explicit provenance, pinned commit SHA,
 * reproducer command, and cryptographic ELF hashes.
 */
export async function validateBenchSubmission(payload, options = {}) {
  const { verifyChain = false, rpcUrl = DEFAULT_MAINNET_RPC } = options;
  const errors = [];
  const warnings = [];

  if (!payload || typeof payload !== 'object') {
    return { valid: false, errors: ['Submission must be a JSON object'], warnings };
  }

  if (payload.schema !== 'ratum-bench/v1') {
    errors.push(`Invalid schema "${payload.schema}" (expected "ratum-bench/v1")`);
  }

  if (!ALLOWED_PROVENANCE.has(payload.provenance)) {
    errors.push(
      `Missing or invalid provenance "${payload.provenance}" (expected one of: ${[...ALLOWED_PROVENANCE].join(', ')})`,
    );
  }

  if (payload.provenance === 'CLEAN-ROOM-CI') {
    const ciUrl = payload.source?.ciRunUrl || '';
    if (!/^https:\/\/github\.com\/[^/]+\/[^/]+\/actions\/runs\/\d+/.test(ciUrl)) {
      errors.push('provenance "CLEAN-ROOM-CI" requires a valid GitHub Actions source.ciRunUrl');
    }
  }

  const src = payload.source;
  if (!src || typeof src !== 'object') {
    errors.push('Missing required "source" metadata object ({ repo, commitSha, reproCommand, hardware })');
  } else {
    if (typeof src.repo !== 'string' || !src.repo.trim()) errors.push('source.repo is required');
    if (typeof src.commitSha !== 'string' || !HEX_COMMIT.test(src.commitSha.trim())) {
      errors.push('source.commitSha must be a 7–40 hex Git commit SHA');
    }
    if (typeof src.reproCommand !== 'string' || !src.reproCommand.trim()) {
      errors.push('source.reproCommand is required so anyone can reproduce cleanly');
    }
    if (typeof src.hardware !== 'string' || !src.hardware.trim()) {
      errors.push('source.hardware is required (e.g. "ubuntu-latest x86_64" or "Apple M3 arm64")');
    }
  }

  const entries = Array.isArray(payload.entries) ? payload.entries : [];
  const vmRuns = Array.isArray(payload.vmRuns) ? payload.vmRuns : [];
  if (entries.length === 0 && vmRuns.length === 0) {
    errors.push('Submission must contain at least one entry in entries[] or vmRuns[]');
  }

  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    const prefix = `entries[${i}]`;
    if (!e || typeof e !== 'object') {
      errors.push(`${prefix} must be an object`);
      continue;
    }
    if (typeof e.label !== 'string' || !e.label.trim()) errors.push(`${prefix}.label is required`);
    if (typeof e.elfBytes !== 'number' || e.elfBytes <= 0) errors.push(`${prefix}.elfBytes must be > 0`);
    if (typeof e.instructionSlots !== 'number' || e.instructionSlots < 0) {
      errors.push(`${prefix}.instructionSlots must be >= 0`);
    }
    if (typeof e.sha256 !== 'string' || !HEX_SHA256.test(e.sha256)) {
      errors.push(`${prefix}.sha256 must be a 64-char hex SHA-256 of the canonical ELF`);
    }
    if (e.rpcUrl !== null && e.rpcUrl !== undefined) {
      if (typeof e.rpcUrl !== 'string' || !ALLOWED_VERIFY_RPCS.has(e.rpcUrl)) {
        errors.push(
          `${prefix}.rpcUrl "${e.rpcUrl}" is not an allowlisted Solana RPC (${[...ALLOWED_VERIFY_RPCS].join(', ')})`,
        );
      }
    }
    if (e.programId !== null && e.programId !== undefined) {
      if (!isValidPubkey(e.programId)) {
        errors.push(`${prefix}.programId is not a valid base58 Solana pubkey`);
      } else if (verifyChain) {
        const targetRpc = typeof e.rpcUrl === 'string' && ALLOWED_VERIFY_RPCS.has(e.rpcUrl) ? e.rpcUrl : rpcUrl;
        try {
          const live = await inspectOnChainProgram(e.programId, targetRpc);
          if (live.elf.sha256.toLowerCase() !== String(e.sha256).toLowerCase()) {
            errors.push(
              `${prefix} live on-chain SHA-256 mismatch: expected ${e.sha256}, on-chain is ${live.elf.sha256}`,
            );
          }
          if (live.elf.elfBytes !== e.elfBytes) {
            errors.push(
              `${prefix} live on-chain elfBytes mismatch: expected ${e.elfBytes}, on-chain is ${live.elf.elfBytes}`,
            );
          }
        } catch (err) {
          errors.push(`${prefix} on-chain verification failed: ${err instanceof Error ? err.message : String(err)}`);
        }
      }
    }
  }

  for (let i = 0; i < vmRuns.length; i++) {
    const v = vmRuns[i];
    const prefix = `vmRuns[${i}]`;
    if (!v || typeof v !== 'object') {
      errors.push(`${prefix} must be an object`);
      continue;
    }
    if (typeof v.name !== 'string' || !v.name.trim()) errors.push(`${prefix}.name is required`);
    if (v.relativeToAgave !== null && (typeof v.relativeToAgave !== 'number' || v.relativeToAgave <= 0)) {
      errors.push(`${prefix}.relativeToAgave must be a positive number or null`);
    }
    if (typeof v.corpus !== 'string' || !v.corpus.trim()) errors.push(`${prefix}.corpus is required`);
    if (typeof v.consensusParity !== 'string' || !v.consensusParity.trim()) {
      errors.push(`${prefix}.consensusParity is required`);
    }
    if (typeof v.proofBoundary !== 'string' || !v.proofBoundary.trim()) {
      errors.push(`${prefix}.proofBoundary is required`);
    }
    if (v.provenance && !ALLOWED_PROVENANCE.has(v.provenance)) {
      errors.push(`${prefix}.provenance invalid: ${v.provenance}`);
    }
    if (payload.provenance === 'AUTHOR-REPORTED') {
      warnings.push(`${prefix} (${v.name}) will display as AUTHOR-REPORTED until reproduced in Ratum clean-room CI.`);
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}
