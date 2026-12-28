# Tensor Space development plan

## C1–C7 · Geometry from sections and maps

Build the algebra first. Give each stage a TensorScript interface, synchronized Tensor Space views, a wiki guide and exact, symbolic and Lean checks wherever available. Preserve witnesses and state each comparison's scope.

1. **C1 · Cohomological algebra.** First release handles finite rational cochains, kernels, images, quotient representatives, exactness, direct sums, induced maps and supplied homotopies. Extend to arbitrary grading, composition, chain conventions and adapters for manifold overlaps, exterior derivatives and Feynman cycles.
2. **C2 · Arithmetic modules.** First release covers Smith and column Hermite forms with unimodular witnesses, integral lattices, torsion, valuations, local invariants and base change. Compare evaluation at 2 and 14 across prime powers. Next extend the presentation to maps between quotient modules and explicit local comparison morphisms.
3. **C3 · Synthetic spaces.** First release includes finite rational section diagrams, restrictions, refinement by additional tests, joint tensor quotient kernels, affine chart comparisons and C1/C2 handoffs. C3.2 adds finite nerve pullbacks, triple and quadruple overlaps, lost classes and reconstruction witnesses over ℚ. C3.3 adds cellular sheaves, local systems and exact seed extension through triple intersections. Next add morphisms and refinement with nonconstant coefficients, then certify comparison theorems.
4. **C4 · Filtered and measured objects.** Filtrations, weighted lengths, normalized growth, scale changes and tensor-compatible measurements. Separate finite samples from proved limiting hypotheses.
5. **C5 · Derived constructions.** Mapping cones, long exact sequences, quasi-isomorphism witnesses, spectral sequences, derived tensor products and Lean comparison theorems.
6. **C6 · Synthetic arithmetic Riemann–Roch.** Explore adjusted widths, seam energies, forest determinants, Euler predictions and finite spectral models. Flag cycles outside theorem hypotheses and distinguish supplied zeros from recovered data.
7. **C7 · Independent reproduction.** Test comparisons with ATG, audit assumptions, replay proofs, publish reproducible examples and identify unresolved steps.

## Guided roadmap · one project, many views

