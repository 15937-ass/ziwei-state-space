/- #983 · Fixed E030 certificate. The external data-to-bucket mapping is
   checked by check.py. The kernel checks the bound on these exact buckets. -/
namespace Ziwei.E030

/-- Each distinct token sequence has one key. Each distinct parent set has
    one natural-number label. Multiplicity counts queries, not people. -/
structure Bucket where
  key : Nat
  labels : List Nat
  cap : Nat

def valid (b : Bucket) : Bool :=
  b.labels.all fun y => decide (b.labels.count y ≤ b.cap)

theorem one_bound (b : Bucket) (h : valid b = true) (guess : Nat) :
    b.labels.count guess ≤ b.cap := by
  by_cases occurs : guess ∈ b.labels
  · have test := List.all_eq_true.mp h guess occurs
    exact of_decide_eq_true test
  · rw [List.count_eq_zero_of_not_mem occurs]
    exact Nat.zero_le _

def hits (predict : Nat → Nat) : List Bucket → Nat
  | [] => 0
  | b :: rest => b.labels.count (predict b.key) + hits predict rest

def bound : List Bucket → Nat
  | [] => 0
  | b :: rest => b.cap + bound rest

theorem total_bound (predict : Nat → Nat) (bs : List Bucket)
    (h : bs.all valid = true) : hits predict bs ≤ bound bs := by
  induction bs with
  | nil => exact Nat.le_refl 0
  | cons b rest ih =>
    simp only [List.all_cons, Bool.and_eq_true] at h
    exact Nat.add_le_add (one_bound b h.1 (predict b.key)) (ih h.2)

-- BEGIN E030 DATA
def frozen : List Bucket := [
  ⟨0, [0], 1⟩,
  ⟨1, [1, 3, 5, 7, 8, 8, 10, 12, 13, 13, 14, 15, 17, 18, 19, 28, 29, 30, 34, 37, 38, 38, 39, 43, 43, 44, 45, 46, 47, 48, 49, 51, 52, 53], 2⟩,
  ⟨2, [2], 1⟩,
  ⟨3, [4], 1⟩,
  ⟨4, [6], 1⟩,
  ⟨5, [9], 1⟩,
  ⟨6, [11], 1⟩,
  ⟨7, [16], 1⟩,
  ⟨8, [20], 1⟩,
  ⟨9, [21], 1⟩,
  ⟨10, [22], 1⟩,
  ⟨11, [23], 1⟩,
  ⟨12, [24], 1⟩,
  ⟨13, [25], 1⟩,
  ⟨14, [26], 1⟩,
  ⟨15, [27], 1⟩,
  ⟨16, [31], 1⟩,
  ⟨17, [32, 36, 40, 42], 1⟩,
  ⟨18, [33], 1⟩,
  ⟨19, [35], 1⟩,
  ⟨20, [41], 1⟩,
  ⟨21, [41], 1⟩,
  ⟨22, [50], 1⟩,
  ⟨23, [50], 1⟩,
  ⟨24, [54], 1⟩,
  ⟨25, [55], 1⟩,
  ⟨26, [56], 1⟩,
  ⟨27, [57], 1⟩,
  ⟨28, [58], 1⟩]

def winners : List Nat := [0, 8, 2, 4, 6, 9, 11, 16, 20, 21, 22, 23, 24, 25, 26, 27, 31, 32, 33, 35, 41, 41, 50, 50, 54, 55, 56, 57, 58]
-- END E030 DATA

theorem frozen_size : (frozen.map (fun b => b.labels.length)).sum = 65 := by decide
theorem frozen_valid : frozen.all valid = true := by decide
theorem frozen_cap : bound frozen = 30 := by decide

/-- Even a predictor chosen after seeing all the labels cannot exceed 30. -/
theorem exact_upper (predict : Nat → Nat) : hits predict frozen ≤ 30 :=
  Nat.le_trans (total_bound predict frozen frozen_valid) (Nat.le_of_eq frozen_cap)

/-- This lookup table uses the answers. It witnesses tightness, not generalization. -/
theorem attainable : ∃ p : Nat → Nat, hits p frozen = 30 := by
  refine ⟨fun k => winners.getD k 0, ?_⟩
  decide

#print axioms one_bound
#print axioms total_bound
#print axioms frozen_size
#print axioms frozen_valid
#print axioms frozen_cap
#print axioms exact_upper
#print axioms attainable
end Ziwei.E030
