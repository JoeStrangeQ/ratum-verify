import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import {
  BenchmarkArena,
  estimateRentSol,
  indexedToArenaEntry,
  type ArenaEntry,
  type ArenaTab,
} from './components/BenchmarkArena';
import { SoundToggle } from './components/SoundToggle';
import {
  VerifyDesktopIcons,
  type VerifyWindowId,
} from './components/VerifyDesktopIcons';
import { VerifyStatusBar } from './components/VerifyStatusBar';
import { WindowFrame, type DesktopWindowProps } from './components/WindowFrame';
import {
  BUG_FINDINGS,
  PINNED_PQC_ARENA_ENTRIES,
  type BugSegment,
} from './data/benchmarks';
import bundledIndex from '../public/index.json';
import bundledFeed from '../public/feed.json';
import bundledSolpq from '../public/solpq.json';
import { QuantumRankings } from './components/QuantumRankings';
import { isSolpqFeed, SOLPQ_FEED, type SolpqFeed } from './lib/solpq';
import { PROOF_CHECKS } from './data/provers';
import {
  computeOnChainScorecard,
  extractGithubSlug,
  type MeterStatus,
  type VardekRepoAudit,
} from './lib/scorecard';
import { playSound } from './lib/sound';
import {
  analyzeElf,
  DEFAULT_MAINNET_RPC,
  indexedToInspection,
  inspectOnChainProgram,
  type ElfAnalysis,
  type IndexedProgram,
  type ProgramInspection,
} from './lib/verifier';

type SortKey = 'elfBytes' | 'syscallCount' | 'pqc' | 'name';
type IndexCategory = 'All' | 'Custody' | 'Core' | 'DEX' | 'AMM' | 'Lending' | 'Perps' | 'Staking' | 'Oracle' | 'Bridge' | 'Launchpad';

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

