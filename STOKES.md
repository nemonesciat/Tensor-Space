# Exterior calculus laboratory

[Open the experiment](https://nemonesciat.github.io/Tensor-Space/stokes-059.html#stokes) or choose **Labs… → Geometry & fields → Exterior calculus**.

For a smooth one-form α on an oriented surface S, Stokes’ theorem says

$$\oint_{\partial S}\alpha = \int_S d\alpha.$$

The left panel shows the xy chart. The arrows represent the two pulled-back coefficients of α, with compressed lengths. The right panel lifts the same boundary onto z = b(x²+y²). Drag to orbit and scroll to zoom. The teal and orange shading indicates positive and negative oriented contributions per unit chart area. The color scale is relative to the largest sampled magnitude in the current mesh.

## Four experiments

1. **Twisted circulation.** Drag a vertex or select Draw loop and trace a closed path. Trace boundary visits the fan sectors in order. Each sector travels outward along a spoke, along its highlighted boundary edge and back to the origin. The next sector traverses the shared spoke in reverse. Add all the sector boundaries and only the outer loop survives. Reverse orientation and watch both signed totals flip.
2. **Cubic shear.** On the default square, α = x³ dy and dα = 3x² dx∧dy. The exact circulation is 4. Try 1, 4 and 24 subdivisions. The boundary midpoint rule is already exact here. The surface centroid rule approaches 4 as the triangles shrink.
3. **Exact differential.** F is the gradient of x²+y²+z². Its one-form integrates to zero around every closed loop. A coarse midpoint approximation on the bent patch may still leave a residual.
4. **Vertical field.** Here α = x dz. On the graph, dα pulls back to 2by dx∧dy. Flattening eliminates the contribution. A patch symmetric about y = 0 can also give zero through cancellation, so the example uses a square in the first quadrant.

Right-click the chart to split the highlighted edge at a new point, remove a vertex or stamp a vortex. The polynomial brushes affect the whole chart. Use Undo to return to a previous field. Applied fields accept integer polynomials in x,y,z. A traced loop has at most 24 vertices. The signed triangle fan counts overlapping regions with multiplicity, including self-intersections. For a simple picture, keep the origin inside a convex loop.

## Reproduce the calculation

Save .tsr exports the current field, form operations, ordered vertices, bend and sampling resolution. Load the file in Tensor Space’s TensorScript tool or run `npm run tsr -- run stokes.tsr` from TensorScript with the file in that directory. Project… also stores the applied experiment and camera.

The [language guide](https://github.com/nemonesciat/TensorScript/blob/main/EXTERIOR.md) specifies conventions. TensorScript checks the polynomial identities for curl and d² symbolically. Circulation and flux use independent numerical quadratures. Their difference is neither an error bound nor a general proof. The display mesh is illustrative and may be coarser than the integration mesh.
