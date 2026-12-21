import { encodeBase58, isValidPubkey } from './base58.mjs';
import { analyzeElf, evaluatePqc } from './elf.mjs';

export const DEFAULT_MAINNET_RPC = 'https://api.mainnet-beta.solana.com';
export const DEFAULT_DEVNET_RPC = 'https://api.devnet.solana.com';

const LOADER_V3 = 'BPFLoaderUpgradeab1e11111111111111111111111';
const LOADER_V2 = 'BPFLoader2111111111111111111111111111111111';
const LOADER_V1 = 'BPFLoader1111111111111111111111111111111111';
const LOADER_V4 = 'LoaderV411111111111111111111111111111111111';
const SYSTEM_PROGRAM = '11111111111111111111111111111111';
const SQUADS_V4 = 'SQDS4ep65T869zMMBKyuUq6aD6EgTu8psMjkvj52pCf';
const SQUADS_V3 = 'SMPLecH534NA9acpos4G6x7uf3LWbCAwZQE9e8ZekMu';
const SPL_GOV = 'GovER5Lthms3bLBqWub97yVrMmEogzX7xNjdXpPPCVZw';

async function classifyUpgradeAuthority(rpcUrl, authority) {
  if (!authority) {
    return { kind: 'BURNED', owner: null, risk: 'none', detail: 'Upgrade authority permanently burned (null)' };
  }
  try {
    const res = await rpcCall(rpcUrl, 'getAccountInfo', [authority, { encoding: 'base64', commitment: 'confirmed' }]);
    const val = res?.value;
    if (!val) {
      return { kind: 'UNFUNDED-EOA-OR-PDA', owner: SYSTEM_PROGRAM, risk: 'high', detail: 'Authority account has 0 lamports on-chain (unfunded EOA or off-curve PDA)' };
    }
    const dataLen = val.data?.[0] ? decodeBase64(val.data[0]).length : 0;
    if (val.owner === SYSTEM_PROGRAM && dataLen === 0) {
      return { kind: 'SYS-AUTH (EOA/PDA)', owner: val.owner, risk: 'high', detail: 'Upgrade authority is System-owned (raw EOA keypair or Squads vault PDA — verify multisig/timelock custody)' };
    }
    if (val.owner === SQUADS_V4 || val.owner === SQUADS_V3) {
      return { kind: 'SQUADS-MULTISIG', owner: val.owner, risk: 'medium', detail: 'Upgrade authority owned by Squads multisig program' };
    }
    if (val.owner === SPL_GOV) {
      return { kind: 'SPL-GOVERNANCE', owner: val.owner, risk: 'medium', detail: 'Upgrade authority owned by SPL Governance DAO' };
    }
    return { kind: 'PROGRAM-PDA', owner: val.owner, risk: 'medium', detail: `Upgrade authority owned by program ${val.owner}` };
  } catch {
    return { kind: 'UNKNOWN', owner: null, risk: 'medium', detail: 'Could not resolve upgrade authority account owner' };
  }
}

async function fetchOtterSecStatus(programId) {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);
    const res = await fetch(`https://verify.osec.io/status/${programId}`, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return { checked: false, verified: false, repoUrl: null, commit: null };
    const j = await res.json();
    return {
      checked: true,
      verified: Boolean(j.is_verified),
      repoUrl: j.repo_url || null,
      commit: j.commit || null,
    };
  } catch {
    return { checked: false, verified: false, repoUrl: null, commit: null };
  }
}

