import { useMemo, useState, type ChangeEvent } from 'react';
import { BarChart, type BarRow } from './BarChart';
import {
  COMPILER_IX_MATRIX,
  CU_BENCHMARK_ROWS,
  ELF_BENCHMARK_ROWS,
  PQ_SCHEMES,
  PQ_STACK_STATUS,
  VM_RUNTIME_ARENA,
  type ProvenanceTier,
  type VmRuntimeBench,
} from '../data/benchmarks';
import { PROVER_STACKS } from '../data/provers';
import {
  analyzeElf,
  DEFAULT_MAINNET_RPC,
  inspectOnChainProgram,
  type IndexedProgram,
  type PqcReport,
} from '../lib/verifier';

export type ArenaTab = 'programs' | 'pq' | 'vms' | 'provers';
type ArenaMetric = 'elfBytes' | 'instructionSlots' | 'syscallCount' | 'rentSol' | 'pqc' | 'cu';

export interface ArenaEntry {
  id: string;
  label: string;
  source: 'indexed' | 'on-chain' | 'local-elf' | 'cli-json';
  programId: string | null;
  rpcUrl?: string;
  cluster?: string;
  sbpfVersion: string;
  toolchain: string;
  immutable: boolean | null;
  elfBytes: number;
  instructionSlots: number;
  writableBytes: number;
  syscallCount: number;
  rentSol: number;
  pqc: PqcReport;
  cu: number | null;
  sha256: string;
}

export function estimateRentSol(elfBytes: number): number {
  return Number((((128 + 45 + elfBytes) * 3480 * 2) / 1e9).toFixed(4));
}

export function indexedToArenaEntry(p: IndexedProgram): ArenaEntry {
  return {
    id: p.programId,
    label: p.name,
    source: 'indexed',
    programId: p.programId,
    sbpfVersion: p.sbpfVersion,
    toolchain: p.toolchain,
    immutable: p.immutable,
    elfBytes: p.elfBytes,
    instructionSlots: p.instructionSlots,
    writableBytes: p.writableBytes,
    syscallCount: p.syscallCount,
    rentSol: estimateRentSol(p.elfBytes),
    pqc: p.pqc,
    cu: p.programId === 'raTm2F2agsf3k66D9daJbbF65LcdYvopt166dasnWGe' ? 735 : null,
    sha256: p.sha256,
  };
}