interface OpenPrItem {
  repo: string;
  track: string;
  number: number;
  title: string;
  author: string;
  url: string;
  updatedAt: string | null;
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
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
  const usable = Math.max(360, vw - 116);
  const heroW = Math.min(880, usable - 24);
  const heroX = Math.max(16, Math.round((usable - heroW) / 2));
  const arenaY = Math.min(368, Math.max(305, Math.round(vh * 0.41)));
  return {
    // Verify hero centered up top; Interactive Benchmark Arena open right below it.
    verify: { open: true, x: heroX, y: 34, width: heroW, z: 25 },
    benchmarks: { open: true, x: heroX, y: arenaY, width: heroW, z: 24 },
    bugs: { open: false, x: Math.max(20, heroX - 16), y: 52, width: Math.min(880, usable - 24), z: 21 },
    index: { open: false, x: Math.max(20, heroX - 8), y: 48, width: Math.min(880, usable - 24), z: 20 },
    quantum: { open: false, x: Math.max(20, heroX - 4), y: 44, width: Math.min(880, usable - 24), z: 18 },
    feed: { open: false, x: Math.max(20, heroX - 12), y: 56, width: Math.min(860, usable - 24), z: 19 },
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

function meterColor(status: MeterStatus): string {
  if (status === 'PASS') return 'var(--brand-hi)';
  if (status === 'PARTIAL' || status === 'WARN') return '#fbbf24';
  if (status === 'FAIL') return '#f87171';
  return 'rgba(148, 163, 184, 0.35)';
}

export function App() {
  const [windows, setWindows] = useState<Record<VerifyWindowId, WinLayout>>(makeInitialLayout);
  const [, setTopZ] = useState(30);
  const [menuOpen, setMenuOpen] = useState(false);

  // Auto-synced Mainnet Index & PQC Feed (fetches latest /index.json & /feed.json async on load)
  const [programs, setPrograms] = useState<IndexedProgram[]>(bundledIndex.programs as IndexedProgram[]);
  const [indexSyncedAt, setIndexSyncedAt] = useState<string>(bundledIndex.generatedAt);
  const [feedItems, setFeedItems] = useState<FeedItem[]>(bundledFeed.items as FeedItem[]);
  const [openPrs, setOpenPrs] = useState<OpenPrItem[]>(
    ((bundledFeed as { openPrs?: OpenPrItem[] }).openPrs ?? []) as OpenPrItem[],
  );
  const [feedSyncedAt, setFeedSyncedAt] = useState<string>(bundledFeed.updatedAt);
  const [feedLoading, setFeedLoading] = useState(false);
  const [feedTrack, setFeedTrack] = useState('All');
  const [feedView, setFeedView] = useState<'repos' | 'prs'>('repos');
  const [solpq, setSolpq] = useState<SolpqFeed>(bundledSolpq as SolpqFeed);
  const [vardekMap, setVardekMap] = useState<Map<string, VardekRepoAudit>>(() => new Map());

  useEffect(() => {
    let active = true;
    fetch(SOLPQ_FEED)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !isSolpqFeed(d)) return;
        setSolpq(d);
        const m = new Map<string, VardekRepoAudit>();
        for (const r of d.repos as unknown as VardekRepoAudit[]) {
          if (r?.repo) m.set(r.repo.toLowerCase(), r);
        }
        setVardekMap(m);
      })
      .catch(() => {});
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
          if (Array.isArray(d.openPrs)) setOpenPrs(d.openPrs as OpenPrItem[]);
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

  // Interactive Benchmark Arena state (Layer A agnostic programs + Layer B VM/JIT)
  const [benchTab, setBenchTab] = useState<ArenaTab>('programs');
  const [compareIds, setCompareIds] = useState<string[]>([
    'raTm2F2agsf3k66D9daJbbF65LcdYvopt166dasnWGe',
    'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
    'SQDS4ep65T869zMMBKyuUq6aD6EgTu8psMjkvj52pCf',
  ]);
  const [arenaEntries, setArenaEntries] = useState<ArenaEntry[]>(() => {
    // Clean 6-program contrasting baseline (SPL Token = 1.00x baseline; add any of 100 programs via picker)
    const defaults = [
      'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', // SPL Token (1.00x baseline)
      'SQDS4ep65T869zMMBKyuUq6aD6EgTu8psMjkvj52pCf', // Squads v4 (Anchor)
      'JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4', // Jupiter v6 (0/5 P0)
      'raTm2F2agsf3k66D9daJbbF65LcdYvopt166dasnWGe', // Ratum Vault (Lean 4)
    ];
    const indexed = defaults
      .map((id) => (bundledIndex.programs as IndexedProgram[]).find((p) => p.programId === id))
      .filter(Boolean)
      .map((p) => indexedToArenaEntry(p as IndexedProgram));
    return [...indexed, ...PINNED_PQC_ARENA_ENTRIES];
  });

  const addArenaEntry = (entry: ArenaEntry) => {
    setArenaEntries((prev) => {
      const idx = prev.findIndex((x) => x.id === entry.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = entry;
        return next;
      }
      return [...prev, entry];
    });
    playSound('click');
  };

  const removeArenaEntry = (id: string) => {
    setArenaEntries((prev) => prev.filter((x) => x.id !== id));
    playSound('click');
  };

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

  const runLiveInspect = async (idToScan: string, customRpcUrl?: string) => {
    const clean = idToScan.trim();
    if (!clean) return;
    setQueryId(clean);
    setLoading(true);
    setError(null);
    setLocalParity(null);
    openOrFocus('verify');
    try {
      const res = await inspectOnChainProgram(clean, customRpcUrl || DEFAULT_MAINNET_RPC);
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

  const exportIndexCsv = () => {
    const header = [
      'name',
      'programId',
      'category',
      'toolchain',
      'sbpfVersion',
      'immutable',
      'elfBytes',
      'instructionSlots',
      'syscallCount',
      'pqcScore',
      'pqcStatus',
      'sha256',
    ];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filteredIndex.map((p) =>
      [
        p.name,
        p.programId,
        p.category,
        p.toolchain,
        p.sbpfVersion,
        p.immutable,
        p.elfBytes,
        p.instructionSlots,
        p.syscallCount,
        `${p.pqc.score}/5`,
        p.pqc.status,
        p.sha256,
      ]
        .map(esc)
        .join(','),
    );
    const csv = [header.join(','), ...rows].join('\n') + '\n';
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ratum-mainnet-index.csv';
    a.click();
    URL.revokeObjectURL(url);
    playSound('click');
  };

  const exposureStats = useMemo(() => {
    const total = programs.length || 1;
    const immut = programs.filter((p) => p.immutable).length;
    const otter = programs.filter((p) => p.otterSec?.verified).length;
    const v3 = programs.filter((p) => p.sbpfVersion === 'sBPF v3').length;
    const p0 = programs.filter((p) => p.pqc.score === 0).length;
    const p1 = programs.filter((p) => p.pqc.score === 1).length;
    const p2 = programs.filter((p) => p.pqc.score === 2).length;
    const p3 = programs.filter((p) => p.pqc.score === 3).length;
    const totalRentSol = programs.reduce((acc, p) => acc + estimateRentSol(p.elfBytes), 0);
    return {
      total: programs.length,
      immut,
      immutPct: Math.round((immut / total) * 100),
      mutPct: Math.round(((programs.length - immut) / total) * 100),
      otter,
      otterPct: Math.round((otter / total) * 100),
      v3,
      v3Pct: Math.round((v3 / total) * 100),
      p0,
      p1,
      p2,
      p3,
      totalRentSol: totalRentSol.toFixed(1),
    };
  }, [programs]);

  const knownMeta = useMemo(
    () => programs.find((p) => p.programId === result.programId) ?? null,
    [programs, result.programId],
  );
  const matchedVardek = useMemo(() => {
    const slug = extractGithubSlug(knownMeta?.repo);
    return slug ? vardekMap.get(slug) ?? null : null;
  }, [knownMeta, vardekMap]);
  const scorecard = useMemo(
    () => computeOnChainScorecard(result, Boolean(localParity?.match), matchedVardek),
    [result, localParity, matchedVardek],
  );

  const cliLoopCmd = `node cli/bin/ratum-verify.mjs check . --bug-loop ./bug-loop-out`;
  const skillCmd = `curl -fsSL https://ratum.xyz/SKILL.md -o ~/.agents/skills/ratum/SKILL.md`;
  const shareText = `Audited ${knownMeta ? knownMeta.name : shortKey(result.programId)} on Ratum:\n• PQC: ${result.elf.pqc.score}/5 (${result.elf.pqc.status})\n• ${result.immutable ? 'IMMUTABLE' : 'MUTABLE'} · ${fmtBytes(result.elf.elfBytes)} (${result.elf.sbpfVersion}) · ${result.elf.syscallCount} syscalls\n\nAudits don't scale. Prove it: https://ratum.xyz @ratum_xyz`;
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
              onClick={() => setMenuOpen((o) => !o)}
            >
              <img src="/brand/ratum-mark.png" alt="Ratum" className="menubar-logo" width={18} height={18} />
              <span className="menubar-brand-text">Ratum</span>
              <span className="menubar-caret" aria-hidden="true">▾</span>
            </button>

            {menuOpen ? (
              <div className="ratum-dropdown" role="menu">
                <button type="button" role="menuitem" className="ratum-dropdown-item" onClick={() => openOrFocus('verify')}><span>Verify Program</span></button>
                <button type="button" role="menuitem" className="ratum-dropdown-item" onClick={() => openOrFocus('bugs')}><span>Bug Loop ({BUG_FINDINGS.length})</span></button>
                <button type="button" role="menuitem" className="ratum-dropdown-item" onClick={() => openOrFocus('index')}><span>Mainnet Index ({programs.length})</span></button>
                <button type="button" role="menuitem" className="ratum-dropdown-item" onClick={() => openOrFocus('quantum')}><span>Quantum Readiness ({solpq.repos.length})</span></button>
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
              href="https://github.com/JoeStrangeQ/ratum-verify"
              target="_blank"
              rel="noreferrer"
              style={{ textDecoration: 'none' }}
            >
              GitHub ↗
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
          </div>
        </div>
      </header>

      <main className="desktop" onPointerDown={() => setMenuOpen(false)}>
        {/* HERO WINDOW: FIRST-PRINCIPLES 3-STEP VERIFIER + CLI LOOP */}
        {windows.verify.open ? (
          <WindowFrame
            title="Ratum — Prove Your Code or Get Eaten"
            desktop={makeDesktop('verify')}
            note={
              <span className="muted" style={{ fontSize: 10.5 }}>
                Check any Solana program: who can upgrade it, what is in its bytecode, and how ready it is for post-quantum signatures.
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
                  <span>Metered Score</span>
                  <strong style={{ color: pqcColor(result.elf.pqc.score), fontSize: 11 }} title={scorecard.sourceEarned !== null ? `Live dual-layer: ${scorecard.onChainEarned}/60 on-chain + ${scorecard.sourceEarned}/30 source via solpq.xyz (+10 reserved for live PQC)` : '60 live on-chain pts · +30 source TxV2 via CLI or solpq.xyz · +10 reserved for live PQC'}>
                    {scorecard.earned}/{scorecard.measurableMax} · {result.elf.pqc.score}/5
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
                  <div className="v-row" style={{ gap: 5, flexShrink: 0 }}>
                    <button
                      type="button"
                      className="button"
                      style={{ fontSize: 10, whiteSpace: 'nowrap' }}
                      onClick={() => {
                        addArenaEntry({
                          id: result.programId,
                          label: knownMeta ? knownMeta.name : shortKey(result.programId),
                          source: isLiveResult ? 'on-chain' : 'indexed',
                          programId: result.programId,
                          sbpfVersion: result.elf.sbpfVersion,
                          toolchain: result.elf.toolchain,
                          immutable: result.immutable,
                          elfBytes: result.elf.elfBytes,
                          instructionSlots: result.elf.instructionSlots,
                          writableBytes: result.elf.writableBytes,
                          syscallCount: result.elf.syscallCount,
                          rentSol: estimateRentSol(result.elf.elfBytes),
                          pqc: result.elf.pqc,
                          cu: result.programId === 'raTm2F2agsf3k66D9daJbbF65LcdYvopt166dasnWGe' ? 735 : null,
                          sha256: result.elf.sha256,
                        });
                        setBenchTab('programs');
                        openOrFocus('benchmarks');
                      }}
                    >
                      + Arena →
                    </button>
                    <button
                      type="button"
                      className="button"
                      style={{ fontSize: 10, whiteSpace: 'nowrap' }}
                      onClick={() => setShowDetails((v) => !v)}
                    >
                      {showDetails ? 'Hide Details ▴' : 'Deep Forensics ▾'}
                    </button>
                  </div>
                </div>

                {/* Compact 6-segment metered bar (60 live on-chain + 30 CLI source + 10 reserved PQC) */}
                <div style={{ display: 'flex', gap: 3, height: 6, width: '100%' }} title="6-dimension metered scorecard (expand Deep Forensics for full breakdown)">
                  {scorecard.meters.map((m) => (
                    <div
                      key={m.id}
                      style={{
                        flex: m.maxPoints,
                        background: 'rgba(255,255,255,0.06)',
                        border: '1px solid rgba(255,255,255,0.12)',
                        position: 'relative',
                        overflow: 'hidden',
                      }}
                      title={`${m.label}: ${m.status === 'UNSCANNED' ? 'Run CLI' : `${m.points}/${m.maxPoints}`} (${m.status})`}
                    >
                      <div
                        style={{
                          width: m.status === 'UNSCANNED' || m.status === 'RESERVED' ? '0%' : `${Math.round((m.points / m.maxPoints) * 100)}%`,
                          height: '100%',
                          background: meterColor(m.status),
                        }}
                      />
                    </div>
                  ))}
                </div>

                {showDetails ? (
                  <div className="v-stack" style={{ gap: 5, paddingTop: 6, borderTop: '1px solid rgba(255,255,255,0.08)', fontSize: 10.5 }}>
                    {/* Full 6-Dimension Dual-Layer Metered Breakdown */}
                    <div className="v-stack" style={{ gap: 4, paddingBottom: 6, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                      <div className="v-between" style={{ flexWrap: 'wrap', gap: 4 }}>
                        <strong style={{ fontSize: 10.5 }}>
                          Dual-Layer Metered Scorecard ({scorecard.earned}/{scorecard.measurableMax} · max 90/100 classical)
                        </strong>
                        <span className="v-mono muted" style={{ fontSize: 9.5 }}>
                          {scorecard.sourceRepo ? (
                            <>
                              Source:{' '}
                              <a href="https://solpq.xyz" target="_blank" rel="noreferrer">
                                solpq.xyz ({scorecard.sourceRepo}@{scorecard.sourceSha}) ↗
                              </a>
                            </>
                          ) : (
                            '10 pts reserved for live PQC'
                          )}
                        </span>
                      </div>
                      {scorecard.meters.map((m) => (
                        <div key={m.id} className="v-stack" style={{ gap: 2 }}>
                          <div className="v-between" style={{ fontSize: 10 }}>
                            <span>
                              <strong>{m.label}</strong>{' '}
                              <span className="muted">({m.summary})</span>
                              {m.evidenceUrl && m.evidenceLabel ? (
                                <>
                                  {' '}
                                  <a href={m.evidenceUrl} target="_blank" rel="noreferrer" className="v-mono" style={{ fontSize: 9.5 }}>
                                    {m.evidenceLabel} ↗
                                  </a>
                                </>
                              ) : null}
                            </span>
                            <span className="v-mono" style={{ whiteSpace: 'nowrap', color: meterColor(m.status), marginLeft: 8 }}>
                              {m.status === 'UNSCANNED' ? `CLI /${m.maxPoints}` : `${m.points}/${m.maxPoints}`} · {m.status}
                            </span>
                          </div>
                          {m.fix ? (
                            <div className="v-mono muted" style={{ fontSize: 9.5 }}>Fix: {m.fix}</div>
                          ) : null}
                        </div>
                      ))}
                    </div>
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
            title="Bug Loop — Program & Compiler Fixes Caught by Ratum"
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
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 6 }}>
                <div className="v-stat">
                  <span>Immutable</span>
                  <strong style={{ color: 'var(--brand-hi)', fontSize: 11 }}>
                    {exposureStats.immut}/{exposureStats.total} ({exposureStats.immutPct}%)
                  </strong>
                </div>
                <div className="v-stat">
                  <span>Upgrade-Key Risk</span>
                  <strong style={{ color: '#fbbf24', fontSize: 11 }}>
                    {exposureStats.p2} ({exposureStats.mutPct}% mut)
                  </strong>
                </div>
                <div className="v-stat">
                  <span>Classical / Curve</span>
                  <strong style={{ color: '#f87171', fontSize: 11 }}>
                    {exposureStats.p0} P0 · {exposureStats.p1} P1
                  </strong>
                </div>
                <div className="v-stat">
                  <span>OtterSec · sBPF v3</span>
                  <strong style={{ fontSize: 11 }}>
                    {exposureStats.otterPct}% · {exposureStats.v3Pct}% v3
                  </strong>
                </div>
              </div>
              <div className="v-pane" style={{ fontSize: 10 }}>
                <span className="muted">
                  Updated weekly from Solana Mainnet RPC ({shortDate(indexSyncedAt)} · {exposureStats.totalRentSol} SOL rent). <strong>PQC:</strong> <code>3/5</code> ({exposureStats.p3}) · <code>2/5</code> ({exposureStats.p2}) · <code>1/5</code> ({exposureStats.p1}) · <code>0/5</code> ({exposureStats.p0}) · <code>5/5</code> PQC-Native (2 on Edgenet).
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
                <div className="v-row" style={{ gap: 5 }}>
                  <button type="button" className="button" onClick={exportIndexCsv}>
                    Export CSV
                  </button>
                  <button
                    type="button"
                    className="button primary"
                    onClick={() => {
                      for (const p of comparePrograms) addArenaEntry(indexedToArenaEntry(p));
                      setBenchTab('programs');
                      openOrFocus('benchmarks');
                    }}
                  >
                    Open in Arena ({comparePrograms.length}) →
                  </button>
                </div>
              </div>
            </div>
          </WindowFrame>
        ) : null}

        {/* QUANTUM READINESS RANKINGS (SolPQ data by nyk) */}
        {windows.quantum.open ? (
          <WindowFrame title="Quantum Readiness — Solana Projects Ranked" desktop={makeDesktop('quantum')}>
            <QuantumRankings
              feed={solpq}
              onOpenIndex={() => {
                setSortBy('pqc');
                setSortAsc(false);
                openOrFocus('index');
              }}
            />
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
                  <button type="button" className={`button${feedView === 'repos' ? ' primary' : ''}`} style={{ fontSize: 10, padding: '1px 6px' }} onClick={() => setFeedView('repos')}>
                    Repos ({feedItems.length})
                  </button>
                  <button type="button" className={`button${feedView === 'prs' ? ' primary' : ''}`} style={{ fontSize: 10, padding: '1px 6px' }} onClick={() => setFeedView('prs')}>
                    Open PRs ({openPrs.length})
                  </button>
                  {feedView === 'repos' ? (
                    (['All', 'PQC', 'AnTT', 'Lean', 'Rootbit', 'CRUST'] as const).map((t) => (
                      <button key={t} type="button" className={`button${feedTrack === t ? ' primary' : ''}`} style={{ fontSize: 10, padding: '1px 6px' }} onClick={() => setFeedTrack(t)}>
                        {t}
                      </button>
                    ))
                  ) : null}
                </div>
                <button type="button" className="button" style={{ fontSize: 10 }} disabled={feedLoading} onClick={() => void refreshFeedAsync()}>
                  {feedLoading ? 'Syncing…' : `Sync Live ↻ (${shortDate(feedSyncedAt)})`}
                </button>
              </div>
            }
          >
            <div className="v-table-wrap" style={{ maxHeight: 380, overflowY: 'auto' }}>
              {feedView === 'prs' ? (
                <table>
                  <thead>
                    <tr>
                      <th>Repo</th>
                      <th>Track</th>
                      <th>Open PR</th>
                      <th>Updated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {openPrs.length > 0 ? (
                      openPrs.map((pr) => (
                        <tr key={pr.url}>
                          <td className="v-mono" style={{ fontSize: 10, whiteSpace: 'nowrap' }}>{pr.repo}</td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <span className={`v-tag${pr.track.includes('PQC') ? ' emerald' : ''}`} style={{ fontSize: 9.5 }}>{pr.track}</span>
                          </td>
                          <td style={{ fontSize: 10.5 }}>
                            <a href={pr.url} target="_blank" rel="noreferrer" style={{ fontWeight: 600 }}>#{pr.number} {pr.title} ↗</a>
                            <div className="v-mono muted" style={{ fontSize: 9.5 }}>by @{pr.author}</div>
                          </td>
                          <td className="v-mono muted" style={{ fontSize: 10, whiteSpace: 'nowrap' }}>{shortDate(pr.updatedAt)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan={4} className="muted" style={{ fontSize: 10.5 }}>No open PRs currently across tracked PQC &amp; prover repos.</td></tr>
                    )}
                  </tbody>
                </table>
              ) : (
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
              )}
            </div>
          </WindowFrame>
        ) : null}

        {/* WINDOW 5: INTERACTIVE BENCHMARK ARENA (AGNOSTIC PROGRAMS + VM/JIT + PROVERS) */}
        {windows.benchmarks.open ? (
          <WindowFrame
            title="Benchmark Arena — Agnostic sBPF, Compilers & VM/JIT vs Agave"
            desktop={makeDesktop('benchmarks')}
            note={
              <div className="v-tabs" role="tablist">
                <button type="button" className={`button${benchTab === 'programs' ? ' primary' : ''}`} onClick={() => setBenchTab('programs')}>
                  Program Arena ({arenaEntries.length})
                </button>
                <button type="button" className={`button${benchTab === 'pq' ? ' primary' : ''}`} onClick={() => setBenchTab('pq')}>
                  PQ / TxV2 Sim
                </button>
                <button type="button" className={`button${benchTab === 'vms' ? ' primary' : ''}`} onClick={() => setBenchTab('vms')}>
                  VM / JIT Arena
                </button>
                <button type="button" className={`button${benchTab === 'provers' ? ' primary' : ''}`} onClick={() => setBenchTab('provers')}>
                  Proof checks ({PROOF_CHECKS.length})
                </button>
              </div>
            }
          >
            <BenchmarkArena
              tab={benchTab}
              programs={programs}
              entries={arenaEntries}
              onAddEntry={addArenaEntry}
              onRemoveEntry={removeArenaEntry}
              onInspectProgramId={(id, customRpcUrl) => {
                const hit = programs.find((p) => p.programId === id);
                if (hit && !customRpcUrl) selectIndexed(hit);
                else void runLiveInspect(id, customRpcUrl);
              }}
            />
          </WindowFrame>
        ) : null}

        <VerifyDesktopIcons
          activeWindow={activeWindow}
          openWindows={openWindowIds}
          indexCount={programs.length}
          bugCount={BUG_FINDINGS.length}
          quantumCount={solpq.repos.length}
          feedCount={feedItems.length}
          onOpenWindow={openOrFocus}
        />
      </main>

      <VerifyStatusBar
        activeWindow={activeWindow}
        openWindows={openWindowIds}
        indexedCount={programs.length}
        onOpenWindow={openOrFocus}
      />
    </div>
  );
}
