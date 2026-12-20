# Dissect a tensor

[Open the working example](https://nemonesciat.github.io/Tensor-Space/#dissection) · [Moving observer](https://nemonesciat.github.io/Tensor-Space/#observer) · [Exact script](https://github.com/nemonesciat/TensorScript/blob/main/examples/dissect.tsr)

## Start with twelve numbers

Select R and choose **Dissect…** in the Inspector. The example starts on the second slot of a 2 × 3 × 2 tensor, along u = (1,2,−1). Keep the first and third indices fixed. The three entries left over make one column x. Each panel has the same column order and color scale. Hover or focus a cell to track its address across the panels.

The first column is (−5,−3,−1). Its dot product with u is −10. Since u · u = 6, the part along u is (−10,−20,10)/6. The rest is perpendicular to u. The same operation runs independently on every column.

1. Choose **Save exact .tsr** while the direction and entries are integers. Open the file in Labs → TensorScript. The experiment menu also includes **Slot dissection**. Along and Across store integer numerators with common denominator d. Four exact checks cover reconstruction, repetition, annihilation and the projector product for this input.
2. In Dissect, select a principal line. Its percentage is the share of the **squared** Frobenius norm captured by that line. The first line maximizes this share. Try turning in a coordinate plane. Equal eigenvalues can give more than one maximizing line.
3. Choose **Insert split**. The new Line, Rest and Sum nodes remain connected to R. Dissect Rest on another slot. Use Undo or Redo to step through insertions. Save project preserves the graph. Directions are frozen, so varying t changes the tensor without recomputing its principal directions.
4. For a slot of dimension three, **Camera normal** uses the last Workbench 3D viewing direction. Along is the depth component and the remainder is the plane component. This changes the data in new nodes. Orbiting alone changes only the view.

## Workbench operations

```
R = sheet(i:2,j:3,k:2; 6*(i-1)+2*(j-1)+k-6)
Line = alongSlot(R,2,1,2,-1)
Rest = acrossSlot(R,2,1,2,-1)
Whole = joinSheets(Line,Rest)
```

Slots are numbered from one. Provide one direction component per coordinate. A zero direction is undefined. Addition requires identical ordered labels and sizes. Sheet limits apply, including 2–8 slots, dimensions 1–12 and at most 16,384 entries per sheet. Exact export uses safe integer snapshots, dimensions up to eight and TensorScript compiler limits. It cannot establish that earlier floating-point operations were exact.

This view uses Euclidean component norms. Splitting one slot can break symmetries linking it to another. Two fixed projections on different slots commute. Two projections on the same slot need not commute. A principal line comes from the Gram matrix of the chosen unfolding. It need not yield a rank-one tensor across every slot.

## A different measurement in spacetime

In **Moving observer · curvature**, choose Common origin and select M. Slide t from 0 to 0.75. Select Full to see its second diagonal entry change from 1 to about 1.6762. Now inspect WeylTrace, which stays near zero.

`tides(R,t,0,0)` takes an all-lower algebraic curvature sheet with signature (+,+,+,−) and a rapidity vector. Time is last. A rotation-free boost gives a unit timelike observer u and spatial axes eᵢ. The displayed map has components R(eᵢ,u,eⱼ,u). Relative acceleration is its negative in this convention. Speed in units of c is tanh of the rapidity magnitude, limited here to rapidity 6. Change the three arguments on both tides calls together to change boost direction.

Weyl uses the same contraction on weylL(R). RicciPart is the remainder, including scalar curvature. M recombines the two. The model describes a point. It does not evolve a spacetime or recover curvature uniquely from one observer. The sheet dissection's Euclidean percentages have no invariant Lorentzian interpretation.
