# Five experiments in Tensor Space

Open **Workbench → Labs…**. Each choice opens a floating tool inside the application. Drag it by its title, resize from the lower right and keep other labs open for comparison. **Dock all** closes the floating labs. Inserting a snapshot adds editable nodes to the current project. **Undo** reverses an insertion. The snapshot is a copy at that instant. Save the project to keep the nodes. The labs themselves keep session state, and the program editor also saves plain text.

## 1 · Where did the two arrows go?

Open **Entanglement** and choose **Create Bell pair**. Both Bloch arrows shrink as the joint state changes from |00⟩ to (|00⟩ + |11⟩)/√2. This animation sweeps the input angle of a Y rotation on A followed by CNOT. Look at the center grid. At the end its diagonal is (1, −1, 1). Each subsystem has entropy one bit, while the joint state remains pure.

Choose **Bell axes**. The four dotted directions set angles in the XZ plane, measured from +Z toward +X. White indicates the first setting, violet the primed setting. The grid is Tᵢⱼ = ⟨σᵢ ⊗ σⱼ⟩. For E(a,b) = aᵀTb, the display evaluates |E(a,b) + E(a,b′) + E(a′,b) − E(a′,b′)|. The Bell pair gives 2√2 at these settings. These are ideal expectations without finite sampling or noise.

Try CNOT again. Expand the partial traces. Rotate A with **Y A** and compare B. Insert the real and imaginary amplitude sheets and the 3×3 correlation tensor.

## 2 · Paint a flow

In **Tensor fields**, run **Flow** on the torus. Each particle follows the chart equation dq/dt = T(q)f for a constant unit drive f. Change the brush angle and paint a diagonal band on the left, then reseed. Gold segments indicate the dominant eigenvector direction, with length based on the eigenvalue gap. Drag on the right to orbit. Use **Probe** to inspect the local matrix without painting.

The tensor is a positive definite mobility in normalized chart coordinates. Each brush sample adds a positive semidefinite Gaussian-weighted outer product. The right side maps the chart trails through a parametric surface. Flow stops at chart edges. There is no automatic seam identification or intrinsic metric correction. **Define a surface** takes three expressions using u ∈ [0,2π], v ∈ [−1,1] and t fixed at 0.5. The 3D snapshot adds a passive third axis.

## 3 · Look through a lens

In **Spacetime**, start with **Flat**, then **Converging**. Aim at a stripe in the observer strips and follow the gold ray. The chart uses different horizontal and vertical scales. The upper strip shows a flat reference. The lower strip traces directions to a striped screen at x = 3. Black means no crossing within eight time units.

The metric is −dt² + exp(2φ)(dx² + dy²) + dz² with a Gaussian φ. Light travels at unit spatial metric speed in a constant-z plane. The gold ticks transport an initially vertical vector in the conformal frame. The graph shows J, the signed transverse separation per radian of initial direction, with J″ = −KJ and K = −exp(−2φ) Δφ. A midpoint integrator samples these equations. The metric is an illustrative ultrastatic product. This is a one-dimensional observer strip, with no assumed astrophysical mass model.

## 4 · Pay for a question

Open **Arithmetic memory tree**. Set **Cap 2** and then **Cap 3**. The three-odd-sample family grows from one distinguishable grid to 256. Inspect the same highlighted cell on both sides. Pick either possible answer and watch the remaining profiles narrow. Back restores both possibilities. In the all-odd family no cell can separate the examples.

Samples use (1,0), (0,1), (1,1) in both slots, in row order. **Insert** constructs the two coefficient matrices, lifted input and test vectors, two evaluations and the difference map. The exact small integers are evaluated before capping. Each branch counts distinct 36-cell grids among a specified set of 512 lifts. The bit bound concerns storage of these grids. It does not establish the optimal cost of learning them. Compare the separate **Observe** workshop for the [ATG replay](OBSERVATION.md).

## 5 · Execute a statement

Open **Quantum programs**. Choose a step in the diagram or use the arrows. Earlier assignments retain their own values. The right side shows components with real and imaginary parts on separate lines. For a state the bars show computational basis probabilities. Select a state and choose **Explore in Entanglement** to manipulate it directly.

```text
ψ = tensor(ket(0), ket(0))
ψ = apply(H ⊗ I, ψ)
ψ = apply(CNOT, ψ)
ρ = density(ψ)
ρ_A = partial_trace(ρ, B)
assert entropy(ρ_A) = 1
visualize(ψ)
```

Delete the CNOT line and run again. The entropy assertion fails. Select the reduced matrix and inspect why. Restore CNOT and use **Save text** to keep a .tsp program.

This is a bounded two-qubit language, separate from the general Workbench source. Use basis kets 0 and 1, local H, I or ry(degrees), and pair gates CNOT, CZ and phase(degrees) on |11⟩. Tensor products use tensor(a,b) or a ⊗ b. Partial trace discards the named subsystem. Entropy is in bits. probability(ψ,k) uses k from 0 to 3 for 00 through 11. Comments begin with #. The evaluator accepts 48 statements of at most 256 characters each, up to 12,000 characters total. Scalar assertions are numerical comparisons to absolute tolerance 10⁻¹⁰. They carry no formal proof status.
