import fs from 'node:fs';

export const BUDGET_SCHEMA = 'ratum-token-budget/v1';
export const MAX_MONTHLY_QUOTA_SHARE = 0.25; // Hard 1/4 monthly ceiling
export const DEFAULT_MONTHLY_QUOTA_TOKENS = Number(process.env.RATUM_MONTHLY_TOKEN_QUOTA || 40_000_000);
export const DEFAULT_PER_RUN_CAP_TOKENS = Number(process.env.RATUM_PER_RUN_TOKEN_CAP || 250_000);

export function monthKeyOf(nowIso = new Date().toISOString()) {
  return String(nowIso).slice(0, 7); // YYYY-MM
}

export function makeDefaultBudgetState(nowIso = new Date().toISOString(), monthlyQuotaTokens = DEFAULT_MONTHLY_QUOTA_TOKENS) {
  const capTokens = Math.floor(monthlyQuotaTokens * MAX_MONTHLY_QUOTA_SHARE);
  return {
    schema: BUDGET_SCHEMA,
    month: monthKeyOf(nowIso),
    monthlyQuotaTokens,
    maxMonthlyShare: MAX_MONTHLY_QUOTA_SHARE,
    capTokens,
    perRunCapTokens: DEFAULT_PER_RUN_CAP_TOKENS,
    usedTokens: 0,
    updatedAt: nowIso,
    runs: [],
  };
}

export function loadBudgetState(budgetPath, nowIso = new Date().toISOString()) {
  const curMonth = monthKeyOf(nowIso);
  if (!fs.existsSync(budgetPath)) return makeDefaultBudgetState(nowIso);
  try {
    const parsed = JSON.parse(fs.readFileSync(budgetPath, 'utf8'));
    if (parsed && parsed.schema === BUDGET_SCHEMA && parsed.month === curMonth) {
      return parsed;
    }
  } catch {
    // reset cleanly on corruption
  }
  return makeDefaultBudgetState(nowIso);
}

/**
 * Enforce both the 25% monthly token ceiling and per-run ceiling BEFORE running Stage 2.
 */
export function canSpendTokens(state, estimatedTokens) {
  const capTokens = state.capTokens ?? Math.floor((state.monthlyQuotaTokens || DEFAULT_MONTHLY_QUOTA_TOKENS) * MAX_MONTHLY_QUOTA_SHARE);
  const perRunCap = state.perRunCapTokens ?? DEFAULT_PER_RUN_CAP_TOKENS;
  const used = state.usedTokens || 0;
  const remainingTokens = Math.max(0, capTokens - used);
  const pctOfMonthlyQuota = Number(((used / (state.monthlyQuotaTokens || DEFAULT_MONTHLY_QUOTA_TOKENS)) * 100).toFixed(2));

  if (estimatedTokens > perRunCap) {
    return {
      allowed: false,
      reason: `per_run_cap_exceeded (${estimatedTokens} > ${perRunCap})`,
      remainingTokens,
      capTokens,
      pctOfMonthlyQuota,
    };
  }
  if (used + estimatedTokens > capTokens) {
    return {
      allowed: false,
      reason: `monthly_quarter_cap_exceeded (${used + estimatedTokens} > ${capTokens} [25% ceiling])`,
      remainingTokens,
      capTokens,
      pctOfMonthlyQuota,
    };
  }
  return {
    allowed: true,
    reason: 'within_25pct_monthly_cap',
    remainingTokens: capTokens - (used + estimatedTokens),
    capTokens,
    pctOfMonthlyQuota,
  };
}

export function recordTokenSpend(state, { tokens, action, repos = [], timestamp = new Date().toISOString() }) {
  const nextUsed = (state.usedTokens || 0) + Math.max(0, Number(tokens) || 0);
  return {
    ...state,
    usedTokens: nextUsed,
    updatedAt: timestamp,
    runs: [
      ...(state.runs || []).slice(-39),
      { timestamp, action, tokens: Math.max(0, Number(tokens) || 0), repos },
    ],
  };
}
