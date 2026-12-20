import { useMemo, useState } from 'react';
import { WindowFrame, type DesktopWindowProps } from './components/WindowFrame';
import indexData from './data/mainnet-index.json';
import { playSound } from './lib/sound';
import {
  DEFAULT_DEVNET_RPC,
  DEFAULT_MAINNET_RPC,
  inspectOnChainProgram,
  type IndexedProgram,
  type ProgramInspection,
} from './lib/verifier';

type WindowId = 'inspector' | 'index' | 'skill' | 'trust';
type IndexFilter = 'all' | 'immutable' | 'pqc-a' | 'sbpf-v3' | 'verified';

const INDEXED_PROGRAMS = indexData.programs as IndexedProgram[];

const PRESETS = [
  { label: 'Ratum Vault', id: 'raTm2F2agsf3k66D9daJbbF65LcdYvopt166dasnWGe' },
  { label: 'SPL Token', id: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA' },
  { label: 'Token-2022', id: 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb' },
  { label: 'Squads v4', id: 'SQDS4ep65T869zMMBKyuUq6aD6EgTu8psMjkvj52pCf' },
  { label: 'Jupiter v6', id: 'JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4' },
  { label: 'Kamino', id: 'KLend2g3cP87fffoy8q1mQqGKjrxjC8boSyAYavgmjD' },
];

interface WinLayout {
  open: boolean;
  x: number;
  y: number;
  width: number;
  z: number;
}

const DEFAULT_LAYOUT: Record<WindowId, WinLayout> = {
  inspector: { open: true, x: 28, y: 40, width: 640, z: 20 },
  index: { open: true, x: 690, y: 40, width: 620, z: 18 },
  skill: { open: false, x: 140, y: 84, width: 640, z: 16 },
  trust: { open: false, x: 220, y: 112, width: 600, z: 15 },
};

function fmtBytes(n: number): string {
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MiB`;
  if (n >= 1024) return `${(n / 1024).toFixed(1)} KiB`;
  return `${n} B`;
}

function shortKey(k: string, a = 6, b = 6): string {
  return k.length <= a + b + 3 ? k : `${k.slice(0, a)}…${k.slice(-b)}`;
}

export function App() {
  const [windows, setWindows] = useState<Record<WindowId, WinLayout>>(DEFAULT_LAYOUT);
  const [topZ, setTopZ] = useState(25);

  const [rpcUrl, setRpcUrl] = useState(DEFAULT_MAINNET_RPC);
  const [showRpcBox, setShowRpcBox] = useState(false);

  const [queryId, setQueryId] = useState('raTm2F2agsf3k66D9daJbbF65LcdYvopt166dasnWGe');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProgramInspection | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [indexFilter, setIndexFilter] = useState<IndexFilter>('all');

  const focusWin = (id: WindowId) => {
    setTopZ((z) => {
      const next = z + 1;
      setWindows((prev) => ({
        ...prev,
        [id]: { ...prev[id], open: true, z: next },
      }));
      return next;
    });
  };

  const closeWin = (id: WindowId) => {
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], open: false } }));
  };

  const moveWin = (id: WindowId, x: number, y: number) => {
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], x, y } }));
  };

  const makeDesktop = (id: WindowId): DesktopWindowProps => {
    const w = windows[id];
    const maxOpenZ = Math.max(
      ...Object.values(windows)
        .filter((v) => v.open)
        .map((v) => v.z),
      0,
    );
    return {
      id,
      x: w.x,
      y: w.y,
      width: w.width,
      zIndex: w.z,
      isFront: w.open && w.z === maxOpenZ,
      onMove: (x, y) => moveWin(id, x, y),
      onResetPosition: () =>
        setWindows((prev) => ({
          ...prev,
          [id]: { ...prev[id], x: DEFAULT_LAYOUT[id].x, y: DEFAULT_LAYOUT[id].y },
        })),
      onFocus: () => focusWin(id),
      onClose: () => closeWin(id),
    };
  };

  const runInspect = async (idToScan: string) => {
    const clean = idToScan.trim();
    if (!clean) return;
    setQueryId(clean);
    setLoading(true);
    setError(null);
    focusWin('inspector');
    try {
      const res = await inspectOnChainProgram(clean, rpcUrl);
      setResult(res);
      playSound('ding');
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : String(err));
      playSound('error');
    } finally {
      setLoading(false);
    }
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    playSound('click');
    setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1800);
  };

  const filteredIndex = useMemo(() => {
    return INDEXED_PROGRAMS.filter((p) => {
      if (indexFilter === 'immutable') return p.immutable;
      if (indexFilter === 'pqc-a') return p.pqc.grade === 'A';
      if (indexFilter === 'sbpf-v3') return p.sbpfVersion === 'sBPF v3';
      if (indexFilter === 'verified') return p.checkers.length > 0;
      return true;
    });
  }, [indexFilter]);

  const knownMeta = useMemo(
    () => (result ? INDEXED_PROGRAMS.find((p) => p.programId === result.programId) ?? null : null),
    [result],
  );

  const cliInstallCmd = `git clone https://github.com/JoeStrangeQ/ratum-verify.git && node ratum-verify/cli/bin/ratum-verify.mjs check ${queryId || '<PROGRAM_ID>'}`;
  const skillCmd = `curl -fsSL https://verify.ratum.xyz/SKILL.md -o ~/.agents/skills/ratum-verify/SKILL.md`;

  return (
    <div className="desktop-shell">
      <header className="menubar">
        <div className="menubar-left">
          <button
            type="button"
            className="menubar-brand"
            onClick={() => focusWin('inspector')}
          >
            <img src="/favicon.svg" alt="" width={14} height={14} style={{ imageRendering: 'pixelated' }} />
            <strong>Ratum Verify</strong>
          </button>
          <button
            type="button"
            className={`menubar-item${windows.inspector.open ? ' is-active' : ''}`}
            onClick={() => focusWin('inspector')}
          >
            Inspector
          </button>
          <button
            type="button"
            className={`menubar-item${windows.index.open ? ' is-active' : ''}`}
            onClick={() => focusWin('index')}
          >
            Mainnet Index ({INDEXED_PROGRAMS.length})
          </button>
          <button
            type="button"
            className={`menubar-item${windows.skill.open ? ' is-active' : ''}`}
            onClick={() => focusWin('skill')}
          >
            CLI &amp; SKILL.md
          </button>
          <button
            type="button"
            className={`menubar-item${windows.trust.open ? ' is-active' : ''}`}
            onClick={() => focusWin('trust')}
          >
            Trust Model
          </button>
        </div>
        <div className="menubar-right">
          <button
            type="button"
            className="menubar-item"
            onClick={() => setShowRpcBox((v) => !v)}
            title="Configure custom or private Solana RPC"
          >
            RPC: {rpcUrl.includes('devnet') ? 'Devnet' : rpcUrl === DEFAULT_MAINNET_RPC ? 'Mainnet' : 'Private'}
          </button>
          <a
            className="menubar-item"
            href="https://ratum.xyz"
            target="_blank"
            rel="noreferrer"
          >
            ratum.xyz ↗
          </a>
        </div>
      </header>

      {showRpcBox ? (
        <div
          className="v-pane"
          style={{
            position: 'fixed',
            top: 32,
            right: 12,
            zIndex: topZ + 10,
            width: 360,
            padding: 10,
            boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
          }}
        >
          <div className="v-stack" style={{ gap: 6 }}>
            <strong style={{ fontSize: 11.5 }}>Solana JSON-RPC Endpoint (Private RPC Supported)</strong>
            <input
              type="text"
              value={rpcUrl}
              onChange={(e) => setRpcUrl(e.target.value)}
              placeholder="https://your-private-rpc.example"
              className="v-mono"
              style={{ width: '100%', fontSize: 11 }}
            />
            <div className="v-row" style={{ gap: 6 }}>
              <button type="button" className="button" onClick={() => setRpcUrl(DEFAULT_MAINNET_RPC)}>
                Mainnet
              </button>
              <button type="button" className="button" onClick={() => setRpcUrl(DEFAULT_DEVNET_RPC)}>
                Devnet
              </button>
              <button type="button" className="button primary" onClick={() => setShowRpcBox(false)}>
                Done
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <main className="desktop-canvas">
        {/* WINDOW 1: LIVE SOLANA PROGRAM INSPECTOR */}
        {windows.inspector.open ? (
          <WindowFrame
            title="Inspector — Live Solana sBPF & PQC Auditor"
            desktop={makeDesktop('inspector')}
            note={
              <span className="muted" style={{ fontSize: 11 }}>
                Paste any Mainnet/Devnet Program ID — zero wallet required · pure browser ELF64 + Murmur3 syscall + PQC scan
              </span>
            }
          >
            <div className="v-stack" style={{ gap: 10 }}>
              <form
                className="v-row"
                style={{ gap: 6 }}
                onSubmit={(e) => {
                  e.preventDefault();
                  void runInspect(queryId);
                }}
              >
                <input
                  type="text"
                  value={queryId}
                  onChange={(e) => setQueryId(e.target.value)}
                  placeholder="Enter any Solana Program ID..."
                  className="v-mono"
                  style={{ flex: 1, fontSize: 11.5 }}
                />
                <button type="submit" className="button primary" disabled={loading}>
                  {loading ? 'Scanning ELF…' : 'Audit Program'}
                </button>
              </form>

              <div className="v-row" style={{ flexWrap: 'wrap', gap: 5 }}>
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="button"
                    style={{ fontSize: 10.5, padding: '2px 7px' }}
                    onClick={() => void runInspect(p.id)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {error ? (
                <div className="v-pane" style={{ borderColor: '#ef4444', color: '#fca5a5', fontSize: 11.5 }}>
                  <strong>RPC / ELF Error:</strong> {error}
                </div>
              ) : null}

              {result ? (
                <div className="v-stack" style={{ gap: 10 }}>
                  <div className="v-grid-3">
                    <div className="v-stat">
                      <span>Immutability</span>
                      <strong style={{ color: result.immutable ? 'var(--brand-hi)' : '#fbbf24' }}>
                        {result.immutable ? 'IMMUTABLE ✓' : 'MUTABLE'}
                      </strong>
                    </div>
                    <div className="v-stat">
                      <span>PQC Readiness</span>
                      <strong
                        style={{
                          color:
                            result.elf.pqc.grade === 'A'
                              ? 'var(--brand-hi)'
                              : result.elf.pqc.grade === 'B'
                                ? '#fbbf24'
                                : '#f87171',
                        }}
                      >
                        Grade {result.elf.pqc.grade} · {result.elf.pqc.status}
                      </strong>
                    </div>
                    <div className="v-stat">
                      <span>ELF Binary</span>
                      <strong>
                        {fmtBytes(result.elf.elfBytes)} ({result.elf.sbpfVersion})
                      </strong>
                    </div>
                  </div>

                  <div className="v-pane v-stack" style={{ gap: 6, fontSize: 11.5 }}>
                    <div className="v-between">
                      <span className="muted">Canonical ELF SHA-256</span>
                      <code className="v-mono" style={{ fontSize: 10.5 }}>
                        {result.elf.sha256.slice(0, 20)}…{result.elf.sha256.slice(-12)}
                      </code>
                    </div>
                    <div className="v-between">
                      <span className="muted">Loader &amp; Upgrade Authority</span>
                      <span className="v-mono" style={{ fontSize: 10.5 }}>
                        {result.loader} · {result.upgradeAuthority ? shortKey(result.upgradeAuthority) : 'null (burned)'}
                      </span>
                    </div>
                    <div className="v-between">
                      <span className="muted">.text Slots / Writable .data+.bss</span>
                      <span className="v-mono" style={{ fontSize: 10.5 }}>
                        {result.elf.instructionSlots.toLocaleString()} slots · {result.elf.writableBytes} B writable
                      </span>
                    </div>
                    {knownMeta && knownMeta.checkers.length > 0 ? (
                      <div className="v-between">
                        <span className="muted">Known Independent Checkers</span>
                        <span className="v-tag emerald">{knownMeta.checkers.length} PASSED</span>
                      </div>
                    ) : null}
                  </div>

                  <div className="v-pane v-stack" style={{ gap: 5, fontSize: 11.5 }}>
                    <strong>Post-Quantum Readiness Audit (Blueshift Vector Compatible)</strong>
                    <span className="muted">{result.elf.pqc.summary}</span>
                    {result.elf.pqc.findings.length > 0 ? (
                      <ul style={{ margin: '4px 0 0 16px', padding: 0 }}>
                        {result.elf.pqc.findings.map((f, idx) => (
                          <li key={idx} style={{ fontSize: 11 }}>
                            <code className="v-mono">[{f.severity.toUpperCase()}] {f.name}</code> — {f.reason}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>

                  <div className="v-pane v-stack" style={{ gap: 5, fontSize: 11 }}>
                    <strong>Syscalls Imported ({result.elf.syscallCount})</strong>
                    <div className="v-row" style={{ flexWrap: 'wrap', gap: 4 }}>
                      {result.elf.syscalls.map((sc) => (
                        <span key={sc} className="v-tag" style={{ fontSize: 10 }}>
                          {sc}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="v-row" style={{ gap: 6 }}>
                    <button
                      type="button"
                      className="button primary"
                      onClick={() => copyText('passport', JSON.stringify(result, null, 2))}
                    >
                      {copiedKey === 'passport' ? 'Copied passport.json ✓' : 'Copy passport.json'}
                    </button>
                    <button
                      type="button"
                      className="button"
                      onClick={() => copyText('cli', `ratum-verify check ${result.programId}`)}
                    >
                      {copiedKey === 'cli' ? 'Copied CLI ✓' : 'Copy CLI Command'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="v-pane" style={{ fontSize: 11.5 }}>
                  <p style={{ margin: 0 }}>
                    Click any preset above or paste any Solana Mainnet/Devnet Program ID to dump its live ELF directly from RPC, compute canonical SHA-256, decode its sBPF syscalls, and grade its Post-Quantum Cryptography (PQC) readiness.
                  </p>
                </div>
              )}
            </div>
          </WindowFrame>
        ) : null}

        {/* WINDOW 2: LIVE MAINNET ECOSYSTEM INDEX */}
        {windows.index.open ? (
          <WindowFrame
            title="Mainnet Index — Solana Verification & PQC Readiness"
            desktop={makeDesktop('index')}
            note={
              <div className="v-tabs" role="tablist">
                {(
                  [
                    ['all', `All (${INDEXED_PROGRAMS.length})`],
                    ['immutable', 'Immutable'],
                    ['pqc-a', 'PQC Grade A'],
                    ['sbpf-v3', 'sBPF v3'],
                    ['verified', 'Verified'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={`button${indexFilter === key ? ' primary' : ''}`}
                    onClick={() => setIndexFilter(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            }
          >
            <div className="v-stack" style={{ gap: 8 }}>
              <div className="v-pane" style={{ fontSize: 11 }}>
                <span className="muted">
                  100% live Mainnet RPC scan ({indexData.generatedAt.slice(0, 10)}). Click any row to re-verify live via RPC in the Inspector.
                </span>
              </div>
              <div className="v-table-wrap" style={{ maxHeight: 420, overflowY: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Program</th>
                      <th>ELF</th>
                      <th>sBPF</th>
                      <th>Immutable</th>
                      <th>PQC</th>
                      <th>Syscalls</th>
                      <th>Checkers</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredIndex.map((p) => (
                      <tr
                        key={p.programId}
                        style={{ cursor: 'pointer' }}
                        onClick={() => void runInspect(p.programId)}
                        title={`Inspect ${p.name} (${p.programId}) live`}
                      >
                        <td>
                          <strong style={{ fontSize: 11.5 }}>{p.name}</strong>
                          <div className="v-mono muted" style={{ fontSize: 9.5 }}>
                            {shortKey(p.programId, 5, 4)} · {p.category}
                          </div>
                        </td>
                        <td className="v-mono" style={{ fontSize: 11, whiteSpace: 'nowrap' }}>
                          {fmtBytes(p.elfBytes)}
                        </td>
                        <td className="v-mono" style={{ fontSize: 10.5, whiteSpace: 'nowrap' }}>
                          {p.sbpfVersion}
                        </td>
                        <td>
                          <span
                            className={`v-tag${p.immutable ? ' emerald' : ''}`}
                            style={{ fontSize: 10 }}
                          >
                            {p.immutable ? 'YES' : 'MUT'}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`v-tag${p.pqc.grade === 'A' ? ' emerald' : ''}`}
                            style={{
                              fontSize: 10,
                              color:
                                p.pqc.grade === 'C'
                                  ? '#fca5a5'
                                  : p.pqc.grade === 'B'
                                    ? '#fde68a'
                                    : undefined,
                            }}
                          >
                            {p.pqc.grade}
                          </span>
                        </td>
                        <td className="v-mono" style={{ fontSize: 11 }}>
                          {p.syscallCount}
                        </td>
                        <td className="v-mono" style={{ fontSize: 10.5 }}>
                          {p.checkers.length > 0 ? `${p.checkers.length} ✓` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </WindowFrame>
        ) : null}

        {/* WINDOW 3: CLI & AGENT SKILL.MD */}
        {windows.skill.open ? (
          <WindowFrame
            title="CLI, CI & Agent SKILL.md — Forkable Public Good"
            desktop={makeDesktop('skill')}
          >
            <div className="v-stack" style={{ gap: 10, fontSize: 11.5 }}>
              <div className="v-pane v-stack" style={{ gap: 6 }}>
                <strong>1. Run on any Solana Program ID or local .so (zero npm deps)</strong>
                <pre className="v-mono" style={{ margin: 0, overflowX: 'auto', fontSize: 10.5 }}>
                  {cliInstallCmd}
                </pre>
                <button
                  type="button"
                  className="button"
                  style={{ alignSelf: 'flex-start' }}
                  onClick={() => copyText('cli-full', cliInstallCmd)}
                >
                  {copiedKey === 'cli-full' ? 'Copied ✓' : 'Copy CLI Command'}
                </button>
              </div>

              <div className="v-pane v-stack" style={{ gap: 6 }}>
                <strong>2. Install as an AI Agent Skill (Claude Code, Cursor, Codex, Antigravity)</strong>
                <pre className="v-mono" style={{ margin: 0, overflowX: 'auto', fontSize: 10.5 }}>
                  {skillCmd}
                </pre>
                <div className="v-row" style={{ gap: 6 }}>
                  <button
                    type="button"
                    className="button"
                    onClick={() => copyText('skill', skillCmd)}
                  >
                    {copiedKey === 'skill' ? 'Copied ✓' : 'Copy Skill Install'}
                  </button>
                  <a className="button" href="/SKILL.md" target="_blank" rel="noreferrer">
                    View SKILL.md ↗
                  </a>
                </div>
              </div>

              <div className="v-pane v-stack" style={{ gap: 6 }}>
                <strong>3. Supported Multi-Prover Adapters (Auto-Detected)</strong>
                <ul style={{ margin: '2px 0 0 16px', padding: 0, lineHeight: 1.5 }}>
                  <li><strong>Lean 4:</strong> hygiene scan (0 sorry/admit/axiom/unsafe), <code>lake build</code>, <code>lean-svm --certify</code>, external kernels (<code>nanoda</code>, <code>lean4lean</code>, <code>con-leche</code>, <code>con-ron</code>)</li>
                  <li><strong>Anthropic AnTT / Rattle:</strong> <code>antt check --no-cache src</code> on <code>svm-antt</code> (0 axioms)</li>
                  <li><strong>Rootbit 2.5:</strong> <code>rootbit verify</code> (Z3 SMT) + <code>--equivalence</code></li>
                  <li><strong>emberian/trjitt:</strong> verified sBPF v3 ELF loader + dual-ISA ARM64/x86-64 JIT</li>
                </ul>
              </div>
            </div>
          </WindowFrame>
        ) : null}

        {/* WINDOW 4: TRUST MODEL */}
        {windows.trust.open ? (
          <WindowFrame
            title="Trust Model — What Is Proven vs. Assumed"
            desktop={makeDesktop('trust')}
          >
            <div className="v-stack" style={{ gap: 10, fontSize: 11.5 }}>
              <div className="v-pane v-stack" style={{ gap: 6 }}>
                <strong>5-Layer Verification Architecture (Apache-2.0 Public Good)</strong>
                <p style={{ margin: 0 }} className="muted">
                  Ratum Verify is language-agnostic: any Rust, Pinocchio, Anchor, Lean 4, Rootbit, or Rattle program compiles to a Solana sBPF ELF.
                </p>
                <ul style={{ margin: '4px 0 0 16px', padding: 0, lineHeight: 1.55 }}>
                  <li><strong>Layer 1 (ELF &amp; RPC):</strong> Canonical ELF64 parsing, exact SHA-256 parity, Loader v1–v4 immutability, `.text` slots, writable `.data`/`.bss`, and exact syscalls (`.dynsym` + sBPF v3 Murmur3 `.text` decoding).</li>
                  <li><strong>Layer 2 (PQC Readiness):</strong> Static scan for hardcoded Ed25519/Secp256k1/Secp256r1 precompiles and `sol_secp256k1_recover` / `alt_bn128` syscalls. Grade A indicates pure `isSigner`/PDA delegation compatible with Blueshift Vector PQC signers.</li>
                  <li><strong>Layer 3 (ELF &amp; JIT):</strong> Optional `trjitt` binary verification.</li>
                  <li><strong>Layer 4 (Multi-Prover):</strong> Runs Lean 4, AnTT/Rattle, and Rootbit Z3 adapters when present in a repo.</li>
                  <li><strong>Layer 5 (Passport):</strong> Deterministic `passport.json` for CI, releases, and agent discovery.</li>
                </ul>
              </div>

              <div className="v-pane v-stack" style={{ gap: 4 }}>
                <strong>Honest Trust Boundaries</strong>
                <span className="muted">
                  Static PQC scanning proves absence of hardcoded classical precompile keys/syscalls in the ELF, not dynamic runtime CPI targets. Live RPC checks trust your configured RPC node (override with your own private RPC in the menubar).
                </span>
              </div>
            </div>
          </WindowFrame>
        ) : null}
      </main>
    </div>
  );
}
