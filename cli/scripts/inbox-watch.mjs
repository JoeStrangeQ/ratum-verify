#!/usr/bin/env node
/**
 * Zero-Token Maintainer Inbox Watcher.
 * Polls all tracked upstream PRs & Issues authored by JoeStrangeQ via GitHub API
 * (0 clones, 0 LLM tokens). Emits bug-loop/INBOX.md and GITHUB_OUTPUT events ONLY
 * when a maintainer comments, merges, or closes an upstream item.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const BUG_LOOP_DIR = path.join(ROOT, 'bug-loop');
const STATE_PATH = path.join(BUG_LOOP_DIR, 'inbox-state.json');
const INBOX_MD_PATH = path.join(BUG_LOOP_DIR, 'INBOX.md');

export const TRACKED_UPSTREAM_ITEMS = [
  { repo: 'SrMessiSOL/rootbit', number: 29, kind: 'pr' },
  { repo: 'igneous-labs/sanctum-spl-stake-pool', number: 2, kind: 'pr' },
  { repo: 'kaylum54/lean-directory', number: 154, kind: 'pr' },
  { repo: 'kaylum54/lean-directory', number: 167, kind: 'pr' },
  { repo: 'solana-foundation/pay-skills', number: 402, kind: 'pr' },
  { repo: 'pae-labs/Refuto', number: 1, kind: 'issue' },
  { repo: 'jito-foundation/restaking', number: 284, kind: 'issue' },
  { repo: 'helium/helium-program-library', number: 1412, kind: 'issue' },
  { repo: 'helium/helium-program-library', number: 1415, kind: 'issue' },
];

const headers = { 'User-Agent': 'ratum-inbox-watcher' };
if (process.env.GITHUB_TOKEN) {
  headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
}

function loadState() {
  if (!fs.existsSync(STATE_PATH)) return { schema: 'ratum-inbox/v1', updatedAt: null, items: {} };
  try {
    return JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'));
  } catch {
    return { schema: 'ratum-inbox/v1', updatedAt: null, items: {} };
  }
}

async function fetchItemStatus({ repo, number, kind }) {
  const res = await fetch(`https://api.github.com/repos/${repo}/issues/${number}`, { headers });
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${repo}#${number}`);
  const data = await res.json();

  let latestCommentAuthor = null;
  let latestCommentAt = null;
  let latestCommentSnippet = null;
  if (data.comments > 0) {
    const cRes = await fetch(`https://api.github.com/repos/${repo}/issues/${number}/comments?per_page=10`, { headers });
    if (cRes.ok) {
      const comments = await cRes.json();
      if (Array.isArray(comments) && comments.length > 0) {
        const last = comments[comments.length - 1];
        latestCommentAuthor = last.user?.login || 'unknown';
        latestCommentAt = last.created_at || null;
        latestCommentSnippet = String(last.body || '').replace(/\s+/g, ' ').trim().slice(0, 140);
      }
    }
  }

  return {
    key: `${repo}#${number}`,
    repo,
    number,
    kind,
    title: data.title,
    state: data.state,
    merged: Boolean(data.pull_request?.merged_at),
    comments: data.comments || 0,
    updatedAt: data.updated_at,
    url: data.html_url,
    latestCommentAuthor,
    latestCommentAt,
    latestCommentSnippet,
  };
}

fs.mkdirSync(BUG_LOOP_DIR, { recursive: true });
const stateExists = fs.existsSync(STATE_PATH);
const state = loadState();
const events = [];
const currentItems = {};

for (const spec of TRACKED_UPSTREAM_ITEMS) {
  try {
    const live = await fetchItemStatus(spec);
    currentItems[live.key] = live;
    const prev = state.items?.[live.key];

    if (!prev) {
      if (live.state === 'closed' || live.comments > 0) {
        events.push({ type: live.state === 'closed' ? 'closed_or_merged' : 'active_discussion', item: live });
      }
      console.log(`SEED | ${live.key.padEnd(42)} | ${live.state} | comments:${live.comments}`);
    } else if (prev.state !== live.state || prev.merged !== live.merged || prev.comments !== live.comments) {
      const type = prev.state !== live.state || prev.merged !== live.merged ? 'status_changed' : 'new_comment';
      events.push({ type, item: live });
      console.log(`EVNT | ${live.key.padEnd(42)} | ${type} | ${live.state} | comments:${live.comments}`);
    } else {
      console.log(`SKIP | ${live.key.padEnd(42)} | unchanged (${live.state}, ${live.comments} comments)`);
    }
  } catch (err) {
    console.warn(`WARN | ${spec.repo}#${spec.number}: ${err.message}`);
  }
}

const hasRealDelta = !stateExists || events.length > 0;
if (hasRealDelta) {
  const now = new Date().toISOString();
  state.updatedAt = now;
  state.items = currentItems;
  fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2) + '\n');

  const lines = [
    `# Ratum Upstream PR & Issue Maintainer Inbox`,
    ``,
    `- **Updated:** \`${now}\``,
    `- **Tracked Upstream Items:** ${Object.keys(currentItems).length}`,
    `- **Actionable Events:** ${events.length}`,
    ``,
    `| Item | Kind | State | Comments | Latest Reply |`,
    `| :--- | :--- | :--- | ---: | :--- |`,
  ];
  for (const item of Object.values(currentItems)) {
    const reply = item.latestCommentAuthor
      ? `\`@${item.latestCommentAuthor}\` (${(item.latestCommentAt || '').slice(0, 10)}): ${item.latestCommentSnippet}`
      : '—';
    lines.push(`| [\`${item.key}\`](${item.url}) | ${item.kind} | \`${item.merged ? 'merged' : item.state}\` | ${item.comments} | ${reply} |`);
  }
  lines.push('');
  fs.writeFileSync(INBOX_MD_PATH, lines.join('\n'));
} else {
  console.log('NOOP | All upstream PRs & Issues unchanged (0 git noise, 0 tokens).');
}

if (process.env.GITHUB_OUTPUT) {
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `events=${events.length}\n`);
}
console.log(`\nInbox Watch complete: tracked=${Object.keys(currentItems).length} events=${events.length}`);
