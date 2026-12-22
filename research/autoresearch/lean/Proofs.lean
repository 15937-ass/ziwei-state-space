/- #983 · Small, self-contained specifications. Uses only Lean's default Init.
   A positive check permits further inspection, never a real-world prediction. -/
namespace Ziwei

inductive Fact where
  | natal (rule : String)
  | decade
  | year
  | smallLimit
  deriving DecidableEq

inductive Status where
  | yes
  | no
  | unknown
  | inapplicable
  | conflict
  deriving DecidableEq

abbrev Evidence := Fact → Status

/-- Finite unfoldings only. A missing or cyclic dependency needs its own review. -/
inductive Req where
  | atom (f : Fact)
  | both (a b : Req)
  | either (a b : Req)

def passes (s : Evidence) : Req → Bool
  | .atom f => decide (s f = .yes)
  | .both a b => passes s a && passes s b
  | .either a b => passes s a || passes s b

/-- A fact is mandatory in an alternative only if both arms require it. -/
inductive Required (f : Fact) : Req → Prop where
  | here : Required f (.atom f)
  | left {a b} : Required f a → Required f (.both a b)
  | right {a b} : Required f b → Required f (.both a b)
  | shared {a b} : Required f a → Required f b → Required f (.either a b)

/-- F1. Soundness for necessary leaves at any depth in the unfolding. -/
theorem required_positive {f : Fact} {r : Req} (s : Evidence)
    (needed : Required f r) (ok : passes s r = true) : s f = .yes := by
  induction needed with
  | here => simpa [passes] using ok
  | left _ ih =>
    simp only [passes, Bool.and_eq_true] at ok
    exact ih ok.1
  | right _ ih =>
    simp only [passes, Bool.and_eq_true] at ok
    exact ih ok.2
  | shared _ _ iha ihb =>
    simp only [passes, Bool.or_eq_true] at ok
    cases ok with
    | inl ha => exact iha ha
    | inr hb => exact ihb hb

/-- The log contains checked updates only. No inference about source validity. -/
abbrev Update := Fact × Status

def replay (s : Evidence) : List Update → Evidence
  | [] => s
  | (k, v) :: rest => replay (fun i => if i = k then v else s i) rest

/-- F2. No update to the queried fact means no promotion of an unknown. -/
theorem unknown_preserved (f : Fact) (log : List Update) (s : Evidence)
    (before : s f = .unknown) (untouched : ∀ u ∈ log, u.1 ≠ f) :
    replay s log f = .unknown := by
  induction log generalizing s with
  | nil => exact before
  | cons u us ih =>
    obtain ⟨k, v⟩ := u
    have hk : k ≠ f := untouched (k, v) (List.mem_cons_self ..)
    apply ih (fun i => if i = k then v else s i)
    · simp only [ite_eq_right (Ne.symm hk), before]
    · exact fun a ha => untouched a (List.mem_cons_of_mem _ ha)

/-- Model of the explicit alternative in CA06-600. No definition of "support". -/
def timeGate : Req :=
  .both (.atom (.natal "CA06-599")) (.either (.atom .decade) (.atom .year))

/-- F3. This gate cannot be satisfied by natal or small-limit evidence alone. -/
theorem time_separation (s : Evidence) :
    passes s timeGate = true ↔
      s (.natal "CA06-599") = .yes ∧ (s .decade = .yes ∨ s .year = .yes) := by
  simp [timeGate, passes, Bool.and_eq_true, Bool.or_eq_true]

/-- F4. A deterministic decoder cannot recover two different labels after a collision. -/
theorem lost_information {X Z Y : Type} (encode : X → Z) (label : X → Y)
    (a b : X) (same : encode a = encode b) (different : label a ≠ label b) :
    ¬ ∃ decode : Z → Y, ∀ x, decode (encode x) = label x := by
  rintro ⟨decode, correct⟩
  exact different ((correct a).symm.trans ((congrArg decode same).trans (correct b)))

/-- F5. A reversible change that moves a reached code gives a genuinely different
    encoder with identical predictions after adjusting the decoder. -/
theorem latent_nonunique {X Z Y : Type} (encode : X → Z) (decode : Z → Y)
    (change undo : Z → Z) (inverseOnCodes : ∀ z, undo (change z) = z)
    (a : X) (moved : change (encode a) ≠ encode a) :
    ∃ alt : X → Z, ∃ readout : Z → Y,
      alt ≠ encode ∧ ∀ x, readout (alt x) = decode (encode x) := by
  refine ⟨fun x => change (encode x), fun z => decode (undo z), ?_, ?_⟩
  · exact fun eq => moved (congrFun eq a)
  · exact fun x => congrArg decode (inverseOnCodes (encode x))

-- Short regression cases guard against always rejecting or treating OR as AND.
def snapshot (a d y small : Status) : Evidence
  | .natal _ => a
  | .decade => d
  | .year => y
  | .smallLimit => small

example : passes (snapshot .yes .unknown .unknown .yes) timeGate = false := by decide
example : passes (snapshot .no .yes .yes .no) timeGate = false := by decide
example : passes (snapshot .unknown .no .yes .yes) timeGate = false := by decide
example : passes (snapshot .yes .no .no .yes) timeGate = false := by decide
example : passes (snapshot .yes .yes .unknown .no) timeGate = true := by decide
example : passes (snapshot .yes .unknown .yes .no) timeGate = true := by decide
example : passes (snapshot .yes .inapplicable .conflict .yes) timeGate = false := by decide

-- CA05-473 has two alternatives followed by a shared restriction.
def sharedGate (a b q : Fact) : Req :=
  .both (.either (.atom a) (.atom b)) (.atom q)

example (a b q : Fact) : Required q (sharedGate a b q) := .right .here
def branches (civil military shared : Status) : Evidence
  | .natal "CA05-471" => civil
  | .natal "CA05-472" => military
  | .natal "CA05-473.local" => shared
  | _ => .unknown

def example473 : Req :=
  sharedGate (.natal "CA05-471") (.natal "CA05-472") (.natal "CA05-473.local")

example : passes (branches .yes .no .yes) example473 = true := by decide
example : passes (branches .no .yes .yes) example473 = true := by decide
example : passes (branches .yes .yes .unknown) example473 = false := by decide

-- If the longer reading is chosen, its oldest leaf cannot be skipped.
-- This does not choose a reading of the source passage.
def longerReading : Req :=
  .both (.atom (.natal "CA02-171.local"))
    (.both (.atom (.natal "CA02-170.local")) (.atom (.natal "CA02-169")))

example (s : Evidence) (ok : passes s longerReading = true) :
    s (.natal "CA02-169") = .yes :=
  required_positive s (.right (.right .here)) ok

-- E044: failure of one sufficient condition cannot rule out its conclusion.
-- This is a countermodel to the inference schema, not a reading of the case.
example : ¬ (∀ a c : Prop, (a → c) → ¬ a → ¬ c) := by
  intro rule
  exact rule False True (fun _ => True.intro) (fun h => h) True.intro

-- An actual change of coordinates on a two-element latent space.
example : ∃ enc : Bool → Bool, ∃ out : Bool → Bool,
    enc ≠ id ∧ ∀ x, out (enc x) = id (id x) :=
  latent_nonunique id id Bool.not Bool.not (by intro z; cases z <;> rfl) true (by decide)

#print axioms required_positive
#print axioms unknown_preserved
#print axioms time_separation
#print axioms lost_information
#print axioms latent_nonunique
end Ziwei
