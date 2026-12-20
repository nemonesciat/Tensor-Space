# Metric sculptor

Choose **Workbench → Labs → Metric sculptor**, or open it from the Manifold Laboratory.

### Direction and measurement

- [Directional stretch](https://nemonesciat.github.io/Tensor-Space/direction-053.html#direction). Pull the purple handle away from a numbered pin to increase directional stretch. Rotate it to change the axis. The sliders give the same controls. The ellipses represent unit metric circles on the chart at a common scale. The shorter radius points along the direction of higher length cost. Choose Overhead for a planar view.
- [Area and duals](https://nemonesciat.github.io/Tensor-Space/direction-053.html#gram). Drag u and v in the left panel. The right applies the positive square root of the sampled planar metric. Dotted levels show the two linear forms g(u,·) and g(v,·) at integer values. Swap vectors to change orientation with area unchanged. Make them parallel to collapse area to zero. The panels share a scale that refits after release.
- [Turning axes](https://nemonesciat.github.io/Tensor-Space/direction-053.html#turningAxes). Two pins contribute in different directions. Switch Area & duals to Gold ray and play. The probe measures the plane at the moving point, keeping the input coordinate vectors fixed.

For any two planar vectors, the Gram matrix is Gᵢⱼ = g(vᵢ,vⱼ). The squared area is det G = det(g) det[u v]². Here √det g = exp(2φ). With Height zero for every pin the local area scale remains one even when lengths, angles and curvature change. In particular a flat-looking height graph can have nonzero curvature. Area is computed via the coordinate determinant to avoid cancellation near collinearity. The Gram determinant uses the matrix entries and may have small rounding error.

**Save Gram .tsr** exports a constant two-dimensional metric snapshot at the measurement point and the two vectors, duals and checks of size. Open it in the Manifold Laboratory to inspect the computed nodes. **Save .tsr** exports the spatially varying four-dimensional metric instead.

### Three starting experiments

1. [Focusing hill](https://nemonesciat.github.io/Tensor-Space/sculpt-052.html#sculptMetric). Press **First focus**. Scrub across the orange mark under the plot. Neighboring infinitesimal separations flatten and reverse. Orbit the cloud to see its thin edge. The displayed sample is the closest step to the interpolated zero.
2. [Spreading well](https://nemonesciat.github.io/Tensor-Space/sculpt-052.html#sculptWell). Press **End**. Drag the numbered pin upward through zero. At zero height, rays are straight and J is one. Keep raising it and watch the heading change sign.
3. [Two pins](https://nemonesciat.github.io/Tensor-Space/sculpt-052.html#sculptPair). Select **Overhead**, then Shift-drag the second pin. Try restoring the original exit heading. Does the cloud recover its original volume?

### Controls

Drag vertically to change height. Start on empty ground to create a pin. Use **Move pins** or Shift-drag to reposition it. In overhead view the drawing is a coordinate chart. Width, height and position are also editable by sliders. Use up to three Gaussian pins. The stretch limit keeps the metric positive on the spatial plane. **Undo** keeps up to 50 edits. **Flatten** removes the pins.

The relief plots log length scale φ. It is a graph, not an isometric embedding. Teal and orange show the sign of Gaussian curvature. For a single positive pin, the center is positive and the outer ring negative. The change of sign occurs at the pin's width. The dashed line shows the straight central path of the flat reference.

The gold ray starts at (−3.2, 0) with unit spatial speed. The graph below shows its signed transverse Jacobi factor J against proper time. The three-dimensional cloud represents an initially stationary infinitesimal neighborhood. Its volume ratio is |J|. The eleven separately launched rays illustrate finite paths. The cloud has a fixed display scale during playback, fitted again after metric edits.

### Take the metric with you

**Insert separation map** adds diag(1,J,1) at the active sample to the schematic. **Open in Manifold Laboratory** creates a separate draft and launches the full four-dimensional calculation with the same initial data. Compare at End or at equal times. **Save .tsr** exports the metric and curvature definitions. When reopening the file, choose Tidal cloud and enter the velocity and interval given in the comment. The file does not store the sculpting controls or undo history.

[Equations and numerical checks](https://github.com/nemonesciat/TensorScript/blob/main/RELIEF.md)

## Paint a scalar field

[Open the workshop](https://nemonesciat.github.io/Tensor-Space/calculus-054.html#metricCalculus). The upper map shows a scalar field on the x,y chart. The lower map controls the metric. Each stamp adds or subtracts exp(−((x−a)²+(y−b)²)). Changing a metric pin leaves the stamps alone.

1. Leave the white point in place. Turn Axis. The gold flat gradient stays still. The violet gradient is the vector whose metric pairing with any direction gives df on that direction. Arrow lengths use a compressed scale. H₁ and H₂ are rows of the covariant Hessian.
2. Switch to Δg f. Choose Paint peak or Paint well and click the upper map. Teal and amber represent positive and negative values of the selected quantity. Flatten removes all metric pins. Compare the two Laplacians, then Undo to restore the pins.
3. Save probe .tsr captures the current point. Paste into My source in the Manifold Laboratory. Save .tsr below the ray plot and Open in Manifold Laboratory instead use the geodesic launch point. Keep Scalar field open to include the field in those exports. The two spectator coordinates do not enter f. Each probe is a numerical evaluation.
4. In the laboratory select Sphere · height and Laplacian. Compare L with −2f as the point moves. Inspect dual and df, then H and D. The check node compares two traces that share the same Hessian.

## Camera and precision controls · 0.55

Use the number fields beside the pin sliders. Strength and Width affect the next peak or well. A spot of magnitude A and width b contributes ±A exp(−r²/b²). Width ranges from 0.25 to 2. The fixed map samples can miss a narrow extremum, so use the white point to inspect local values.

In Free-fall cloud, drag to orbit and use the wheel or −/+ to zoom. Enlarge allocates more room to the cloud. Fit now sets magnification using the current separation. Later frames may extend past the canvas. Reset view restores the reference camera with one scale for the entire trajectory. Camera changes leave physical measurements alone.

## Stitched sheets

[Open the workshop](https://nemonesciat.github.io/Tensor-Space/sheets-055.html#stitched). Each tile is an xy sheet. Move across columns for z, down rows for w. Select a cell to open its cube at fixed w. Layer spacing changes only the drawing. Paint and Erase act on one cell at a time.

Start with Pulse and press Step. Look at the lower left corner of the first sheet. With the flipped join, the pulse at (3,0,0,0) reaches (0,3,0,0). Rewind and choose a straight join. Now it reaches (0,0,0,0). Open faces block this transfer. Switch the dimension selector to decouple adjacent cubes or layers. Rewind restores values while keeping the current coupling choices.

Each step adds r times the sum of neighbor differences to each site using the old array. The graph has at most eight neighbors per site, so 0 ≤ r ≤ 1/8 gives a convex combination. Every edge contributes equal and opposite increments at its endpoints. Total sum is conserved up to floating-point rounding. Editing starts a new experiment.

Save T exports a four-slot TensorScript array in w,z,y,x order with x fastest. The sites are discrete samples of a scalar field. Array order alone implies no geometric tensor transformation law. The seam and evolution settings stay in Tensor Space.
