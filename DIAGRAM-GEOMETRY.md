# Diagram geometry

[Open the comparison](https://nemonesciat.github.io/Tensor-Space/diagrams-066.html#diagramGeometry) · [TensorScript port reference](https://github.com/nemonesciat/TensorScript/wiki/Diagrams) · [Runnable fork](https://github.com/nemonesciat/TensorScript/blob/main/examples/diagram.tsr)

## Two routes, one destination

Keep **gap** pinned. The two branches start with the same vector. The lower one negates it. Each wire transports its value along a straight segment in chart coordinates. At the reunion the vectors add in the same local frame.

| Metric | Second component of gap at the initial layout |
| --- | ---: |
| Plane | 0 |
| Unit sphere | −0.683124 |
| Hyperbolic plane | +0.716893 |

Change one panel to Plane. Move north near south. For exact coincidence choose north in the node list, set u to 0 and v to −0.55, then inspect gap again. Both sums vanish up to roundoff when the paths agree. Now select a wire, choose Waypoint and drag the gold marker to separate the paths. Inspect the wire's frame turn and the numerical drift. Increase the steps per wire segment to test sensitivity.

## Run your own diagram

1. Run a schematic in Workbench. Select a node and press **Compare geometries**. This takes a snapshot of the full project-level schematic, positions and current t. Use **Use Workbench** to capture subsequent changes.
2. Pick two metrics. Positions are shared. The spherical chart uses longitude and latitude. The hyperbolic chart uses distance along a reference geodesic and signed normal distance. Both appear in conformal projections. Dragging updates the chart coordinates on both sides.
3. **Sample current sculptor** copies the current polynomial graph into the right-hand comparison. Choose **Use on right** beside the four metric entries to try a custom field in u,v. Use a regular symmetric positive definite metric across the chart. Only sampled points are checked. For instance the default entries give the induced metric of the graph z = uv.
4. Inspect the component gap at any node. The two panels compare components in chosen local orthonormal frames, with a third flat direction. The arrows show the first two components of normalized vectors. A loop glyph shows the first two output components of a map acting on a circle in the first two input directions. Numeric results retain all components.
5. Save the project to retain the comparison. Each panel exports its own executable TensorScript program with placement, metric, steps and wiring. The CSV compares all component rows in order. The captured schematic stays independent of the original.

## Scope and interpretation

The compiler expands compatible functions at their parent vertex. The supported ports are scalars, three-component vectors and covectors, 3×3 maps and bilinear maps from two three-component vectors to a three-component vector. Scalars can be literal expressions at the captured t or named nodes. Split more complex dependent arithmetic into explicit scalar operations. Unsupported sheet, indexed and function-valued operations produce a diagnostic. The geometry dialect allows 64 declarations after expansion and 4096 total integration steps.

A local map transforms by conjugation during parallel transport. Covectors use inverse transpose and bilinear operations transport every slot. Wire turns are frame-dependent angles in radians, summed over segments if a waypoint is present. The reported drift monitors metric preservation along the sampled path. Neither value is a proof certificate.

Try **Jacobi**. On the plane the usual cancellation is recovered. On curved surfaces the same symbol can reach two operations along different routes. A residual compares those transported terms. It does not invalidate the Jacobi identity in one tangent space.
