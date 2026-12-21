import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { BarChart, type BarRow } from './components/BarChart';
import { SoundToggle } from './components/SoundToggle';
import {
  VerifyDesktopIcons,
  type VerifyWindowId,
} from './components/VerifyDesktopIcons';
import { VerifyStatusBar } from './components/VerifyStatusBar';
import { WindowFrame, type DesktopWindowProps } from './components/WindowFrame';
import {
  BUG_FINDINGS,
  CU_BENCHMARK_ROWS,
  ELF_BENCHMARK_ROWS,
  type BugSegment,
} from './data/benchmarks';
import bundledIndex from './data/mainnet-index.json';
import bundledFeed from './data/pqc-feed.json';
import { PROVER_STACKS } from './data/provers';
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

type SortKey = 'elfBytes' | 'syscallCount' | 'pqc' | 'name';
type IndexCategory = 'All' | 'Custody' | 'Core' | 'DEX' | 'AMM' | 'Lending' | 'Perps' | 'Staking' | 'Oracle' | 'Bridge' | 'Launchpad';
type BenchTab = 'graphs' | 'compare' | 'provers';

interface FeedItem {
  repo: string;
  figure: string;
  track: string;
  focus: string;
  url: string;
  stars: number;
  pushedAt: string | null;
  latestSha: string | null;
  latestMsg: string | null;
  latestDate: string | null;
}

