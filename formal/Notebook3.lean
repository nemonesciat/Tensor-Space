import Std
open Lean.Grind
namespace TensorSpace
variable {R : Type} [Ring R]
def bracket (a b : R) := a*b-b*a
theorem ts_Jacobi (v_A v_B v_C : R)  : (((bracket v_A (bracket v_B v_C)) + (bracket v_B (bracket v_C v_A))) + (bracket v_C (bracket v_A v_B))) = (0 : R) := by
  all_goals try unfold bracket at *
  all_goals grind
#print axioms ts_Jacobi
end TensorSpace
