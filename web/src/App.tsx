import { useMemo, useState, type ChangeEvent } from 'react';
import { SoundToggle } from './components/SoundToggle';
import {
  VerifyDesktopIcons,
  type VerifyWindowId,
} from './components/VerifyDesktopIcons';
import { VerifyStatusBar } from './components/VerifyStatusBar';
import { WindowFrame, type DesktopWindowProps } from './components/WindowFrame';
import indexData from './data/mainnet-index.json';
import { PROVER_STACKS, type ProverStackEntry } from './data/provers';
import { playSound } from './lib/sound';
import {
  analyzeElf,
  DEFAULT_DEVNET_RPC,
  DEFAULT_MAINNET_RPC,
  indexedToInspection,
  inspectOnChainProgram,
  type ElfAnalysis,
  type IndexedProgram,
  type ProgramInspection,
} from './lib/verifier';

type SortKey = 'elfBytes' | 'syscallCount' | 'writableBytes' | 'pqc' | 'name';
type IndexCategory = 'All' | 'Custody' | 'Core' | 'DEX' | 'AMM' | 'Lending' | 'Perps' | 'Staking' | 'Oracle' | 'Bridge' | 'Launchpad';
type ProverCategory = 'All' | ProverStackEntry['category'];

const INDEXED_PROGRAMS = indexData.programs as IndexedProgram[];
const RATUM_DEFAULT = INDEXED_PROGRAMS[0];

interface WinLayout {
  open: boolean;
  x: number;
  y: number;
  width: number;
  z: number;
}

function makeInitialLayout(): Record<VerifyWindowId, WinLayout> {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1360;
  const usable = Math.max(340, vw - 140);
  const sideBySide = usable >= 1060;
  const idxW = sideBySide ? Math.min(600, Math.floor(usable * 0.52)) : Math.min(620, usable - 24);
  const inspW = sideBySide ? Math.min(540, usable - idxW - 36) : Math.min(560, usable - 24);
  return {
    inspector: { open: true, x: 20, y: 46, width: inspW, z: 22 },
    index: { open: true, x: sideBySide ? 20 + inspW + 18 : 48, y: sideBySide ? 46 : 78, width: idxW, z: 20 },
    compare: { open: false, x: 96, y: 66, width: Math.min(760, usable - 32), z: 18 },
    provers: { open: false, x: 80, y: 58, width: Math.min(780, usable - 32), z: 17 },
    skill: { open: false, x: 140, y: 74, width: Math.min(640, usable - 32), z: 16 },
    trust: { open: false, x: 180, y: 92, width: Math.min(580, usable - 32), z: 15 },
  };
}

