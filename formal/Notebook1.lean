import Std
open Lean.Grind
namespace TensorSpace
variable {R : Type} [Ring R]
def bracket (a b : R) := a*b-b*a
theorem ts_Product (v_X v_Y v_Z : R)  : (bracket v_X (v_Y * v_Z)) = (((bracket v_X v_Y) * v_Z) + (v_Y * (bracket v_X v_Z))) := by
  all_goals try unfold bracket at *
  all_goals grind
#print axioms ts_Product
theorem ts_Triple (v_A v_B v_C v_D : R)  : (bracket v_A (v_B * (v_C * v_D))) = (((bracket v_A v_B) * (v_C * v_D)) + (v_B * (((bracket v_A v_C) * v_D) + (v_C * (bracket v_A v_D))))) := by
  conv => lhs; rw [ts_Product v_A v_B (v_C * v_D)]
  conv => lhs; rw [ts_Product v_A v_C v_D]
  all_goals try unfold bracket at *
  all_goals grind
#print axioms ts_Triple
end TensorSpace
