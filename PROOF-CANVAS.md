# Proof canvas and lab transfers

Open **Proofs → Proof canvas** or use **Workbench → Labs → Mathematical proof canvas**. The [gluing exercise](https://nemonesciat.github.io/Tensor-Space/proof-076.html#proofCanvas) begins with one missing premise.

1. Select the output of right, then input 2 of glue. Inspect the newly listed assumption.
2. Click any title to trace its premises. Select Trace goal to return. Drag titles to reposition boxes. Arrange rebuilds columns.
3. Click a connected input with no output selected to detach it. A new output can replace an existing link. Cycles and mismatched propositions are rejected.
4. Try Logic · swap. Both projections depend on one given. The pair constructor reverses their order.
5. Edit the declaration, use Add a node, or edit the entire source and apply. A proof has exactly one goal. Update that node to change the target. Use Undo to undo graph changes.
6. Save .proof for the text, or save the whole project for the applied graph and its layout. Apply drafts before saving a project.

The [language guide](https://github.com/nemonesciat/TensorScript/wiki/Proof-Canvas) explains every node. An exported Lean theorem assumes each reachable given and user rule. Its propositions are abstract, even when their descriptions name a tensor. A wired graph alone cannot verify those descriptions.

## To schematic

Use **To schematic ↗** in a supported lab title bar. This appends an independent calculation, selects its result and closes the toolbox on success. Workbench Undo removes the insertion. Reopen the lab to change its settings. The schematic does not drive the original solver.

| Workspace | Transfer |
| --- | --- |
| Ricci flow | Axial and angular Ricci eigenvalues, scalar curvature, rate and one trial Euler update in an orthonormal frame |
| Diagram geometry and Living atlas | Selected chart samples or the current wire |
| Dynamic and shared geometry | Traveller and control components, or current round vectors and Euclidean lengths |
| Stokes and soap film | Last applied integral comparison or probe metric extended by a unit normal and its determinant |
| Stitched sheets | All 256 samples in w,z,y,x order |
| Manifold, atlas, paths, seams, loops and sculptor | The existing selected tensor, transport calculation or sheets |
| Physics, spin, pair, quantum program, field, lens, metric sculptor, arithmetic branches, Paper XIV and TensorScript | The lab's insertable example, selected state or sampled calculation |

A local vector of dimension below three is zero padded where the schematic requires three components. A chart sample does not retain its transport path. Proof-only tools use proof exports instead of tensor insertion.

## Ricci replay

Open [the Ricci experiment](https://nemonesciat.github.io/Tensor-Space/proof-076.html#surgeryProof). Choose a frame and slice. On the split view the probe describes the pre-cut metric. Leave Transfer 12 frames off to edit Kr and Kt directly, or enable it to bring a time series into the schematic. Workbench t ranges from −2 to 2 across the 12 sampled frames at that grid index. The FlowData columns are radial curvature, tangential curvature and time. The Workbench operation `curveSample(table,row,column)` linearly interpolates adjacent rows of an untyped two-dimensional sheet, clamps the row range and requires an integer column index. Frame spacing need not be uniform in physical time.

The EulerMetric node evaluates I − 2 Δ Ric. A large trial step can produce an indefinite matrix. Changing the table edits the approximation without re-solving the PDE. Open gluing proof loads the conditional topology argument separately.