function fmtBytes(n: number): string {
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MiB`;
  if (n >= 1024) return `${(n / 1024).toFixed(1)} KiB`;
  return `${n} B`;
}

function shortKey(k: string, a = 6, b = 5): string {
  return k.length <= a + b + 3 ? k : `${k.slice(0, a)}…${k.slice(-b)}`;
}

export function App() {
  const [windows, setWindows] = useState<Record<VerifyWindowId, WinLayout>>(makeInitialLayout);
  const [topZ, setTopZ] = useState(30);
  const [menuOpen, setMenuOpen] = useState(false);

  const [rpcUrl, setRpcUrl] = useState(DEFAULT_MAINNET_RPC);
  const [rpcOpen, setRpcOpen] = useState(false);

  // Inspector state — preloaded cleanly with Ratum's verified passport
  const [queryId, setQueryId] = useState(RATUM_DEFAULT.programId);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProgramInspection>(() => indexedToInspection(RATUM_DEFAULT));
  const [isLiveResult, setIsLiveResult] = useState(false);
  const [localParity, setLocalParity] = useState<{ fileName: string; elf: ElfAnalysis; match: boolean } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Index state
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<IndexCategory>('All');
  const [onlyImmutable, setOnlyImmutable] = useState(false);
  const [onlySbpf3, setOnlySbpf3] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>('elfBytes');
  const [sortAsc, setSortAsc] = useState(true);

  // Side-by-side compare IDs (default: Ratum vs Squads v4 vs Jupiter v6)
  const [compareIds, setCompareIds] = useState<string[]>([
    'raTm2F2agsf3k66D9daJbbF65LcdYvopt166dasnWGe',
    'SQDS4ep65T869zMMBKyuUq6aD6EgTu8psMjkvj52pCf',
    'JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4',
  ]);

  // Provers filter
  const [proverFilter, setProverFilter] = useState<ProverCategory>('All');

  const openWindowIds = (Object.keys(windows) as VerifyWindowId[]).filter((k) => windows[k].open);
  const activeWindow = useMemo<VerifyWindowId | null>(() => {
    let best: VerifyWindowId | null = null;
    let bestZ = -1;
    for (const id of openWindowIds) {
      if (windows[id].z > bestZ) {
        bestZ = windows[id].z;
        best = id;
      }
    }
    return best;
  }, [openWindowIds, windows]);

  const openOrFocus = (id: VerifyWindowId) => {
    setMenuOpen(false);
    setRpcOpen(false);
    setTopZ((z) => {
      const next = z + 1;
      setWindows((prev) => ({
        ...prev,
        [id]: { ...prev[id], open: true, z: next },
      }));
      return next;
    });
  };

  const closeWin = (id: VerifyWindowId) => {
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], open: false } }));
  };

  const moveWin = (id: VerifyWindowId, x: number, y: number) => {
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], x, y } }));
  };

  const makeDesktop = (id: VerifyWindowId): DesktopWindowProps => {
    const w = windows[id];
    return {
      id,
      x: w.x,
      y: w.y,
      width: w.width,
      zIndex: w.z,
      isFront: activeWindow === id,
      onMove: (x, y) => moveWin(id, x, y),
      onResetPosition: () => {
        const fresh = makeInitialLayout()[id];
        setWindows((prev) => ({ ...prev, [id]: { ...prev[id], x: fresh.x, y: fresh.y } }));
      },
      onFocus: () => openOrFocus(id),
      onClose: () => closeWin(id),
    };
  };

  const runLiveInspect = async (idToScan: string) => {
    const clean = idToScan.trim();
    if (!clean) return;
    setQueryId(clean);
    setLoading(true);
    setError(null);
    setLocalParity(null);
    openOrFocus('inspector');
    try {
      const res = await inspectOnChainProgram(clean, rpcUrl);
      setResult(res);
      setIsLiveResult(true);
      playSound('ding');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      playSound('error');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectIndexed = (p: IndexedProgram) => {
    setQueryId(p.programId);
    setError(null);
    setLocalParity(null);
    setResult(indexedToInspection(p));
    setIsLiveResult(false);
    openOrFocus('inspector');
    playSound('click');
  };

  const handleLocalElfUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      const elf = await analyzeElf(buf);
      setLocalParity({
        fileName: file.name,
        elf,
        match: elf.sha256 === result.elf.sha256,
      });
      playSound(elf.sha256 === result.elf.sha256 ? 'tada' : 'error');
    } catch (err) {
      setError(`Local ELF parse error: ${err instanceof Error ? err.message : String(err)}`);
      playSound('error');
    }
    e.target.value = '';
  };

  const toggleCompare = (programId: string) => {
    playSound('click');
    setCompareIds((prev) => {
      if (prev.includes(programId)) return prev.filter((id) => id !== programId);
      if (prev.length >= 3) return [...prev.slice(1), programId];
      return [...prev, programId];
    });
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    playSound('click');
    setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1800);
  };

  const handleSort = (key: SortKey) => {
    if (sortBy === key) setSortAsc((a) => !a);
    else {
      setSortBy(key);
      setSortAsc(true);
    }
  };

  const filteredIndex = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = INDEXED_PROGRAMS.filter((p) => {
      if (catFilter !== 'All' && p.category !== catFilter) return false;
      if (onlyImmutable && !p.immutable) return false;
      if (onlySbpf3 && p.sbpfVersion !== 'sBPF v3') return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q)
        || p.programId.toLowerCase().includes(q)
        || p.category.toLowerCase().includes(q)
        || p.toolchain.toLowerCase().includes(q)
        || p.syscalls.some((s) => s.toLowerCase().includes(q))
      );
    });
    const dir = sortAsc ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name) * dir;
      if (sortBy === 'pqc') return a.pqc.grade.localeCompare(b.pqc.grade) * dir;
      return (a[sortBy] - b[sortBy]) * dir;
    });
  }, [catFilter, onlyImmutable, onlySbpf3, search, sortAsc, sortBy]);

  const comparePrograms = useMemo(
    () => compareIds.map((id) => INDEXED_PROGRAMS.find((p) => p.programId === id)).filter(Boolean) as IndexedProgram[],
    [compareIds],
  );

  const filteredProvers = useMemo(
    () => (proverFilter === 'All' ? PROVER_STACKS : PROVER_STACKS.filter((p) => p.category === proverFilter)),
    [proverFilter],
  );

  const knownMeta = useMemo(
    () => INDEXED_PROGRAMS.find((p) => p.programId === result.programId) ?? null,
    [result.programId],
  );

  const rpcLabel = rpcUrl.includes('devnet')
    ? 'DEVNET'
    : rpcUrl === DEFAULT_MAINNET_RPC
      ? 'MAINNET-BETA'
      : 'PRIVATE RPC';

  const cliCmd = `node cli/bin/ratum-verify.mjs check ${result.programId}`;
  const skillCmd = `curl -fsSL https://verify.ratum.xyz/SKILL.md -o ~/.agents/skills/ratum-verify/SKILL.md`;
  const ciYaml = `- name: Ratum Verify (ELF + PQC + Provers)
  run: |
    git clone --depth 1 https://github.com/JoeStrangeQ/ratum-verify.git /tmp/rv
    node /tmp/rv/cli/bin/ratum-verify.mjs check <PROGRAM_ID> --local build/program.so --passport passport.json`;

  const pqcColor = (g: 'A' | 'B' | 'C') =>
    g === 'A' ? 'var(--brand-hi)' : g === 'B' ? '#fbbf24' : '#f87171';

  return (
    <div className="shell shell-desktop">
      <header>
        <div className="menubar">
          <div className="ratum-menu-wrap">
            <button
              type="button"
              className={`menubar-glyph${menuOpen ? ' is-open' : ''}`}
              aria-label="Ratum Verify menu"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              onClick={() => {
                setRpcOpen(false);
                setMenuOpen((o) => !o);
              }}
            >
              <img src="/brand/ratum-mark.png" alt="Ratum" className="menubar-logo" width={18} height={18} />
              <span className="menubar-brand-text">Ratum Verify</span>
              <span className="menubar-caret" aria-hidden="true">▾</span>
            </button>

            {menuOpen ? (
              <div className="ratum-dropdown" role="menu">
                <button type="button" role="menuitem" className="ratum-dropdown-item" onClick={() => openOrFocus('inspector')}>
                  <span>Inspector</span>
                </button>
                <button type="button" role="menuitem" className="ratum-dropdown-item" onClick={() => openOrFocus('index')}>
                  <span>Mainnet Index ({INDEXED_PROGRAMS.length})</span>
                </button>
                <button type="button" role="menuitem" className="ratum-dropdown-item" onClick={() => openOrFocus('compare')}>
                  <span>Compare ({comparePrograms.length})</span>
                </button>
                <button type="button" role="menuitem" className="ratum-dropdown-item" onClick={() => openOrFocus('provers')}>
                  <span>Provers &amp; Ports ({PROVER_STACKS.length})</span>
                </button>
                <button type="button" role="menuitem" className="ratum-dropdown-item" onClick={() => openOrFocus('skill')}>
                  <span>CLI &amp; SKILL.md</span>
                </button>
                <button type="button" role="menuitem" className="ratum-dropdown-item" onClick={() => openOrFocus('trust')}>
                  <span>Trust Model</span>
                </button>
                <div className="ratum-dropdown-sep" />
                <a role="menuitem" className="ratum-dropdown-item" href="https://ratum.xyz" target="_blank" rel="noreferrer" onClick={() => setMenuOpen(false)}>
                  <span>Ratum Vault</span>
                  <span className="v-mono v-muted">↗</span>
                </a>
                <a role="menuitem" className="ratum-dropdown-item" href="https://github.com/JoeStrangeQ/ratum" target="_blank" rel="noreferrer" onClick={() => setMenuOpen(false)}>
                  <span>GitHub</span>
                  <span className="v-mono v-muted">↗</span>
                </a>
              </div>
            ) : null}
          </div>

          <div className="menubar-extras">
            <SoundToggle />
            <div className="wallet">
              <button
                type="button"
                className="button"
                aria-expanded={rpcOpen}
                onClick={() => {
                  setMenuOpen(false);
                  setRpcOpen((v) => !v);
                }}
              >
                {rpcLabel}
              </button>
              {rpcOpen ? (
                <div className="wallet-popover" style={{ width: 320 }}>
                  <div className="v-stack" style={{ gap: 8 }}>
                    <strong style={{ fontSize: 11.5 }}>RPC Endpoint (Private RPC Override)</strong>
                    <input
                      type="text"
                      value={rpcUrl}
                      onChange={(e) => setRpcUrl(e.target.value)}
                      placeholder="https://your-private-rpc.example"
                      className="v-mono"
                      style={{ width: '100%', fontSize: 11 }}
                    />
                    <div className="v-row" style={{ gap: 6 }}>
                      <button type="button" className="button" onClick={() => setRpcUrl(DEFAULT_MAINNET_RPC)}>Mainnet</button>
                      <button type="button" className="button" onClick={() => setRpcUrl(DEFAULT_DEVNET_RPC)}>Devnet</button>
                      <button type="button" className="button primary" onClick={() => setRpcOpen(false)}>Done</button>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      <main className="desktop" onPointerDown={() => { setMenuOpen(false); setRpcOpen(false); }}>
        {/* WINDOW 1: DEEP LIVE PROGRAM INSPECTOR */}
        {windows.inspector.open ? (
          <WindowFrame
            title={`Inspector — ${knownMeta ? knownMeta.name : shortKey(result.programId)}`}
            desktop={makeDesktop('inspector')}
            note={
              <span className="muted" style={{ fontSize: 10.5 }}>
                {isLiveResult ? 'LIVE RPC SCAN' : 'INDEXED SNAPSHOT'} · 14 binary, syscall &amp; PQC checks · drag local .so for parity
              </span>
            }
          >
            <div className="v-stack" style={{ gap: 10 }}>
              <form
                className="v-row"
                style={{ gap: 6 }}
                onSubmit={(e) => {
                  e.preventDefault();
                  void runLiveInspect(queryId);
                }}
              >
                <input
                  type="text"
                  value={queryId}
                  onChange={(e) => setQueryId(e.target.value)}
                  placeholder="Paste any Solana Mainnet / Devnet Program ID..."
                  className="v-mono"
                  style={{ flex: 1, fontSize: 11 }}
                />
                <button type="submit" className="button primary" disabled={loading}>
                  {loading ? 'Scanning…' : 'Live Scan'}
                </button>
              </form>

              {error ? (
                <div className="v-pane" style={{ borderColor: '#ef4444', color: '#fca5a5', fontSize: 11 }}>
                  {error}
                </div>
              ) : null}

              {/* Top 3 verdicts */}
              <div className="v-grid-3">
                <div className="v-stat">
                  <span>Immutability</span>
                  <strong style={{ color: result.immutable ? 'var(--brand-hi)' : '#fbbf24' }}>
                    {result.immutable ? 'IMMUTABLE ✓' : 'MUTABLE'}
                  </strong>
                </div>
                <div className="v-stat">
                  <span>PQC Readiness</span>
                  <strong style={{ color: pqcColor(result.elf.pqc.grade) }}>
                    Grade {result.elf.pqc.grade} · {result.elf.pqc.status}
                  </strong>
                </div>
                <div className="v-stat">
                  <span>ELF Footprint</span>
                  <strong>{fmtBytes(result.elf.elfBytes)} ({result.elf.sbpfVersion})</strong>
                </div>
              </div>

              {/* Deep 14-point Binary & Security Hygiene Table */}
              <div className="v-pane v-stack" style={{ gap: 5, fontSize: 11 }}>
                <strong>Binary &amp; Runtime Forensics</strong>
                <div className="v-between">
                  <span className="muted">Toolchain Fingerprint</span>
                  <span className="v-mono">{result.elf.toolchain}</span>
                </div>
                <div className="v-between">
                  <span className="muted">Canonical ELF SHA-256</span>
                  <code className="v-mono" style={{ fontSize: 10 }}>{result.elf.sha256.slice(0, 18)}…{result.elf.sha256.slice(-10)}</code>
                </div>
                <div className="v-between">
                  <span className="muted">Loader / Upgrade Auth</span>
                  <span className="v-mono" style={{ fontSize: 10.5 }}>
                    {result.loader.split(' ')[0]} · {result.upgradeAuthority ? shortKey(result.upgradeAuthority, 5, 4) : 'null (burned)'}
                  </span>
                </div>
                <div className="v-between">
                  <span className="muted">.text Slots / .rodata</span>
                  <span className="v-mono">{result.elf.instructionSlots.toLocaleString()} slots · {fmtBytes(result.elf.rodataBytes)}</span>
                </div>
                <div className="v-between">
                  <span className="muted">Writable .data/.bss</span>
                  <span className="v-mono" style={{ color: result.elf.surfaces.zeroWritableGlobals ? 'var(--brand-hi)' : '#fbbf24' }}>
                    {result.elf.writableBytes} B {result.elf.surfaces.zeroWritableGlobals ? '(0 globals ✓)' : ''}
                  </span>
                </div>
                <div className="v-between">
                  <span className="muted">ELF Relocations / Panics</span>
                  <span className="v-mono">
                    {result.elf.relocationCount} relocs · {result.elf.surfaces.panic.length} panic syscalls
                  </span>
                </div>
                <div className="v-between">
                  <span className="muted">PDA Strategy</span>
                  <span className="v-mono">
                    {result.elf.surfaces.usesO1Pda ? 'O(1) create_pda' : 'none'}
                    {result.elf.surfaces.usesFindPdaLoop ? ' + find_pda loop' : ''}
                  </span>
                </div>
                <div className="v-between">
                  <span className="muted">CPI / Sysvar Surface</span>
                  <span className="v-mono">
                    {result.elf.surfaces.cpi.length} CPI · {result.elf.surfaces.sysvars.length} sysvar · {result.elf.surfaces.pdaAndHash.length} hash/PDA
                  </span>
                </div>
              </div>

              {/* PQC Audit */}
              <div className="v-pane v-stack" style={{ gap: 4, fontSize: 11 }}>
                <strong>Post-Quantum Audit (Blueshift Vector ML-DSA-44 / Falcon / XMSS)</strong>
                <span className="muted">{result.elf.pqc.summary}</span>
                {result.elf.pqc.findings.length > 0 ? (
                  <ul style={{ margin: '4px 0 0 16px', padding: 0 }}>
                    {result.elf.pqc.findings.map((f, i) => (
                      <li key={i} style={{ fontSize: 10.5 }}>
                        <code className="v-mono">[{f.severity.toUpperCase()}] {f.name}</code> — {f.reason}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              {/* Known Formal Checkers */}
              {knownMeta && knownMeta.checkers.length > 0 ? (
                <div className="v-pane v-stack" style={{ gap: 5, fontSize: 11 }}>
                  <div className="v-between">
                    <strong>Verified Checkers ({knownMeta.checkers.length})</strong>
                    <button type="button" className="button" style={{ fontSize: 10, padding: '1px 6px' }} onClick={() => openOrFocus('provers')}>
                      Prover Matrix ↗
                    </button>
                  </div>
                  <div className="v-row" style={{ flexWrap: 'wrap', gap: 4 }}>
                    {knownMeta.checkers.map((ch) => (
                      <span key={ch} className="v-tag emerald" style={{ fontSize: 10 }}>{ch} ✓</span>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Syscalls */}
              <div className="v-pane v-stack" style={{ gap: 5, fontSize: 11 }}>
                <strong>Decoded Syscalls ({result.elf.syscallCount})</strong>
                <div className="v-row" style={{ flexWrap: 'wrap', gap: 4 }}>
                  {result.elf.syscalls.map((sc) => (
                    <span key={sc} className="v-tag" style={{ fontSize: 9.5 }}>{sc}</span>
                  ))}
                </div>
              </div>

              {/* Local .so Parity Verification */}
              <div className="v-pane v-stack" style={{ gap: 6, fontSize: 11 }}>
                <div className="v-between">
                  <strong>Verify Local Build Parity (.so)</strong>
                  <label className="button" style={{ cursor: 'pointer', fontSize: 10.5 }}>
                    Choose .so file
                    <input type="file" accept=".so" style={{ display: 'none' }} onChange={handleLocalElfUpload} />
                  </label>
                </div>
                {localParity ? (
                  <div className="v-mono" style={{ fontSize: 10.5, color: localParity.match ? 'var(--brand-hi)' : '#f87171' }}>
                    {localParity.fileName}: {localParity.match ? 'EXACT BIT-FOR-BIT SHA-256 MATCH ✓' : `MISMATCH ✗ (${localParity.elf.sha256.slice(0, 16)}…)`}
                  </div>
                ) : (
                  <span className="muted" style={{ fontSize: 10.5 }}>
                    Compare a locally compiled .so against the live on-chain SHA-256 directly in your browser.
                  </span>
                )}
              </div>

              {/* Actions */}
              <div className="v-row" style={{ gap: 6, flexWrap: 'wrap' }}>
                <button type="button" className="button primary" onClick={() => copyText('passport', JSON.stringify(result, null, 2))}>
                  {copiedKey === 'passport' ? 'Copied passport.json ✓' : 'Copy passport.json'}
                </button>
                <button type="button" className="button" onClick={() => copyText('cli', cliCmd)}>
                  {copiedKey === 'cli' ? 'Copied CLI ✓' : 'Copy CLI'}
                </button>
                <button type="button" className="button" onClick={() => openOrFocus('compare')}>
                  Compare ({comparePrograms.length})
                </button>
              </div>
            </div>
          </WindowFrame>
        ) : null}

        {/* WINDOW 2: 28-PROGRAM LIVE MAINNET INDEX */}
        {windows.index.open ? (
          <WindowFrame
            title={`Mainnet Index — ${filteredIndex.length} / ${INDEXED_PROGRAMS.length} Programs`}
            desktop={makeDesktop('index')}
            note={
              <div className="v-row" style={{ gap: 6, width: '100%', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter name, ID, toolchain, syscall..."
                  style={{ flex: 1, minWidth: 150, fontSize: 11 }}
                />
                <select
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value as IndexCategory)}
                  style={{ fontSize: 11 }}
                >
                  {(['All', 'Custody', 'Core', 'DEX', 'AMM', 'Lending', 'Perps', 'Staking', 'Oracle', 'Bridge', 'Launchpad'] as const).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <button
                  type="button"
                  className={`button${onlyImmutable ? ' primary' : ''}`}
                  style={{ fontSize: 10.5 }}
                  onClick={() => setOnlyImmutable((v) => !v)}
                >
                  Immutable
                </button>
                <button
                  type="button"
                  className={`button${onlySbpf3 ? ' primary' : ''}`}
                  style={{ fontSize: 10.5 }}
                  onClick={() => setOnlySbpf3((v) => !v)}
                >
                  sBPF v3
                </button>
              </div>
            }
          >
            <div className="v-stack" style={{ gap: 8 }}>
              <div className="v-table-wrap" style={{ maxHeight: 440, overflowY: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th title="Select up to 3 programs to compare">Cmp</th>
                      <th style={{ cursor: 'pointer' }} onClick={() => handleSort('name')}>Program</th>
                      <th style={{ cursor: 'pointer' }} onClick={() => handleSort('elfBytes')}>ELF</th>
                      <th>ISA</th>
                      <th>Immut</th>
                      <th style={{ cursor: 'pointer' }} onClick={() => handleSort('pqc')}>PQC</th>
                      <th style={{ cursor: 'pointer' }} onClick={() => handleSort('syscallCount')}>Sys</th>
                      <th>Checks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredIndex.map((p) => {
                      const inCmp = compareIds.includes(p.programId);
                      return (
                        <tr
                          key={p.programId}
                          style={{ cursor: 'pointer' }}
                          onClick={() => handleSelectIndexed(p)}
                        >
                          <td onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={inCmp}
                              onChange={() => toggleCompare(p.programId)}
                              aria-label={`Compare ${p.name}`}
                            />
                          </td>
                          <td>
                            <strong style={{ fontSize: 11 }}>{p.name}</strong>
                            <div className="v-mono muted" style={{ fontSize: 9.5 }}>
                              {p.toolchain}
                            </div>
                          </td>
                          <td className="v-mono" style={{ fontSize: 10.5, whiteSpace: 'nowrap' }}>
                            {fmtBytes(p.elfBytes)}
                          </td>
                          <td className="v-mono" style={{ fontSize: 10, whiteSpace: 'nowrap' }}>
                            {p.sbpfVersion.replace('sBPF ', '')}
                          </td>
                          <td>
                            <span className={`v-tag${p.immutable ? ' emerald' : ''}`} style={{ fontSize: 9.5 }}>
                              {p.immutable ? 'YES' : 'MUT'}
                            </span>
                          </td>
                          <td>
                            <span
                              className={`v-tag${p.pqc.grade === 'A' ? ' emerald' : ''}`}
                              style={{ fontSize: 9.5, color: p.pqc.grade === 'A' ? undefined : pqcColor(p.pqc.grade) }}
                            >
                              {p.pqc.grade}
                            </span>
                          </td>
                          <td className="v-mono" style={{ fontSize: 10.5 }}>{p.syscallCount}</td>
                          <td className="v-mono" style={{ fontSize: 10 }}>
                            {p.checkers.length > 0 ? `${p.checkers.length} ✓` : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="v-between" style={{ fontSize: 10.5 }}>
                <span className="muted">
                  Click any row to inspect · check up to 3 rows to compare side-by-side
                </span>
                <button type="button" className="button primary" onClick={() => openOrFocus('compare')}>
                  Compare ({comparePrograms.length}) →
                </button>
              </div>
            </div>
          </WindowFrame>
        ) : null}

        {/* WINDOW 3: SIDE-BY-SIDE COMPARE */}
        {windows.compare.open ? (
          <WindowFrame
            title={`Compare — ${comparePrograms.map((p) => p.name).join(' vs ')}`}
            desktop={makeDesktop('compare')}
            note={
              <span className="muted" style={{ fontSize: 10.5 }}>
                Check up to 3 programs in the Index window to compare ELF size, ISA, writable globals, PQC grade, and syscalls
              </span>
            }
          >
            {comparePrograms.length === 0 ? (
              <div className="v-pane" style={{ fontSize: 11.5 }}>
                Select 2 or 3 programs from the Mainnet Index to compare them side-by-side.
              </div>
            ) : (
              <div className="v-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Metric</th>
                      {comparePrograms.map((p) => (
                        <th key={p.programId}>
                          <strong>{p.name}</strong>
                          <div className="v-mono muted" style={{ fontSize: 9.5 }}>{shortKey(p.programId, 5, 4)}</div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="muted">Toolchain</td>
                      {comparePrograms.map((p) => <td key={p.programId} className="v-mono" style={{ fontSize: 10.5 }}>{p.toolchain}</td>)}
                    </tr>
                    <tr>
                      <td className="muted">ELF Size</td>
                      {comparePrograms.map((p) => {
                        const minBytes = Math.min(...comparePrograms.map((x) => x.elfBytes));
                        const ratio = (p.elfBytes / minBytes).toFixed(1);
                        return (
                          <td key={p.programId} className="v-mono" style={{ fontSize: 10.5 }}>
                            <strong>{fmtBytes(p.elfBytes)}</strong>
                            {p.elfBytes > minBytes ? <span className="muted"> ({ratio}×)</span> : <span style={{ color: 'var(--brand-hi)' }}> (smallest)</span>}
                          </td>
                        );
                      })}
                    </tr>
                    <tr>
                      <td className="muted">sBPF ISA</td>
                      {comparePrograms.map((p) => <td key={p.programId} className="v-mono" style={{ fontSize: 10.5 }}>{p.sbpfVersion}</td>)}
                    </tr>
                    <tr>
                      <td className="muted">.text Slots</td>
                      {comparePrograms.map((p) => <td key={p.programId} className="v-mono" style={{ fontSize: 10.5 }}>{p.instructionSlots.toLocaleString()}</td>)}
                    </tr>
                    <tr>
                      <td className="muted">Immutability</td>
                      {comparePrograms.map((p) => (
                        <td key={p.programId}>
                          <span className={`v-tag${p.immutable ? ' emerald' : ''}`}>{p.immutable ? 'IMMUTABLE ✓' : 'MUTABLE'}</span>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="muted">Writable .data/.bss</td>
                      {comparePrograms.map((p) => <td key={p.programId} className="v-mono" style={{ fontSize: 10.5 }}>{p.writableBytes} B</td>)}
                    </tr>
                    <tr>
                      <td className="muted">Relocations</td>
                      {comparePrograms.map((p) => <td key={p.programId} className="v-mono" style={{ fontSize: 10.5 }}>{p.relocationCount}</td>)}
                    </tr>
                    <tr>
                      <td className="muted">PQC Readiness</td>
                      {comparePrograms.map((p) => (
                        <td key={p.programId} style={{ color: pqcColor(p.pqc.grade), fontSize: 10.5 }} className="v-mono">
                          <strong>Grade {p.pqc.grade}</strong> ({p.pqc.status})
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="muted">Syscalls</td>
                      {comparePrograms.map((p) => (
                        <td key={p.programId} className="v-mono" style={{ fontSize: 9.5 }}>
                          <strong>{p.syscallCount}:</strong> {p.syscalls.slice(0, 6).join(', ')}{p.syscalls.length > 6 ? ` +${p.syscalls.length - 6}` : ''}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="muted">Formal Checkers</td>
                      {comparePrograms.map((p) => (
                        <td key={p.programId} className="v-mono" style={{ fontSize: 10 }}>
                          {p.checkers.length > 0 ? p.checkers.join(', ') : 'None indexed'}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </WindowFrame>
        ) : null}

        {/* WINDOW 4: PROVERS, COMPILERS & PORTS MATRIX */}
        {windows.provers.open ? (
          <WindowFrame
            title={`Provers, Compilers & Ports (${PROVER_STACKS.length})`}
            desktop={makeDesktop('provers')}
            note={
              <div className="v-tabs" role="tablist">
                {(['All', 'Compiler + Prover', 'External Kernel', 'sBPF Runtime / JIT', 'PQC Signer', 'Static Hygiene'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`button${proverFilter === cat ? ' primary' : ''}`}
                    style={{ fontSize: 10.5 }}
                    onClick={() => setProverFilter(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            }
          >
            <div className="v-stack" style={{ gap: 8 }}>
              <div className="v-pane" style={{ fontSize: 11 }}>
                <span className="muted">
                  Next-gen Solana verification ecosystem: Lean 4, Anthropic AnTT/Rattle, Rootbit Z3, CRUST, trjitt, Blueshift Vector PQC, Certora SCP, Pinocchio/Sated, and 5 independent kernels.
                </span>
              </div>
              <div className="v-table-wrap" style={{ maxHeight: 430, overflowY: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Tool / Stack</th>
                      <th>Paradigm &amp; Target</th>
                      <th>Status</th>
                      <th>Ratum / CLI Integration</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProvers.map((s) => (
                      <tr key={s.id}>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <a href={s.repo} target="_blank" rel="noreferrer" style={{ fontWeight: 700, fontSize: 11.5 }}>
                            {s.name} ↗
                          </a>
                          <div className="v-mono muted" style={{ fontSize: 9.5 }}>
                            {s.author} · {s.license}
                          </div>
                        </td>
                        <td style={{ fontSize: 10.5 }}>
                          <div><strong>{s.paradigm}</strong></div>
                          <div className="muted">{s.targetLevel} · Axioms: {s.axioms}</div>
                          <div className="v-mono" style={{ fontSize: 9.5, marginTop: 2 }}>PQC: {s.pqcNote}</div>
                        </td>
                        <td>
                          <span
                            className={`v-tag${s.ratumStatus === 'PASSED' || s.ratumStatus === 'COMPATIBLE' ? ' emerald' : ''}`}
                            style={{ fontSize: 9.5, whiteSpace: 'nowrap' }}
                          >
                            {s.ratumStatus}
                          </span>
                        </td>
                        <td style={{ fontSize: 10.5 }}>
                          <div>{s.ratumDetail}</div>
                          <code className="v-mono muted" style={{ fontSize: 9.5 }}>{s.cliAdapter}</code>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </WindowFrame>
        ) : null}

        {/* WINDOW 5: CLI, CI & AGENT SKILL.MD */}
        {windows.skill.open ? (
          <WindowFrame
            title="CLI, GitHub Actions & Agent SKILL.md"
            desktop={makeDesktop('skill')}
          >
            <div className="v-stack" style={{ gap: 10, fontSize: 11 }}>
              <div className="v-pane v-stack" style={{ gap: 6 }}>
                <strong>1. Zero-Dependency CLI (Node 18+, works on any Program ID or .so)</strong>
                <pre className="v-mono" style={{ margin: 0, overflowX: 'auto', fontSize: 10 }}>{cliCmd}</pre>
                <button type="button" className="button" style={{ alignSelf: 'flex-start' }} onClick={() => copyText('skill-cli', cliCmd)}>
                  {copiedKey === 'skill-cli' ? 'Copied ✓' : 'Copy Command'}
                </button>
              </div>

              <div className="v-pane v-stack" style={{ gap: 6 }}>
                <strong>2. Install Agent SKILL.md (Claude Code, Cursor, Codex, Antigravity)</strong>
                <pre className="v-mono" style={{ margin: 0, overflowX: 'auto', fontSize: 10 }}>{skillCmd}</pre>
                <div className="v-row" style={{ gap: 6 }}>
                  <button type="button" className="button" onClick={() => copyText('skill-dl', skillCmd)}>
                    {copiedKey === 'skill-dl' ? 'Copied ✓' : 'Copy Skill Install'}
                  </button>
                  <a className="button" href="/SKILL.md" target="_blank" rel="noreferrer">Open SKILL.md ↗</a>
                </div>
              </div>

              <div className="v-pane v-stack" style={{ gap: 6 }}>
                <strong>3. Drop-In GitHub Actions Verification Gate</strong>
                <pre className="v-mono" style={{ margin: 0, overflowX: 'auto', fontSize: 10 }}>{ciYaml}</pre>
                <button type="button" className="button" style={{ alignSelf: 'flex-start' }} onClick={() => copyText('skill-ci', ciYaml)}>
                  {copiedKey === 'skill-ci' ? 'Copied ✓' : 'Copy CI YAML'}
                </button>
              </div>
            </div>
          </WindowFrame>
        ) : null}

        {/* WINDOW 6: TRUST MODEL */}
        {windows.trust.open ? (
          <WindowFrame
            title="README.txt — Trust Boundaries & Scope"
            desktop={makeDesktop('trust')}
          >
            <div className="v-stack" style={{ gap: 10, fontSize: 11.5 }}>
              <div className="v-pane v-stack" style={{ gap: 6 }}>
                <strong>Ratum Verify — Open-Source Public Good (Apache-2.0)</strong>
                <p style={{ margin: 0 }} className="muted">
                  Built for the next generation of Solana programs — Rust/Pinocchio/Anchor, Lean 4 (lean-svm), Anthropic AnTT/Rattle, Rootbit Z3, and CRUST. Every binary compiles to sBPF, so Layer 1–3 audits work immediately with zero language lock-in.
                </p>
                <ul style={{ margin: '4px 0 0 16px', padding: 0, lineHeight: 1.55 }}>
                  <li><strong>Layer 1 (ELF64 &amp; RPC):</strong> Canonical ELF trim &amp; SHA-256 parity, Loader v1–v4 immutability, sBPF version, `.text` slots, writable globals, relocations, panic surface, and exact syscall decoding (`.dynsym` + sBPF v3 Murmur3 `.text`).</li>
                  <li><strong>Layer 2 (PQC Readiness):</strong> Static detection of embedded Ed25519/Secp256k1/Secp256r1 precompiles and quantum-vulnerable syscalls (`sol_secp256k1_recover`, `alt_bn128`, ElGamal/curve ops).</li>
                  <li><strong>Layer 3 (ELF &amp; JIT):</strong> Optional `trjitt` dual-ISA verification on compiled `.so` binaries.</li>
                  <li><strong>Layer 4 (Multi-Prover):</strong> Auto-detects &amp; dispatches Lean 4, AnTT/Rattle, and Rootbit Z3 adapters.</li>
                  <li><strong>Layer 5 (Passport):</strong> Deterministic `passport.json` for releases, CI, and agent discovery.</li>
                </ul>
              </div>
              <div className="v-pane v-stack" style={{ gap: 4 }}>
                <strong>Honest Limitations</strong>
                <span className="muted">
                  Static PQC scanning proves absence of hardcoded classical precompile addresses and syscalls in the ELF, not dynamic runtime CPI targets passed by callers. Live RPC queries trust your configured RPC endpoint (switch to a private RPC in the menubar).
                </span>
              </div>
            </div>
          </WindowFrame>
        ) : null}

        {/* RIGHT-SIDE PLATINUM MAC DESKTOP ICONS */}
        <VerifyDesktopIcons
          activeWindow={activeWindow}
          openWindows={openWindowIds}
          compareCount={comparePrograms.length}
          indexCount={INDEXED_PROGRAMS.length}
          onOpenWindow={openOrFocus}
        />
      </main>

      <VerifyStatusBar
        activeWindow={activeWindow}
        openWindows={openWindowIds}
        indexedCount={INDEXED_PROGRAMS.length}
        rpcLabel={rpcLabel}
        onOpenWindow={openOrFocus}
      />
    </div>
  );
}