function decodeBase64(b64) {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function rpcCall(rpcUrl, method, params) {
  const res = await fetch(rpcUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  if (!res.ok) {
    throw new Error(`RPC HTTP ${res.status}: ${await res.text()}`);
  }
  const json = await res.json();
  if (json.error) {
    throw new Error(`RPC error (${json.error.code}): ${json.error.message}`);
  }
  return json.result;
}

export async function inspectOnChainProgram(programId, rpcUrl = DEFAULT_MAINNET_RPC) {
  if (!isValidPubkey(programId)) {
    throw new Error(`Invalid Solana program ID: ${programId}`);
  }

  const accRes = await rpcCall(rpcUrl, 'getAccountInfo', [
    programId,
    { encoding: 'base64', commitment: 'confirmed' },
  ]);
  const info = accRes?.value;
  if (!info) {
    throw new Error(`Program account not found on RPC: ${programId}`);
  }
  if (!info.executable) {
    throw new Error(`Account ${programId} is not executable (owner: ${info.owner})`);
  }

  const owner = info.owner;
  const data = decodeBase64(info.data[0]);

  let loader = owner;
  let immutable = false;
  let upgradeAuthority = null;
  let programDataAddress = null;
  let lastDeployedSlot = null;
  let elfRaw = null;

  if (owner === LOADER_V3) {
    loader = 'BPFLoaderUpgradeable (v3)';
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    const tag = view.getUint32(0, true);
    if (tag !== 2 || data.length < 36) {
      throw new Error(`Unexpected UpgradeableLoader Program state tag=${tag}`);
    }
    programDataAddress = encodeBase58(data.subarray(4, 36));
    const pdRes = await rpcCall(rpcUrl, 'getAccountInfo', [
      programDataAddress,
      { encoding: 'base64', commitment: 'confirmed' },
    ]);
    const pdInfo = pdRes?.value;
    if (!pdInfo) {
      throw new Error(`ProgramData account not found: ${programDataAddress}`);
    }
    const pdBytes = decodeBase64(pdInfo.data[0]);
    const pdView = new DataView(pdBytes.buffer, pdBytes.byteOffset, pdBytes.byteLength);
    const pdTag = pdView.getUint32(0, true);
    if (pdTag !== 3 || pdBytes.length < 45) {
      throw new Error(`Unexpected ProgramData tag=${pdTag}`);
    }
    lastDeployedSlot = Number(pdView.getBigUint64(4, true));
    const hasAuth = pdBytes[12] === 1;
    if (hasAuth) {
      upgradeAuthority = encodeBase58(pdBytes.subarray(13, 45));
      immutable = false;
    } else {
      upgradeAuthority = null;
      immutable = true;
    }
    elfRaw = pdBytes.subarray(45);
  } else if (owner === LOADER_V2) {
    loader = 'BPFLoader2 (v2, permanently immutable)';
    immutable = true;
    elfRaw = data;
  } else if (owner === LOADER_V1) {
    loader = 'BPFLoader1 (v1, permanently immutable)';
    immutable = true;
    elfRaw = data;
  } else if (owner === LOADER_V4) {
    loader = 'LoaderV4';
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    lastDeployedSlot = Number(view.getBigUint64(0, true));
    upgradeAuthority = encodeBase58(data.subarray(8, 40));
    const status = Number(view.getBigUint64(40, true));
    immutable = status === 2; // Finalized
    if (immutable) upgradeAuthority = null;
    elfRaw = data.subarray(48);
  } else {
    throw new Error(`Unsupported program loader: ${owner}`);
  }

  const elf = await analyzeElf(elfRaw);
  elf.pqc = evaluatePqc(elf.pqc, immutable);

  const [authorityInfo, otterSec] = await Promise.all([
    classifyUpgradeAuthority(rpcUrl, upgradeAuthority),
    fetchOtterSecStatus(programId),
  ]);

  if (authorityInfo.kind === 'SYS-AUTH (EOA/PDA)') {
    elf.risks.unshift({
      code: 'SYSTEM_OWNED_UPGRADE_AUTH',
      severity: 'high',
      reason: 'Upgrade authority is System-owned (raw EOA keypair or vault PDA) — verify multisig/timelock custody',
    });
  }

  return {
    programId,
    rpcUrl,
    loader,
    immutable,
    upgradeAuthority,
    authorityInfo,
    otterSec,
    programDataAddress,
    lastDeployedSlot,
    slotFetched: accRes?.context?.slot ?? null,
    elf,
  };
}
