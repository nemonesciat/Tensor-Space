# Holonomy and closed paths

[Start the workshop](https://nemonesciat.github.io/Tensor-Space/loops-062.html#holonomy) in Workbench → Labs → Geometry & fields. Choose **Holonomy · Around a Möbius band**. Drag to orbit and use the wheel to zoom. The gold path, arrows and coral ellipse stay visible through the surface.

1. **Press Travel**. The white point carries the cyan vector and a mixed tensor. The coral ellipse shows how the tensor maps a metric unit circle, scaled for display. Violet marks the initial vector.
2. **Compare after one lap.** The default transverse vector flips. For the mixed tensor, both off-diagonal entries change sign. Press Travel again to recover the starting data. Try Diagonal T and explain why it survives even the first lap.
3. **Change to the cylinder.** The same local starting components now return unchanged. On these two bands the path is closed and the surface has a boundary.
4. **Choose the sphere at 30°.** The transverse vector again reverses. Check the determinant. The sphere rotates the whole plane by half a turn, whereas the Möbius identification reflects one axis. Set the vector to 1,0 to distinguish the results. Compare with 0° and 15°.
5. **Try the torus.** Angle moves the marked parallel around the smaller circle. The sphere and torus are closed surfaces.

## Read and export

P is the numerical Levi-Civita transport matrix along the cut chart, D the closing derivative and H = DP the return map. A mixed tensor transforms as H T H⁻¹. Angles are measured in an orthonormal basis. The displayed matrices use the coordinate basis. The path is prescribed, so it need not be a geodesic. The drift display measures normalized disagreement of the transported metric along one lap. Compare step counts. Neither small drift nor a closed-looking picture certifies the computation.

**Insert schematic** sends the sampled H and T to the workbench and evaluates two successive changes. **Save .tsr** includes the metric and path instructions needed to recompute H. **Open TensorScript** sends the current calculation to a separate Manifold laboratory entry for component inspection. Use Project to keep the camera, travel position and local drafts.

## Edit here

In Holonomy or [Stitched manifolds](https://nemonesciat.github.io/Tensor-Space/loops-062.html#seams), select **Edit here**. Change x and T in Holonomy or vA, aA and TA in the seam program. **Run** or Ctrl+Enter evaluates the draft separately. **Apply inputs to scene** accepts changes to the numeric lists of these tensor declarations while keeping the generated chart and equations intact. Unsupported changes can still run as independent frame programs. If controls have changed the program, save your draft before reloading the current lab.

In the Stokes and film labs, expand the TensorScript source and choose **Edit here** to run and save an independent chart draft. Editing raw field programs does not reconstruct the graphical controls.

See [the mathematical derivation](https://github.com/nemonesciat/TensorScript/wiki/Holonomy) and [the runnable Möbius example](https://github.com/nemonesciat/TensorScript/blob/main/examples/mobius.tsr).
