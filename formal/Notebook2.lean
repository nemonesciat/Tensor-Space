import Std
open Lean.Grind
namespace TensorSpace
variable {R : Type} [Ring R]
def bracket (a b : R) := a*b-b*a
theorem ts_Commute (v_A v_B v_C : R) (h1 : (v_A * v_B) = (v_B * v_A)) : ((v_A * v_B) * v_C) = ((v_B * v_A) * v_C) := by
  conv => lhs; rw [h1]
  all_goals try unfold bracket at *
  all_goals grind
#print axioms ts_Commute
end TensorSpace
