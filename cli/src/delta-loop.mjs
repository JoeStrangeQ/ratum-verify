import fs from 'node:fs';
import path from 'node:path';

export const DELTA_STATE_SCHEMA = 'ratum-delta-loop/v1';
export const SCANNER_VERSION = '2026-12-21.2';

export function makeDefaultDeltaState(modelGeneration = 'frontier-2026-q4') {
  return {
    schema: DELTA_STATE_SCHEMA,
    scannerVersion: SCANNER_VERSION,
    modelGeneration,
    updatedAt: null,
    repos: {},
    seenFingerprints: [],
    history: [],
  };
}

export function loadDeltaState(statePath) {
  if (!fs.existsSync(statePath)) return makeDefaultDeltaState();
  try {
    const parsed = JSON.parse(fs.readFileSync(statePath, 'utf8'));
    if (parsed && parsed.schema === DELTA_STATE_SCHEMA && parsed.repos) {
      return parsed;
    }
  } catch {
    // fallback to clean state
  }
  return makeDefaultDeltaState();
}

export function fingerprintDeltaFinding(repo, finding) {
  const normSnippet = String(finding.snippet || finding.reason || '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 120);
  return `${repo}|${finding.checker || finding.check || finding.code || 'unknown'}|${finding.file || ''}|${normSnippet}`;
}

/**
 * Pure Stage 1 + Stage 2 trigger gate:
 * Decides whether a repository needs scanning (ZERO wasted clones/CPU/tokens on unchanged SHAs).
 */
export function evaluateRepoDelta({
  repo,
  headSha,
  prevEntry,
  scannerVersion = SCANNER_VERSION,
  proverDelta = false,
  modelDelta = false,
}) {
  if (!prevEntry) return { shouldScan: true, reason: 'initial_seed' };
  if (prevEntry.headSha !== headSha) {
    return { shouldScan: true, reason: `code_delta:${prevEntry.headSha?.slice(0, 7) || 'none'}->${headSha.slice(0, 7)}` };
  }
  if (prevEntry.scannerVersion !== scannerVersion) {
    return { shouldScan: true, reason: `scanner_delta:${prevEntry.scannerVersion}->${scannerVersion}` };
  }
  if (proverDelta) return { shouldScan: true, reason: 'prover_delta' };
  if (modelDelta) return { shouldScan: true, reason: 'model_delta' };
  return { shouldScan: false, reason: 'unchanged_sha_skip' };
}

/**
 * Deduplicate raw findings against persistent seenFingerprints, returning only novel hits.
 */
export function filterNovelFindings(repo, rawFindings, seenSet) {
  const novel = [];
  for (const f of rawFindings) {
    const fp = fingerprintDeltaFinding(repo, f);
    if (!seenSet.has(fp)) {
      seenSet.add(fp);
      novel.push({ ...f, fingerprint: fp });
    }
  }
  return novel;
}

/**
 * Emit clean-room triage queue files for novel findings (never auto-spams external repos).
 */
export function writeTriageQueue(queueRoot, repo, headSha, triggerReason, novelFindings) {
  if (novelFindings.length === 0) return null;
  const safeRepo = repo.replace(/[^a-zA-Z0-9._-]/g, '__');
  const dir = path.join(queueRoot, safeRepo);
  fs.mkdirSync(dir, { recursive: true });

  const issueMd = [
    `# Novel Clean-Room Finding: \`${repo}\` (\`${headSha.slice(0, 7)}\`)`,
    ``,
    `- **Trigger:** \`${triggerReason}\``,
    `- **Scanner Version:** \`${SCANNER_VERSION}\``,
    `- **Novel Findings:** ${novelFindings.length}`,
    ``,
    `## Evidence`,
    ...novelFindings.map(
      (f, i) =>
        `${i + 1}. **\`[${f.checker}]\`** \`${f.file || 'repo'}${f.line ? `:${f.line}` : ''}\` — ${f.reason}${f.snippet ? `\n   - Snippet: \`${f.snippet}\`` : ''}${f.fix ? `\n   - Suggested Fix: ${f.fix}` : ''}`,
    ),
    ``,
    `## Stage 2 Clean-Room Escalation Checklist`,
    `1. Confirm no existing upstream PR already fixes these lines (\`gh pr list --repo ${repo}\`).`,
    `2. Reproduce in fresh \`/tmp\` clone at \`${headSha}\` with upstream test suite.`,
    `3. Fork \`${repo}\`, apply minimal fix + regression test, verify 100% green, open clean PR.`,
    ``,
  ].join('\n');

  const issuePath = path.join(dir, 'TRIAGE.md');
  fs.writeFileSync(issuePath, issueMd);
  return issuePath;
}

export function formatQueueSummaryMarkdown(state, runReport) {
  const lines = [
    `# Ratum Autonomous Delta Bug-Loop Status`,
    ``,
    `- **Updated:** \`${state.updatedAt || 'never'}\``,
    `- **Scanner Version:** \`${state.scannerVersion}\``,
    `- **Model Generation:** \`${state.modelGeneration}\``,
    `- **Last Run:** Checked **${runReport.totalChecked}** repos · **${runReport.scannedCount} scanned** · **${runReport.skippedCount} skipped (unchanged SHA)** · **${runReport.novelCount} novel findings**`,
    `- **Stage 2 Escalation Triggers:** ${runReport.stage2Triggers.length > 0 ? runReport.stage2Triggers.map((t) => `\`${t}\``).join(', ') : 'None (0 LLM tokens burned)'}`,
    ``,
  ];

  if (Array.isArray(state.simdRadar) && state.simdRadar.length > 0) {
    lines.push(
      `## Live PQ / TxV2 / Crypto SIMD Radar (${state.simdRadar.length} open PRs)`,
      `| SIMD PR | Title | Updated |`,
      `| :--- | :--- | :--- |`,
    );
    for (const pr of state.simdRadar) {
      lines.push(`| [#${pr.number}](${pr.url}) | ${pr.title} | \`${(pr.updatedAt || '').slice(0, 10)}\` |`);
    }
    lines.push('');
  }

  lines.push(
    `## Tracked Repositories (${Object.keys(state.repos).length})`,
    `| Repo | Track | Mode | Pinned SHA | Last Action | Findings |`,
    `| :--- | :--- | :--- | :--- | :--- | ---: |`,
  );
  for (const [repo, info] of Object.entries(state.repos).sort(([a], [b]) => a.localeCompare(b))) {
    lines.push(
      `| [\`${repo}\`](https://github.com/${repo}) | ${info.track || 'Solana'} | \`${info.mode || 'clone'}\` | \`${(info.headSha || '').slice(0, 7)}\` | \`${info.lastAction || 'checked'}\` | ${info.lastFindingCount ?? 0} |`,
    );
  }
  lines.push('');
  return lines.join('\n');
}
