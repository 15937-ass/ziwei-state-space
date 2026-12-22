/- E046 candidate only: NOT COMPILED. No claim of Lean verification.
Positive: exact single-star observation recovers the anchor.
Negative: a trine-only observation admits z and z+4.
Scope: finite affine placements, not birth chart inputs. -/
import Std
namespace Ziwei.E046
abbrev Branch := Fin 12
def place (forward : Bool) (offset z : Branch) : Branch :=
  if forward then z + offset else offset - z
def inverse (forward : Bool) (offset p : Branch) : Branch :=
  if forward then p - offset else offset - p
def trineClass (p : Branch) : Nat := p.val % 4
set_option maxRecDepth 4096 in
set_option maxHeartbeats 2000000 in
theorem inverse_roundtrip : ∀ (forward : Bool) (offset z : Branch),
  inverse forward offset (place forward offset z) = z := by decide
set_option maxRecDepth 4096 in
set_option maxHeartbeats 2000000 in
theorem trine_collision : ∀ (forward : Bool) (offset z : Branch),
  z ≠ z + 4 ∧ trineClass (place forward offset z) =
    trineClass (place forward offset (z + 4)) := by decide
#print axioms inverse_roundtrip
#print axioms trine_collision
end Ziwei.E046
