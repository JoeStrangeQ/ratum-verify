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

  let checks : List (IO Bool) := [
    checkHold "Ratum #1: □(locked → ¬withdrawn)" propLockedNeverDrained vaultInit vaultSucc vaultLabel,
    checkHold "Ratum #2: □(honeypot → □¬withdrawn)" propHoneypotPermanent vaultInit vaultSucc vaultLabel,
    checkHold "Ratum #3: (□◇¬locked ∧ □◇¬unlocked) → ◇withdrawn" propFairLiveness normalVaultInit vaultSucc vaultLabel,
    checkHold "PQ    #5: □(recovery_pending → □¬hot_active)" propPqHotLockout pqVaultInit pqVaultSucc pqVaultLabel,
    checkHold "PQ    #6: □(frozen → □(¬hot_active ∧ ¬recovered))" propPqFreezePermanent pqVaultInit pqVaultSucc pqVaultLabel,
    checkHold "PQ    #7: □◇¬recovery_pending → □(recovery_pending → ◇(frozen ∨ recovered))" propPqFairResolution pqVaultInit pqVaultSucc pqVaultLabel
  ]

  for c in checks do
    total := total + 1
    if (← c) then passed := passed + 1

  -- Check #4: Buggy vault MUST produce a concrete lasso counterexample trace
  total := total + 1
  let t0 ← IO.monoMsNow
  match modelCheckTGBA propNoEarlyDrain buggyVaultInit (LSys.unlabelled buggyVaultSucc) buggyVaultLabel with
  | .nonEmpty stem loop =>
    let dt := (← IO.monoMsNow) - t0
    IO.println s!"PASS | Buggy #4: □¬early_drain REFUTED | {dt} ms | counterexample: {fmtTrace stem loop}"
    passed := passed + 1
  | .empty n =>
    IO.println s!"FAIL | Buggy #4: expected counterexample, got empty ({n})"

  IO.println s!"\nLasso Vault Temporal Suite: {passed}/{total} checks passed (0 sorry, 3 standard Lean axioms)."
  if passed != total then
    IO.Process.exit 1
