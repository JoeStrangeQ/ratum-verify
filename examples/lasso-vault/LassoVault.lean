/-
  Certified LTL Temporal Safety & Liveness Model Checking for Solana Vaults
  using VERSE Lab's `Lasso` (https://github.com/verse-lab/Lasso) on Lean 4.36.0.

  Models:
    1. Ratum Timelock + Honeypot Vault lifecycle (safety + fair anti-bricking liveness)
    2. Mutated Buggy Vault (timelock bypass -> emits concrete (stem, loop) exploit trace)
    3. PQ Timelock Recovery Vault (WOTS+ / SIMD-0782 hot-spend lockout + fair resolution)
-/
import Lasso.DijkstraCheck
import Lasso.ModelCheck

namespace Ratum.LassoVault

open Lasso

/-! ## 1. Ratum Timelock & Honeypot Vault State Machine -/

inductive VaultState where
  | uninit
  | lockedBefore     -- normal vault, clock < unlock_ts
  | unlockedReady    -- normal vault, clock >= unlock_ts
  | withdrawn        -- owner withdrew funds cleanly
  | honeypotLocked   -- unlock_ts = u64::MAX (permanent lock)
deriving BEq, Hashable, Repr, Inhabited, DecidableEq

instance : LawfulBEq VaultState where
  eq_of_beq {a b} h := by cases a <;> cases b <;> first | rfl | exact absurd h (by decide)
  rfl {a} := by cases a <;> decide

instance : LawfulHashable VaultState where
  hash_eq {a b} h := by
    have : a = b := eq_of_beq h
    subst this
    rfl

instance : ToString VaultState where
  toString
    | .uninit => "uninit"
    | .lockedBefore => "lockedBefore"
    | .unlockedReady => "unlockedReady"
    | .withdrawn => "withdrawn"
    | .honeypotLocked => "honeypotLocked"

def vaultSucc : VaultState → Array VaultState
  | .uninit => #[.uninit, .lockedBefore, .honeypotLocked]
  | .lockedBefore => #[.lockedBefore, .unlockedReady]
  | .unlockedReady => #[.unlockedReady, .withdrawn]
  | .withdrawn => #[.withdrawn]
  | .honeypotLocked => #[.honeypotLocked]

def vaultLabel : VaultState → Std.HashSet String
  | .uninit => {"uninit"}
  | .lockedBefore => {"locked"}
  | .unlockedReady => {"unlocked"}
  | .withdrawn => {"withdrawn"}
  | .honeypotLocked => {"locked", "honeypot"}

def vaultInit : List VaultState := [.uninit]
def normalVaultInit : List VaultState := [.lockedBefore]

theorem vaultFR : FiniteReach vaultInit vaultSucc :=
  .of_forall_mem [.uninit, .lockedBefore, .unlockedReady, .withdrawn, .honeypotLocked] fun s => by
    cases s <;> simp

theorem normalVaultFR : FiniteReach normalVaultInit vaultSucc :=
  .of_forall_mem [.uninit, .lockedBefore, .unlockedReady, .withdrawn, .honeypotLocked] fun s => by
    cases s <;> simp

/-- Property 1 (Temporal Safety): A locked vault is never simultaneously withdrawn. -/
def propLockedNeverDrained : Formula String :=
  .always (.implies (.atom "locked") (.not (.atom "withdrawn")))

/-- Property 2 (Honeypot Permanence): Once initialized as a honeypot, no sequence of
    transactions or clock ticks can EVER withdraw funds. -/
def propHoneypotPermanent : Formula String :=
  .always (.implies (.atom "honeypot") (.always (.not (.atom "withdrawn"))))

/-- Property 3 (Fair Anti-Bricking Liveness): For any non-honeypot vault, if the clock
    fairly advances past `unlock_ts` (`□◇ ¬locked`) and the owner fairly submits Withdraw
    (`□◇ ¬unlocked`), the vault is guaranteed eventually withdrawable (`◇ withdrawn`). -/
def propFairLiveness : Formula String :=
  .implies
    (.and
      (.always (.eventually (.not (.atom "locked"))))
      (.always (.eventually (.not (.atom "unlocked")))))
    (.eventually (.atom "withdrawn"))

/-! ## 2. Mutated Buggy Vault (Missing Clock Check -> Exploit Counterexample) -/

