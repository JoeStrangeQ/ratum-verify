#!/usr/bin/env node
import fs from 'node:fs';
import {
  buildPassport,
  DEFAULT_DEVNET_RPC,
  DEFAULT_MAINNET_RPC,
  formatBenchmarkTable,
  formatBugReportMarkdown,
  runBenchmarkSuite,
  validateBenchSubmission,
  writeUpstreamBugPackets,
} from '../src/index.mjs';

function printHelp() {
  console.log(`ratum-verify v0.1.0 — Universal Solana sBPF Verifier, PQC Scorecard & Benchmark Arena CLI (Apache-2.0)

Usage:
  ratum-verify check <PROGRAM_ID | file.so | repo_dir> [options]
  ratum-verify pqc   <PROGRAM_ID | file.so> [options]
  ratum-verify bench <PROGRAM_ID | file.so> [more targets...] [options]
  ratum-verify validate-bench <file.json> [--verify-chain]

Options:
  --rpc <URL>         Solana JSON-RPC URL (default: Mainnet)
  --devnet            Use Solana Devnet RPC
  --local <file.so>   Compare live on-chain ELF SHA-256 against a local build
  --passport <file>   Write machine-readable JSON passport to file
  --out <file>        Output file (bench)
  --strict            Exit with code 2 when the verdict is NOT RUN
  --label <name>      Optional display label for bench target (repeatable)
  --cu <number>       Attach measured Agave/Mollusk CU for first bench target
  --ix <name>         Optional instruction label for --cu (e.g. withdraw)
  --verify-chain      Verify live Mainnet ELF SHA-256 parity during validate-bench
  --report <file.md>  Write a Markdown report
  --bug-loop <dir>    Write draft issue and PR files for each failed proof tool
  --json              Output raw JSON to stdout
  -h, --help          Show this help

Verdicts:
  PASS     something was verified, and nothing failed
  FAIL     a check ran and found a problem (exit code 1)
  NOT RUN  nothing was verified, or a check the project needs did not run
`);
}

function parseArgs(argv) {
  const args = {
    cmd: null,
    target: null,
    targets: [],
    labels: [],
    rpc: DEFAULT_MAINNET_RPC,
    local: null,
    passport: null,
    out: null,
    strict: false,
    cu: null,
    ix: null,
    verifyChain: false,
    report: null,
    bugLoop: null,
    json: false,
  };
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') {
      args.help = true;
    } else if (a === '--json') {
      args.json = true;
    } else if (a === '--verify-chain') {
      args.verifyChain = true;
    } else if (a === '--devnet') {
      args.rpc = DEFAULT_DEVNET_RPC;
    } else if (a === '--rpc' && argv[i + 1]) {
      args.rpc = argv[++i];
    } else if (a === '--local' && argv[i + 1]) {
      args.local = argv[++i];
    } else if (a === '--passport' && argv[i + 1]) {
      args.passport = argv[++i];
    } else if (a === '--out' && argv[i + 1]) {
      args.out = argv[++i];
    } else if (a === '--strict') {
      args.strict = true;
    } else if (a === '--label' && argv[i + 1]) {
      args.labels.push(argv[++i]);
    } else if (a === '--cu' && argv[i + 1]) {
      args.cu = Number(argv[++i]);
    } else if (a === '--ix' && argv[i + 1]) {
      args.ix = argv[++i];
    } else if (a === '--report' && argv[i + 1]) {
      args.report = argv[++i];
    } else if (a === '--bug-loop' && argv[i + 1]) {
      args.bugLoop = argv[++i];
    } else {
      pos.push(a);
    }
  }
  args.cmd = pos[0] || null;
  args.target = pos[1] || null;
  args.targets = pos.slice(1);
  return args;
}

