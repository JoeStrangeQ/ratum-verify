#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');

export const TRACKED_REPOS = [
  { repo: 'blueshift-gg/vector', figure: 'Blueshift / Dean', track: 'PQC Signing', focus: 'ML-DSA-44, Falcon-512, Winternitz & XMSS offline signing on Solana' },
  { repo: 'blueshift-gg/solana-winternitz-vault', figure: 'Blueshift / Dean', track: 'PQC Vault', focus: 'Hash-based Winternitz quantum-resistant Solana vault' },
  { repo: 'blueshift-gg/sbpf', figure: 'Blueshift', track: 'sBPF Assembly', focus: 'Direct sBPF assembly toolchain for ultra-minimal Solana programs' },
  { repo: 'aeyakovenko/lean-svm', figure: 'Anatoly Yakovenko', track: 'Lean 4 → sBPF', focus: 'Certified Lean 4 to sBPF v3 compiler (--certify)' },
  { repo: 'aeyakovenko/svm-antt', figure: 'Anatoly Yakovenko', track: 'AnTT / Rattle', focus: 'Solana VM runtime model in Anthropic AnTT (0 axioms)' },
  { repo: 'aeyakovenko/percolator-rattle', figure: 'Anatoly Yakovenko', track: 'AnTT Port', focus: 'Percolator protocol specs & proofs ported to AnTT/Rattle' },
  { repo: 'anthropics/rattle', figure: 'Anthropic', track: 'AnTT / Rattle', focus: 'Verified Rust-like systems language + Cartesian cubical proof checker' },
  { repo: 'SrMessiSOL/rootbit', figure: 'SrMessiSOL', track: 'Rootbit Z3', focus: 'Z3-verified Solana DSL & sBPF compiler (Ratum PRs #2 & #3)' },
  { repo: 'Solizardking/Crust', figure: 'Solizardking', track: 'CRUST / PQ', focus: 'Proof-oriented Solana language with Lean receipts & PQ roadmap' },
  { repo: 'emberian/trjitt', figure: 'emberian', track: 'sBPF JIT', focus: 'Universally verified sBPF v3 ELF loader + dual-ISA JIT' },
];

const headers = { 'User-Agent': 'ratum-verify-feed' };
if (process.env.GITHUB_TOKEN) {
  headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
}

const items = [];
for (const entry of TRACKED_REPOS) {
  try {
    const [rRes, cRes] = await Promise.all([
      fetch(`https://api.github.com/repos/${entry.repo}`, { headers }),
      fetch(`https://api.github.com/repos/${entry.repo}/commits?per_page=1`, { headers }),
    ]);
    const r = await rRes.json();
    const c = await cRes.json();
    const latest = Array.isArray(c) && c[0] ? c[0] : null;
    items.push({
      ...entry,
      url: r.html_url || `https://github.com/${entry.repo}`,
      stars: r.stargazers_count ?? 0,
      pushedAt: r.pushed_at || null,
      latestSha: latest?.sha?.slice(0, 7) || null,
      latestMsg: latest?.commit?.message?.split('\n')[0]?.slice(0, 88) || null,
      latestDate: latest?.commit?.committer?.date || null,
    });
    console.log(`OK | ${entry.repo.padEnd(36)} | ★${String(r.stargazers_count ?? 0).padStart(5)} | ${latest?.sha?.slice(0, 7) || 'n/a'}`);
  } catch (err) {
    console.error(`ERR | ${entry.repo}: ${err.message}`);
  }
}

const feed = {
  schema: 'ratum-verify/pqc-prover-feed/v1',
  updatedAt: new Date().toISOString(),
  items,
};
const json = JSON.stringify(feed, null, 2) + '\n';
fs.writeFileSync(path.join(ROOT, 'index/pqc-feed.json'), json);
fs.writeFileSync(path.join(ROOT, 'web/public/feed.json'), json);
fs.writeFileSync(path.join(ROOT, 'web/src/data/pqc-feed.json'), json);
console.log(`\nUpdated feed (${items.length} tracked PQC & prover repos).`);