**Baseline** · Tensor Space 0.102-dev with TensorScript 0.54-dev at 6f23d45 and the diagram checker pinned at 016e55e. [Studio](docs/STUDIO.md) connects six Workbench views and four geometry and result editors. [S1 and L1 first working pair](docs/SHARED-OBJECTS.md) covers Atlas and Gluing. Next extend the [TensorScript contract](https://github.com/nemonesciat/TensorScript/blob/main/ROADMAP.md) to other editors. This guide sets the order of work. Older release notes below preserve the individual ideas and experiments. Milestones describe proposed work and exit tests. They carry no release dates.

### Feynman diagrammatics

1. **0.104** · Editable QED graphs, 2D drawing and 3D embedding, particle conventions and file interchange.
2. **0.104** · Twelve atlas examples through four loops. Next add external-state assignments, collections and permutation families.
3. **0.104** · Topology keys, spanning-tree routing and signed port tensors. Next compare routings under loop variable changes and support vacuum graphs with automorphism counting.
4. **0.104** · Formal amputated single-species QED kernels. Next attach external states, relative exchange signs and sums over diagrams.
5. **Started** · Spinor slots, closed traces, a bounded 4D trace calculator and the polarization numerator. Next automate numerator expansion, metric contraction and Ward checks, with explicit dimension assumptions.
6. **Started** · One subtracted spacelike bubble. Next represent regulators, subtraction conditions and controlled quadrature errors before extending to more integrals.

Keep particle graphs as mathematical data across project editors. A cycle contributes an independent integration variable. An editable schematic can consume an acyclic projection such as the port trace. Preserve the original graph for round trips.

### Diagrammatic translation and reasoning

The [translator](docs/STUDIO.md#diagram-translator) now connects schematic contractions, editable typed diagrams, Einstein notation and TensorScript. Ordered port matches have replayable witnesses. Equal diagrams export polynomial claims for a separate Lean check. SVG and JSON retain editable data. LaTeX, TikZ and print serve publication.

Version 0.103 introduces two guided Bianchi derivations. It replays ordered cancellations, tracks the exact hypothesis and exports the mixed derivative defect when commutation is absent. The next step is to extend these moves to user-selected diagrams.

Next, extend the proof vocabulary to signed symmetries and sums, then support higher-rank Workbench sheets and stable IDs across projects. Preserve rewrite steps before normalization. For photo import, keep the original image, propose uncertain ports and crossings and require review before treating a drawing as an expression. Current transcription is manual.

### Next integration checkpoints

1. **S1.2 · Stable references.** Version 0.99 ships [top-level IDs](docs/STUDIO.md#persistent-tensors), dependency files, pinned Studio and World references, and one shared Discovery and Diagram geometry target. Remaining work includes nested identities, revision history, explicit migration of ambiguous source replacements and deletion previews.
2. **S2 · Actions for a selected object.** Tensor Space owns selection, visibility and presentation. Version 0.100 uses TensorScript wire-operations/1 in both inspectors for six Cartesian operations. Extend the same pattern to named frames, index variance and additional labs as contracts arrive.
3. **S3 · Shared samples.** After links survive save and reopen, connect Atlas and Gluing to the Notebook. Select an overlap from either a table or phase diagram and recover the same geometry, parameters and evidence.

### The first project a user should be able to finish

Open the equator example. Put its chart map on the main surface, the field components in a grid and its derivation beneath them. Drag a chart center. The same white probe, formulas and discrepancies update everywhere. Split the map, switch one copy to a sphere, then add a scan over radius and chart separation. Select a point in the phase diagram to preview the corresponding inputs. Commit it as a branch. Compare strict gluing with blending, save, reopen offline and export the evidence behind both results.

Keep the original project and every existing workshop reachable during migration. Until this workflow and the first proof replay pass, prioritize integration, reliability and language work over standalone laboratories.

### S1 · Shared objects and selection — start here

Today [archive.ts](src/project/archive.ts) prepares workspace sections before applying them, [toolboxes.ts](src/views/toolboxes.ts) handles floating windows, and [lab-kit.ts](src/views/lab-kit.ts) can insert independent copies. Keep these working while adding a shared object registry. A saved section alone does not provide a live connection.

- [ ] **S1.1** Inventory each tool's inputs, outputs, edit rights, persistence, selection, coordinate conventions and evidence. Start with Atlas, Gluing, Workbench, Notebook and Proof Canvas. Mark each transfer as linked, snapshot, conversion or unavailable.
- [ ] **S1.2** Add stable object IDs, revisions and dependency edges to the project. Reference TensorScript types and source. Record layout, selection and camera separately. Keep validation atomic. Open a v1 file, migrate a copy and recover gracefully from a missing module.
- [x] **S1.3** Give Atlas and Gluing shared disk geometry. Each retains its own tensor data. Show whether a link follows edits, is pinned to a revision or has been detached. A tensor at one probe cannot determine a field. Require a field definition.
- [ ] **S1.4** Route edits through undoable commands. A drag creates one history step. Invalidate only affected descendants. Discard stale worker responses. Closing a panel retains its object. Deleting a referenced object previews the consequences.

**Exit test** · Link two windows and an independent copy. Move B in Atlas. Only the linked gluing calculation updates. Undo once, save and reopen with the link intact. Reject a malformed import without changing the open project. A camera orbit performs zero mathematical recomputations.

### S2 · Interchangeable editors and a movable studio

**0.111.** Laboratory inspectors and companion displays follow one Workbench selection with optional per-panel identity pins. Compare exact Gram and minor calculations and export a snapshot for Lean. [Linked objects](docs/STUDIO.md#linked-objects)

**0.112.** The Observation Laboratory compares fixed reads, greedy suggestions and minimum additional certificate cost for five quantities on a finite 3 × 3 product family. [Reconstruction contract](https://github.com/nemonesciat/TensorScript/wiki/Observation-Laboratory)

**0.113.** The Adaptive Observer and Instrument Laboratory checks forward decision graphs on every member of the finite matrix family. Compare the sample, mean, worst case and solved count against pinned wiring and exact finite decision-tree benchmarks. [Instrument contract](https://github.com/nemonesciat/TensorScript/wiki/Adaptive-Instruments)

**0.114.** Geometric Observer compares fixed and adaptive seam inspections on connected graphs with signed rank-one transports. Reconstruct a section, highlight a negative cycle or compare indistinguishable completions. Replay the complete experiment in rational descent. [Model and limits](https://github.com/nemonesciat/TensorScript/wiki/Geometric-Observer)

**Next experiment.** Extend to higher-rank restrictions and compare the cost of reading a seam with the cost of changing it. Record the input promises, inspected entries and a mismatched restriction as a witness. Separate detecting failure, constructing a global section and repairing data. Track setup, repeated reads and invalidation separately, and require independent lower bounds for optimality claims. [Instrument cost research note](https://github.com/nemonesciat/Arithmetic-Tensor-Geometry/blob/main/notes/visibility/instrument-cost.md)


0.110 adds synchronized multi-window editing, named browser layouts and a project display plan. Next investigate portable monitor remapping and linked sessions with explicit conflict handling.

**First S2 release** · Workbench objects now have sphere, chart, components, expression, dependency and measurement views. The linked probe is a direction on the unit sphere. Pins refer to a scoped name. The layout, floating groups and cameras are project data. See [the walkthrough and limits](docs/STUDIO.md). Version 0.95 adds Atlas, Gluing, Curvature and Results to the same movable layout. Explorer groups five specialized tools and accepts a map snapshot in Model. Version 0.96 adds [Explorer World](docs/STUDIO.md#explorer-world) with independently placed Cartesian tensor snapshots and common-probe replay. Model remains a separate surface workspace. Version 0.97 connects named World objects to the schematic, adds typed wiring and replay, and brings zoom controls to both boards. Version 0.98 adds [Find](docs/STUDIO.md#find-in-tensor-space) for scoped objects, views, tools and laboratories. Keyboard navigation is covered by synthetic tests. Real-screen checks for focus, layout and pointer interactions remain open.

Treat Workbench as the project entrance. Give each area an editor selector, an object selector, a link or pin control and a local toolbar. Expose a searchable object tree grouped by type, collection, dependency or recent use. Support user ordering, filters, rename, hide, isolate and keyboard alternatives to dragging. A lab opens a saved arrangement of ordinary editors and tools.

Split horizontally or vertically, drag tabs between groups, dock to edges, float, resize, maximize, swap, close, restore and reset. Save named layouts per project. Offer Guided, Modeling, Analysis and Proof starting layouts. Float inside the app first. Treat separate OS windows as a later host feature. Restore off-screen panels within the available area. Keep all commands accessible from a palette.

| Selected data | Direct views | Requires an explicit operation |
| --- | --- | --- |
| Atlas and fields | Chart map, overlap evidence, component grid | Surface rendering requires a display map. Label distortion, especially a flat torus drawn in 3D. |
| Tensor or linear map | Components, expression, dependencies | A 3D glyph needs a compatible frame, projection or slice. |
| Parameter sweep | Table, one-axis curve or two-axis phase diagram according to the recorded axes | Generate missing samples. Preview a selected run before adopting parameters. |
| Proof trace | Dependency graph, derivation, source and witness table | A geometric view requires a referenced geometric object. |

Offer compatible views first. Explain disabled choices with the missing data and a route to supply them. Changing the view preserves the underlying object. Link selections by object ID plus point, time, index or sample ID where meaningful. Keep cameras independent unless linked.

**Exit test** · Display one field simultaneously as a grid, chart and sphere. Reorder the panels and the object tree. Switch the foreground editor, restore a saved layout on a smaller display and complete the task by keyboard. Verify scrolling, pointer capture, focus, resizing and unclipped controls. Preserve the existing split Workbench and lesson links.

### S3 · Experiments that travel between views

**First S3 release** · [Shared experiments](docs/STUDIO.md#shared-experiments) adds a two-axis Discovery grid, a synchronized table and row plot, project-backed sample replay and branches, and a radius/separation preview in Gluing with linked Atlas edits. Next extend immutable records with evaluator revision and solver metadata, compare entire runs, support arbitrary paths for chart motion, and connect the recurrent metric timeline to these views. Branches currently record a sample and parent reference. General construction histories remain S4.

Build a two-parameter scan from the S1 example. Distinguish a sampled maximum, a coefficient conflict, a numerical boundary and a missing sample. Save axes, units, resolution, solver settings, seeds where applicable, inputs, source revision and expected outputs. Add cancellation, progressive rendering and comparison with a reference run. A notebook links to these objects or freezes an explicit snapshot.

**Exit test** · Select the same sample from a table and phase diagram. Both open the same field and evidence. Changing resolution leaves the polynomial comparison unchanged. Replay a saved run headlessly and explain any differences. A second workflow connects a recurrent metric, timeline and comparison plot without adding custom window plumbing.

### S4 · Construction history and Proof Canvas

Develop [L2–L4](https://github.com/nemonesciat/TensorScript/blob/main/ROADMAP.md) alongside S1–S3. Show the construction, its assumptions and outstanding obligations in neighboring panels. Keep layout undo separate from mathematical branching. Export source, revisions, rules, witnesses and checker output. Let the reader select an equality and jump to the operation that justifies it.

**First workshop** · Draw the exponent grid for the ATG schedule example in L3. Highlight collision vertices, scrub the path and its adjacent swaps, and try peak budgets 0, 1 and 2. Show the first violating prefix. Compare the two three-swap routes around a cube separately. A successful replay certifies the exhibited bound. Show a minimum only with independent evidence.

**Exit test** · Break a premise, see its descendants lose verified status, then restore the original branch. Reject a tampered step. Show exactly which proposition Lean checked and which steps remain open.

### S5 · Geometric construction

Use the shared editors to select two boundary arcs, reverse orientation, identify or cut, and inspect the induced maps. Begin with a square, cylinder, Möbius strip, torus and Klein bottle. Check domains, invertibility, corner consistency and orientation. Separate continuity, differentiability, metric compatibility and tensor descent. Compare a vector, covector and mixed tensor at a reversed seam.

**Exit test** · Exhibit a field that descends and one that fails. Print the precise obstruction, then replay the construction without the UI. Extend to bundles, higher-dimensional slices, geometric evolution and surgery only as their individual obligations become expressible.

### S6 · Research release

- [ ] Restore offline projects, recover interrupted saves, test migrations and keep versioned lesson links working. Publish performance measurements for large diagrams and long runs.
- [ ] Export editable figures with axes, units, provenance and captions. Package data, source and evidence for independent replay. Add documented Python and Julia interchange.
- [ ] Publish a versioned library with authorship, licenses, dependencies and evidence per claim. Use a Lorentz example, a curvature identity and an ATG feedback experiment as independent case studies.
- [ ] Give the same project to a student, a physicist and a mathematician. Require an explanation of a changed assumption, an error estimate and a trace to the hypotheses respectively.

### Working agreement

For each item record its ID, linked language work, example, negative test and outstanding limitations. Land the smallest complete workflow first. Run both repositories' verification scripts when the integration pin changes. Update the guide, wiki and relevant whitepaper sections as features ship. Keep versions tied to tested behavior. Record manual interface checks separately from headless tests. Reassess the next item after each exit test.

---

## Historical plans and implementation notes

[Metric geometry · 0.84](https://nemonesciat.github.io/Tensor-Space/metric-084.html#metricEinstein) · Derive curvature from polynomial metrics and check Einstein divergence on each regular chart. [TensorScript guide](https://github.com/nemonesciat/TensorScript/wiki/Metric-Charts)

[Covariant differentiation · 0.83](https://nemonesciat.github.io/Tensor-Space/connection-083.html#connection) · Inspect automatic curvature and derivative expansions, then export the conditional Lean cancellation. [TensorScript rules](https://github.com/nemonesciat/TensorScript/wiki/Connections)

[Bianchi workshop · 0.82](https://nemonesciat.github.io/Tensor-Space/bianchi-082.html#bianchi) · Inspect dimension-independent reductions, drop a premise and trace the exact residual. [TensorScript rules](https://github.com/nemonesciat/TensorScript/wiki/Bianchi)

[Component explorer · 0.81](https://nemonesciat.github.io/Tensor-Space/algebra-081.html#algebra) · Run editable signed contractions, inspect polynomial residuals and save mathematical IR. [Language roadmap](https://github.com/nemonesciat/TensorScript/blob/main/ROADMAP.md)
## Research and teaching priorities

0.80 adds one-parameter discovery from Workbench and Notebook. Next compare two parameters in a phase diagram, attach scan results to observations, report conditioning and independently verify candidate events with exact arithmetic where available.

0.79 adds the first comparison notebook for recurrent metric strengths. Next extend the notebook to arbitrary typed parameter sweeps, archived reference results, independent error checks and shared figure exports. One example should serve a beginner taking a first step and a reviewer checking a reported result.

1. **Reproduce an experiment.** Save the source, parameter values, clock, initial state, frame conventions, solver version and expected outputs together. Compare runs side by side with locked cameras and axes. A colleague should be able to open a shared run, change one parameter, and see exactly what changed.
2. **Make mathematical assumptions inspectable.** Carry spaces, duals, units, bases, signatures and index conventions through every wire. Require explicit conversions. Highlight the first incompatible slot and show the corresponding equation. Test coordinate invariance under a change of basis.
3. **Give numerical results an error budget.** Add step refinement, residuals, conserved quantities, independent reference solutions and stability warnings. For the recurrent example compare Gv with α and the measured determinant with the rank-one formula. Distinguish iteration count from physical time.
4. **Connect calculations to evidence.** Show whether each claim is sampled, exact, conditional or independently checked. Attach Lean declarations, versions, assumptions and checker logs. A failed check should lead back to the relevant node.
5. **Support research workflows.** Provide documented Python and Julia interchange, sparse tensor operations, batched parameter sweeps and a headless replay command. Export figures with editable mathematics, data, units, uncertainty and a reproducible caption.
6. **Teach through prediction.** Offer guided and expert layouts. Ask students to predict one step, reveal it, then compare a counterexample. Link every symbol to definitions, derivations and editable examples. Support keyboard navigation, readable small screens and color-independent diagrams.
7. **Protect long-term work.** Version the language and file format, test migrations and crash recovery, measure interaction latency on large diagrams, and keep older lesson links working.

A practical release test is to give a saved experiment to three people. A student can explain the first update, a physicist can identify units and quantify numerical error, and a mathematician can trace each claim to its hypotheses and evidence.

## Mathematical studio roadmap

**Live laboratory nodes.** 0.77 adds six numerical operations and three coupled experiments. Next, extend the single hill to a complete painted metric, add path and atlas transport nodes, and design explicit delay nodes for feedback across frames. Preserve deterministic replay, bounded work, and a visible distinction between a snapshot, an independent live calculation and a link to an open editor.

**Proof canvas and lab transfers.** 0.76 supports propositional composition, conditional Lean export and independent schematic copies from data-producing labs. Next steps include theorem libraries with validated references, typed tensor predicates, source-linked proof obligations and refreshable lab inputs with explicit conflict handling.

**Ricci flow with surgery.** 0.75 advances each capped component, matches estimated neck curvature at the join and traces finite Lean goals separately from the conditional reconstruction argument. Next steps include validated smooth surgery estimates, repeated cuts, formal gluing definitions and independently checked links from theorem declarations to the schematic.

**Paths and curvature.** The Path Laboratory uses editable cubic curves, vector, covector, frame and tensor transport, comparisons at shared endpoints and shrinking-loop estimates. Extend to general chart overlaps, path-dependent connections, arbitrary loops through seams and full curvature operators in higher dimensions.

**Manifold construction.** Build patches and atlases, stitch edges and faces, extrude, introduce handles and twists, paint metrics and browse higher-dimensional slices. Keep embedding, topology and intrinsic geometry distinct.

**Editable fields.** Add stress, strain, electromagnetism, flow, vorticity, Riemannian and Lorentzian metrics, gauge connections, diffusion and conductivity with compatible operators and units.

**Bidirectional representations.** Synchronize geometry, schematic, TensorScript, indexed notation and evidence where translation is defined. Preserve noninvertible choices and source provenance. Every new object should support construction, inspection, execution, composition, editing, serialization, documentation and independent checks wherever applicable.

**Experiment notebook.** Save scenes, conjectures, parameter sweeps, derivations, counterexamples and evidence in replayable, publication-ready sequences.

**Arithmetic transport.** Compare displacement, orientation, distortion, arithmetic cost, retained information and history dependence on common paths. Require explicit definitions and composition laws before reporting ATG observables.


## Studio priorities after 0.66

**Geometry for diagrams.** The [comparison studio](DIAGRAM-GEOMETRY.md) compiles supported Workbench diagrams to TensorScript with located vertices, wire waypoints and slot-wise transport. Next add arbitrary typed sheets, cross-chart paths, non-metric connections and named comparison frames. Keep the map snapshot tool for ambient projections.

**Surface construction.** Extend the single graph to regular parametric patches, seam-aware vertex diagnostics and joint 3D views when an embedding is supplied.

**Manifold construction.** The [atlas workshop](ATLAS.md) supports square edge pairs, conformal brushes and transport along a route of up to eight crossings. Next inspect total angles and boundary links at vertices, add a curvature probe spanning patches, then support general transitions and anisotropic painting subject to metric compatibility.

**Project structure.** [Project v1](PROJECTS.md) includes a searchable explorer, a shared file, switchable views, component links and five layout presets. Extend links to general contractions, give cross-module references persistent identities and add selective export with data redaction.

**Stitched spaces.** The [strip studio](SEAMS.md) supports continuous tangents, metric checks and typed component transformations across a chain. The [holonomy workshop](HOLONOMY.md) tracks parallel transport and seam identification on prescribed circuits. Next extend arbitrary assemblies with end-to-end gluing and [drawn paths](PATHS.md) across seams.

**Discrete sheets.** The first discrete workshop couples 4×4 sheets by axis and joins opposite x faces. Next allow arbitrary patch sizes and face pairs, define transition maps for vectors and covectors, check consistency around loops, and store the evolution operator with the samples in TensorScript. Compare higher-order tensor components before and after transport.

1. **Exterior calculus.** The [Stokes lab](STOKES.md) now links oriented boundary and surface integration to Euclidean forms and Hodge duality. The [film studio](FILM.md) adds parametrized disks and squares, pullbacks and a surface one-form star with conformal ambient scaling. Next add arbitrary metric tensors and transitions between patches.
2. **Area and volume.** Extend the two-vector Gram probe to tangent surfaces and volume elements. Color by measure density and integrate over a selected region.
3. **Transforms.** Develop a signal and operator workshop in step with TensorScript. Show convergence domains for the Laplace transform and normalization for Fourier analysis.
4. **Dynamics.** Transport complete frames through time-dependent metrics and ATG recurrent systems. Compare finite perturbations and local derivatives.
5. **Proof and publication.** Chain reproducible typed experiments into multi-panel proofs. Distinguish numerical samples from exact computation and Lean evidence on each panel.

See the [TensorScript development plan](https://github.com/nemonesciat/TensorScript/blob/main/ROADMAP.md).

**0.48 · [Manifold laboratory](https://nemonesciat.github.io/Tensor-Space/#manifold)** · Follow a vector around a loop, derive curvature from a metric and inspect the numerical graph. [Seven experiments](MANIFOLD.md)

**0.47 · [Typed sheets](https://nemonesciat.github.io/Tensor-Space/#typed)** · Edit g and A and inspect the metric round trip. [Slot conventions](TYPED.md)

**0.46 · [Curvature spheres](https://nemonesciat.github.io/Tensor-Space/#weyl)** · Watch a sphere deform under Weyl curvature with vanishing Ricci. Orbit the view, boost the observer and compare the fixed-tide solution with Taylor approximations. [Experiments and assumptions](CURVATURE-SPHERES.md)

**0.45 · [Tensor spectroscopy](https://nemonesciat.github.io/Tensor-Space/#spectrum)** · Select M → Spectrum… to explore singular directions, compare predicted and measured loss, and insert a live reconstruction. [Experiment and bounds](SPECTRUM.md)

**0.44 · [Projection order](https://nemonesciat.github.io/Tensor-Space/#projectionOrder)** · Choose M → History… to fork, reorder, bypass and replay projections. Compare outputs and export a TensorScript equality or counterexample. [History guide](PROJECTION-HISTORY.md) · [Saved comparison](examples/projection-order.json)

## Joint roadmap from 0.44

The aim is a mathematical workbench where a reader can turn an observation into an executable question, trace the reasoning and share enough information for someone else to reproduce it. Tensor Space owns interaction, diagrams and experiments. [TensorScript](https://github.com/nemonesciat/TensorScript/blob/main/ROADMAP.md) owns reusable mathematics, semantics and evidence. Each stage below has an experiment that should work before we move on. The order expresses dependencies, not release dates.

**Available in 0.43** · [Slot dissection and moving observers](DISSECTION.md). A sheet split creates three live nodes. TensorScript 0.11.1 checks suitable integer snapshots. The curvature lesson separately measures an algebraic tensor in a boosted frame.

| Order | Research question | What to build and how to test it |
| --- | --- | --- |
| 1 | What survives a sequence of projections? | Shipped in 0.44 with named directions, branches, bypass, reorder, residual plots and saved comparisons. Exchange distinct slots, then find two noncommuting cuts on one slot. |
| 2 | How many directions matter? | Shipped in 0.45. Compare a single cut with joint truncation, inspect tied directions and replay the reconstruction. [Worked example](SPECTRUM.md) |
| 3 | Which transformations are legitimate? | 0.47 introduced typed sheets. Carry space, dual, variance, metric, units and orientation from TensorScript into sheets. Raise then lower a slot and reject a degenerate inverse or a null line without a complement. |
| 4 | What changes when coordinates change? | 0.48 samples chart Jacobians and transforms metrics, connections and Riemann tensors in the numerical geometry dialect. Extend to declared domains and general field pushforwards. Compare a field in Cartesian and polar coordinates on an overlap. Flag the singular origin. |
| 5 | How does a field move? | Link integral curves, flows, Lie brackets, contractions, wedge products, exterior derivatives and Hodge duals. Replay Cartan’s formula and expose orientation assumptions. |
| 6 | What does a curved space do to transport? | 0.48 provides Levi-Civita coefficients, geodesics and parallel transport around coordinate circles. Extend to arbitrary paths, torsion and general covariant derivatives. Compare a loop on a sphere with a flat chart. |
| 7 | What does an observer miss? | Link boosted Weyl electric and magnetic parts, Ricci focusing, null screens and congruence evolution. Reconstruct Weyl from a paired measurement and compare observers. |
| 8 | What belongs to a choice of frame? | Gauge connections, curvature, sections and transport. Compare two local gauges on an overlap and track invariant observables. |
| 9 | Can two constructions be the same? | Typed morphisms, functors and naturality diagrams. Evaluate both paths, retain missing hypotheses, and display a counterexample when possible. |
| 10 | What does observation cost? | ATG fixtures, exact fractions, valuations, adaptive profile elimination and memory examples. Distinguish measured answers, deductions and unresolved cells. Replay an independent checker. |
| 11 | Can a picture carry a proof? | Branching rewrites, theorem assumptions, Lean declaration links and verified replay. Change one premise and invalidate only dependent panels. Distinguish examples, coefficient checks and quantified theorems. |
| 12 | Can others extend the mathematics? | Versioned packages, offline registry, plugin interfaces and reproducible imports. Round-trip a shared theorem and reject a modified dependency. |
| 13 | Can a reader reproduce a paper figure? | Multi-panel vector exports, cameras, explicit axes, vector and norm labels, exact values and per-panel provenance. Rebuild from the public data and a pinned revision. |
| 14 | Can the environment scale? | Desktop workspaces, floating views, keyboard workflows, large sparse sheets, incremental execution and profiling. Compare acceleration against a reference evaluator and preserve old projects. |

Alongside these stages, grow the example library with elasticity, stress and strain, Maxwell fields, Hamiltonian mechanics, quantum operators, continuum dynamics and arithmetic geometry. Support reviewed import of index notation, diagrams and photographs with explicit ambiguity markers. Publish a stable grammar, interchange schema, conformance suite and migration examples before 1.0.

## Earlier design notes


The 0.9 workbench connects diagrams, equations and a movable 3D probe. Its first nine indexed expressions compile to typed schematic operations. The 0.10 proof studio adds symbolic map comparisons, a timeline and replayable cancellation branches. Saving camera and probe state alongside a proof remains open.

**Working example** · Open [Tensor Space.html](<Tensor Space.html>) offline, choose **Proofs** and select the amber pair. The [book companion](https://github.com/nemonesciat/Arithmetic-Tensor-Geometry/tree/main/companions/visual-proofs) includes a written proof and a separate replay checker.

## Adaptive observation workshop

[0.25 replay](OBSERVATION.md) implements the three transcripts, interactive branches and compatible witnesses. Next add a project-linked network, portable learner records, and the separate adversary exercise.

Build on [0.22 parameter playback and pinned measurements](TIMELINE.md) with a discrete, replayable observation history. Use the [ATG 17-call fixture](https://github.com/nemonesciat/Arithmetic-Tensor-Geometry/blob/main/companions/visual-proofs/adaptive-17.json) and [workshop specification](https://github.com/nemonesciat/Arithmetic-Tensor-Geometry/wiki/Tensor-Space-workshop-on-adaptive-observation).

- Display the 6 × 6 grid of projective residue cells at cap three. Label both axes with their ordered representatives and show the congruence from each observation. Allow the reader to hide components and coefficients.
- Synchronize the network, expression, arithmetic output and set of compatible profiles from one transcript. Distinguish measured, inferred and undecided answers. Count paid questions separately from deductions and explain redundant questions.
- Replay the nine initial observations and the eight binary splits from 256 compatible profiles to one. Rewinding must restore the previous set. Offer a separating question and two compatible witnesses at an undecided cell. Check the final grid against the independent replay. Keep a learner record separate from the verifier witness.
- Compare the short path, the hard path and the known-parity variant. A successful transcript illustrates a strategy. Optimality needs a separate argument.

### Publication and proof work

Extend keyframe exports into multi-panel proof sequences. Give every panel explicit axes, separate vector and norm labels, exact fractions and valuation labels when justified by exact inputs, and provenance tied to the actual computation. Distinguish numerical examples, deductions, symbolic checks and named Lean declarations. Never transfer a proof label to other panels by association.

## Release plan

Build the common mathematical data model in sequence. Develop independent views together once they can read the same record. Each release keeps the offline file usable and gives the reader a reproducible experiment. The proof studio milestones below describe one part of this plan.

| Stage | Shared work | Features to develop together | Demonstration |
| --- | --- | --- | --- |
| 0.6 · Intrinsic geometry, started | Versioned walk records and deterministic sampling at any distance | Parallel transport, traveler’s map, compass, timeline and curvature measurements | Reverse the spherical octant loop and compare it with a plane. Save at B and reproduce the same bearing on reload. |
| 0.7 · Scene editor, started | Typed objects, stable identifiers, dependency graph, undo and migration from existing files | Node editor, scene hierarchy and synchronized inspectors | Connect a shear and a rotation. Swap their order, inspect both outputs and reject a mismatched port before evaluation. |
| 0.8 · Authoring | Expressions, parameter tracks and explicit constraints | Field brushes, reusable functions, timeline keyframes and measurement plots | Paint a local twist, replay it from its definition and identify a singular frame. |
| 0.9 · Proofs and arithmetic | Immutable claims, hypotheses, branch history and witness records | Arithmetic microscope, prime-power refinement, proof branching and independent replay | Tie two inputs, locate a lost output, then exhibit a witness on the independent branch. Reject a tampered replay. |
| 0.10 · Visual proofs | Ordered map products and replayable branches | Proof timeline, manual cancellation, map equality | Compare two paths through Jacobi and prove the commutator product rule. |
| 0.11 · Sculpting | Editable projection stacks | 17 atlas examples | Verify 4D projection dimensions. |
| 0.12 · Lemmas | Abstract endomorphisms and assumptions | Checked substitution | Apply Product twice. |
| 0.13 · Debug | Dependency order | Component traces and sweeps | Inspect the Ricci contraction. |
| 0.14 · Arithmetic | Finite bilinear observations | Tied probes and prime powers | Separate squared forms at cap three. |
| 0.15 · Fields | Parametric charts | Flow and exterior derivative | Compare Cartan’s formula numerically. |
| 0.16 · Library | Catalog and dependency navigation | Reviewed GitHub collection | Search and replay the public records. |
| 0.17 · Lean | Translation and offline reports | Ring lemmas and integer examples | Recheck the eight declarations. |
| 0.18–0.21 · Publication and geometry | Reproducible figures, indexed input, iterated maps | SVG, PDF, TikZ and project exchange | Compare geometric Jacobi closure with a memory-price gap. |
| 0.22 · Timeline | Parameter keys, sampled invariants and CSV | Playback, change markers and matched figure panels | Pause at rank collapse and compare the three Jacobi keyframes. |
| 1.0 · Extensions and verification | Stable file formats, capability declarations and compatibility checks | Module kit, book editions, Lean correspondence and project exchange | Reopen an external lesson offline with version checks. Distinguish an absent dependency from a failed proof. |

The [0.7 workbench](WORKBENCH.md) runs a typed diagram from named definitions. It supports scalar functions, real maps, covectors, bilinear tensors, a movable inspector, graph editing and project files. The first connection to the geometry editor copies a computed matrix into Ambient Space. Live cross-workspace dependencies, reusable subgraphs and migration of legacy projects remain open.

The 0.8 workbench adds typed compounds, nested inspection, shared definitions and portable libraries. The Jacobi example brings the proof studio forward. It checks cancellation in ordered products of maps. Field brushes, a general timeline and solver constraints remain planned.

### Next integration test

Use the walk as the first reusable scene. Feed a surface and three flags into a geodesic route. Feed the route and an initial vector into parallel transport. Let a timeline query that result at a distance. The diagram, traveler’s map, compass and proof panel should read the same sample. A change to the camera must leave the route intact. A change to the metric must invalidate every dependent measurement.

The current experiment implements a sphere and its flat comparison. Great-circle rotations carry tangent vectors. Interior angles come from tangent dot products. Area comes from the solid angle at the center. The signed product of area and curvature is compared to the final rotation. These are numerical demonstrations. General metrics, numerical geodesic integration, light propagation and formal certificates remain separate milestones. Benchmark a future solver against both surfaces before adding variable curvature.

Keep the next interface small. Give every node input and output a mathematical type, an evaluator and a serialization test. Introduce extension points after at least two independent modules use each interface. Preserve existing equation plugins during that transition.

## From individual experiments to a shared scene

The 0.5 development build adds a searchable library, exact three-leg contractions, Smith factors and a [Model workspace](MODELING.md). Its first plugin format describes a source, a matrix field and a functional. The next stages should keep the first experiment one click away.

1. **Scene and history.** Give each dataset, chart, field and measurement a stable identity. Save the dependency graph, pins, view transforms and parameter values. Test a full round trip offline with missing-data diagnostics.
2. **Composable modifiers.** Add a stack with a synchronized node view. Declare domain, codomain, base field, variance, shape and units on ports. Reject invalid compositions at the offending wire. Let a user reorder a shear and a rotation and compare the two results.
3. **Manifolds.** Add chart domains, seam identifications, transitions and tangent frames. Start with two sphere charts and the orientation reversal around a Möbius strip. Compare the same tangent field on overlaps before adding covariant derivatives and geodesic solvers.
4. **Data and extensions.** Generalize CSV bindings to explicit coordinate and feature selection. Give a module a versioned manifest, examples, resource budget and tests. Introduce reusable functions, constraints and solver diagnostics separately from exact algebra.
5. **Visual arguments.** Fork a scene at a hypothesis, change one assumption and exhibit the first failed equality. Attach an exact witness or replayable rule to each step. Start with swapping the two input slots at a branching vertex. Keep sampled observations, exact checks and Lean-verified statements visibly distinct.

## The design question

What should a mathematician be able to do with a diagram that is difficult on paper? Change one hypothesis in a proof and see exactly where the reasoning stops.

Start with the same vector at both ends of a bilinear form. Two different paths through the diagram yield the same monomial. Join their coefficients and cancel them. Now unfasten one end so the vectors vary independently. The paths separate. A pair of basis vectors witnesses the difference. Change the coefficient ring next. A skew matrix may acquire a nonzero diagonal even though it equals the negative of its transpose.

This suggests a working convention for the whole project. **The reader should be able to put a finger on the step that needs an assumption.** Keep the preceding argument visible, name the assumption, and distinguish an unknown result from a counterexample. Let readers predict the outcome before the tool reveals it.

## What runs today

The current development build has a network editor, synchronized geometric and arithmetic projections, a curvature laboratory, worked differential-form examples and one exact proof task. The proof task concerns pairs of three-by-three matrices with integer entries or residues modulo 2, 3, 4 or 5. It demonstrates a method of proof in a fixed family. The book gives the arbitrary-dimensional argument.

The proof desk marks the contributions with identical monomials. Check one group or close the remaining zero groups. Undo a step, edit a coefficient, or switch observations. A change to the claim starts a new derivation. The original can be exported before switching. The JSON carries inputs and moves. The receiver reconstructs the claim and recomputes each move with exact integers. The renderer has no authority to declare equality. A replayed calculation is distinct from a theorem checked by Lean.

## Proof studio milestones

These are proposed milestones. Each ends with a demonstration a reader can reproduce and a failure case a reviewer can test.

| Stage | Reader action | Deliverable and acceptance test |
|---|---|---|
| 1. Proof desk · current prototype | Exchange tied and independent inputs | Export a proof or counterexample. Replay with the book checker. Reject a reused slot, an invalid pair and an altered nonzero coefficient. |
| 2. Branching arguments | Fork a proof at any line and change a ring, basis or observation | Keep two branches aligned by shared steps. Recheck descendants only. Highlight the first invalid move. Switching from integers to residues modulo 4 must block cancellation of 2. |
| 3. Tensor notation | Select a subdiagram, raise a leg, permute slots, trace or antisymmetrize | Introduce typed ports with space, dimension, variance and ring. Check free boundaries before and after each rewrite. A singular form must prevent raising an arbitrary covector. A crossed wire and an alternating swap must have distinct semantics. |
| 4. Differential operators | Unfold a Lie derivative beside its flow and follow a differential through a wedge | Support polynomial forms first. Show insertion, exterior differentiation, pullback and Cartan expansion. Compare coefficient maps exactly. Reject the interchange of noncommuting derivatives without a correction term. |
| 5. Curvature and transport | Vary the observer, separate tidal terms and compare with an integrated metric | Preserve the constant-tide solution as a benchmark. Add a specified metric, connection, parallel frame and numerical error estimates. Check flat propagation, frame covariance, null normalization and convergence under step refinement. |
| 6. Arithmetic observation | Hide a boundary slot, vary precision, or change a prime | Implement an ordered branching tensor and visible-slot masks. Import exact integer data separately from floating geometry. Reproduce the four [observation scenes](https://github.com/nemonesciat/Arithmetic-Tensor-Geometry/tree/main/notes/arithmetic-renormalization/scenes), then compare pooled and separately reported outcomes. |
| 7. Formal correspondence | Open the exact lemma used by a move | Start with one finite-sum grouping lemma. Pin the statement, file, build and hypotheses. Check the translation of inputs. A green Lean result can refer only to a declaration actually checked at that revision. |
| 8. Reader editions | Follow a chapter link, step backward, print or share an argument | Produce small offline bundles, keyboard navigation, textual equations and a printable proof. A reader must be able to reproduce the argument without WebGL, a login or the editor. |

Stages 2 and 3 establish the common representation. Stage 6 can begin with the current replay files. Differential and geometric work can proceed independently once types and conventions are fixed. Formal correspondence starts with a small target before extending the rule set.

## Lean as an input language

The first bridge is working in **Proofs → Lean reader**. Two inputs serve different purposes. An offline source outline lets a reader locate a theorem and common tactics in a .lean file. The [Lean exporter](https://github.com/nemonesciat/Arithmetic-Tensor-Geometry/blob/main/companions/visual-proofs/Export.lean) runs inside a trusted project. It extracts an elaborated statement, types, reported axioms and a subset of referenced theorems. The app draws the explicit application tree of the conclusion. The bundled [ATG.gen_tensor](gen_tensor.json) has a hand-authored display of repeated exponents. This is the start of stage 7.

Next, use these three tests to guide the bridge.

1. **Same symbol, different meaning.** Register visual interpretations by resolved declaration name, type and project revision. A list product, a matrix Kronecker product and a tensor product of modules need distinct diagrams. Unknown constants stay as labelled expressions.
2. **One proof, several readings.** Capture Lean elaboration information for source ranges and goals before and after each tactic. Keep proof-term dependencies separate. Let a reader collapse induction, expand just its step and follow a selected symbol back into the source. Test on ATG.gen_tensor and ATG.gen_power, including local hypotheses that are absent from the global declaration list.
3. **Round trip.** Let a student propose one rewrite. Generate a Lean snippet with a named lemma and its arguments, and require a fresh check against pinned imports before recording formal success. Reject a changed type or an unresolved placeholder. Never execute an imported file in the viewer.

The initial reader accepts at most 512 KiB per file. The structured format is lean.statement/1. Keep exported trees shallow and expose truncation. The source outline is heuristic. Nested syntax, macros, notation and tactic state require Lean itself.

## The proof surface

For the next iteration, place the diagram and conventional notation side by side. Under them, give each line a short justification. A selected index should illuminate its occurrences in both views. A fold should hide a subargument while keeping its inputs, output and hypotheses on screen. A proof may contain a picture, a calculation and a formal lemma. Label each item separately.

| Evidence | Required record |
|---|---|
| Illustration | Inputs, projection and sampling assumptions |
| Numerical result | Algorithm, precision, tolerance and residual |
| Exact replay | Ring, typed expression, finite moves and checker version |
| Counterexample | The precise claim and an evaluated witness |
| Formal theorem | Pinned declaration and successful check of that statement |

A drawing can be rearranged without modifying the expression. A rewrite changes the expression and must have a rule. A change of domain changes the claim and invalidates dependent steps until replayed. A failed tactic alone gives no counterexample.

## First implementation contract

The narrow format **atg.diagonal/1** is a test case for these principles. [diagonal.ts](src/geometry/diagonal.ts) checks data, [desk.ts](src/views/desk.ts) handles interaction and the [independent checker](https://github.com/nemonesciat/Arithmetic-Tensor-Geometry/blob/main/companions/visual-proofs/check.mjs) verifies moves by evaluation on basis vectors and pairwise sums.

- Store two row-major length-nine arrays named left and right. Entries are canonical signed decimal strings up to 60 digits, with zero written as 0. The modulus string 0 denotes integers. The other choices are 2, 3, 4 and 5.
- The question is diagonal or ordered. Positions are numbered 1 through 9. A move is an array of positions in increasing order containing exactly one monomial group. Groups can be consumed in any order, once each. Each group sum must vanish in the chosen ring.
- Empty or partial lists are allowed. Missing groups leave an argument incomplete unless the checker exhibits a counterexample. Never trust a supplied verdict. Replay input is limited to 32 KiB in the app.
- Keep the format small. Before generalizing, introduce immutable expression identifiers and a rule table specifying the matched subexpression, side conditions, replacement and new obligations. Keep annotations, layout and camera settings outside the mathematical record.

## How the two projects work together

ATG owns the questions, written arguments, chapter references, counterexamples and portable fixtures. Tensor Space owns the editor, rendering, import validation and generic rules. Neither project's normal build requires the other. Pin accepted fixtures to a revision when citing results. A change to a file format needs a migration sample and a negative test in both repositories.

For the next contribution, build one branch that attempts to recover a bilinear form from its diagonal. Offer the swap of endpoints as a counterexample for arbitrary forms, polarization for symmetric forms, and the nonunit 2 as the obstruction over the residue ring. The reader should be able to return to the last valid line with one action.

## Spacetime laboratory

[Trace light in Schwarzschild geometry](https://nemonesciat.github.io/Tensor-Space/spacetime-085.html#spacetime). Compare flat space, capture and circular orbits, edit F(r), and switch between static and ingoing radial cones. TensorScript derives the mixed Einstein components exactly for this family. Numerical trajectories stop at the static cutoff.

Topology 0.86 follows the Bednorz sphere eversion and probes the induced metric. The 0.87 laboratory samples intersection arcs and separates coincident images from local rank loss. Future work includes isolated contacts, certified event times and arbitrary chart transitions. A sampled area check can warn of degeneracy, while certification needs bounds over the full parameter domain.

## Local Geometry Inspector · 0.88

Component comparisons, mixed Taylor terms and sampled errors are available on two-coordinate slices. Version 0.89 adds pathwise covariant Taylor comparisons for surface metrics and parallel return in a shared frame. Interval bounds for the remainder remain open.

## Geodesic Neighborhood Laboratory · 0.90

Trace a fan of geodesics, recover a local logarithm, and compare the metric pulled back by the exponential map with a center-based Jacobi series through degree seven.

## Geodesic Atlas and Cut Locus Laboratory · 0.91

Three normal charts on a sphere or flat torus resolve a mixed tensor at a common probe. Move centers, cut and glue transition edges, drag tensor columns, compare routes and export a schematic or a replayable calculation.

## Tensor Gluing Laboratory · 0.92

Compare independently specified polynomial endomorphisms across open disk overlaps. Normal forms test the whole region within the supported family. Numerical disk geometry and grid samples have separate roles. Export the active construction steps, paired differences and witnesses. Blending creates a new smooth field on the union.

Next, support explicit boundary identifications and track their assumptions, orientation and regularity. A future surgery workflow should track the metric, topology and verification obligations before and after a cut.
