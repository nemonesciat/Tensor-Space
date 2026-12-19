# Tensor Space

An offline laboratory for tensor networks, curvature and visual proofs. [Development roadmap](ROADMAP.md) · [Book companion](https://github.com/nemonesciat/Arithmetic-Tensor-Geometry/tree/main/companions/visual-proofs) · [Third-party notices](THIRD-PARTY.md)

Save [the standalone HTML](<Tensor Space.html>) and open it in a modern browser. Choose **Proofs** to compare two bilinear forms. Select **Check this group**, finish the remaining zeros and then **Separate the slots**. Use **Export proof** and **Replay file** for proof records. The ordinary Save button stores the network, spaces and curvature.

## Read a Lean theorem

Select **Proofs → Lean reader**. The bundled example is ATG.gen_tensor. Click an expression node to see its type, expand the theorem references and try the repeated exponents in the illustration. Select **Open .lean or JSON** to read a named theorem or lemma outline directly from source, or load an elaborated statement exported by Lean. The outline recognizes common tactic lines and does not execute source code.

[Export a theorem with Lean 4.24](https://github.com/nemonesciat/Arithmetic-Tensor-Geometry/tree/main/companions/visual-proofs#reproduce-the-lean-export) · [Pinned sample source](https://github.com/nemonesciat/Arithmetic-Tensor-Geometry/blob/204855c6637b5172c313a0e624e06e9331a8f424/lean/ATG/Bias.lean#L56)

The generic view shows an explicit application tree, parameter types, reported axioms and a bounded list of references. Only the bundled theorem has a custom exponent grid. The reader cannot verify arbitrary Lean proofs or reconstruct a full tactic trace. Keep the source and pinned imports for verification. Imported files remain local.

## 0.4 development · Geodesic deviation and forms

Open Tensor Space.html, select Curvature, choose Lorentzian +++− and then load Pure Weyl. Press Reset and Play. Compare the changing beam with the unchanged Ricci panel. Next load Mixed curvature. The three panels share the parameter and spatial scale. The left panel follows the checkboxes, the other two always isolate the full tensor's Weyl and Ricci contributions. The Ricci panel includes the scalar term.

## What the animation measures

The fourth axis is timelike. The displayed six-by-six matrix holds covariant entries Rᵢⱼₖₗ. Switching signature preserves these entries, so even a pure example can become mixed. Load a preset again to use its signature-specific components. Ricci contracts slots one and three with the inverse metric signs. The rotating sectional plot uses spatial directions only in Lorentzian mode.

The reference tangent is e₄ for free fall and e₄ + e₁ for light, with screen e₂,e₃. We freeze Tᵢⱼ = R(eᵢ,u,eⱼ,u) in a parallel frame and solve J″ = −TJ for initially parallel infinitesimal separations. J(0) = I and J′(0) = 0. For tidal eigenvalue λ the separation multiplier is cos(√λ t) if positive, cosh(√(−λ) t) if negative and one if zero. This local model needs no choice of global metric. A single curvature tensor cannot determine finite geodesics across a spacetime.

For light the Ricci part acts by Ric(u,u)/2 on both screen directions. Weyl produces a trace-free tidal matrix. Its evolution can still change area. The determinant readout gives unsigned relative area or volume, including continuation past focal points. The playback range adapts to the largest absolute tidal eigenvalue. Time, observer and proof controls are temporary. Scene files save the signature and older files default to Euclidean.

## Proof experiments

Under Curvature expand **What did the diagonal lose?** This uses the leading two coordinates of the ordered example in the book's observation scenes. With a = 0 or 1 the diagonal quadratic readout is identical. Swapping ordered slots detects a. Taking the exterior derivative of α = vᵀM dv detects 2a over the reals. Reduction modulo 2 kills this coefficient even when the ordered matrix is invertible. The same panel evaluates Cartan's formula for radial and shear flows and independently compares a finite difference of the pullback.

Expand **Why does d² vanish?** Start with the monomial x₁x₂x₃x₄ times a coordinate wedge. Hover over a second derivative term to pair the paths that insert indices in opposite orders. These are worked examples in a coordinate chart. They do not parse arbitrary tensor expressions.

Source modules deviation.ts and proof.ts accompany the curvature modules. Run npm run verify. For a manual check compare Flat, Pure Weyl and Constant curvature in both observer modes. Constant curvature leaves the light beam unchanged. For the positive constant preset the freely falling spatial separations grow by cosh(t).

# Tensor Space 0.3 · Curvature

Open **Tensor Space.html** and choose **Curvature**. This experiment uses a four-dimensional positive-definite orthonormal frame at one point. It is independent of the three-dimensional network and its metric. It accepts an algebraic curvature tensor directly. It does not infer a curvature field from a metric or a mesh.

1. Load Pure Weyl. The Ricci grid and scalar vanish. Select indices 1, 2, 3, 2 and rotate the plane below the grids. Sectional curvature varies despite zero Ricci. Compare Constant curvature, where every plane has curvature one and S = 12.
2. Load Mixed curvature. Hover over a Ricci entry to highlight its sources, then click to see all four terms. The convention is Ric(j,l) = Σᵢ R(i,j,i,l). Swapping a pair changes sign. Exchanging the two pairs preserves the value.
3. Select a plane pair or set the four indices individually. Editing the full tensor preserves its symmetries. The six plane labels are 12, 13, 14, 23, 24 and 34. A symmetric six-by-six matrix gives 21 entries, with R1423 = R1324 − R1234 leaving 20 independent components.
4. Isolate Weyl, trace-free Ricci or scalar curvature, or toggle terms in combination. The top operator grid, contractions and rotating-plane plot follow the selection. The three smaller grids always show the full decomposition. They use a common scale with the selected grid. Finite precision may leave tiny residuals.
5. Save and Open include the curvature entries, index selection and visible terms. The plane-angle slider is temporary. Undo applies to tensor edits and examples. Network tooltips explain tensor bodies, sockets, component fields and formula indices. Hover matching indices to see their contraction.

The new files curvature.ts and curve-ui.ts contain the algebra and interface. The checks cover all 20 basis generators and all 256 component positions, reconstruction, orthogonality, contraction, serialized data and rotating planes. Run npm run verify before publishing. Interactive testing remains separate.
# Tensor Space 0.2 · Spaces and projections

Open **Tensor Space.html** directly. It runs offline. Refresh an already open copy to load 0.2. Network uses WebGL 2. Spaces projects three-dimensional data onto interactive 2D canvases and can run without WebGL.

## A first experiment

The opening workspace applies A = diag(2,3,5) to five spaces at once. Edit the top left 2 to 1 and press Enter. The integer image index drops from 30 to 15. The field at 2 regains a dimension. The ranks at 3 and 5 stay at two. Undo restores the original experiment.

| View | Initial observation |
| --- | --- |
| Sphere | The image has semiaxes 2, 3 and 5. |
| Integers | The image has index 30 in the full lattice. The screen shows a finite sample. |
| F₂³ | The first direction disappears. Four image points remain. |
| F₃³ | The second disappears. Nine image points remain. |
| F₅³ | The third disappears. Twenty-five image points remain. |

## Workspace

Use **Network** to wire tensors and **Spaces** to compare actions. Spaces follows the open chain containing the selected tensor. It composes the three-by-three maps in wire order, omitting any input vector and terminal covector. The inspector’s network result includes those endpoints. A scalar or closed trace alone has no open action. The component editor follows the network field. Spaces uses the stored entries and each finite view reduces them independently. Return to Real in Network to see the underlying integers. Complex maps remain available in Network.

- Choose **Experiments** to load a fresh scene. Save first to keep a file. Undo recovers the prior scene.
- **＋ View** adds a panel, up to twelve. The left menu on each card chooses its target. Drag to orbit, scroll to zoom and double-click to reset. Turn off **Link cameras** for independent views. The periodic square is always face-on.
- Resize from a card’s bottom right, expand with ⛶ or use ↗ to open a linked window. Pop-ups may require browser permission. Keep the parent open. Loading a scene, undoing or changing experiments closes linked windows.
- Use the bottom slider or ▶ for discrete stages. **Live** follows the slider. **Input** pins identity. **After A** pins a prefix of the chain by position. Select a letter in the bottom strip to edit that map.
- Grey marks original samples or shells. Each viewport fits its geometry independently. Linked cameras share orientation and relative zoom. The cyan, amber and violet segments mark images of the three unit axes, or sample edges for the integer box.
- Save records the network, fields, targets, camera parameters, probes, basis, metric and sampling settings. Window placement and manual card sizes are temporary. Open also reads 0.1 scenes.

## Other experiments

**Shear & stretch.** Pin one view to After A and leave another live. Compare a vector stretched along x before and after shear. The Basis view uses P⁻¹AP, with basis vectors in the columns of P. It probes a fresh coordinate unit sphere, which can represent a different physical set for a skew basis. The panel shows PᵀgP. Principal axes diagonalize the symmetric metric by an orthogonal change. Invalid bases are rejected.

**Torus automorphism.** Cyan and amber show two generator loops on the periodic square and its embedded torus. Winding columns (2,1) and (1,1) give degree one. The xy plane must be invariant at each stage and the maps must be integral. The top left block acts modulo one. Sampling is finite and winding entries above 100 are blocked. The embedding illustrates identification and winding, without imposing a flat metric on the rendered surface.

**Lorentz boost.** The initial map preserves diag(1,1,−1). Metric displays level sets of the pullback AᵀgA in input coordinates. Cyan denotes +1, amber −1 and violet the mixed-sign null cone. **Basis & metric** edits a real symmetric form. Move g₃₃ through zero and compare the positive, negative and zero counts. The shell grid is sampled and clipped. Very small or distant features may disappear. Signature uses relative eigenvalue tolerance 1e−10.

## Scope

This version uses a single three-dimensional vector space, its dual and scalar contractions. Periodicity is implemented for the invariant xy plane. General manifolds, higher-order tensors, arbitrary-dimensional projections and p-adic towers remain future work. Spaces expects real entries. Arithmetic targets require integers. Lattice statistics use a conservative safe-integer bound. Real calculations are floating point.

## Development and releases

Use Node 24. Run npm ci and npm run verify to type-check, bundle and run the Node tests. The tests include a recording surface for drawing commands. They do not launch a browser. Before sharing a release, manually check the four experiments, editing, dragging, resizing, detached windows, save/open and undo on a WebGL desktop browser.

- math.ts and main.ts contain contraction and the original network workbench.
- spaces.ts contains coordinate, metric, finite-field and quotient operations.
- projection.ts draws the target spaces. lab.ts manages panels, probes and saved settings.
- index.html, lab.html and lab.css supply the interface. build.mjs embeds the local dependencies and fonts into Tensor Space.html. Edit source files and regenerate the standalone file.
- Keep the independent main branch runnable, use focused commits and tag releases vMAJOR.MINOR.PATCH. The lockfile and standalone HTML are tracked. node_modules is local. The npm package is private. No GitHub remote is required.

## Network reference from 0.1

## First experiments

1. **Stretch & shear** starts with A = (1,1,1), a stretch B doubling the first coordinate, and a shear C adding the second coordinate to the first. Read the network from left to right and its formula from right to left. The result is (3,1,1). Change the top left entry of B to 0 and press Enter. Its sphere becomes a disk. The output is now (1,1,1). Select Collapse to turn the network into its output vector, then Undo.
2. **Prime collapse** starts with the diagonal map (1,2,1) followed by an identity. In Real its rank is 3. In Modular at 2 it has rank 2. Choose 3 and rank returns to 3. The prime switch acts on stored integers. Editing a residue replaces the stored real part with the integer you type.
3. **Phase cancellation** pairs (1,1,0) with (i,−i,1). Change −i to i to see zero become 2i. Pairing is bilinear. Conjugation is never implicit.
4. **Trace loop** sums the diagonal to give 6. Click either socket to cut the trace and see the full matrix. Click filled then hollow on that same map to reconnect it.

Drag the background to orbit, right-drag to pan, scroll to zoom. Drag a body to reposition it. Fit recenters the camera. Select a body or name to inspect its connected component. To wire two objects, click the filled output then a free hollow input, or drag between them. Escape cancels. Disconnect cuts all incident wires. Save exports a JSON scene. Open restores the graph, positions and field. Undo retains up to 80 edits in memory. Save before closing.

## Conventions and limits

This prototype models chains and traces on one three-dimensional space. A map has one input and one output. Vectors supply outputs and covectors consume inputs. Scalars stand alone. The component editor uses columns for inputs and rows for outputs. The displayed matrix rank for vectors, covectors and scalars refers to their rectangular arrays. Tensor order counts free legs. Higher-order vertices, arbitrary dimensions, branching, p-adic precision and Smith form are outside 0.1.

Real maps use a sampled unit sphere with interior grid lines and marked basis images. Each body is independently scaled to fit. Arrows show direction and the inspector gives the magnitude. Covector arrows use Euclidean identification. Positional layout has no algebraic effect. Colored arrays show entries, with magnitude scaled per object and hue encoding phase or residue. Flow lights only show direction.

Real mode uses real parts, Complex uses full entries and Modular reduces integer real parts at primes 2, 3, 5, 7 or 11. Collapse stores only the active result. Identity replaces the full matrix. Real and complex calculations use JavaScript floating point. Rank uses a relative minor tolerance of 1e-10 and can be unreliable near degeneracies. Modular arithmetic is exact within the editor limits. Each real and imaginary part is bounded by one million in magnitude. A scene can contain up to 26 objects.
