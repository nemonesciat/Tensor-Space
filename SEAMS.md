# Stitched manifolds

[Open the workshop](https://nemonesciat.github.io/Tensor-Space/loops-062.html#seams) or choose **Workbench → Labs → Geometry & fields → Stitched manifolds**. The laboratory joins two to five unit strips edge to edge.

## Try a crossing

1. Press **Travel** or scrub the distance bar. The white point follows the centerline. Cyan shows the tangent vector v, violet lines show the level sets of the covector α, and coral shows T(v). The tangent arrows share a drawing scale. Use the values for quantitative comparisons.
2. Use **Seam →** to land on the next join. At the join the displayed components use the incoming destination chart. The selected chart below has a gold outline. The active chart says HERE. Violet arrows in these cards are dual coefficients.
3. Select B, vary its shear and change its transverse sign. Compare α(v), squared length and trace across the seam. The local coordinates change while the three readings remain constant up to numerical precision. The maximum absolute metric and round-trip residuals appear for the selected crossing.
4. Change bend. The strip changes shape without changing its intrinsic metric. Drag to orbit, use the wheel to zoom, or choose Fit. Join an additional strip, then try your own inputs on A.

Each patch is a unit-speed circular arc or straight segment swept in a fixed transverse direction. The transverse range is [−0.62,0.62]. Joined edges agree in position and tangent plane. A sign change reverses one coordinate. An apparent intersection in the picture creates no extra seam. The strips are intrinsically flat. They do not implement arbitrary mesh gluing or general curved parallel transport.

## Edit the program

Click **Edit here** to run TensorScript in this window. Use **Apply inputs to scene** for component edits on vA, aA and TA. [Draft and export behavior](HOLONOMY.md#edit-here)

## Export the calculation

| Output | What it preserves |
| --- | --- |
| Project | Patch settings, applied components, camera and traveler position |
| TensorScript | Frame declarations, numerical metrics, Jacobians, slot transformations, pairing, squared length, trace and residuals. Bends are comments. Open TensorScript sends this into a separate Manifold lab entry. |
| Mixed schematic | An editable typed sheet and Jacobians wired through reframe. Reverse a crossing with unframe(TB,JB). |
| Vector and dual schematic | Apply, inverse, pull and pair on the xy plane extended by an identity z axis |
| LaTeX | Indexed transition equations and approximate matrices for every join. Include amsmath in the containing document. |

Select the output below the viewer. **Insert schematic** appends an independent calculation to the current schematic. Choose the vector and dual output for the pairing chain. Other selections insert the mixed chain. Use **Download** to save the selected format. Editing an exported diagram does not update the studio. Save the project to resume the interactive scene.

See [the derivation and worked example](https://github.com/nemonesciat/TensorScript/wiki/Seams). The component rules support higher orders in TensorScript. The studio focuses on a vector, a covector and a mixed two-slot tensor.
