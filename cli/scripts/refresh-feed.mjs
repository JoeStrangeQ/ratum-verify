#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');

export const TRACKED_REPOS = [
  { repo: 'blueshift-gg/vector', figure: 'Blueshift / Dean', track: 'PQC Signing', focus: 'ML-DSA-44, Falcon-512, Winternitz & XMSS offline signing on Solana' },
  { repo: 'blueshift-gg/solana-winternitz-vault', figure: 'Blueshift / Dean', track: 'PQC Vault', focus: 'Hash-based Winternitz quantum-resistant Solana vault' },
  { repo: '0xNyk/solana-pq-readiness', figure: '0xNyk / Vardek', track: 'PQC / TxV2', focus: 'Edgenet 5.0 ML-DSA-44, TxV2 readiness index & upstream SDK PRs' },
  { repo: '0xNyk/solana-pq-recovery-vault', figure: '0xNyk / Vardek', track: 'PQC Vault', focus: '19.6 KiB Pinocchio sBPF v3 WOTS+ cold-recovery vault (43.9k CU, 9 Lean proofs)' },
  { repo: '0xNyk/solana-pq-oracle-quorum', figure: '0xNyk / Vardek', track: 'PQC Oracle', focus: '38.5 KiB Pinocchio sBPF v3 WOTS+ Pyth 3-of-5 & Wormhole 13-of-19 quorum verifier' },
  { repo: 'blueshift-gg/sbpf', figure: 'Blueshift', track: 'sBPF Assembly', focus: 'Direct sBPF assembly toolchain for ultra-minimal Solana programs' },
  { repo: 'aeyakovenko/lean-svm', figure: 'Anatoly Yakovenko', track: 'Lean 4 → sBPF', focus: 'Certified Lean 4 to sBPF v3 compiler + #128 Anchor-like prover DSL & Svm.Checker' },
  { repo: 'aeyakovenko/lean-svm-jit', figure: 'Anatoly Yakovenko', track: 'sBPF JIT', focus: 'Formally verified sBPF v0..v3 → x86-64 JIT & drop-in LiteSVM (6.32× faster lazy setup)' },
  { repo: 'aeyakovenko/percolator-lean', figure: 'Anatoly Yakovenko', track: 'Lean 4 DSL', focus: '21-op Percolator Core using #128 prover DSL (tiny Impl+Audit vs machine-checked Proofs)' },
  { repo: 'aeyakovenko/svm-antt', figure: 'Anatoly Yakovenko', track: 'AnTT / Rattle', focus: 'Solana VM runtime model in Anthropic AnTT (0 axioms)' },
  { repo: 'aeyakovenko/percolator-rattle', figure: 'Anatoly Yakovenko', track: 'AnTT Port', focus: 'Percolator protocol specs & proofs ported to AnTT/Rattle' },
  { repo: 'anthropics/rattle', figure: 'Anthropic', track: 'AnTT / Rattle', focus: 'Verified Rust-like systems language + Cartesian cubical proof checker' },
  { repo: 'SrMessiSOL/rootbit', figure: 'SrMessiSOL', track: 'Rootbit Z3', focus: 'Z3-verified Solana DSL & sBPF compiler (Ratum PRs #2 & #3)' },
  { repo: 'Solizardking/Crust', figure: 'Solizardking', track: 'CRUST / PQ', focus: 'Proof-oriented Solana language with Lean receipts & PQ roadmap' },
  { repo: 'emberian/trjitt', figure: 'emberian', track: 'sBPF JIT', focus: 'Universally verified sBPF v3 ELF loader + dual-ISA JIT' },
  { repo: 'pae-labs/Refuto', figure: 'pae-labs', track: 'Lean Spec Refuter', focus: 'Kernel-checked vacuity & misformalization refuter for Lean 4 proofs (0 false alarms)' },
  { repo: 'pae-labs/Diffo', figure: 'pae-labs', track: 'Lean Diff Fuzz', focus: 'LibAFL differential fuzzing of executable Lean 4 models vs Rust/C/sBPF runtimes' },
  { repo: 'verse-lab/Lasso', figure: 'VERSE Lab (NUS)', track: 'Lean 4 LTL', focus: 'Certified Lean 4.36.0 LTL model checker with fairness hoisting & lasso counterexamples' },
];

const headers = { 'User-Agent': 'ratum-verify-feed' };
if (process.env.GITHUB_TOKEN) {
  headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
}

const openPrs = [];
const items = [];
for (const entry of TRACKED_REPOS) {
  try {
    const [rRes, cRes, pRes] = await Promise.all([
      fetch(`https://api.github.com/repos/${entry.repo}`, { headers }),
      fetch(`https://api.github.com/repos/${entry.repo}/commits?per_page=1`, { headers }),
      fetch(`https://api.github.com/repos/${entry.repo}/pulls?state=open&per_page=5`, { headers }),
    ]);
    const r = await rRes.json();
    const c = await cRes.json();
    const prs = await pRes.json();
    const latest = Array.isArray(c) && c[0] ? c[0] : null;
    if (Array.isArray(prs)) {
      for (const pr of prs) {
        if (!pr || !pr.html_url) continue;
        openPrs.push({
          repo: entry.repo,
          track: entry.track,
          number: pr.number,
          title: String(pr.title || '').slice(0, 100),
          author: pr.user?.login || 'unknown',
          url: pr.html_url,
          updatedAt: pr.updated_at || pr.created_at || null,
        });
      }
    }
    items.push({
      ...entry,
      url: r.html_url || `https://github.com/${entry.repo}`,
      stars: r.stargazers_count ?? 0,
      pushedAt: r.pushed_at || null,
      latestSha: latest?.sha?.slice(0, 7) || null,
      latestMsg: latest?.commit?.message?.split('\n')[0]?.slice(0, 88) || null,
      latestDate: latest?.commit?.committer?.date || null,
    });
    console.log(`OK | ${entry.repo.padEnd(36)} | ★${String(r.stargazers_count ?? 0).padStart(5)} | ${latest?.sha?.slice(0, 7) || 'n/a'} | PRs:${Array.isArray(prs) ? prs.length : 0}`);
  } catch (err) {
    console.error(`ERR | ${entry.repo}: ${err.message}`);
  }
}

openPrs.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));

const feed = {
  schema: 'ratum-verify/pqc-prover-feed/v1',
  updatedAt: new Date().toISOString(),
  items,
  openPrs,
};
const json = JSON.stringify(feed, null, 2) + '\n';
fs.writeFileSync(path.join(ROOT, 'index/pqc-feed.json'), json);
fs.writeFileSync(path.join(ROOT, 'web/public/feed.json'), json);
fs.writeFileSync(path.join(ROOT, 'web/src/data/pqc-feed.json'), json);
console.log(`\nUpdated feed (${items.length} tracked PQC & prover repos, ${openPrs.length} open PRs).`);
