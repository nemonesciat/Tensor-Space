# Diagram geometry

[Open the comparison](https://nemonesciat.github.io/Tensor-Space/diagrams-066.html#diagramGeometry) · [TensorScript port reference](https://github.com/nemonesciat/TensorScript/wiki/Diagrams) · [Runnable fork](https://github.com/nemonesciat/TensorScript/blob/main/examples/diagram.tsr)

## [Living atlas](https://nemonesciat.github.io/Tensor-Space/living-069.html#livingAtlas)

Two branches cross a three-patch surface and meet at gap. Drag to orbit and use the wheel to zoom. Switch between **My atlas** and **Flat atlas** at the same time index. The gap norm is about 0.952407 with the initial paint and zero without it. **Fold** changes only the camera scene. **Edit patches** returns to the two panels. Change the metric, then choose **Living atlas · 3D** to replay it.

Choose **Twisted sheet** for the rank-four network. Select **seed → around** and inspect component 2. Step from the last sample of leg 1 to the first of leg 2 across the Möbius join. The value changes from 2 to −2 Pa. Component 13 stays at 1 Pa. The twist example replaces the comparison and is undoable.

**Follow stage** selects an active wire as each dependency layer begins. Selecting a wire pins it for inspection. Wires start together within a layer and finish before the destination sends its output. Each chart segment gets equal playback time. This clock illustrates evaluation order. Local components are computed on the RK4 grid. **Probe .tsr** saves the required prefix of the evaluation plus a wireAt expression at the current sample. The complete panel program is available through Edit patches.

The 3D display uses a folded spanning forest with matching edge coordinates. Dashed pairs mark additional identifications across cuts. Such crossings can jump between display positions. A single east–west quotient uses a cylinder or Möbius drawing. Surface overlaps are possible. Wires and labels remain visible through the surface. For painted patches, height illustrates log length scale. Sculpted patches use graph height. Intrinsic transport always uses the specified metric. Arrows display the first two components in local tangent directions with normalized length. Higher ranks show a maximum of 16 entries in the marker, with individual components available in the inspector.

## [Paint a tensor network](https://nemonesciat.github.io/Tensor-Space/atlas-network-068.html#atlasNetwork)

The two branches carry opposite contributions from A to C through B. Select **gap**. The flat control gives zero. With the initial stamps and 24 integration steps the component norm is about 0.9524. Choose **Flatten all**, then **Paint metric** and click beside one branch on B in **My atlas**. Refine the step count to check numerical convergence. The control keeps the same seams, crossing parameters, local inputs and paths.

1. Open **Compare geometries** from a running Workbench schematic. **Load construction atlas** copies the current Manifold construction patches, including sculpted graphs. Alternatively choose **Place Workbench network** inside Manifold construction. Each copy evolves independently. **Use Workbench** refreshes the schematic, keeping placements when the source is unchanged.
2. For a fresh surface choose **New square**, **+ Patch**, then stitch AE to BW. **Spread nodes** distributes nodes over the connected component of A and resets custom routes. Move individual nodes by dragging between connected patches or selecting a node and patch. A move across patches resets incident routes. The gold edge numbers pair seams. Dots mark matching ends. **Flip join** reverses the transverse parameter.
3. **Auto** uses the fewest crossings with ties resolved by join creation order. It crosses at each midpoint. To prescribe a wire from A through B to C in the workshop, use exits such as `AE@0.3 BN@-0.2`. Exits can repeat for loops. One optional waypoint comes before any crossings. Unstitching requires that affected wires still have a path.
4. Each patch accepts five conformal stamps. Strength controls the log length change before the smooth rim taper. Erase removes the nearest stamp. Sculpted tiles show area stretch. Flatten a sculpted patch before applying paint. Choose **Save project** to keep the editable comparison. Each .tsr export includes the metrics, joins as comments and used edge transitions as executable crossEdge calls.

This editor supports up to six square charts, signed edge isometries and eight crossings per wire within the geometry program limits. Painted and sculpted patches agree with the Euclidean metric at their rims. Routes exclude corner crossings. Arbitrary gluings may produce singular vertices. Smoothness there is not certified. The gap compares local components and depends on frame conventions.

## [Network on a Möbius strip](https://nemonesciat.github.io/Tensor-Space/ribbon-067.html#ribbonNetwork)

The rank-four seed has one upper and three lower slots. Its direct and winding copies reunite at gap. Select **seed → around** and slide **Trace wire** with component 2 selected. This is (1,1,1,2) in one-based row-major order. The white marker crosses the gold join and its reading goes from 2 to −2 Pa on the twisted side. The difference at gap is 4 Pa. Try component 13, or (2,2,1,1). Two transverse signs cancel. Choose −2 windings to restore both readings.

Orbit rotates the view. Unfold charts separates overlapping wires. Each wire can have a waypoint followed by a signed winding from −2 to 2. The trace slider assigns equal time to each chart segment within each leg. Its progress is a display parameter. Save the project to keep routes. Each exported program includes the actual exit and entry points.

The two flat charts meet at u = 0 by identity. At the outer join u = ±1, the cylinder preserves v and the Möbius strip reverses v. The 3D drawing illustrates topology. Transport uses the intrinsic flat quotient metric. The drawing's induced metric would give a different experiment.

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

The compiler expands compatible functions at their parent vertex. The supported ports are scalars, three-component vectors and covectors, 3×3 maps and bilinear maps from two three-component vectors to a three-component vector. Scalars can be literal expressions at the captured t or named nodes. Split more complex dependent arithmetic into explicit scalar operations. Independent sheet and typedSheet formulas are sampled at the captured t. Supported operations include joinSheets, subtractSheets, entry and traceAxes. Each slot uses its first two axes as local tangent components with further axes fixed. Untyped slots default to upper. Typed labels are identified with the local frame in axis order and retain variance and unit. Sheets support up to eight slots and 16,384 components, with at least two directions per slot. Dense exports must fit the 32,000-character source budget. Scalar-linked literals, indexed and function-valued operations outside this set produce a diagnostic. The geometry dialect allows 64 declarations after expansion and 4096 total integration steps.

A local map transforms by conjugation during parallel transport. Covectors use inverse transpose and bilinear operations transport every slot. Wire turns are frame-dependent angles in radians, summed over segments if a waypoint is present. The reported drift monitors metric preservation along the sampled path. Neither value is a proof certificate.

Try **Jacobi**. On the plane the usual cancellation is recovered. On curved surfaces the same symbol can reach two operations along different routes. A residual compares those transported terms. It does not invalidate the Jacobi identity in one tangent space.
