import Std

namespace TensorSpace
-- A and B differ only in position (2,2), where A has coefficient 2.
theorem hiddenSquare (x y u v : Int) :
    4 ∣ (x*u + 2*y*v)^2 - (x*u)^2 := by
  refine ⟨x*u*y*v + y^2*v^2, ?_⟩
  grind

theorem distinguishingProbe : (2 : Int)^2 % 8 ≠ 0 := by decide

theorem alternatingDiagonal (x y : Int) : x*y - y*x = 0 := by grind

#print axioms hiddenSquare
#print axioms distinguishingProbe
#print axioms alternatingDiagonal
end TensorSpace