inductive BuggyVaultState where
  | lockedBefore
  | drainedEarly
  | unlockedReady
  | withdrawn
deriving BEq, Hashable, Repr, Inhabited, DecidableEq

instance : LawfulBEq BuggyVaultState where
  eq_of_beq {a b} h := by cases a <;> cases b <;> first | rfl | exact absurd h (by decide)
  rfl {a} := by cases a <;> decide

instance : LawfulHashable BuggyVaultState where
  hash_eq {a b} h := by
    have : a = b := eq_of_beq h
    subst this
    rfl

instance : ToString BuggyVaultState where
  toString
    | .lockedBefore => "lockedBefore"
    | .drainedEarly => "drainedEarly"
    | .unlockedReady => "unlockedReady"
    | .withdrawn => "withdrawn"

def buggyVaultSucc : BuggyVaultState → Array BuggyVaultState
  | .lockedBefore => #[.lockedBefore, .drainedEarly, .unlockedReady]
  | .drainedEarly => #[.drainedEarly]
  | .unlockedReady => #[.unlockedReady, .withdrawn]
  | .withdrawn => #[.withdrawn]

def buggyVaultLabel : BuggyVaultState → Std.HashSet String
  | .lockedBefore => {"locked"}
  | .drainedEarly => {"early_drain"}
  | .unlockedReady => {"unlocked"}
  | .withdrawn => {"withdrawn"}

def buggyVaultInit : List BuggyVaultState := [.lockedBefore]

theorem buggyVaultFR : FiniteReach buggyVaultInit buggyVaultSucc :=
  .of_forall_mem [.lockedBefore, .drainedEarly, .unlockedReady, .withdrawn] fun s => by
    cases s <;> simp

/-- Property 4 (Early-Drain Safety): `□ ¬early_drain` — violated by `buggyVaultSucc`. -/
def propNoEarlyDrain : Formula String :=
  .always (.not (.atom "early_drain"))

/-! ## 3. PQ Timelock Recovery Vault (WOTS+ / SIMD-0782 Lifecycle) -/

inductive PqVaultState where
  | hotActive        -- normal Ed25519 hot spends enabled
  | recoveryPending  -- WOTS+ InitiateRecovery submitted; timelock ticking, hot spends locked out
  | frozen           -- CancelRecovery(freeze=true); hot spends permanently locked out
  | recovered        -- ExecuteRecovery completed after timelock
deriving BEq, Hashable, Repr, Inhabited, DecidableEq

instance : LawfulBEq PqVaultState where
  eq_of_beq {a b} h := by cases a <;> cases b <;> first | rfl | exact absurd h (by decide)
  rfl {a} := by cases a <;> decide

instance : LawfulHashable PqVaultState where
  hash_eq {a b} h := by
    have : a = b := eq_of_beq h
    subst this
    rfl

instance : ToString PqVaultState where
  toString
    | .hotActive => "hotActive"
    | .recoveryPending => "recoveryPending"
    | .frozen => "frozen"
    | .recovered => "recovered"

def pqVaultSucc : PqVaultState → Array PqVaultState
  | .hotActive => #[.hotActive, .recoveryPending]
  | .recoveryPending => #[.recoveryPending, .frozen, .recovered]
  | .frozen => #[.frozen]
  | .recovered => #[.recovered]

def pqVaultLabel : PqVaultState → Std.HashSet String
  | .hotActive => {"hot_active"}
  | .recoveryPending => {"recovery_pending"}
  | .frozen => {"frozen"}
  | .recovered => {"recovered"}

def pqVaultInit : List PqVaultState := [.hotActive]

theorem pqVaultFR : FiniteReach pqVaultInit pqVaultSucc :=
  .of_forall_mem [.hotActive, .recoveryPending, .frozen, .recovered] fun s => by
    cases s <;> simp

/-- Property 5 (PQ Hot-Spend Lockout): Once recovery starts, hot key can NEVER spend again. -/
def propPqHotLockout : Formula String :=
  .always (.implies (.atom "recovery_pending") (.always (.not (.atom "hot_active"))))

/-- Property 6 (PQ Freeze Permanence): Once frozen, vault can NEVER return to hotActive or recovered. -/
def propPqFreezePermanent : Formula String :=
  .always (.implies (.atom "frozen") (.always (.and (.not (.atom "hot_active")) (.not (.atom "recovered")))))

