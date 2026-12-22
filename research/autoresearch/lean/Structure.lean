/- #983. Fourteen major stars only. Branch 0 denotes 子.
   Offsets are hypotheses of this finite model, not a birth chart engine. -/
import Std

namespace Ziwei.Structure

abbrev Branch := Fin 12
def opposite (p : Branch) : Branch := p + 6
def trine (p b : Branch) : Bool := b == p || b == p + 4 || b == p + 8
def inFour (p b : Branch) : Bool := trine p b || b == opposite p

-- Order: 紫微 天机 太阳 武曲 天同 廉贞 / 天府 太阴 贪狼 巨门 天相 天梁 七杀 破军
-- The star indices carry no weights or properties.
def tanLang (z : Branch) : Branch := 4 - z + 2
def qiSha (z : Branch) : Branch := 4 - z + 6
def poJun (z : Branch) : Branch := 4 - z + 10

def placements (z : Branch) : List Branch :=
  let f : Branch := 4 - z
  [z, z-1, z-3, z-4, z-5, z-8, f, f+1, tanLang z, f+3, f+4, f+5, qiSha z, poJun z]

def members (z : Branch) (keep : Branch → Bool) : List Nat :=
  ((placements z).zipIdx.filter (fun pair => keep pair.1)).map Prod.snd

def bag (z p : Branch) : List Nat := members z (inFour p)
def own (z p : Branch) : List Nat := members z (fun x => x == p)

theorem opposite_twice : ∀ p : Branch, opposite (opposite p) = p := by decide

-- Compare the membership indicators in a trine *without* the opposite palace.
set_option maxRecDepth 4096 in
set_option maxHeartbeats 1000000 in
theorem trio : ∀ z p : Branch,
    trine p (tanLang z) = trine p (qiSha z) ∧ trine p (qiSha z) = trine p (poJun z) := by
  decide

-- A palace role is indexed backwards from 命. No age or calendar assumption.
def role (origin site : Branch) := origin - site
def siteOf (origin slot : Branch) := origin - slot

set_option maxRecDepth 4096 in
theorem role_roundtrip : ∀ m p : Branch,
    siteOf m (role m p) = p ∧ role m (siteOf m p) = p := by decide

-- 紫微在丑 or 酉, observing 申. The four-palace star lists coincide,
-- but the central pairs are 天同天梁 and 天机太阴 respectively.
theorem shen_witness : bag 1 8 = bag 9 8 ∧
    own 1 8 = [4, 11] ∧ own 9 8 = [1, 7] := by decide

theorem cannot_decode (read : Branch → List Nat → List Nat) :
    ¬ (∀ z p : Branch, read p (bag z p) = own z p) := by
  intro h
  obtain ⟨same, a, b⟩ := shen_witness
  have eq : ([4, 11] : List Nat) = [1, 7] :=
    a.symm.trans ((h 1 8).symm.trans ((congrArg (read 8) same).trans ((h 9 8).trans b)))
  contradiction

#print axioms opposite_twice
#print axioms trio
#print axioms role_roundtrip
#print axioms shen_witness
#print axioms cannot_decode

end Ziwei.Structure
