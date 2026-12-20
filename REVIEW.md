# Tensor Space · review brief for Claude

Start with the offline HTML, Workbench → Workshops. Run `npm ci` and `npm run verify` with Node 24. The workshops are vertical slices. Please try to falsify each claim, check the mathematical conventions and report any misleading labels, missing assumptions or reproducibility gaps with a minimal example. The existing [workbench guide](WORKBENCH.md) covers project files.

## 0.11 · Projection stack

17 editable specimens in src/library/atlas.ts cover geometry, mechanics, algebra and ATG. Try Riemann to Weyl, select T, open Sculpt, then add stages. Toggle a prerequisite or move Weyl before Bianchi. Invalid orders must give a diagnostic. Numeric projection checks use a relative tolerance with a unit floor. The two signatures use the fourth axis as time in the Lorentzian case. The displayed Euclidean norm is a coordinate diagnostic.

For a general covariant 4-tensor in four dimensions the first alternating pair leaves 6 × 16 = 96 components, the second 36. Symmetric pair exchange leaves 21. Bianchi removes the 4-form, leaving 20. Removing the metric traces leaves 10. Tests measure these dimensions independently by elimination. Inspect src/geometry/sculpt.ts and src/geometry/curvature.ts for consistency with the chosen sign convention. The heatmap flattens index pairs in row-major order.

## 0.12 · Lemmas

Open Workshops → Lemmas. Product of three applies the same rule twice with different arguments. In Commuting maps, remove the assumption and its use. Check should report an unmatched ordered word. Conditions remain local. A conditional lemma cannot be reused as unconditional. The free associative algebra checker handles addition, subtraction, composition, brackets and zero on a single endomorphism space. It has no implicit commutativity. Saved notebooks use JSON. Reopen them through Workbench → Open. Please check capture, matching order and whether a failed derivation is clearly distinguished from a false claim.

## 0.13 · Debug

Load Curvature sheets, select Ric and open Debug. Follow component 1 back to its three summands. Compare this with composition in Einstein index notation. Debug navigates an evaluated dependency order, including nested scopes. Jump selects a recorded step. Sweep reruns the program at 41 samples, including failure points. Measurements include a component, coordinate norm and, for maps, trace and determinant. Sample agreement is experimental. Check src/schematic/instruments.ts for ambiguity between flat positions and multi-indices.

## 0.14 · Compare exact finite observations of paired and tied inputs

In Arithmetic compare an alternating matrix against zero on the diagonal and off it. For ATG hidden square compare diag(1,2) with diag(1,0). Squaring creates a cross term divisible by four and a last term divisible by four. At cap three x = y = (0,1) separates the readings. The UI searches all pairs and reports its first witness. Values and capped valuations are different observables. Check that the labels distinguish them. This is a finite residue lab with p^h ≤ 16, not an infinite p-adic domain.

## 0.15 · Explore parametric surfaces and test Cartan’s formula

In Fields use the plane rotation and α = −v du + u dv. Its exterior derivative is twice the area form and its Lie derivative along rotation vanishes. Change only the one-form and compare the coordinate derivative with dι + ιd. The chart editor samples a single patch with a projected mesh, unit tangent directions and a midpoint flow. Chart seams end the integration. No symbolic differential proof is inferred from finite differences. Test degenerate parametrizations and non-smooth formulas.

## 0.16 · Publish a portable catalog with browsable dependencies

Library follows direct dependencies in both directions for the active diagram and bundled examples. Choose Product of three, select Triple and follow Product. Open in Lemmas for replay. The public JSON includes the proof paths and the compound library. Check freshness with npm run verify. Publication is via GitHub, with no anonymous uploads. There are no cross-package imports or trust grants. Dependencies here record calls and declared uses, not logical necessity.

## 0.17 · Export lemma notebooks to Lean and record eight checked declarations

Switch from Lemmas to Lean. Change an identifier consistently in the notebook and the exact-match status must disappear. The report records an external Lean 4.24.0 run. Reproduce via [formal instructions](formal/README.md). Review the AST translation, assumption scopes, reuse of Product and the precise mathematical scope of the three arithmetic declarations.

## Feedback requested

Please prioritize incorrect mathematics, misleading evidence labels, loss of saved work, and regressions in the public catalog. For each issue give the example ID, exact edits, expected outcome and observed result. Then suggest one improvement to the abstraction boundary and one new ATG workshop. In particular, should dependencies distinguish a rewrite actually used from a theorem that follows independently by normalization? Which hypothesis needs an explicit type before we extend beyond endomorphisms?

The Windows wrapper and browser interactions still need manual visual review. All automated checks here run in the background without controlling the desktop.

## 0.18 · Publication Studio

Check the paired identity and indexed contractions in PUBLICATION.md. Review evidence boundaries, tree legibility, and parity between SVG, PDF and TikZ. Figure JSON includes the complete source.

