import Std
open Lean.Grind
namespace TensorSpace
variable {R : Type} [Ring R]
def bracket (a b : R) := a*b-b*a
theorem ts_Polar (v_X v_Y : R)  : ((((v_X + v_Y) * (v_X + v_Y)) - (v_X * v_X)) - (v_Y * v_Y)) = ((v_X * v_Y) + (v_Y * v_X)) := by
  all_goals try unfold bracket at *
  all_goals grind
#print axioms ts_Polar
end TensorSpace
