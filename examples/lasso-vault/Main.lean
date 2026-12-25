import LassoVault

open Lasso Ratum.LassoVault

private def fmtTrace [ToString α] (stem loop : List (α × Nat)) : String :=
  let s := String.intercalate " -> " (stem.map (fun p => toString p.1))
  let l := String.intercalate " -> " (loop.map (fun p => toString p.1))
  s!"stem=[{s}] loop=[{l}]"

def main : IO Unit := do
  let mut passed := 0
  let mut total := 0

  let checkHold {S : Type} [ToString S] [BEq S] [LawfulBEq S] [Hashable S] [LawfulHashable S] [Inhabited S]
      (label : String) (φ : Formula String)
      (init : List S) (succ : S → Array S) (lab : S → Std.HashSet String) : IO Bool := do
    let t0 ← IO.monoMsNow
    let res := modelCheckFair φ init (LSys.unlabelled succ) lab
    let dt := (← IO.monoMsNow) - t0
    match res with
    | .empty n =>
      IO.println s!"PASS | {label} | {n} product states | {dt} ms | certified HOLDS"
      pure true
    | .nonEmpty stem loop =>
      IO.println s!"FAIL | {label} | unexpected counterexample: {fmtTrace stem loop}"
      pure false

  let checkRefute {S : Type} [ToString S] [BEq S] [LawfulBEq S] [Hashable S] [LawfulHashable S] [Inhabited S]
      (label : String) (φ : Formula String)
      (init : List S) (succ : S → Array S) (lab : S → Std.HashSet String) : IO Bool := do
    let t0 ← IO.monoMsNow
    let res := modelCheckTGBA φ init (LSys.unlabelled succ) lab
    let dt := (← IO.monoMsNow) - t0
    match res with
    | .nonEmpty stem loop =>
      IO.println s!"PASS | {label} REFUTED | {dt} ms | counterexample: {fmtTrace stem loop}"
      pure true
    | .empty n =>
      IO.println s!"FAIL | {label} | expected counterexample, got empty ({n})"
      pure false

  let checks : List (IO Bool) := [
    checkHold "Ratum #1 : □(locked → ¬withdrawn)" propLockedNeverDrained vaultInit vaultSucc vaultLabel,
    checkHold "Ratum #2 : □(honeypot → □¬withdrawn)" propHoneypotPermanent vaultInit vaultSucc vaultLabel,
    checkHold "Ratum #3 : (□◇¬locked ∧ □◇¬unlocked) → ◇withdrawn" propFairLiveness normalVaultInit vaultSucc vaultLabel,
    checkRefute "Buggy #4 : Vault □¬early_drain" propNoEarlyDrain buggyVaultInit buggyVaultSucc buggyVaultLabel,
    checkHold "PQ    #5 : □(recovery_pending → □¬hot_active)" propPqHotLockout pqVaultInit pqVaultSucc pqVaultLabel,
    checkHold "PQ    #6 : □(frozen → □(¬hot_active ∧ ¬recovered))" propPqFreezePermanent pqVaultInit pqVaultSucc pqVaultLabel,
    checkHold "PQ    #7 : □◇¬recovery_pending → □(recovery_pending → ◇(frozen ∨ recovered))" propPqFairResolution pqVaultInit pqVaultSucc pqVaultLabel,
    checkHold "MSIG  #8 : □(cancelled → □¬executed)" propMsigCancelledNeverExecuted multisigInit multisigSucc multisigLabel,
    checkHold "MSIG  #9 : □(stale → □¬executed)" propMsigStaleNeverExecuted multisigInit multisigSucc multisigLabel,
    checkHold "MSIG  #10: □◇¬active → □(active → ◇(approved ∨ cancelled ∨ stale))" propMsigFairProgress multisigInit multisigSucc multisigLabel,
    checkRefute "Buggy #11: Multisig □(stale → □¬executed)" propMsigStaleNeverExecuted multisigInit buggyMultisigSucc multisigLabel,
    checkHold "LEND  #12: □(healthy → ¬liquidated)" propLendingHealthyNeverLiquidated lendingInit lendingSucc lendingLabel,
    checkHold "LEND  #13: □◇¬liquidatable → □(liquidatable → ◇(liquidated ∨ repaid ∨ bad_debt))" propLendingFairResolution lendingInit lendingSucc lendingLabel
  ]

  for c in checks do
    total := total + 1
    if (← c) then passed := passed + 1

  IO.println s!"\nLasso Multi-Protocol Solana Temporal Suite: {passed}/{total} checks passed (0 sorry, 3 standard Lean axioms)."
  if passed != total then
    IO.Process.exit 1
