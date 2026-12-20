# The parameter timeline

In **Workbench → Schematic**, choose **Deformed Jacobi identity**. Enable **Hold at change**, then press **Play**. The three arrows close at t = 1. Use the ◆ 1 key to go straight there. Drag the white probe, then step one sample to either side.

![The same probe and projection at three bracket parameters](figures/deformation.svg)

The bracket is [X,Y]ₜ = XY − tYX, with the same t at both levels of the nested brackets. The input maps stay fixed. At t = 1 this is the ordinary commutator and the Jacobi sum is exactly zero. The floating-point norm may show roundoff. See the separate **Jacobi identity** lesson to expand and cancel all six pairs. The animation samples a family of maps. It does not certify an identity.

| Experiment | What to inspect |
|---|---|
| Deformed Jacobi identity | Compare the length of the sum at one probe with the Frobenius norm of the whole map. |
| Rank collapse | At zero a plane survives. Rank falls to two and nullity rises to one. Through zero the orientation reverses. |
| Curvature through zero | In a 3D orthonormal Euclidean frame, the constant-curvature family gives Ricci = 2t I and scalar curvature 6t. Select R to inspect the original sheet. This is a parameter sweep, not a Ricci flow solver. |
| ATG · Memory price | C coincides with D at zero. The pairings agree there. Their difference changes sign with t while its norm is even. This is a sensitivity illustration, not a minimum-memory bound. |

## Make a sweep

1. Select any node. Open **Timeline**, or click a property in **Inspector → Invariants**. Select other nodes and pin up to four properties across the project. Click a track name to remove it. The spectrum is a live readout because eigenvalue ordering can change. Inside a compound return to the project level to pin quantities.
2. Enter two to eight comma-separated keys between −2 and 2 in playback order. For example, try `-1,0,1,0,-1`. Press **Apply**. **＋ Key** appends the current t. A repeated key holds a value. Each segment contains 24 equal parameter steps. Playback targets 4, 8 or 16 steps per second, subject to evaluation and drawing time.
3. Scrub, hover or click the tracks. Their vertical scales are independent. Category levels follow first appearance. Gold marks a change of category, rank or nullity, a sign crossing, or entry into or exit from the absolute ±10⁻¹⁰ band. **Next change** cycles through sampled transitions. A jump across zero need not land exactly on the root. Add a key at a known critical value. Missing or invalid samples interrupt the trace. Playback stops at evaluation errors.
4. Use **Lock scale** to compare sizes. Zoom out if the image grows beyond the frame. A play run uses one undo entry. Save the project to retain the keys, current t, selected node and pins. Playback speed, looping and camera lock are session controls.
5. Choose **Figure → keyframes** on a map to export an SVG, PDF, TikZ or replay JSON with a common camera and scale. Each snapshot depicts the total map on a unit sphere and a head-to-tail sum at the same probe. Select **CSV** to export the sampled measurements instead.

## Numerical conventions

The inspector is a numerical diagnostic. Properties such as symmetry and Frobenius norm refer to the chosen Euclidean basis. Rank uses complete pivoting with threshold 10⁻¹⁰ times the larger of 1 and the largest absolute component. This suppresses roundoff near zero and can classify small nonzero directions as collapsed. Invertibility and orientation use this numerical rank. Trace and determinant are computed separately. A symmetric map also shows positive, negative and zero eigenvalue counts. Spectra are estimates and can be unreliable near repeated roots. Higher-order sheets show order, component count and norm, without assuming a matrix flattening.

## Offline command line

From the repository root with Node 24, run

~~~sh
node tensor.mjs sweep examples/deformed-jacobi.schematic.json > sweep.csv
node tensor.mjs figure examples/deformed-jacobi.schematic.json --view keyframes --out my-figure
~~~

The optional timeline field in a schematic stores keys, focus and pins of the form `name.Property`. The sweep command reports a nonzero exit status for evaluation failures and includes their messages in the CSV. A removed node or unavailable property leaves a blank value.