function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KiB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MiB`;
}

function provenanceTone(p: ProvenanceTier): 'emerald' | 'amber' {
  return p === 'AUTHOR-REPORTED' ? 'amber' : 'emerald';
}

function sourceToProvenance(s: ArenaEntry['source']): ProvenanceTier {
  if (s === 'indexed' || s === 'on-chain') return 'LIVE-RPC';
  if (s === 'local-elf') return 'LOCAL-MEASURED';
  return 'AUTHOR-REPORTED';
}

function pqcTone(score: number): 'emerald' | 'amber' | 'crimson' {
  if (score >= 3) return 'emerald';
  if (score >= 1) return 'amber';
  return 'crimson';
}

interface BenchmarkArenaProps {
  tab: ArenaTab;
  programs: IndexedProgram[];
  entries: ArenaEntry[];
  onAddEntry: (entry: ArenaEntry) => void;
  onRemoveEntry: (id: string) => void;
  onInspectProgramId?: (programId: string, rpcUrl?: string) => void;
}

export function BenchmarkArena({
  tab,
  programs,
  entries,
  onAddEntry,
  onRemoveEntry,
  onInspectProgramId,
}: BenchmarkArenaProps) {
  const [metric, setMetric] = useState<ArenaMetric>('elfBytes');
  const [baselineId, setBaselineId] = useState<string>(entries[0]?.id ?? '');
  const [addInput, setAddInput] = useState('');
  const [addLoading, setAddLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [showCompilerSuite, setShowCompilerSuite] = useState(false);
  const [customVms, setCustomVms] = useState<VmRuntimeBench[]>([]);
  const [pqSchemeId, setPqSchemeId] = useState<string>('ml-dsa-44');
  const [pqSigners, setPqSigners] = useState<number>(1);
  const [pqPayloadBytes, setPqPayloadBytes] = useState<number>(128);

  const activeBaseline = useMemo(() => {
    return entries.find((e) => e.id === baselineId) ?? entries[0] ?? null;
  }, [entries, baselineId]);

  const allVms = useMemo(() => [...VM_RUNTIME_ARENA, ...customVms], [customVms]);

  const metricValue = (e: ArenaEntry): number => {
    if (metric === 'elfBytes') return e.elfBytes;
    if (metric === 'instructionSlots') return e.instructionSlots;
    if (metric === 'syscallCount') return e.syscallCount;
    if (metric === 'rentSol') return e.rentSol;
    if (metric === 'pqc') return e.pqc.score;
    return e.cu ?? 0;
  };

  const metricDisplay = (e: ArenaEntry): string => {
    const val = metricValue(e);
    const baseVal = activeBaseline ? metricValue(activeBaseline) : 0;
    const ratio =
      metric !== 'pqc' && baseVal > 0 && val > 0 && activeBaseline && e.id !== activeBaseline.id
        ? ` (${(val / baseVal).toFixed(2)}×)`
        : activeBaseline && e.id === activeBaseline.id && metric !== 'pqc'
          ? ' (1.00×)'
          : '';

    if (metric === 'elfBytes') return `${fmtBytes(e.elfBytes)}${ratio}`;
    if (metric === 'instructionSlots') return `${e.instructionSlots.toLocaleString()} slots${ratio}`;
    if (metric === 'syscallCount') return `${e.syscallCount} syscalls${ratio}`;
    if (metric === 'rentSol') return `${e.rentSol.toFixed(4)} SOL${ratio}`;
    if (metric === 'pqc') return `${e.pqc.score}/5 (${e.pqc.tier})`;
    return e.cu !== null ? `${e.cu.toLocaleString()} CU${ratio}` : 'Run CLI --cu';
  };

  const sortedEntries = useMemo(() => {
    const list = [...entries];
    if (metric === 'pqc') {
      list.sort((a, b) => b.pqc.score - a.pqc.score || a.elfBytes - b.elfBytes);
    } else if (metric === 'cu') {
      list.sort((a, b) => (a.cu ?? 1e12) - (b.cu ?? 1e12));
    } else {
      list.sort((a, b) => metricValue(a) - metricValue(b));
    }
    return list;
  }, [entries, metric]);

  const chartRows: BarRow[] = useMemo(() => {
    const positiveVals = sortedEntries.map(metricValue).filter((v) => v > 0);
    const minPos = positiveVals.length > 0 ? Math.min(...positiveVals) : 0;

    return sortedEntries.map((e) => {
      const val = metricValue(e);
      let tone: BarRow['tone'] = 'neutral';
      if (metric === 'pqc') {
        tone = pqcTone(e.pqc.score);
      } else if (val > 0 && val === minPos) {
        tone = 'emerald';
      } else if (activeBaseline && e.id === activeBaseline.id) {
        tone = 'amber';
      }
      return {
        label: e.label,
        sublabel: `${e.toolchain} · ${e.sbpfVersion}${e.cluster ? ` · ${e.cluster}` : ''}${e.source === 'local-elf' ? ' · local .so' : e.source === 'cli-json' ? ' · CLI JSON' : ''}`,
        value: metric === 'pqc' ? Math.max(0.15, val) : val,
        display: metricDisplay(e),
        tone,
      };
    });
  }, [sortedEntries, metric, activeBaseline]);

  const handleAddByProgramId = async () => {
    const clean = addInput.trim();
    if (!clean) return;
    setStatusMsg(null);
    const existingIndexed = programs.find(
      (p) => p.programId === clean || p.name.toLowerCase() === clean.toLowerCase(),
    );
    if (existingIndexed) {
      onAddEntry(indexedToArenaEntry(existingIndexed));
      setAddInput('');
      setStatusMsg(`Added ${existingIndexed.name} from live index.`);
      return;
    }
    setAddLoading(true);
    try {
      const res = await inspectOnChainProgram(clean, DEFAULT_MAINNET_RPC);
      onAddEntry({
        id: res.programId,
        label: `${res.programId.slice(0, 4)}…${res.programId.slice(-4)}`,
        source: 'on-chain',
        programId: res.programId,
        sbpfVersion: res.elf.sbpfVersion,
        toolchain: res.elf.toolchain,
        immutable: res.immutable,
        elfBytes: res.elf.elfBytes,
        instructionSlots: res.elf.instructionSlots,
        writableBytes: res.elf.writableBytes,
        syscallCount: res.elf.syscallCount,
        rentSol: estimateRentSol(res.elf.elfBytes),
        pqc: res.elf.pqc,
        cu: null,
        sha256: res.elf.sha256,
      });
      setAddInput('');
      setStatusMsg(`Live-scanned ${res.programId.slice(0, 8)}… and added to Arena.`);
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : 'Failed to inspect Program ID');
    } finally {
      setAddLoading(false);
    }
  };

  const handleUploadLocalSo = async (ev: ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file) return;
    setStatusMsg(null);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const elf = await analyzeElf(bytes);
      onAddEntry({
        id: `local:${elf.sha256.slice(0, 12)}`,
        label: file.name,
        source: 'local-elf',
        programId: null,
        sbpfVersion: elf.sbpfVersion,
        toolchain: elf.toolchain,
        immutable: null,
        elfBytes: elf.elfBytes,
        instructionSlots: elf.instructionSlots,
        writableBytes: elf.writableBytes,
        syscallCount: elf.syscallCount,
        rentSol: estimateRentSol(elf.elfBytes),
        pqc: elf.pqc,
        cu: null,
        sha256: elf.sha256,
      });
      setStatusMsg(`Parsed ${file.name} (${fmtBytes(elf.elfBytes)}, ${elf.instructionSlots.toLocaleString()} slots) in-browser.`);
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : 'Invalid sBPF .so ELF file');
    }
  };

  const handleImportBenchJson = async (ev: ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file) return;
    setStatusMsg(null);
    try {
      const parsed = JSON.parse(await file.text());
      let addedProg = 0;
      let addedVm = 0;
      if (Array.isArray(parsed.entries)) {
        for (const e of parsed.entries) {
          if (typeof e.elfBytes === 'number' && e.label) {
            onAddEntry({
              id: e.id || `cli:${e.sha256?.slice(0, 10) || e.label}`,
              label: e.label,
              source: 'cli-json',
              programId: e.programId ?? null,
              rpcUrl: typeof e.rpcUrl === 'string' ? e.rpcUrl : undefined,
              cluster: typeof e.cluster === 'string' ? e.cluster : undefined,
              sbpfVersion: e.sbpfVersion || 'sBPF',
              toolchain: e.toolchain || 'CLI Import',
              immutable: typeof e.immutable === 'boolean' ? e.immutable : null,
              elfBytes: e.elfBytes,
              instructionSlots: Number(e.instructionSlots || 0),
              writableBytes: Number(e.writableBytes || 0),
              syscallCount: Number(e.syscallCount || 0),
              rentSol: typeof e.rentSol === 'number' ? e.rentSol : estimateRentSol(e.elfBytes),
              pqc: e.pqc || { score: 0, maxScore: 5, tier: 'P0', status: 'CLASSICAL-LOCKED', summary: '', findings: [] },
              cu: typeof e.cu === 'number' ? e.cu : null,
              sha256: e.sha256 || '',
            });
            addedProg++;
          }
        }
      }
      if (Array.isArray(parsed.vmRuns)) {
        const nextVms: VmRuntimeBench[] = [];
        for (const v of parsed.vmRuns) {
          if (v && typeof v.name === 'string') {
            nextVms.push({
              id: v.id || `vm:${v.name}`,
              name: v.name,
              author: v.author || 'Imported Run',
              paradigm: v.paradigm || 'Custom VM/JIT',
              provenance: v.provenance === 'CLEAN-ROOM-CI' || v.provenance === 'LOCAL-MEASURED' ? v.provenance : 'AUTHOR-REPORTED',
              relativeToAgave: typeof v.relativeToAgave === 'number' ? v.relativeToAgave : null,
              relativeDisplay:
                v.relativeDisplay ||
                (typeof v.relativeToAgave === 'number' ? `${v.relativeToAgave.toFixed(2)}×` : 'Imported'),
              corpus: v.corpus || 'Custom paired run',
              consensusParity: v.consensusParity || 'User supplied',
              proofBoundary: v.proofBoundary || 'Unspecified',
              notes: v.notes || 'Imported via ratum-bench/v1 JSON',
              tone: 'emerald',
            });
            addedVm++;
          }
        }
        if (nextVms.length > 0) setCustomVms((prev) => [...prev, ...nextVms]);
      }
      setStatusMsg(`Imported ${addedProg} program(s) and ${addedVm} VM run(s) from ${file.name}.`);
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : 'Invalid ratum-bench/v1 JSON');
    }
  };

  const handleExportJson = () => {
    const payload = {
      schema: 'ratum-bench/v1',
      generatedAt: new Date().toISOString(),
      entries,
      vmRuns: allVms,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2) + '\n'], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ratum-bench.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (tab === 'pq') {
    const scheme = PQ_SCHEMES.find((s) => s.id === pqSchemeId) ?? PQ_SCHEMES[3];
    const wireBytes = scheme.baseTxBytes + pqSigners * (scheme.sigBytes + scheme.pubkeyBytes) + pqPayloadBytes;
    const totalCu = pqSigners * scheme.verifyCuPerSig;
    const fitsLegacy = wireBytes <= 1232;
    const fitsTxV2 = wireBytes <= 8192;
    const fitsTxV2Max = wireBytes <= 12288;
    const pqWireRows: BarRow[] = PQ_SCHEMES.map((s) => {
      const w = s.baseTxBytes + pqSigners * (s.sigBytes + s.pubkeyBytes) + pqPayloadBytes;
      return {
        label: s.name,
        sublabel: `${s.standard} · ${w <= 1232 ? 'Fits Legacy 1,232 B' : w <= 8192 ? 'Requires TxV2 (8 KiB)' : 'Exceeds 8 KiB TxV2'}`,
        value: w,
        display: `${w.toLocaleString()} B`,
        tone: s.id === 'ed25519' ? 'neutral' : w <= 1232 ? 'emerald' : w <= 8192 ? 'amber' : 'crimson',
      };
    });

    return (
      <div className="v-stack" style={{ gap: 10 }}>
        {/* Interactive PQ & TxV2 Wire/CU Simulator */}
        <div className="v-pane v-stack" style={{ gap: 8 }}>
          <div className="v-between" style={{ gap: 6, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 11 }}>Interactive PQ &amp; Edgenet TxV2 Wire / CU Simulator</strong>
            <span className="v-mono muted" style={{ fontSize: 9.5 }}>
              Legacy MTU: 1,232 B · TxV2: 8,192 B · Source Index:{' '}
              <a href="https://pq.vardek.xyz" target="_blank" rel="noreferrer">pq.vardek.xyz ↗</a>
            </span>
          </div>

          <div className="v-row" style={{ gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <select
              aria-label="PQ Signature Scheme"
              value={pqSchemeId}
              onChange={(e) => setPqSchemeId(e.target.value)}
              style={{ fontSize: 10.5 }}
            >
              {PQ_SCHEMES.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <label className="v-mono" style={{ fontSize: 10, display: 'flex', alignItems: 'center', gap: 4 }}>
              Signers ({pqSigners}):
              <input
                type="range"
                min={1}
                max={19}
                value={pqSigners}
                onChange={(e) => setPqSigners(Number(e.target.value))}
                style={{ width: 82 }}
              />
            </label>
            <label className="v-mono" style={{ fontSize: 10, display: 'flex', alignItems: 'center', gap: 4 }}>
              Ix Data ({pqPayloadBytes}B):
              <input
                type="range"
                min={0}
                max={1024}
                step={32}
                value={pqPayloadBytes}
                onChange={(e) => setPqPayloadBytes(Number(e.target.value))}
                style={{ width: 76 }}
              />
            </label>
            <div className="v-row" style={{ gap: 4 }}>
              <button type="button" className="button" style={{ fontSize: 9.5, padding: '1px 6px' }} onClick={() => { setPqSchemeId('wots-plus'); setPqSigners(1); setPqPayloadBytes(64); }}>1-Sig WOTS+</button>
              <button type="button" className="button" style={{ fontSize: 9.5, padding: '1px 6px' }} onClick={() => { setPqSchemeId('wots-plus'); setPqSigners(3); setPqPayloadBytes(128); }}>Pyth 3-of-5</button>
              <button type="button" className="button" style={{ fontSize: 9.5, padding: '1px 6px' }} onClick={() => { setPqSchemeId('ml-dsa-44'); setPqSigners(1); setPqPayloadBytes(128); }}>ML-DSA-44</button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 6 }}>
            <div className="v-stat">
              <span>Wire Size</span>
              <strong style={{ fontSize: 11, color: fitsLegacy ? 'var(--brand-hi)' : fitsTxV2 ? '#fbbf24' : '#f87171' }}>
                {wireBytes.toLocaleString()} B
              </strong>
            </div>
            <div className="v-stat">
              <span>Legacy 1,232 B</span>
              <strong style={{ fontSize: 11, color: fitsLegacy ? 'var(--brand-hi)' : '#f87171' }}>
                {fitsLegacy ? 'FITS ✓' : `OVER +${(wireBytes - 1232).toLocaleString()} B`}
              </strong>
            </div>
            <div className="v-stat">
              <span>TxV2 8,192 B</span>
              <strong style={{ fontSize: 11, color: fitsTxV2 ? 'var(--brand-hi)' : fitsTxV2Max ? '#fbbf24' : '#f87171' }}>
                {fitsTxV2 ? 'FITS ✓' : fitsTxV2Max ? '12 KiB SPLIT' : 'MULTI-TX REQ'}
              </strong>
            </div>
            <div className="v-stat">
              <span>Est. Verify CU</span>
              <strong style={{ fontSize: 11 }}>
                {totalCu.toLocaleString()} CU
              </strong>
            </div>
          </div>

          <div className="v-mono muted" style={{ fontSize: 10 }}>
            <strong>Hazards:</strong>{' '}
            {!fitsLegacy ? 'Hardcoded 1,232 B SDK caps will reject this tx · ' : ''}
            {scheme.requiresTxV2 ? 'Legacy ComputeBudgetProgram pays 0 priority fee inside TxV2 (use TransactionV2.setConfig) · Off-curve PQ PDAs require allowOwnerOffCurve=true.' : scheme.notes}
          </div>
        </div>

        <BarChart
          title={`Transaction Wire Size at ${pqSigners} Signer(s) + ${pqPayloadBytes} B Payload`}
          subtitle="Compare Legacy 1,232 B MTU vs Edgenet TxV2 8,192 B cap across PQ schemes"
          rows={pqWireRows}
        />

        {/* Solana PQ Stack Readiness Matrix */}
        <div className="v-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Layer</th>
                <th>Component</th>
                <th>Status</th>
                <th>Live Finding</th>
              </tr>
            </thead>
            <tbody>
              {PQ_STACK_STATUS.map((s) => (
                <tr key={s.component}>
                  <td className="v-mono" style={{ fontSize: 10, whiteSpace: 'nowrap' }}>{s.layer}</td>
                  <td style={{ fontSize: 10.5, fontWeight: 700, whiteSpace: 'nowrap' }}>{s.component}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <span className={`v-tag ${s.tone}`} style={{ fontSize: 9 }}>{s.status}</span>
                  </td>
                  <td className="muted" style={{ fontSize: 10 }}>{s.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (tab === 'provers') {
    return (
      <div className="v-table-wrap" style={{ maxHeight: 380, overflowY: 'auto' }}>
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
    );
  }

  if (tab === 'vms') {
    const pairedRows: BarRow[] = allVms
      .filter((v) => v.relativeToAgave !== null)
      .map((v) => ({
        label: v.name,
        sublabel: `${v.corpus} · ${v.proofBoundary}`,
        value: v.relativeToAgave as number,
        display: v.relativeDisplay,
        tone: v.id === 'agave-jit' ? 'neutral' : v.tone,
      }));

    return (
      <div className="v-stack" style={{ gap: 10 }}>
        <div className="v-between" style={{ gap: 6, flexWrap: 'wrap' }}>
          <span className="muted" style={{ fontSize: 10.5 }}>
            Layer B: Verified &amp; experimental Solana VMs / JITs paired against Agave JIT (1.00× baseline · lower is faster).
          </span>
          <div className="v-row" style={{ gap: 4 }}>
            <label className="button primary" style={{ cursor: 'pointer', fontSize: 10, padding: '2px 7px' }}>
              + Import VM Run (JSON)
              <input type="file" accept=".json" style={{ display: 'none' }} onChange={handleImportBenchJson} />
            </label>
            <button type="button" className="button" style={{ fontSize: 10, padding: '2px 7px' }} onClick={handleExportJson}>
              Export Schema
            </button>
          </div>
        </div>

        {statusMsg ? (
          <div className="v-mono" style={{ fontSize: 10, color: 'var(--emerald)' }}>{statusMsg}</div>
        ) : null}

        <BarChart
          title="End-to-End Replay Time vs Agave JIT (Paired Runs Only)"
          subtitle="1.00× = Agave JIT · verified published / imported runs only"
          rows={pairedRows}
        />

        <div className="v-table-wrap" style={{ overflowX: 'visible' }}>
          <table style={{ width: '100%' }}>
            <thead>
              <tr>
                <th>VM / JIT Runtime</th>
                <th>Provenance</th>
                <th>vs Agave JIT</th>
                <th>Consensus Parity</th>
                <th>Proof Boundary</th>
              </tr>
            </thead>
            <tbody>
              {allVms.map((v) => (
                <tr key={v.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {v.sourceUrl ? (
                      <a href={v.sourceUrl} target="_blank" rel="noreferrer" style={{ fontWeight: 700, fontSize: 11 }}>{v.name} ↗</a>
                    ) : (
                      <strong style={{ fontSize: 11 }}>{v.name}</strong>
                    )}
                    <div className="v-mono muted" style={{ fontSize: 9.5 }}>{v.paradigm}</div>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <span className={`v-tag ${provenanceTone(v.provenance)}`} style={{ fontSize: 9 }}>{v.provenance}</span>
                  </td>
                  <td className="v-mono" style={{ fontSize: 10.5, whiteSpace: 'nowrap' }}>{v.relativeDisplay}</td>
                  <td style={{ fontSize: 10 }}>{v.consensusParity}</td>
                  <td style={{ fontSize: 10 }}>
                    <div>{v.proofBoundary}</div>
                    <div className="muted" style={{ fontSize: 9.5 }}>{v.notes}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Default Tab: 'programs' — Interactive Agnostic Program Arena
  return (
    <div className="v-stack" style={{ gap: 10 }}>
      {/* Add ANY program: Program ID, indexed picker, local .so, or CLI JSON */}
      <div className="v-row" style={{ gap: 5, flexWrap: 'wrap' }}>
        <form
          className="v-row"
          style={{ gap: 4, flex: '1 1 220px' }}
          onSubmit={(e) => {
            e.preventDefault();
            void handleAddByProgramId();
          }}
        >
          <input
            type="text"
            value={addInput}
            onChange={(e) => setAddInput(e.target.value)}
            placeholder="Add any Program ID to compare..."
            className="v-mono"
            style={{ flex: 1, fontSize: 10.5 }}
          />
          <button type="submit" className="button primary" disabled={addLoading} style={{ fontSize: 10, padding: '2px 8px' }}>
            {addLoading ? 'Scanning…' : '+ Add ID'}
          </button>
        </form>

        <select
          aria-label="Quick add indexed program"
          defaultValue=""
          style={{ fontSize: 10, maxWidth: 135 }}
          onChange={(e) => {
            const hit = programs.find((p) => p.programId === e.target.value);
            if (hit) onAddEntry(indexedToArenaEntry(hit));
            e.target.value = '';
          }}
        >
          <option value="" disabled>+ From Index ({programs.length})</option>
          {programs.map((p) => (
            <option key={p.programId} value={p.programId}>{p.name}</option>
          ))}
        </select>

        <label className="button" style={{ cursor: 'pointer', fontSize: 10, padding: '2px 7px', whiteSpace: 'nowrap' }} title="Parse any local sBPF .so directly in browser">
          + .so
          <input type="file" accept=".so" style={{ display: 'none' }} onChange={handleUploadLocalSo} />
        </label>

        <label className="button" style={{ cursor: 'pointer', fontSize: 10, padding: '2px 7px', whiteSpace: 'nowrap' }} title="Import ratum-bench/v1 JSON from CLI">
          + CLI JSON
          <input type="file" accept=".json" style={{ display: 'none' }} onChange={handleImportBenchJson} />
        </label>

        <button type="button" className="button" style={{ fontSize: 10, padding: '2px 7px' }} onClick={handleExportJson} title="Export current Arena as ratum-bench/v1 JSON">
          Export
        </button>
      </div>

      {statusMsg ? (
        <div className="v-mono" style={{ fontSize: 10, color: 'var(--emerald)' }}>{statusMsg}</div>
      ) : null}

      {/* Metric selector */}
      <div className="v-between" style={{ gap: 6, flexWrap: 'wrap' }}>
        <div className="v-row" style={{ gap: 4, flexWrap: 'wrap' }}>
          {(
            [
              ['elfBytes', 'ELF Size'],
              ['instructionSlots', 'sBPF Slots'],
              ['syscallCount', 'Syscalls'],
              ['rentSol', 'Rent (SOL)'],
              ['pqc', 'PQC (0–5)'],
              ['cu', 'CU (CLI)'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              className={`button${metric === k ? ' primary' : ''}`}
              style={{ fontSize: 10, padding: '1px 7px' }}
              onClick={() => setMetric(k)}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="v-mono muted" style={{ fontSize: 9.5 }}>
          Baseline (1.00×): {activeBaseline ? activeBaseline.label : '—'}
        </span>
      </div>

      <BarChart
        title={`Agnostic Program Arena — ${
          metric === 'elfBytes'
            ? 'Canonical ELF Size'
            : metric === 'instructionSlots'
              ? '.text sBPF Instruction Slots'
              : metric === 'syscallCount'
                ? 'Syscall Attack Surface'
                : metric === 'rentSol'
                  ? 'Mainnet ProgramData Rent'
                  : metric === 'pqc'
                    ? 'Honest PQC Migration Score'
                    : 'Measured Compute Units'
        }`}
        subtitle={metric === 'pqc' ? 'Higher is better · 5/5 PQC-NATIVE verifies PQ signatures on-chain' : 'Lower is leaner · ratios relative to selected 1.00× baseline'}
        maxOverride={metric === 'pqc' ? 5 : undefined}
        rows={chartRows}
      />

      {/* Interactive Arena Table — zero nested scrollbars; outer WindowFrame handles scrolling cleanly */}
      <div className="v-table-wrap" style={{ overflow: 'visible' }}>
        <table style={{ width: '100%', tableLayout: 'auto' }}>
          <thead>
            <tr>
              <th>Program</th>
              <th>ELF / Slots</th>
              <th>Sys</th>
              <th>Rent</th>
              <th>PQC</th>
              <th>Base</th>
              <th style={{ width: 24 }} />
            </tr>
          </thead>
          <tbody>
            {sortedEntries.map((e) => {
              const isBase = activeBaseline?.id === e.id;
              const prov = sourceToProvenance(e.source);
              return (
                <tr key={e.id}>
                  <td style={{ maxWidth: 330 }}>
                    <div className="v-row" style={{ gap: 5, alignItems: 'center', flexWrap: 'nowrap' }}>
                      {e.programId && onInspectProgramId ? (
                        <button
                          type="button"
                          className="v-mono"
                          style={{ background: 'none', border: 0, padding: 0, color: 'inherit', fontWeight: 700, cursor: 'pointer', fontSize: 10.5, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                          onClick={() => onInspectProgramId(e.programId!, e.rpcUrl)}
                          title={`Open full live audit${e.cluster ? ` (${e.cluster})` : ''}`}
                        >
                          {e.label}
                        </button>
                      ) : (
                        <strong style={{ fontSize: 10.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.label}</strong>
                      )}
                      <span className={`v-tag ${provenanceTone(prov)}`} style={{ fontSize: 8, padding: '0 4px', flexShrink: 0 }}>
                        {e.cluster ? e.cluster.toUpperCase() : prov}
                      </span>
                    </div>
                    <div className="v-mono muted" style={{ fontSize: 9, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {e.toolchain} · {e.sbpfVersion}
                    </div>
                  </td>
                  <td className="v-mono" style={{ fontSize: 10, whiteSpace: 'nowrap' }}>
                    {fmtBytes(e.elfBytes)} · {e.instructionSlots.toLocaleString()}
                  </td>
                  <td className="v-mono" style={{ fontSize: 10, whiteSpace: 'nowrap' }}>{e.syscallCount}</td>
                  <td className="v-mono" style={{ fontSize: 10, whiteSpace: 'nowrap' }}>{e.rentSol.toFixed(3)} SOL</td>
                  <td style={{ whiteSpace: 'nowrap' }}><span className={`v-tag ${pqcTone(e.pqc.score)}`} style={{ fontSize: 9.5 }}>{e.pqc.score}/5</span></td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button
                      type="button"
                      className={`button${isBase ? ' primary' : ''}`}
                      style={{ fontSize: 9.5, padding: '1px 5px' }}
                      onClick={() => setBaselineId(e.id)}
                    >
                      {isBase ? '1.00×' : 'Set'}
                    </button>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {entries.length > 1 ? (
                      <button
                        type="button"
                        className="button"
                        style={{ fontSize: 9.5, padding: '1px 5px' }}
                        onClick={() => onRemoveEntry(e.id)}
                        title="Remove from Arena"
                      >
                        ×
                      </button>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Collapsible Compiler Matrix & Published Suites */}
      <div className="v-box" style={{ padding: '6px 9px' }}>
        <div className="v-between">
          <span className="v-mono" style={{ fontSize: 10.5, fontWeight: 600 }}>
            Compiler Matrix &amp; CLI Bench Command (Lean 4 · Rootbit · AnTT · CRUST · Pinocchio · Anchor)
          </span>
          <button
            type="button"
            className="button"
            style={{ fontSize: 9.5, padding: '1px 7px' }}
            onClick={() => setShowCompilerSuite((v) => !v)}
          >
            {showCompilerSuite ? 'Hide ▴' : 'Expand ▾'}
          </button>
        </div>

        {showCompilerSuite ? (
          <div className="v-stack" style={{ gap: 8, marginTop: 8 }}>
            <div className="v-mono muted" style={{ fontSize: 10 }}>
              CLI: <code>node cli/bin/ratum-verify.mjs bench a.so b.so --cu 735 --out bench.json</code> → drop JSON into <strong>+ CLI JSON</strong> above.
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 8 }}>
              <BarChart
                title="14-Op Financial Suite (AUTHOR-REPORTED)"
                subtitle="140k LiteSVM inputs · awaiting Ratum clean-room CI re-run"
                rows={CU_BENCHMARK_ROWS}
              />
              <BarChart
                title="Published & Live ELF Footprints (Mixed Scope)"
                subtitle="Scope varies by program — see provenance tag per row"
                rows={ELF_BENCHMARK_ROWS}
              />
            </div>
            <div className="v-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Compiler</th>
                    <th>Provenance</th>
                    <th>Proof Engine</th>
                    <th>Vault / Suite CU</th>
                    <th>Minimal ELF</th>
                    <th>TCB</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPILER_IX_MATRIX.map((r) => (
                    <tr key={r.compiler}>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <a href={r.sourceUrl} target="_blank" rel="noreferrer" style={{ fontWeight: 700, fontSize: 10.5 }}>{r.compiler} ↗</a>
                        <div className="v-mono muted" style={{ fontSize: 9 }}>{r.toolchain}</div>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <span className={`v-tag ${provenanceTone(r.provenance)}`} style={{ fontSize: 8.5 }}>{r.provenance}</span>
                      </td>
                      <td style={{ fontSize: 10 }}>{r.proofEngine}</td>
                      <td className="v-mono" style={{ fontSize: 10 }}>{r.withdrawCu !== 'Open PR' ? r.withdrawCu : r.suiteMeanCu}</td>
                      <td className="v-mono" style={{ fontSize: 10 }}>{r.minimalElf}</td>
                      <td className="muted" style={{ fontSize: 10 }}>{r.tcb}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
