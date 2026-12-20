# One experiment, several views

Open [Shear and rotate](https://nemonesciat.github.io/Tensor-Space/project-057.html#order). Choose **Workspace… → Modeling**. The schematic, Inspector and viewport follow the same selected object.

1. In **Objects**, select **M**. The two incoming maps are a shear S and a quarter-turn R. Their product is M = RS.
2. Choose **Components** in the viewport and select row 2, column 2. Indices start at one. The display gives the three terms in the dot product of row 2 of R with column 2 of S. At t = 0.5 the sum is approximately 0.5. Select a factor to visit its source entry.
3. Reselect M and its (2, 2) entry. Switch to **Geometry**. The gold vector is the single contribution M₂₂ p₂ e₂. Vary the y coordinate of p or the slider t. A zero contribution has no length. The other arrows still describe the original calculation.
4. **Expression** lists the definitions needed to compute M. **Numerical** lists indexed values with JavaScript number precision. The colored grid rounds its labels and scales color by the largest absolute entry in the object. Numerical values are samples, not symbolic proofs.
5. Use **Project… → Save project**. Change the selection, then use **Project… → Open project…** to return. Opening replaces the supported state, so save any other work first.

The **Windows…** menu floats either the diagram or the viewport. **Split** docks both. The five workspace presets arrange tools without loading a different example.

| Workspace | Starting tools |
| --- | --- |
| Modeling | Split, Inspector and Objects |
| Differential geometry | Geometry and Manifold laboratory |
| Physics | Split and Physics toolbox |
| Proof construction | Diagram and Proof maps. Select a map and use Expand for a derivation. |
| Publication | Geometry and the Figure tool at the top level of a schematic |

## What is shared

Objects searches the current schematic scope. Select a compound to enter it and use Parent to return. The source outlines link to declarations in the current Manifold and TensorScript drafts, including unexecuted text. Other entries open tools or select Network nodes. A shared name in two modules does not create a live mathematical binding. Use explicit insertion or export to transfer results.

The component trace follows ordinary 3 × 3 compose and map-vector apply nodes. Other objects can be inspected without a factor breakdown. Geometry depends on the available renderer for that kind of object.

## Local project file

The **Project…** menu saves a versioned JSON file (`tensor-space.project/1`, up to 32 MiB). **Check imported CSV rows and drafts before sharing.** The separate schematic, network, proof and plugin controls still use their own formats.

- Workbench saves the schematic, layout, selected scope and object, timeline, current derivations, source draft, camera and component view.
- Network, Spaces, Three legs and Curvature retain their shared data. Model saves applied equations and imported points including auxiliary columns. Apply edits before saving.
- Proofs saves the bilinear sheet. Spin saves pulses and time. The applied Stokes field, loop, bend, camera and subdivisions, the geodesic walk, sculptor pins, painted spots and stitched array state are included.
- Manifold and TensorScript preserve source drafts. Run them again after opening. A draft does not certify its previous output.
- Workspace state includes the active tab, pane sizes and floating tool positions. Window bounds adapt to the available screen.

Temporary dialogs, undo stacks, external evidence files and other lab settings are outside this format. Save independent results separately. The loader validates sections before applying them and attempts to restore the previous state if an application step fails.