function printHuman(p) {
  const count = (st) => p.provers.filter((r) => r.kind !== 'advisory' && r.status === st).length;
  console.log(`\n${p.verdict}  ${p.target}`);
  console.log(`${count('passed')} passed, ${count('failed')} failed, ${count('not-run')} not run\n`);
  for (const r of p.provers.filter((x) => x.kind !== 'advisory')) {
    console.log(`  ${r.status.replace('-', ' ').toUpperCase().padEnd(8)} ${r.checker}${r.reason ? `: ${r.reason}` : ''}`);
    for (const f of (r.findings || []).slice(0, 5)) console.log(`             ${f.file}:${f.line} ${f.reason || f.pattern}`);
  }
  const review = p.provers.filter((x) => x.kind === 'advisory' && x.status === 'failed');
  if (review.length > 0) {
    console.log('\nWorth a look (not confirmed bugs, and not part of the verdict):');
    for (const r of review) {
      console.log(`  ${r.checker}: ${r.reason || `${r.findings?.length ?? 1} match(es)`}`);
      for (const f of (r.findings || []).slice(0, 5)) console.log(`    ${f.file}:${f.line} ${f.reason}`);
    }
  }
  const idle = p.provers.filter((x) => x.kind === 'advisory' && x.status === 'not-run');
  if (idle.length > 0) console.log(`\nOptional scans not run: ${idle.map((r) => r.checker).join(', ')}`);
  console.log('');
  if (p.onChain) {
    const c = p.onChain;
    console.log(`Loader: ${c.loader}`);
    console.log(`Immutable: ${c.immutable ? 'YES (upgradeAuthority = null)' : `NO (authority: ${c.upgradeAuthority})`}`);
    if (c.lastDeployedSlot) console.log(`Last Deployed Slot: ${c.lastDeployedSlot}`);
    console.log(`ELF Size: ${c.elf.elfBytes.toLocaleString()} B (${c.elf.sbpfVersion}, ${c.elf.instructionSlots.toLocaleString()} slots)`);
    console.log(`Writable .data/.bss: ${c.elf.writableBytes} B`);
    console.log(`SHA-256: ${c.elf.sha256}`);
    console.log(`Syscalls (${c.elf.syscallCount}): ${c.elf.syscalls.join(', ') || 'none'}`);
  } else if (p.localElf) {
    const e = p.localElf;
    console.log(`Local ELF: ${e.path}`);
    console.log(`ELF Size: ${e.elfBytes.toLocaleString()} B (${e.sbpfVersion}, ${e.instructionSlots.toLocaleString()} slots)`);
    console.log(`Writable .data/.bss: ${e.writableBytes} B`);
    console.log(`SHA-256: ${e.sha256}`);
    console.log(`Syscalls (${e.syscallCount}): ${e.syscalls.join(', ') || 'none'}`);
  }
  if (p.pqc) {
    console.log(`PQC Migration Readiness: ${p.pqc.score}/${p.pqc.maxScore} (${p.pqc.tier} · ${p.pqc.status})`);
    console.log(`  ${p.pqc.summary}`);
    for (const f of p.pqc.findings) {
      console.log(`  - [${f.severity.toUpperCase()}] ${f.name}: ${f.reason}`);
    }
  }
  if (p.scorecard) {
    const sc = p.scorecard;
    console.log(`Readiness score: ${sc.earned}/${sc.measurableMax} measured points (${100 - sc.measurableMax} of 100 not measured)`);
    for (const m of sc.meters) {
      const pts = m.status === 'UNSCANNED' ? `—/${m.maxPoints}` : `${m.points}/${m.maxPoints}`;
      console.log(`  - [${m.status.padEnd(9)}] ${m.label.padEnd(32)} ${pts.padStart(6)}  ${m.summary}`);
      if (m.fix) console.log(`      Fix: ${m.fix}`);
    }
  }
  console.log('');
}

const args = parseArgs(process.argv.slice(2));
if (args.help || !args.cmd || !args.target) {
  printHelp();
  process.exit(args.help ? 0 : 1);
}

try {
  if (args.cmd === 'validate-bench') {
    const raw = JSON.parse(fs.readFileSync(args.target, 'utf8'));
    const res = await validateBenchSubmission(raw, {
      verifyChain: args.verifyChain,
      rpcUrl: args.rpc,
    });
    if (args.json) {
      console.log(JSON.stringify(res, null, 2));
    } else if (res.valid) {
      console.log(`VALID ratum-bench/v1 ✓ (${raw.provenance}) — ${args.target}`);
      for (const w of res.warnings) console.log(`  [WARN] ${w}`);
    } else {
      console.error(`INVALID ratum-bench/v1 ✗ — ${args.target}`);
      for (const e of res.errors) console.error(`  [ERR] ${e}`);
    }
    process.exit(res.valid ? 0 : 1);
  }

  if (args.cmd === 'bench') {
    const suite = await runBenchmarkSuite({
      targets: args.targets,
      rpcUrl: args.rpc,
      labels: args.labels,
      measuredCu: Number.isFinite(args.cu) ? args.cu : null,
      instruction: args.ix,
    });
    if (args.out) {
      fs.writeFileSync(args.out, JSON.stringify(suite, null, 2) + '\n');
    }
    if (args.json) {
      console.log(JSON.stringify(suite, null, 2));
    } else {
      console.log(formatBenchmarkTable(suite));
      if (args.out) console.log(`Saved ratum-bench/v1 artifact -> ${args.out} (import on https://ratum.xyz)`);
    }
    process.exit(0);
  }

  if (args.cmd !== 'check' && args.cmd !== 'pqc') throw new Error(`unknown command: ${args.cmd}`);

  const passport = await buildPassport({
    target: args.target,
    rpcUrl: args.rpc,
    localElfPath: args.local,
    runProvers: args.cmd === 'check',
  });
  if (args.passport) {
    fs.writeFileSync(args.passport, JSON.stringify(passport, null, 2) + '\n');
  }
  if (args.report) {
    fs.writeFileSync(args.report, formatBugReportMarkdown(passport));
  }
  if (args.bugLoop) {
    const packets = writeUpstreamBugPackets(args.bugLoop, passport);
    if (!args.json && packets.length > 0) {
      console.log(`Generated ${packets.length} upstream PR/Issue packet(s) in ${args.bugLoop}:`);
      for (const pk of packets) {
        console.log(`  - ${pk.checker} → ${pk.upstreamRepo} (${pk.packetDir})`);
      }
    }
  }
  if (args.json) {
    console.log(JSON.stringify(passport, null, 2));
  } else {
    printHuman(passport);
  }
  process.exit(passport.verdict === 'FAIL' ? 1 : args.strict && passport.verdict === 'NOT RUN' ? 2 : 0);
} catch (err) {
  console.error(`ratum-verify error: ${err.message}`);
  process.exit(1);
}