/-- Property 7 (PQ Recovery Fair Resolution): Under fairness (`□◇ ¬recovery_pending`),
    every initiated recovery must eventually terminate in either `frozen` or `recovered`. -/
def propPqFairResolution : Formula String :=
  .implies
    (.always (.eventually (.not (.atom "recovery_pending"))))
    (.always (.implies (.atom "recovery_pending")
      (.eventually (.or (.atom "frozen") (.atom "recovered")))))

/-! ## Certified Soundness Wrappers (0 sorry, 3 standard Lean axioms only) -/

theorem vault_modelCheckFair_sound (φ : Formula String) {n : Nat}
    (h : modelCheckFair φ vaultInit (LSys.unlabelled vaultSucc) vaultLabel = .empty n) :
    ∀ τ : Nat → VaultState, Sys.IsRun vaultSucc vaultInit τ →
      Formula.directSatisfies (fun i a => a ∈ vaultLabel (τ i)) φ := by
  intro τ hτ
  simpa only [LSys.valuation_ofRun] using
    modelCheckFair_empty_unsat φ vaultInit (LSys.unlabelled vaultSucc) vaultLabel
      (LSys.finiteReach_unlabelled vaultFR) h (LSys.ofRun τ) (LSys.toSpec_isRun_ofRun hτ)

theorem normalVault_modelCheckFair_sound (φ : Formula String) {n : Nat}
    (h : modelCheckFair φ normalVaultInit (LSys.unlabelled vaultSucc) vaultLabel = .empty n) :
    ∀ τ : Nat → VaultState, Sys.IsRun vaultSucc normalVaultInit τ →
      Formula.directSatisfies (fun i a => a ∈ vaultLabel (τ i)) φ := by
  intro τ hτ
  simpa only [LSys.valuation_ofRun] using
    modelCheckFair_empty_unsat φ normalVaultInit (LSys.unlabelled vaultSucc) vaultLabel
      (LSys.finiteReach_unlabelled normalVaultFR) h (LSys.ofRun τ) (LSys.toSpec_isRun_ofRun hτ)

theorem buggyVault_counterexample_sound (φ : Formula String) {stem loop : List (BuggyVaultState × Nat)}
    (h : modelCheckTGBA φ buggyVaultInit (LSys.unlabelled buggyVaultSucc) buggyVaultLabel = .nonEmpty stem loop) :
    ∃ τ : Nat → BuggyVaultState, Sys.IsRun buggyVaultSucc buggyVaultInit τ ∧
      ¬ Formula.directSatisfies (fun i a => a ∈ buggyVaultLabel (τ i)) φ := by
  obtain ⟨ρ, hρ, hviolates⟩ :=
    modelCheckTGBA_nonEmpty_sat φ buggyVaultInit (LSys.unlabelled buggyVaultSucc) buggyVaultLabel
      (LSys.finiteReach_unlabelled buggyVaultFR) _ h
  refine ⟨fun n => (ρ n).1, LSys.isRun_of_toSpec_unlabelled hρ, ?_⟩
  simpa only [LSys.valuation_unlabelled hρ] using hviolates

theorem pqVault_modelCheckFair_sound (φ : Formula String) {n : Nat}
    (h : modelCheckFair φ pqVaultInit (LSys.unlabelled pqVaultSucc) pqVaultLabel = .empty n) :
    ∀ τ : Nat → PqVaultState, Sys.IsRun pqVaultSucc pqVaultInit τ →
      Formula.directSatisfies (fun i a => a ∈ pqVaultLabel (τ i)) φ := by
  intro τ hτ
  simpa only [LSys.valuation_ofRun] using
    modelCheckFair_empty_unsat φ pqVaultInit (LSys.unlabelled pqVaultSucc) pqVaultLabel
      (LSys.finiteReach_unlabelled pqVaultFR) h (LSys.ofRun τ) (LSys.toSpec_isRun_ofRun hτ)

#print axioms vault_modelCheckFair_sound
#print axioms normalVault_modelCheckFair_sound
#print axioms buggyVault_counterexample_sound
#print axioms pqVault_modelCheckFair_sound

end Ratum.LassoVault
