# Manifold laboratory
## Tidal clouds along a geodesic

- [Weyl · radial free fall](https://nemonesciat.github.io/Tensor-Space/manifold-051.html#fall). Play from rest at r = 6 for 11 units of proper time with mass 1. The radial stretch grows as r decreases. At End, the radial factor is about 1.76 and transverse factors about 0.69. Isolate Ricci to see the unchanged reference sphere.
- [Ricci · isotropic expansion](https://nemonesciat.github.io/Tensor-Space/manifold-051.html#metric-isotropic). At proper time 1 each axis grows by cosh(1). The Weyl layer stays round and unchanged.
- [Mixed curvature](https://nemonesciat.github.io/Tensor-Space/manifold-051.html#metric-mixed). At time 1 the three factors are 2, 1 and 0.75. Compare the matrices under **Jacobi equation**. Try changing the exponent in the first metric entry and running the source again.

Choose **Tidal cloud** on any four-dimensional Lorentzian metric with one negative direction. Supply a timelike initial velocity and positive affine interval. The cloud uses its own three parallel spatial axes. The separate parallel vector input drives the coordinate readout. Select **Geodesic** to see the path projection, keeping the current interval. Use **Insert separation J** or **Insert tide T** for numerical snapshots in the schematic. Export sample includes all layers and the transported basis.

The 256 dots represent infinitesimal directions, initially at rest relative to the observer. Their lengths are measured in initial radii. The scale stays fixed across the trace and all three layers. Axis lengths are lengths of the mapped basis vectors. The volume ratio is |det J|. Curvature is sampled along the actual reference path with RK4 half steps. The diagnostic layers each evolve from the same initial data. For assumptions and convergence checks see [TensorScript](https://github.com/nemonesciat/TensorScript/blob/main/TIDES.md).

## Viewing controls

**Editor only** removes the plot. **Plot limit** caps the drawing independently of the window. Use **Fit width** to let it expand again.

Use **Maximize** in the title bar to fill the workspace and **Restore** to return. Drag the bottom-right corner to resize. With the title focused, Shift and arrow keys resize the window. **Plot width** changes the split. Narrow windows stack the editor above the plot. **Plot only** hides the editor until you choose **Show editor**.

Drag the globe to orbit. Shift-drag or choose **Pan** to move it. Coordinate charts pan on drag. Use the wheel over the plot or the + and − buttons to zoom. **Reset view** or Home on the focused canvas restores the camera. These controls leave the numerical solution unchanged.

Try **Follow point** and **Play** on the unit sphere. The camera faces the current point and follows the local meridian. The arrows show projected directions with fixed display lengths. Switch off following to compare the motion in a fixed view. Use the component readout for quantitative comparisons.

[Open the lab](https://nemonesciat.github.io/Tensor-Space/#manifold) or choose **Workbench → Manifold**. Drag the title bar to move the window. The left side contains TensorScript geometry source and its evaluated nodes. The right side follows one metric along a path. Every result here is numerical.

## First experiment

1. On the unit sphere choose **S** and press **Play**. Drag the globe to rotate it. The point moves and the scalar curvature stays at 2. Select **R** to see coordinate components vary.
2. Switch from Geodesic to **Transport around loop**. Choose **End**. Compare the amber vector with its pale initial direction. Both are drawn with fixed arrow lengths. The component readout shows their difference and the change in squared metric length.
3. Switch to **Flat plane · polar** and repeat. The vector comes back to its initial value within integration error. Select **Gamma** to see nonzero coefficients, then **R** to check that curvature vanishes.

## What to try next

| Example | Observation |
| --- | --- |
| Typed slots | Edit A and inspect the residual after raising and lowering its first slot. Project x along u using the supplied metric. |
| Unit sphere | Change the initial theta in g to 0. Run to locate the coordinate singularity. |
| Flat plane · polar | A straight line can look curved in a plot of r against phi. |
| Hyperbolic half-plane | Compare S = −2 with the unit sphere. Stay above y = 0. |
| Sphere × line | In three dimensions inspect the Einstein component along the extra axis and the vanishing Weyl tensor. |
| Polar ↔ Cartesian | Compare Gamma with viaGamma. Transforming a connection requires the Hessian of the coordinate change. |
| Schwarzschild · exterior | Compare Ric with W. Small roundoff in Ric accompanies nonzero tidal curvature. Orbit view uses r and phi alone. The mass is one. Stay at r > 2 and away from the poles. |

## Reuse a calculation

Run edits with Ctrl+Enter. Use **Show definition** to find the source of a selected result. The outlined nodes are its inputs. A component grid shows up to 256 entries with the final index across the columns. Hover or focus a cell for its full value. Color intensity scales to the largest absolute entry with a floor of 10⁻¹².

**Insert typed snapshot** copies a rank-two or higher tensor at the displayed point into the Workbench. It preserves slot names, orientation, coordinates, variance and units. Change the copied components with the [sheet editor](TYPED.md). The copy is independent of the original path. Connection coefficients have a separate transformation rule and cannot be inserted as a tensor.

**Save source** keeps the declarations and starting point. **Export sample** records the source, active metric, current sample and evaluated graph as JSON. Save any custom edits before closing the application. You can open geometry source directly here or run it from the TensorScript editor. See the [pinned language guide](https://github.com/nemonesciat/TensorScript/blob/d67d7c517a74742637014aa72cb7e733479cc99c/docs/GEOMETRY.md).

## Limits

The solver takes 96 fixed fourth-order Runge–Kutta steps. Each step recomputes the Levi-Civita connection. The loop is a coordinate circle in the first two axes starting at the rightmost point. The chart must remain regular throughout. Change the duration or radius and check norm drift. A finite set of successful samples does not certify the entire path. Global coordinate ranges, adaptive stepping, general connections and formal proof of these numerical results remain open work.