const CONTRAST_CHIPS = [
  { label: 'Ratum · 3/5', id: 'raTm2F2agsf3k66D9daJbbF65LcdYvopt166dasnWGe' },
  { label: 'SPL Token · 3/5', id: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA' },
  { label: 'Squads v4 · 3/5', id: 'SQDS4ep65T869zMMBKyuUq6aD6EgTu8psMjkvj52pCf' },
  { label: 'Kamino · 2/5', id: 'KLend2g3cP87fffoy8q1mQqGKjrxjC8boSyAYavgmjD' },
  { label: 'Meteora · 2/5', id: 'LBUZKhRxPF3XUpBCjp4YzTKgLccjZhTSDM9YuVaPwxo' },
  { label: 'Pump.fun · 2/5', id: '6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P' },
  { label: 'Token-2022 · 1/5', id: 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb' },
  { label: 'Jupiter v6 · 0/5', id: 'JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4' },
  { label: 'Pyth · 0/5', id: 'rec5EKMGg6MxZYaMdyBfgwp4d5rB9T1VQH5pJv5LtFJ' },
];

interface WinLayout {
  open: boolean;
  x: number;
  y: number;
  width: number;
  z: number;
}

function makeInitialLayout(): Record<VerifyWindowId, WinLayout> {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1360;
  const usable = Math.max(360, vw - 128);
  const heroW = Math.min(640, usable - 32);
  const heroX = Math.max(16, Math.round((usable - heroW) / 2));
  return {
    // First-principles minimalism: ONE calm, high-utility Verify hero window centered up top.
    verify: { open: true, x: heroX, y: 48, width: heroW, z: 25 },
    bugs: { open: false, x: Math.max(20, heroX - 24), y: 56, width: Math.min(680, usable - 32), z: 21 },
    index: { open: false, x: Math.max(20, heroX - 10), y: 52, width: Math.min(650, usable - 32), z: 20 },
    feed: { open: false, x: Math.max(20, heroX - 20), y: 60, width: Math.min(660, usable - 32), z: 19 },
    benchmarks: { open: false, x: Math.max(20, heroX - 30), y: 54, width: Math.min(700, usable - 32), z: 18 },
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

function shortDate(iso: string | null): string {
  return iso ? iso.slice(0, 10) : '—';
}

function pqcColor(score: number): string {
  if (score >= 3) return 'var(--brand-hi)';
  if (score === 2) return '#fbbf24';
  if (score === 1) return '#fb923c';
  return '#f87171';
}

function pqcTone(score: number): BarRow['tone'] {
  if (score >= 3) return 'emerald';
  if (score >= 1) return 'amber';
  return 'crimson';
}

export function App() {
  const [windows, setWindows] = useState<Record<VerifyWindowId, WinLayout>>(makeInitialLayout);
  const [, setTopZ] = useState(30);
  const [menuOpen, setMenuOpen] = useState(false);

  const [rpcUrl, setRpcUrl] = useState(DEFAULT_MAINNET_RPC);
  const [rpcOpen, setRpcOpen] = useState(false);

  // Auto-synced Mainnet Index & PQC Feed (fetches latest /index.json & /feed.json async on load)
  const [programs, setPrograms] = useState<IndexedProgram[]>(bundledIndex.programs as IndexedProgram[]);
  const [indexSyncedAt, setIndexSyncedAt] = useState<string>(bundledIndex.generatedAt);
  const [feedItems, setFeedItems] = useState<FeedItem[]>(bundledFeed.items as FeedItem[]);
  const [feedSyncedAt, setFeedSyncedAt] = useState<string>(bundledFeed.updatedAt);
  const [feedLoading, setFeedLoading] = useState(false);
  const [feedTrack, setFeedTrack] = useState('All');

  useEffect(() => {
    let active = true;
    fetch('/index.json', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d?.programs?.length) {
          setPrograms(d.programs as IndexedProgram[]);
          if (d.generatedAt) setIndexSyncedAt(d.generatedAt);
        }
      })
      .catch(() => {});
    fetch('/feed.json', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d?.items?.length) {
          setFeedItems(d.items as FeedItem[]);
          if (d.updatedAt) setFeedSyncedAt(d.updatedAt);
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  // Hero Verify state
  const [queryId, setQueryId] = useState((bundledIndex.programs[0] as IndexedProgram).programId);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProgramInspection>(() => indexedToInspection(bundledIndex.programs[0] as IndexedProgram));
  const [isLiveResult, setIsLiveResult] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [localParity, setLocalParity] = useState<{ fileName: string; elf: ElfAnalysis; match: boolean } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Bug Loop segment filter
  const [bugSegment, setBugSegment] = useState<'All' | BugSegment>('All');

  // Index filters
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<IndexCategory>('All');
  const [onlyImmutable, setOnlyImmutable] = useState(false);
  const [onlySbpf3, setOnlySbpf3] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>('elfBytes');
  const [sortAsc, setSortAsc] = useState(true);

  // Benchmarks & Compare state
  const [benchTab, setBenchTab] = useState<BenchTab>('graphs');
  const [compareIds, setCompareIds] = useState<string[]>([
    'raTm2F2agsf3k66D9daJbbF65LcdYvopt166dasnWGe',
    'SQDS4ep65T869zMMBKyuUq6aD6EgTu8psMjkvj52pCf',
    'JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4',
  ]);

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
      setWindows((prev) => ({ ...prev, [id]: { ...prev[id], open: true, z: next } }));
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
    openOrFocus('verify');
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

  const selectIndexed = (p: IndexedProgram) => {
    setQueryId(p.programId);
    setError(null);
    setLocalParity(null);
    setResult(indexedToInspection(p));
    setIsLiveResult(false);
    openOrFocus('verify');
    playSound('click');
  };

  const handleLocalElfUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      const elf = await analyzeElf(buf);
      setLocalParity({ fileName: file.name, elf, match: elf.sha256 === result.elf.sha256 });
      setShowDetails(true);
      playSound(elf.sha256 === result.elf.sha256 ? 'tada' : 'error');
    } catch (err) {
      setError(`Local ELF error: ${err instanceof Error ? err.message : String(err)}`);
      playSound('error');
    }
    e.target.value = '';
  };

  const refreshFeedAsync = async () => {
    setFeedLoading(true);
    try {
      const updated = await Promise.all(
        feedItems.map(async (item) => {
          try {
            const [rRes, cRes] = await Promise.all([
              fetch(`https://api.github.com/repos/${item.repo}`),
              fetch(`https://api.github.com/repos/${item.repo}/commits?per_page=1`),
            ]);
            if (!rRes.ok || !cRes.ok) return item;
            const r = await rRes.json();
            const c = await cRes.json();
            const latest = Array.isArray(c) && c[0] ? c[0] : null;
            return {
              ...item,
              stars: typeof r.stargazers_count === 'number' ? r.stargazers_count : item.stars,
              pushedAt: r.pushed_at ?? item.pushedAt,
              latestSha: latest?.sha?.slice(0, 7) ?? item.latestSha,
              latestMsg: latest?.commit?.message?.split('\n')[0]?.slice(0, 88) ?? item.latestMsg,
              latestDate: latest?.commit?.committer?.date ?? item.latestDate,
            };
          } catch {
            return item;
          }
        }),
      );
      setFeedItems(updated);
      setFeedSyncedAt(new Date().toISOString());
      playSound('ding');
    } finally {
      setFeedLoading(false);
    }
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
      setSortAsc(key !== 'pqc');
    }
  };

  const visibleBugs = useMemo(
    () => (bugSegment === 'All' ? BUG_FINDINGS : BUG_FINDINGS.filter((b) => b.segment === bugSegment)),
    [bugSegment],
  );

  const visibleFeed = useMemo(
    () => (feedTrack === 'All' ? feedItems : feedItems.filter((f) => f.track.toLowerCase().includes(feedTrack.toLowerCase()))),
    [feedItems, feedTrack],
  );

  const filteredIndex = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = programs.filter((p) => {
      if (catFilter !== 'All' && p.category !== catFilter) return false;
      if (onlyImmutable && !p.immutable) return false;
      if (onlySbpf3 && p.sbpfVersion !== 'sBPF v3') return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q)
        || p.programId.toLowerCase().includes(q)
        || p.toolchain.toLowerCase().includes(q)
        || p.pqc.status.toLowerCase().includes(q)
        || p.syscalls.some((s) => s.toLowerCase().includes(q))
      );
    });
    const dir = sortAsc ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name) * dir;
      if (sortBy === 'pqc') return (a.pqc.score - b.pqc.score) * dir;
      return (a[sortBy] - b[sortBy]) * dir;
    });
  }, [catFilter, onlyImmutable, onlySbpf3, programs, search, sortAsc, sortBy]);

  const comparePrograms = useMemo(
    () => compareIds.map((id) => programs.find((p) => p.programId === id)).filter(Boolean) as IndexedProgram[],
    [compareIds, programs],
  );

  const knownMeta = useMemo(
    () => programs.find((p) => p.programId === result.programId) ?? null,
    [programs, result.programId],
  );

  const rpcLabel = rpcUrl.includes('devnet')
    ? 'DEVNET'
    : rpcUrl === DEFAULT_MAINNET_RPC
      ? 'MAINNET-BETA'
      : 'PRIVATE RPC';

  const cliLoopCmd = `node cli/bin/ratum-verify.mjs check . --bug-loop ./bug-loop-out`;
  const skillCmd = `curl -fsSL https://ratum.xyz/SKILL.md -o ~/.agents/skills/ratum-verify/SKILL.md`;
  const shareText = `Audited ${knownMeta ? knownMeta.name : shortKey(result.programId)} on Ratum Verify:\n• PQC: ${result.elf.pqc.score}/5 (${result.elf.pqc.status})\n• ${result.immutable ? 'IMMUTABLE' : 'MUTABLE'} · ${fmtBytes(result.elf.elfBytes)} (${result.elf.sbpfVersion}) · ${result.elf.syscallCount} syscalls\n\nAudits don't scale. Prove it: https://ratum.xyz @ratum_xyz`;
  const shareXUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}`;

  return (
    <div className="shell shell-desktop">
      <header>
        <div className="menubar">
          <div className="ratum-menu-wrap">
            <button
              type="button"
              className={`menubar-glyph${menuOpen ? ' is-open' : ''}`}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              onClick={() => { setRpcOpen(false); setMenuOpen((o) => !o); }}
            >
              <img src="/brand/ratum-mark.png" alt="Ratum" className="menubar-logo" width={18} height={18} />
              <span className="menubar-brand-text">Ratum Verify</span>
              <span className="menubar-caret" aria-hidden="true">▾</span>
            </button>

            {menuOpen ? (
              <div className="ratum-dropdown" role="menu">
                <button type="button" role="menuitem" className="ratum-dropdown-item" onClick={() => openOrFocus('verify')}><span>Verify Program</span></button>
                <button type="button" role="menuitem" className="ratum-dropdown-item" onClick={() => openOrFocus('bugs')}><span>Bug Loop ({BUG_FINDINGS.length})</span></button>
                <button type="button" role="menuitem" className="ratum-dropdown-item" onClick={() => openOrFocus('index')}><span>Mainnet Index ({programs.length})</span></button>
                <button type="button" role="menuitem" className="ratum-dropdown-item" onClick={() => openOrFocus('feed')}><span>PQC &amp; Prover Feed ({feedItems.length})</span></button>
                <button type="button" role="menuitem" className="ratum-dropdown-item" onClick={() => openOrFocus('benchmarks')}><span>CU / ELF Benchmarks</span></button>
                <div className="ratum-dropdown-sep" />
                <a role="menuitem" className="ratum-dropdown-item" href="/SKILL.md" target="_blank" rel="noreferrer" onClick={() => setMenuOpen(false)}>
                  <span>Raw SKILL.md</span><span className="v-mono v-muted">↗</span>
                </a>
                <a role="menuitem" className="ratum-dropdown-item" href="https://vault.ratum.xyz" target="_blank" rel="noreferrer" onClick={() => setMenuOpen(false)}>
                  <span>Ratum Vault</span><span className="v-mono v-muted">↗</span>
                </a>
              </div>
            ) : null}
          </div>

          <div className="menubar-extras">
            <SoundToggle />
            <a
              className="button menubar-cta"
              href="https://vault.ratum.xyz"
              target="_blank"
              rel="noreferrer"
              style={{ textDecoration: 'none' }}
            >
              Vault ↗
            </a>
            <a
              className="button menubar-cta"
              href="https://x.com/ratum_xyz"
              target="_blank"
              rel="noreferrer"
              style={{ textDecoration: 'none' }}
            >
              @ratum_xyz ↗
            </a>
            <div className="wallet">
              <button
                type="button"
                className="button"
                aria-expanded={rpcOpen}
                onClick={() => { setMenuOpen(false); setRpcOpen((v) => !v); }}
              >
                {rpcLabel}
              </button>
              {rpcOpen ? (
                <div className="wallet-popover" style={{ width: 300 }}>
                  <div className="v-stack" style={{ gap: 8 }}>
                    <strong style={{ fontSize: 11 }}>Solana RPC (Private RPC Override)</strong>
                    <input type="text" value={rpcUrl} onChange={(e) => setRpcUrl(e.target.value)} className="v-mono" style={{ width: '100%', fontSize: 11 }} />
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
        {/* HERO WINDOW: FIRST-PRINCIPLES 3-STEP VERIFIER + CLI LOOP */}
        {windows.verify.open ? (
          <WindowFrame
            title="Ratum Verify — Prove Your Code or Get Eaten"
            desktop={makeDesktop('verify')}
            note={
              <span className="muted" style={{ fontSize: 10.5 }}>
                Audits don&apos;t scale. Auto-updated Solana ELF, PQC &amp; multi-prover verification — fix your code &amp; fix the provers.
              </span>
            }
          >
            <div className="v-stack" style={{ gap: 10 }}>
              {/* Step 1: Instant Program ID / .so Audit */}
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
                  {loading ? 'Scanning…' : 'Scan Live'}
                </button>
                <label className="button" style={{ cursor: 'pointer', whiteSpace: 'nowrap' }} title="Check local .so SHA-256 against on-chain">
                  .so Parity
                  <input type="file" accept=".so" style={{ display: 'none' }} onChange={handleLocalElfUpload} />
                </label>
              </form>

              <div className="v-between" style={{ gap: 6, flexWrap: 'wrap' }}>
                <div className="v-row" style={{ gap: 4, flexWrap: 'wrap' }}>
                  {CONTRAST_CHIPS.map((c) => {
                    const hit = programs.find((p) => p.programId === c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        className={`button${result.programId === c.id ? ' primary' : ''}`}
                        style={{ fontSize: 10, padding: '1px 7px' }}
                        onClick={() => (hit ? selectIndexed(hit) : void runLiveInspect(c.id))}
                      >
                        {c.label}
                      </button>
                    );
                  })}
                </div>
                <span className="v-mono muted" style={{ fontSize: 9.5 }}>
                  {isLiveResult ? 'LIVE RPC' : `SYNCED ${shortDate(indexSyncedAt)}`}
                </span>
              </div>

              {error ? <div className="v-pane" style={{ borderColor: '#ef4444', color: '#fca5a5', fontSize: 11 }}>{error}</div> : null}

              {localParity ? (
                <div className="v-pane v-mono" style={{ fontSize: 10.5, color: localParity.match ? 'var(--brand-hi)' : '#f87171' }}>
                  Local {localParity.fileName}: {localParity.match ? 'EXACT BIT-FOR-BIT ON-CHAIN SHA-256 MATCH ✓' : 'SHA-256 MISMATCH ✗'}
                </div>
              ) : null}

              {/* Crisp 4-card Verdict Strip */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 6 }}>
                <div className="v-stat">
                  <span>Immutability</span>
                  <strong style={{ color: result.immutable ? 'var(--brand-hi)' : '#fbbf24', fontSize: 11 }}>
                    {result.immutable ? 'IMMUTABLE ✓' : 'MUTABLE'}
                  </strong>
                </div>
                <div className="v-stat">
                  <span>PQC Score</span>
                  <strong style={{ color: pqcColor(result.elf.pqc.score), fontSize: 11 }}>
                    {result.elf.pqc.score}/5 {result.elf.pqc.tier}
                  </strong>
                </div>
                <div className="v-stat">
                  <span>ELF / ISA</span>
                  <strong style={{ fontSize: 11 }}>{fmtBytes(result.elf.elfBytes)} · {result.elf.sbpfVersion.replace('sBPF ', '')}</strong>
                </div>
                <div className="v-stat">
                  <span>Syscalls</span>
                  <strong style={{ fontSize: 11 }}>{result.elf.syscallCount} ({result.elf.writableBytes}B rw)</strong>
                </div>
              </div>

              {/* Clean 1-line PQC verdict + collapsible deep forensics */}
              <div className="v-pane v-stack" style={{ gap: 6, fontSize: 11 }}>
                <div className="v-between" style={{ gap: 8 }}>
                  <span>
                    <strong style={{ color: pqcColor(result.elf.pqc.score) }}>{knownMeta ? knownMeta.name : shortKey(result.programId)} · {result.elf.pqc.status}:</strong>{' '}
                    <span className="muted">{result.elf.pqc.summary}</span>
                  </span>
                  <button
                    type="button"
                    className="button"
                    style={{ fontSize: 10, whiteSpace: 'nowrap', flexShrink: 0 }}
                    onClick={() => setShowDetails((v) => !v)}
                  >
                    {showDetails ? 'Hide Details ▴' : 'Deep Forensics ▾'}
                  </button>
                </div>

                {showDetails ? (
                  <div className="v-stack" style={{ gap: 5, paddingTop: 6, borderTop: '1px solid rgba(255,255,255,0.08)', fontSize: 10.5 }}>
                    <div className="v-between"><span className="muted">Toolchain</span><span className="v-mono">{result.elf.toolchain}</span></div>
                    <div className="v-between"><span className="muted">Canonical SHA-256</span><code className="v-mono">{result.elf.sha256.slice(0, 20)}…{result.elf.sha256.slice(-12)}</code></div>
                    <div className="v-between">
                      <span className="muted">Upgrade Governance</span>
                      <span className="v-mono" style={{ color: result.authorityInfo?.kind === 'BURNED' ? 'var(--brand-hi)' : result.authorityInfo?.kind === 'SYS-AUTH (EOA/PDA)' ? '#f87171' : '#fbbf24' }}>
                        {result.authorityInfo?.kind || (result.immutable ? 'BURNED' : 'MUTABLE')} {result.upgradeAuthority ? `(${shortKey(result.upgradeAuthority, 4, 4)})` : ''}
                      </span>
                    </div>
                    <div className="v-between">
                      <span className="muted">OtterSec Verifiable Build</span>
                      <span className="v-mono" style={{ color: result.otterSec?.verified ? 'var(--brand-hi)' : '#94a3b8' }}>
                        {result.otterSec?.checked ? (result.otterSec.verified ? 'VERIFIED ✓' : 'UNVERIFIED') : 'n/a'}
                      </span>
                    </div>
                    <div className="v-between"><span className="muted">Slots / Relocs</span><span className="v-mono">{result.elf.instructionSlots.toLocaleString()} slots · {result.elf.relocationCount} relocs</span></div>
                    {result.elf.risks.length > 0 ? (
                      <div className="v-stack" style={{ gap: 2 }}>
                        <span className="muted">Bytecode &amp; Governance Risk Flags ({result.elf.risks.length}):</span>
                        {result.elf.risks.map((rk, i) => (
                          <div key={i} className="v-mono" style={{ fontSize: 10, color: rk.severity === 'high' ? '#f87171' : rk.severity === 'medium' ? '#fbbf24' : '#94a3b8' }}>
                            [{rk.severity.toUpperCase()}] {rk.code} — {rk.reason}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="v-mono" style={{ fontSize: 10, color: 'var(--brand-hi)' }}>Bytecode Risk Flags: 0 (clean) ✓</div>
                    )}
                    {result.elf.pqc.findings.map((f, i) => (
                      <div key={i} className="v-mono" style={{ fontSize: 10, color: f.severity === 'blocking' ? '#f87171' : '#fbbf24' }}>
                        [PQC:{f.severity.toUpperCase()}] {f.name} — {f.reason}
                      </div>
                    ))}
                    <div className="v-row" style={{ flexWrap: 'wrap', gap: 4, marginTop: 2 }}>
                      {result.elf.syscalls.map((sc) => <span key={sc} className="v-tag" style={{ fontSize: 9.5 }}>{sc}</span>)}
                    </div>
                    <div className="v-row" style={{ gap: 6, marginTop: 2 }}>
                      <button type="button" className="button" onClick={() => copyText('passport', JSON.stringify(result, null, 2))}>
                        {copiedKey === 'passport' ? 'Copied passport.json ✓' : 'Copy passport.json'}
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Step 2 & 3: Ultra-Minimal Skill Strip + X Share CTA */}
              <div className="v-pane v-between" style={{ gap: 8, flexWrap: 'wrap', fontSize: 10.5 }}>
                <div className="v-stack" style={{ gap: 2, minWidth: 0, flex: 1 }}>
                  <div className="v-row" style={{ gap: 6 }}>
                    <strong>Agent Skill &amp; Bug Loop</strong>
                    <a href="/SKILL.md" target="_blank" rel="noreferrer" className="v-mono muted" style={{ fontSize: 9.5 }}>
                      SKILL.md ↗
                    </a>
                  </div>
                  <code className="v-mono muted" style={{ fontSize: 9.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {cliLoopCmd}
                  </code>
                </div>
                <div className="v-row" style={{ gap: 5, flexWrap: 'wrap' }}>
                  <button type="button" className="button" style={{ fontSize: 10 }} onClick={() => copyText('cli-loop', cliLoopCmd)}>
                    {copiedKey === 'cli-loop' ? 'Copied ✓' : 'Copy CLI'}
                  </button>
                  <button type="button" className="button" style={{ fontSize: 10 }} onClick={() => copyText('skill-install', skillCmd)}>
                    {copiedKey === 'skill-install' ? 'Copied ✓' : 'Copy Skill'}
                  </button>
                  <a
                    className="button primary"
                    style={{ fontSize: 10, textDecoration: 'none' }}
                    href={shareXUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Share on X ↗
                  </a>
                </div>
              </div>
            </div>
          </WindowFrame>
        ) : null}

        {/* WINDOW 2: SEGMENTED BUG LOOP (KILLER FEATURE) */}
        {windows.bugs.open ? (
          <WindowFrame
            title="Bug Loop — Program & Compiler Fixes Caught by Ratum Verify"
            desktop={makeDesktop('bugs')}
            note={
              <div className="v-row" style={{ gap: 4, flexWrap: 'wrap' }}>
                {(['All', 'Compiler / Verifier', 'PQC / Crypto', 'Runtime / ELF', 'Program Logic'] as const).map((seg) => {
                  const cnt = seg === 'All' ? BUG_FINDINGS.length : BUG_FINDINGS.filter((b) => b.segment === seg).length;
                  return (
                    <button
                      key={seg}
                      type="button"
                      className={`button${bugSegment === seg ? ' primary' : ''}`}
                      style={{ fontSize: 10, padding: '1px 7px' }}
                      onClick={() => setBugSegment(seg)}
                    >
                      {seg} ({cnt})
                    </button>
                  );
                })}
              </div>
            }
          >
            <div className="v-stack" style={{ gap: 8 }}>
              <div className="v-table-wrap" style={{ maxHeight: 360, overflowY: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Segment</th>
                      <th>Target</th>
                      <th>Finding / Retroactive Fix</th>
                      <th>Ref</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleBugs.map((b) => (
                      <tr key={b.id}>
                        <td style={{ whiteSpace: 'nowrap' }}><span className="v-tag" style={{ fontSize: 9.5 }}>{b.segment.split(' ')[0]}</span></td>
                        <td className="v-mono" style={{ fontSize: 10.5, whiteSpace: 'nowrap' }}>{b.target}</td>
                        <td style={{ fontSize: 10.5 }}>{b.summary}</td>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <a href={b.url} target="_blank" rel="noreferrer" className={`v-tag${b.status === 'Fixed (PR)' || b.status === 'Blocked' ? ' emerald' : ''}`} style={{ fontSize: 9.5, textDecoration: 'none' }}>
                            {b.ref} ↗
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="v-between" style={{ fontSize: 10.5 }}>
                <span className="muted">Generate a report with <code>--report findings.md</code> and submit upstream.</span>
                <button type="button" className="button primary" onClick={() => copyText('bug-cli', cliLoopCmd)}>
                  {copiedKey === 'bug-cli' ? 'Copied ✓' : 'Copy --report Command'}
                </button>
              </div>
            </div>
          </WindowFrame>
        ) : null}

        {/* WINDOW 3: AUTO-SYNCED 28-PROGRAM MAINNET INDEX */}
        {windows.index.open ? (
          <WindowFrame
            title={`Mainnet Index — ${filteredIndex.length} / ${programs.length} Programs`}
            desktop={makeDesktop('index')}
            note={
              <div className="v-row" style={{ gap: 6, width: '100%', flexWrap: 'wrap' }}>
                <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter program, toolchain, PQC..." style={{ flex: 1, minWidth: 140, fontSize: 11 }} />
                <select value={catFilter} onChange={(e) => setCatFilter(e.target.value as IndexCategory)} style={{ fontSize: 11 }}>
                  {(['All', 'Custody', 'Core', 'DEX', 'AMM', 'Lending', 'Perps', 'Staking', 'Oracle', 'Bridge', 'Launchpad'] as const).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <button type="button" className={`button${onlyImmutable ? ' primary' : ''}`} style={{ fontSize: 10 }} onClick={() => setOnlyImmutable((v) => !v)}>Immutable</button>
                <button type="button" className={`button${onlySbpf3 ? ' primary' : ''}`} style={{ fontSize: 10 }} onClick={() => setOnlySbpf3((v) => !v)}>sBPF v3</button>
              </div>
            }
          >
            <div className="v-stack" style={{ gap: 8 }}>
              <div className="v-pane" style={{ fontSize: 10 }}>
                <span className="muted">
                  Auto-synced every 6h via Solana RPC ({shortDate(indexSyncedAt)}). <strong>PQC:</strong> <code>3/5</code> Zero-Migration · <code>2/5</code> Upgrade-Key Risk · <code>1/5</code> Curve-Exposed · <code>0/5</code> Classical-Locked · <code>5/5</code> reserved for live PQC.
                </span>
              </div>
              <div className="v-table-wrap" style={{ maxHeight: 370, overflowY: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Cmp</th>
                      <th style={{ cursor: 'pointer' }} onClick={() => handleSort('name')}>Program</th>
                      <th style={{ cursor: 'pointer' }} onClick={() => handleSort('elfBytes')}>ELF</th>
                      <th>ISA</th>
                      <th>Immut</th>
                      <th style={{ cursor: 'pointer' }} onClick={() => handleSort('pqc')}>PQC</th>
                      <th style={{ cursor: 'pointer' }} onClick={() => handleSort('syscallCount')}>Sys</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredIndex.map((p) => (
                      <tr key={p.programId} style={{ cursor: 'pointer' }} onClick={() => selectIndexed(p)}>
                        <td onClick={(e) => e.stopPropagation()}>
                          <input type="checkbox" checked={compareIds.includes(p.programId)} onChange={() => toggleCompare(p.programId)} aria-label={`Compare ${p.name}`} />
                        </td>
                        <td>
                          <strong style={{ fontSize: 11 }}>{p.name}</strong>
                          <div className="v-mono muted" style={{ fontSize: 9.5 }}>{p.toolchain}</div>
                        </td>
                        <td className="v-mono" style={{ fontSize: 10.5, whiteSpace: 'nowrap' }}>{fmtBytes(p.elfBytes)}</td>
                        <td className="v-mono" style={{ fontSize: 10 }}>{p.sbpfVersion.replace('sBPF ', '')}</td>
                        <td><span className={`v-tag${p.immutable ? ' emerald' : ''}`} style={{ fontSize: 9.5 }}>{p.immutable ? 'YES' : 'MUT'}</span></td>
                        <td>
                          <span className={`v-tag${p.pqc.score >= 3 ? ' emerald' : ''}`} style={{ fontSize: 9.5, color: p.pqc.score >= 3 ? undefined : pqcColor(p.pqc.score) }} title={p.pqc.status}>
                            {p.pqc.score}/5
                          </span>
                        </td>
                        <td className="v-mono" style={{ fontSize: 10.5 }}>{p.syscallCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="v-between" style={{ fontSize: 10.5 }}>
                <span className="muted">Click row to audit · check up to 3 to compare</span>
                <button type="button" className="button primary" onClick={() => { setBenchTab('compare'); openOrFocus('benchmarks'); }}>
                  Compare ({comparePrograms.length}) →
                </button>
              </div>
            </div>
          </WindowFrame>
        ) : null}

        {/* WINDOW 4: AUTO-SYNCED PQC & PROVER REPO FEED */}
        {windows.feed.open ? (
          <WindowFrame
            title="PQC & Prover Feed — Live Key-Figure Repos"
            desktop={makeDesktop('feed')}
            note={
              <div className="v-between" style={{ width: '100%' }}>
                <div className="v-row" style={{ gap: 4, flexWrap: 'wrap' }}>
                  {(['All', 'PQC', 'AnTT', 'Lean', 'Rootbit', 'CRUST'] as const).map((t) => (
                    <button key={t} type="button" className={`button${feedTrack === t ? ' primary' : ''}`} style={{ fontSize: 10, padding: '1px 6px' }} onClick={() => setFeedTrack(t)}>
                      {t}
                    </button>
                  ))}
                </div>
                <button type="button" className="button" style={{ fontSize: 10 }} disabled={feedLoading} onClick={() => void refreshFeedAsync()}>
                  {feedLoading ? 'Syncing…' : `Sync Live ↻ (${shortDate(feedSyncedAt)})`}
                </button>
              </div>
            }
          >
            <div className="v-table-wrap" style={{ maxHeight: 380, overflowY: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>Repo &amp; Figure</th>
                    <th>Track</th>
                    <th>Latest Commit</th>
                    <th>★</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleFeed.map((f) => (
                    <tr key={f.repo}>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <a href={f.url} target="_blank" rel="noreferrer" style={{ fontWeight: 700, fontSize: 11 }}>{f.repo} ↗</a>
                        <div className="v-mono muted" style={{ fontSize: 9.5 }}>{f.figure}</div>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <span className={`v-tag${f.track.includes('PQC') ? ' emerald' : ''}`} style={{ fontSize: 9.5 }}>{f.track}</span>
                      </td>
                      <td style={{ fontSize: 10.5 }}>
                        <div>{f.latestMsg || f.focus}</div>
                        <div className="v-mono muted" style={{ fontSize: 9.5 }}>{f.latestSha || '—'} · {shortDate(f.latestDate || f.pushedAt)}</div>
                      </td>
                      <td className="v-mono" style={{ fontSize: 10.5 }}>{f.stars.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </WindowFrame>
        ) : null}

        {/* WINDOW 5: BENCHMARKS (1-BAR-PER-PROVER GRAPHS + COMPARE + PROVERS) */}
        {windows.benchmarks.open ? (
          <WindowFrame
            title="Benchmarks — CU, ELF Size & Prover Matrix"
            desktop={makeDesktop('benchmarks')}
            note={
              <div className="v-tabs" role="tablist">
                <button type="button" className={`button${benchTab === 'graphs' ? ' primary' : ''}`} onClick={() => setBenchTab('graphs')}>CU &amp; ELF Graphs</button>
                <button type="button" className={`button${benchTab === 'compare' ? ' primary' : ''}`} onClick={() => setBenchTab('compare')}>Compare ({comparePrograms.length})</button>
                <button type="button" className={`button${benchTab === 'provers' ? ' primary' : ''}`} onClick={() => setBenchTab('provers')}>Provers ({PROVER_STACKS.length})</button>
              </div>
            }
          >
            {benchTab === 'graphs' ? (
              <div className="v-stack" style={{ gap: 10 }}>
                <BarChart
                  title="Mean Compute Units — 14-Op Financial Suite (1 Bar per Compiler)"
                  subtitle="Published 140k LiteSVM inputs · lower is better"
                  rows={CU_BENCHMARK_ROWS}
                />
                <BarChart
                  title="Minimal SPL Token / Vault ELF Size (1 Bar per Toolchain)"
                  subtitle="Verified measured / live Mainnet bytes"
                  rows={ELF_BENCHMARK_ROWS}
                />
              </div>
            ) : benchTab === 'compare' ? (
              <div className="v-stack" style={{ gap: 10 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 8 }}>
                  <BarChart
                    title="ELF Footprint"
                    subtitle="Lower = smaller surface"
                    rows={comparePrograms.map((p) => ({
                      label: p.name,
                      sublabel: p.sbpfVersion,
                      value: p.elfBytes,
                      display: fmtBytes(p.elfBytes),
                      tone: p.elfBytes === Math.min(...comparePrograms.map((x) => x.elfBytes)) ? 'emerald' : 'neutral',
                    }))}
                  />
                  <BarChart
                    title="PQC Score (0–5)"
                    subtitle="5/5 = Live On-Chain PQC"
                    maxOverride={5}
                    rows={comparePrograms.map((p) => ({
                      label: p.name,
                      sublabel: p.pqc.status,
                      value: Math.max(0.15, p.pqc.score),
                      display: `${p.pqc.score}/5`,
                      tone: pqcTone(p.pqc.score),
                    }))}
                  />
                </div>
                <div className="v-table-wrap">
                  <table>
                    <thead>
                      <tr><th>Metric</th>{comparePrograms.map((p) => <th key={p.programId}>{p.name}</th>)}</tr>
                    </thead>
                    <tbody>
                      <tr><td className="muted">Toolchain</td>{comparePrograms.map((p) => <td key={p.programId} className="v-mono" style={{ fontSize: 10 }}>{p.toolchain}</td>)}</tr>
                      <tr><td className="muted">Immutability</td>{comparePrograms.map((p) => <td key={p.programId}><span className={`v-tag${p.immutable ? ' emerald' : ''}`}>{p.immutable ? 'IMMUTABLE' : 'MUTABLE'}</span></td>)}</tr>
                      <tr><td className="muted">Slots / Writable</td>{comparePrograms.map((p) => <td key={p.programId} className="v-mono" style={{ fontSize: 10 }}>{p.instructionSlots.toLocaleString()} · {p.writableBytes} B</td>)}</tr>
                      <tr><td className="muted">Syscalls</td>{comparePrograms.map((p) => <td key={p.programId} className="v-mono" style={{ fontSize: 10 }}>{p.syscallCount}</td>)}</tr>
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="v-table-wrap" style={{ maxHeight: 370, overflowY: 'auto' }}>
                <table>
                  <thead>
                    <tr><th>Prover / Compiler</th><th>Paradigm</th><th>Axioms</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {PROVER_STACKS.map((s) => (
                      <tr key={s.id}>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <a href={s.repo} target="_blank" rel="noreferrer" style={{ fontWeight: 700, fontSize: 11 }}>{s.name} ↗</a>
                          <div className="v-mono muted" style={{ fontSize: 9.5 }}>{s.author}</div>
                        </td>
                        <td style={{ fontSize: 10.5 }}>{s.paradigm}</td>
                        <td className="muted" style={{ fontSize: 10 }}>{s.axioms}</td>
                        <td><span className={`v-tag${s.ratumStatus === 'PASSED' || s.ratumStatus === 'COMPATIBLE' ? ' emerald' : ''}`} style={{ fontSize: 9.5 }}>{s.ratumStatus}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </WindowFrame>
        ) : null}

        <VerifyDesktopIcons
          activeWindow={activeWindow}
          openWindows={openWindowIds}
          indexCount={programs.length}
          bugCount={BUG_FINDINGS.length}
          feedCount={feedItems.length}
          onOpenWindow={openOrFocus}
        />
      </main>

      <VerifyStatusBar
        activeWindow={activeWindow}
        openWindows={openWindowIds}
        indexedCount={programs.length}
        rpcLabel={rpcLabel}
        onOpenWindow={openOrFocus}
      />
    </div>
  );
}