## 0.19 · Notation

Test the agent handoff in NOTATION.md. Inspect free-leg ordering, mixed-index checks and sample component disclosure. The photo is a local reference for transcription.

## 0.20 · Repeated scaling

See SCALING.md. Check fixed framing with the growth example and compare the local determinant against uniform cubed length change. Ambient iterations reevaluate nonlinear fields and are view-only. The iterate operation is an executable project node.

## 0.21 · Geometric figures

Review the geometric plates in PUBLICATION.md. The workbench and exports check exact cancellation separately from the numerical residual. Please assess label clarity at different angles and whether the diagrams adequately separate probe evidence from algebraic claims.

## 0.22 · Timeline and invariant inspector

Try TIMELINE.md and the four timeline lessons. Review numerical rank near singular maps, the meaning of sampled transitions, and equal-scale keyframe exports. In the deformed Jacobi lesson, specialisation of iterate(X,t,1) to X is available only at t = 1 for the pointwise check. The proof timeline still expands without any particular parameter value. Please review the interaction between playback, edits and undo.

## 0.23 · Floating tools

Review resizing, keyboard movement and redocking while editing a model. The toolboxes share the workspace DOM and store geometry locally. See TOOLBOXES.md.

## 0.24 · Physics toolbox

Review assumptions, the real representation of Pauli Y and repeated insertion into a live project. Tests cover every preset at four parameter values, the Lorentz pullback, Pauli Y squared and Bell idempotence.

## 0.25 · Adaptive observation

Check the distinction between sample arrays and valuation profiles. Compare measured cells with deductions, rewind and branch. The three paths are finite computations. See OBSERVATION.md for conventions and the independent ATG checker.

## 0.26 · Spin lab

Compare the 2π and 4π endpoints in the first experiment. Check the reference-arm assumption and the distinction between the operator and the Bloch rotation. The test suite checks analytic cases, pulse inversion, orthogonality, spinor projections and repeated Workbench insertion. See SPIN.md.

## 0.27 · Explore entanglement and Bell correlations

Review pure two-qubit states, controlled gates and the two partial traces. CHSH uses ideal expected values. The Bell animation varies the input rotation before CNOT.

## 0.28 · Paint tensor fields and trace surface flows

Review midpoint particle integration, the chart basis and the explicit stop at boundaries. The field is defined on the patch and does not assume periodic matching at seams.

## 0.29 · Trace null rays and measure geodesic separation

Compare the flat and curved observer strips. The metric is an ultrastatic product, with an illustrative Gaussian conformal factor. Tests compare Jacobi evolution to neighboring rays. The screen view covers a single plane.

## 0.30 · Arithmetic memory tree

Each branch partitions distinct grids by one capped valuation. Check the family with three odd entries, which has one grid at cap two and 256 at cap three. These counts refer to the displayed finite families.

## 0.31 · Execute and inspect two-qubit programs

Check the example with CNOT removed, variable reassignment, line diagnostics and handoff to Entanglement. This bounded interpreter uses numerical assertions. LABS.md describes all five experiments and limitations.

## 0.32 · TensorScript foundation

Open Workbench → Labs → TensorScript. Change add to sub on the right and inspect both sides. Verify the JSON round trip, numerical projection and separately exported Lean obligations. See the [independent review guide](https://github.com/nemonesciat/TensorScript/blob/main/REVIEW.md).

## 0.33 · Pullback and component inspection

Follow f(Ax) and (fA)x through distinct spaces. Check the exact terms in g[2], change x, then try contracting the wrong index. The numerical Workbench embeds smaller spaces by zero padding. The original script retains its types and assertions.

## 0.34 · Reusable functions

In TensorScript, select Jacobi. Inspect the three cyclic terms at [2,1], open inner.AB and follow its source lines. Replace sub with add and rerun. The check covers the current inputs. JSON for function programs retains the original source including comments.

## 0.35 · Mathematical library

Open TensorScript → Library. Search for the Levi-Civita volume form and swap two vectors. Try raising an index after lowering it, or combine two constant connection matrices in gauge curvature. Review the assumptions and the imported arithmetic. Restore draft returns to the original in-memory source. Derivatives and metric inverses are supplied inputs.

## 0.36 · Proof maps

Under Workbench → Labs → Proof maps, disable backward in the replication example. Compare the lost implication to either missing direction of rank equality. Review the .bounds statements and the explicit hypotheses in the exported Lean theorem. These order arguments assume the domain results.

## 0.37 · Mixed slots

Open Ricci in TensorScript. Inspect the diagonal terms and copy R into an editable sheet. This copies numerical components without types or proof obligations.

## 0.38 · Cross-domain examples

In Library, try logic.swap, change exists to forall and inspect the counterexample. Test a local valuation or the tensor square of a composite. Explicit finite checks and snapshots remain separate from conditional theorems.
