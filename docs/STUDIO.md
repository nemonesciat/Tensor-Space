# Workbench, Explorer and Proofs

[Open the Geometry workshop](https://nemonesciat.github.io/Tensor-Space/workshop-095.html#geometryStudio) or choose **Workbench → Labs → Geometry studio**. All four panes also appear in the Studio editor selector.

## Find the right surface

**Workbench** is the project entrance. Workshop shows your working arrangement. Schematic, 3D view and Source focus one editor in the available workspace. Choose Workshop to return to your splits and floating windows. Use the up chevron to hide tools and the timeline temporarily. The Tools button restores them. File, Build, Labs and Layout each expand one row of commands. Layout contains the classic split, floating-window and dock controls.

**Studio** opens movable editors. Move tabs by dragging or with Arrange. The minus control on a single-tab pane tucks it into a neighboring docked group when one is available. Click its tab there, or choose Restore immediately to undo the layout change. Maximize a pane to examine a plot. Save the whole project to retain the arrangement.

**Explorer** contains the specialized workspaces. They share the project file, with their own inputs. Network wires contractions. Spaces compares the action of a network chain across domains. Model applies fields to parametric surfaces and imported XYZ points. Three legs examines exact 2 × 2 × 2 tensors and flattenings. Curvature decomposes four-dimensional algebraic curvature at a point. Proofs remains a direct destination.

## Explorer World

[Start the comparison](https://nemonesciat.github.io/Tensor-Space/world-096.html#world). In the starter schematic M is a rotation after a shear S. With u = (0, 1, 0) and t = 0.5 you should see Su = (0.5, 1, 0) and Mu = (−1, 0.5, 0). Both lengths are √1.25. The vector out follows the Workbench input v. It is independent of the display probe u. Change the probe and watch which outputs change.

1. Choose **Explorer → World**. Drag a vector, map or bilinear tensor from the left list into the scene, or click its plus sign for automatic placement. You can also drag a schematic value or a Studio object onto Explorer. Top-level placements follow a Workbench identity and require a compatible kind. Duplicate creates a frozen copy. Nested placements and older saved snapshots also stay frozen until linked.
2. Select an object by its label, mesh, arrow or scene row. Choose Move, Rotate or Scale and drag. Move uses the plane parallel to the screen. The inspector accepts all three coordinates and rotation angles in degrees. Arrow keys move the selected object when the canvas has focus. Shift with Up or Down changes depth along Z.
3. Drag empty space to orbit, Shift-drag to pan and scroll to zoom. Center frames one object. Fit all frames visible objects. Arrange resets their positions to a grid. Hide, duplicate, recolor or remove independently. One drag takes one undo step.
4. The mesh depicts the image of the unit sphere. The arrow shows the output for the shared probe u. For a bilinear tensor, choose the first input e₁, e₂ or e₃ to inspect the resulting map. Vectors remain constant. Display transforms do not enter the numerical readouts. A plain array needs an explicit geometric interpretation before placement.
5. **Project → Save project** stores all instances, their display settings, selection, shared input and camera. **Export inputs** includes hidden copies and omits display settings. Replay with `tsr world world.json`. See [TensorScript World](https://github.com/nemonesciat/TensorScript/wiki/Studio-Views#explorer-world). The scene supports 24 copies, component magnitudes up to 10⁶ and probe components up to 100 in magnitude.

With WebGL available, the separate **Place in Model** button in Explorer replaces the Model input with a numerical map snapshot. Keep the original project if you need the previous model.

## Geometry experiment

1. Choose **Link disks**. This takes centers and radius from Atlas while keeping each program's tensors. Drag B in Atlas, change the radius, or move a center in Gluing. Undo reverses a geometry edit. Lab opens the corresponding full editor. Run or revert any source draft there before changing its program.
2. Pick a point in either linked Studio plot. Watch the selected positions and the Results rows. Agreement at a single probe can coexist with a regional conflict. A strict output can be blocked. Blending in the full Gluing lab constructs a new field.
3. In Curvature, set strength to zero for the reference metric. Change strength to explore a conformal metric derived from the Atlas centers and radius. The map shows Gaussian curvature K and reports scalar curvature R = 2K. This experiment leaves both lab calculations on their reference surfaces. The [TensorScript equations](https://github.com/nemonesciat/TensorScript/wiki/Studio-Views) define the experiment.
4. Results also lists computed live laboratory nodes in the current Workbench scope. Select a row to update following tensor editors. Use **Build → Live lab** to add a node. Standalone laboratories without a registered live result still use their own controls.

## One map in three views

[Open the guided studio](https://nemonesciat.github.io/Tensor-Space/workshop-095.html#studio) or choose **Workbench → Studio** in an existing schematic. The current selection opens in all following editors.

1. In the starter schematic select **M**. The sphere samples unit input directions u. The flat chart unfolds those same directions by longitude and latitude. The grid shows the actual entries of M.
2. Click a bright point on the chart. Find the gold point on the sphere. A hollow marker lies on the far side. **Center** turns it toward you. Use the arrow keys on either plot to move the probe in five-degree steps. The grid reports the vector Mu. The plots report its length.
3. Pin the chart to **S**. Move **t**. In this example M = RS and R is a rotation, so M and S produce equal lengths for every input even though their output vectors differ. Compare them with two Components panes. Then pin one to **R**. Its length is constant on the unit sphere.
4. Switch a tab to **Schematic** to follow dependencies or **Expression** to inspect the definition. **Measures** includes trace and determinant for maps. **Edit matrix** opens the existing top-level map editor. Return to **Workbench** for source editing, rewiring and the full 3D render.

## What the colors measure

For a nonzero map the color scale runs from violet at zero to mint at one for ‖Mu‖ / ‖M‖ᶠ, where the denominator is the Frobenius norm. The zero map uses the bottom color. A vector displays a constant field. Colors sample tile centers. The readout evaluates the chosen direction directly. The chart stretches the poles and repeats its boundary meridian. The sphere represents the input domain. No tangent projection occurs.

Component planes fix the leading indices of a higher-order sheet. Clicking a cell shows its index and numerical value. A plain square array has no specified geometric action. See [TensorScript view types](https://github.com/nemonesciat/TensorScript/wiki/Studio-Views).

## Organize your desk

- Drag a tab to the center of another pane to group them. Drop near an edge to split. **Arrange** offers numbered move and swap targets, new tabs, splits, floating and docking. The final docked editor stays open. Close an editor with ×. **Restore** toggles the previous arrangement.
- Drag dividers or focus one and press arrow keys. Drag a floating title or move it with arrows. Shift and arrows resize the floating group. Floating windows stay inside Studio. Use the square control to maximize and **Show all** to return.
- Search by name, operation or type. Use the selected object's arrows for a custom order. **Objects** hides the list. Each pane can follow selection or track a named object in its current scope. Missing top-level IDs show a warning. Choose a new pin explicitly to reconnect. Nested pins still resolve by scoped name.
- Choose Guided, Modeling, Analysis or Proof from **Layouts**. These are editor arrangements. Proof groups dependencies, expressions and measurements and confers no proof status. Name a layout and click **Save layout** to keep it in the current project. Saving with the same name replaces it. Use **Project → Save** to retain layouts when reopening. A standalone schematic stores the math separately.
- A desk supports eight panes, 24 tabs and twelve named arrangements. Atlas and Gluing use the same applied programs as their full windows. Other standalone laboratory windows and proof traces remain separate.

## Live wires

[Open the wiring lesson](https://nemonesciat.github.io/Tensor-Space/wires-097.html#liveWorld). **Bring schematic** places missing live objects, up to the room available. Choose **Wire** and click two visible objects or their Scene rows. Pick S and v to create a new vector. Slide t and compare that result with out. The numbers on the arrows identify the receiving input slots. Select **Move** to finish wiring.

- Two maps A then B produce `compose(B, A)`. A map and vector produce `apply`, two vectors produce `add`, and a bilinear tensor and vector produce `bind` in its first slot. The inspector also supports changing inputs of map sums and differences. A cycle or an uncommitted source draft blocks graph edits.
- **Schematic** locates the selected live result. Return with **World**. On the schematic toolbar use − and + to zoom, or click the percentage to reset. Ctrl or Cmd with the wheel zooms under the pointer in 2D. The 3D board uses the wheel directly. The boards retain separate zoom levels while switching.
- **Undo graph** follows Workbench history including changes to t. Scene Undo restores placement edits. Removing a placement leaves the definition intact. A missing or incompatible link retains its last values. Reusing a deleted name leaves the old link unavailable. Use Freeze and then Link to deliberately adopt a same-name replacement. Freeze to preserve the current values before changing projects.
- **Export wires** collects the live graph and its dependencies. Run `tsr wires wires.json`. The six supported binary operations replay over numerical leaves. Save the full project to preserve other expressions, frozen copies and camera settings.

## Find in Tensor Space

Click **Find…** in the header or press **Ctrl + K** on Windows and Linux or **Cmd + K** on macOS. Choose Objects, Views, Labs or Tools to narrow the list. Search ignores case and accents. Use ↑ and ↓ to move, Enter to open, and Esc to dismiss. Close any other modal dialog first.

In the starter schematic select M. Search for `input to M` to find its direct inputs, or `uses M` to follow results that depend directly on it. Add `shear` to narrow the first search to S. Relations describe the current selection only. An object opens in the schematic at the current definition level. Search for `world` to return to Explorer World.

The palette remembers up to four recent views, labs or tools for this session. Object names stay out of the recent list because they can change between projects. Searching does not run a source draft. The Examples browser remains the place to load a new lesson.

## Persistent tensors

Select a top-level result and open the Workbench inspector. Hover over its short ID to see the full identifier. Use **F2** on the schematic or **Rename** in the object menu. The ID stays with the tensor across renamed references, Studio pins, saved layouts and live World placements. Duplicate creates a separate ID. Undo restores the original. Deleting and then recreating a name in separate commits creates a different tensor.

- **Save tensor** downloads a schematic containing the result and its upstream dependencies, including reusable definition blocks. Open it through **File → Open**. It replaces the current schematic and focuses the saved target. Use Undo to return.
- **File → Save schematic** keeps the entire graph, parameter, layout, timeline and IDs.
- **Project → Save project** also stores World placements, Studio layouts and the shared lab target. Use **Project → Open project** to restore that larger file. Save individual lab runs separately where the project dialog indicates.
- **Pin for labs** sets the target shared by **Discovery** and **Compare geometries**. Choose **Use Workbench** to capture the latest graph for a new calculation. The target label follows renames. Existing plots are snapshots. Release the target to follow the current selection again. Each lab still requires a supported graph.

IDs are local references, not mathematical equality or proof. Older files receive IDs on load. Save a migrated file to retain them. Inner nodes of compound definitions still use scoped names. Source edits that retain a name in a single run update that object. A raw name change creates a new reference, so use Rename when links should follow.

## Compatible operations

Open the [World example](https://nemonesciat.github.io/Tensor-Space/actions-100.html#liveWorld). Select M and expand **Compatible operations** in the inspector. Choose Subtract maps, set the other operand to S and compare the preview before and after **Swap order**. **Insert result** adds the displayed expression to the schematic. In World it also places the output. Use **Undo graph** to undo the computation.

The same tool is in the top-level Workbench inspector. Suggestions use the TensorScript wire catalog at revision 6f23d45. Available operations appear first. Missing operands come with an example. The six operations cover Cartesian 3D vectors, maps and bilinear maps. The readout is a numerical preview at the current parameter. Placement and display rotations do not enter it. Results with components above 10⁶ fall outside the World display limit.

## Shared experiments

[Explore a rank change](https://nemonesciat.github.io/Tensor-Space/phase-101.html#phaseDiscovery). The matrix has a top-left block with diagonal entries p and off-diagonal entries q. Its third direction stays fixed. The block has eigenvalues p + q and p − q, so the full matrix has rank three off the diagonals, two on either diagonal away from the origin and one at their intersection.

1. Choose **Numerical rank**. Click a cell or focus the map and use the arrow keys. The table and plot show the horizontal sweep for that row. Click a table entry to move the same crosshair. Transitions are measured along the row. Red means unavailable, including errors. The scale spans the whole grid.
2. Enter a name and choose **Keep sample** to record a checkpoint. **Branch from sample** automatically keeps its parent and starts a new sweep. Literal inputs stay at the chosen values while the clock varies. If the horizontal axis is already the clock, the new range is refined around the selection. Keep the child to record its parent number. **Apply sample** is the separate action that changes Workbench.
3. Open **Research notebook → Discovery experiments** or **Saved experiments** in Discovery. Replay recomputes the sweep from the recorded source, settings and sample indices. The match indicator compares the selected numerical reading or error. It does not certify the surrounding cells. Use **Project → Save project** for the experiment history, including sources. The metric notebook download is separate.
4. For your own schematic use **Discovery → Use Workbench**, then choose different literal ports or t as horizontal and vertical inputs. Use 3–101 samples on each axis, or up to 501 for a single sweep. Stop cancels a running scan. Export grid CSV writes every row. Save row scan writes a one-axis recipe with the vertical input fixed.

### Radius and chart separation

Open [Tensor Gluing](https://nemonesciat.github.io/Tensor-Space/phase-101.html#tensorGluing) and expand **Explore radius and chart separation**. The experiment keeps A and B fixed and places C eastward from A along a geodesic. Horizontal separation ranges from 0 to π. The vertical radius runs from π/80 to π/2. Both are in radians.

Each cell reports the largest signed margin 2r − distance over chart pairs with different reduced field coefficients. Teal indicates an overlap with a coefficient conflict. Amber indicates separation. Navy covers the 10⁻¹² numerical boundary and the special case of no differing pairs. Inspect the selected pair report to distinguish these cases. A sampled maximum of zero or a missing witness alone cannot establish compatibility. Blend builds a new field and keeps the input discrepancy visible.

**Keep preview** stores the source, cell and displayed evidence in the project. Replay under **Research notebook → Gluing experiments**. **Apply geometry** requires the current source to match the preview. It updates linked Atlas disks in the same undo step. Pinned geometry and unapplied drafts retain their existing protections. **Scan current disks** starts over from changed geometry. Projects hold up to 64 Discovery checkpoints and 32 Gluing previews.

## Diagrammatic proof laboratory

Open Build → Diagrammatic proof laboratory, or use Proof lab in the diagram translator. Choose a Bianchi identity. Drag one signed occurrence onto its partner or select them in succession. Hint highlights a valid pair. Step performs one cancellation. Rewind before making an alternate move. Save moves before changing identity or starting over.

With commuting directions disabled, finish the available pairs in Second Bianchi. Read the six remaining mixed terms, export the defect, then turn commutation back on. The .thm proof checks the expansions and cancellation equations. First Bianchi exports a .tsr goal. The .json trace and generated Lean preserve the chosen order. Run Lean separately to check the exported theorem. [Assumptions and replay](https://github.com/nemonesciat/TensorScript/wiki/Diagram-Proof).

## Diagram translator

Select a map, vector, covector, trace or pairing at Project level. Choose **Translate** above the schematic or **Build → Diagram translator**. The editor expands compose, apply, outer, pull, pair and trace into ordered ports. Everything else with a supported output stays a named input. The initial selection becomes the reference. Select another object in the same project and press **Compare selection** to keep the reference.

- Drag boxes. Teal upper and amber lower ports connect in the same space. A filled port cuts a wire. Click two hollow ports to join. The number on a free port fixes its output position. To change that order, edit the output list in TensorScript and apply.
- **AB vs BA** supplies an integer counterexample. **tr(AB) vs tr(BA)** closes the wires. Expand Evidence to see which occurrences correspond. The display counts from one, JSON counts from zero. A match preserves typed wiring. Undecided means the search has no certificate or counterexample.
- **Insert schematic** appends supported three-dimensional contractions using existing definitions. Use Workbench Undo to remove the insertion. Other shapes and output orders can be downloaded as TensorScript. Schematic values can be approximate or related by definitions. Counterexamples concern independent integer symbols.
- Open an exported SVG or evidence JSON to recover both diagrams and the candidate layout. Tensor Space reads the embedded data and recomputes the verdict. Export SVG, print to PDF or use the LaTeX snippet with TikZ. Save TensorScript to reload the math by pasting into the editor. **Export law** prepares an equivalent pair for [independent checking](https://github.com/nemonesciat/TensorScript/wiki/Diagram-Translator). Photo transcription is manual.

## Feynman diagrams

Open **Build → Feynman diagrams** or select the QED lab in Labs. Start with Vacuum polarization. The two solid arrows give a closed fermion chain. Click Momentum, select a line and compare its direction with its signed contribution. Topology highlights the chosen independent chord in violet. Turn on 3D geometry and drag the background. Changing the camera or moving an interaction preserves the port code.

1. Load **Nested loops** and compare **Overlapping loops**. They have equal orders and distinct connectivity. A visual crossing has no interaction.
2. Select a solid line and press **+ Radiative loop**. Two new vertices add a photon and one integration variable. Drag the new points, adjust bend or edit depth. Undo restores the earlier diagram.
3. Try **New drawing**. Add two interactions and two external legs. With Connect points, draw a fermion from the first leg through the two interactions to the last leg, one segment at a time. Add a photon between the interactions. Return to Select / move and bend the photon. The Algebra pane now gives the self-energy kernel.
4. Choose **Balance → schematic**. QEDPorts stores signed coefficients by interaction, momentum basis (independent external p then loop k) and two diagonal port slots (incoming fermion, outgoing fermion, photon). QEDBalance traces the slots. Edit a nonzero diagonal entry to see the affected coefficient stop cancelling. Schematics receive independent snapshots. More than 12 vertices or independent basis elements gives counts only.
5. Save the applied graph as .qed, reopen it in the lab or analyze it with TensorScript. SVG captures the current drawing and Report includes source, topology and routing. Keep the .qed separately from the Workbench project.

Only connected QED diagrams with labelled external legs receive physics rules. Scalar and gluon strokes support drawing. The formal kernel omits external states and renormalization. The numerical panel evaluates only an on-shell subtracted spacelike one-loop vacuum polarization correction. The Simpson difference is a convergence diagnostic. See the [TensorScript conventions and example](https://github.com/nemonesciat/TensorScript/wiki/Feynman).

## Cohomology Laboratory

Choose **Build → Cohomology**. The cards represent cochain degrees. Each colored strip shows the dimensions of three parts in an adapted basis. Amber gives boundaries, green gives independent classes and blue gives vectors mapped onto the next boundaries. Click any degree to see its matrix, representatives and dual witnesses.

1. On the triangle rim, test (2, 3, −4). Its sum is 1. Press **+ Boundary** to change the vector while keeping its class. **Fill triangle** adds a face equation, so the same sum now prevents closure. Enter 2,3,-5 to recover a primitive.
2. In **Diagonal**, restrict a polynomial to y = x. The kernel gives the surviving section y − x. In **Two evaluations**, change the bottom right 2 to 14 and apply the matrix. Over the rationals this removes the collision. Integral torsion is outside C1.
3. **Homotopy** compares the identity and a collapse of the interval. **Joint kernels** stacks two restrictions on four coordinates and forms a direct sum with an exact complex.
4. In Feynman diagrams choose **Loop cohomology**. Removing the external leaves preserves graph cycles. The first Betti number matches the independent loop count. This snapshot contains the internal incidence map, excluding propagators and amplitudes.

**Run** checks the source. Invalid drafts leave the prior report visible. Add a probe line to preserve a custom vector in the .complex source. Report and Lean export use committed source. Lean export provides concrete arithmetic obligations for frames and differentials. Run Lean separately. **Degree → schematic** copies the Betti number, frame and any outgoing matrix as numerical Workbench objects. Keep the .complex file for exact rational arithmetic.

The supplied complex defines the question being asked. Interpreting it as a geometric or arithmetic invariant needs a comparison argument. See the [C1–C7 plan](../ROADMAP.md) and [language reference](https://github.com/nemonesciat/TensorScript/wiki/Cohomology).

## Arithmetic modules and intersections

Choose **Build → Arithmetic modules**. Start with evaluations at 2 and 14. The two columns are the coefficients of the constant and linear terms. Each row evaluates a polynomial at one point.

1. Select 2 and move the power slider from 1 to 3. The two residues coincide through 4 and split at 8. The line separation records equality only. The kernel size remains four at 8. Compare 3 and 5, then enter a custom prime. The rank on a prime tile is always over the field.
2. Test the target 0,1. A failed test produces a row and divisor. At 5, one solution exists locally but the target is still impossible over the integers. Try 0,12 for a reachable pair. Apply the matrix and target to put both into the source snapshot.
3. Compare the examples with cokernels ℤ/4 and ℤ/2 ⊕ ℤ/2. Equal order allows different prime-power behavior. The depth chart shows each Smith slot up to the current precision. Loss counts only nonzero Smith factors. Inspect the Hermite columns for the image lattice.
4. Compare multiplication by 2 before and after reduction. To import adjacent integer differentials choose **Integral degree** in the Cohomology Laboratory. C2 treats these coordinates as a standard integral lattice. An edited matrix starts a separate two-term problem.

**Selected map** copies a 3×3 numerical Workbench map at its current parameter if all entries are safe integers. **Sheets → schematic** copies the applied matrix, Smith diagonal and residues as independent numerical snapshots. Export JSON for the full exact report and target. The .tsr file keeps the source, separate from prime settings and any imported cochain context. The bundled integer language expects a map A and optional target b. Use the TensorScript CLI for other names and the full current language.

The Lean export consists of concrete change-of-basis identities. See the [arithmetic reference](https://github.com/nemonesciat/TensorScript/wiki/Arithmetic-Modules) for definitions, limits and independent checks.

## C3 · Synthetic Geometry and Section Laboratory

Open **Labs → Synthetic sections**. Enable CA in the twisted triangle, then click a basis vector or probe the excluded direction. Amber seams mark failed active tests. The dimension trail counts independent conditions in declaration order. Dragging a node only changes its drawing. Click two nodes to connect them, then edit the two matrices. Adding or deleting a space clears the probe because its coordinates have changed.

Gluing compares restrictions of a direct sum. Tensor examples test simultaneous vanishing on a tensor product. Both compute exact kernels over ℚ with up to twelve ambient coordinates and twelve active rows. Send the current matrix to C1 in degree zero or an integral matrix to C2. Save and reopen the mathematical system as .sections. JSON includes witnesses. Lean checks the concrete C1 frame equations. The Workbench dimension is a snapshot.

## C3.2 · Cover refinement and higher gluing

Open Labs → Cover refinement. Compare the two nerves. The amber letters under fine patches identify their coarse parents. Fill ABC to turn a global obstruction into a failed triple check. Try exact data to obtain patch potentials. The tetrahedral shell repeats this experiment one degree higher. Edit the five TensorScript lines to change the nerves and parent map. Only the fine complex and current probe are sent to C1.

The model uses constant rational coefficients and at most twelve cells per degree, through quadruple intersections. Opening it from Synthetic sections starts a separate nerve experiment. General matrix restrictions need additional higher restriction data. Matching cohomology here cannot establish geometric equivalence of unknown spaces.

## C3.3 · Sheaves and descent

Open Labs → Sheaves and descent. Propagate the seed around the reflected loop. Probe a global basis vector to see the fixed direction. The timeline imposes seam equations in source order, with free coordinates displaying one possible solution. Full complex sends the entire diagram to C1. Extension test sends the current reduced equations, including the right side. See the TensorScript Descent wiki for the cellular sheaf convention and limits.

## Working across screens

Choose Pop out in a supported experiment, allow the site to open a window if prompted, then move it with the operating system. Keep the main project open. Use Return to studio or close the child window to return the live panel. Multiple lab windows use one running project. Independent tabs have separate state. Save work before closing or reloading the project.

## Multi-Display Studio

Choose **Workbench → Layout → Displays…** and then **Three screens**. The schematic stays in the project window. Move the 3D render to another monitor and the code window to a third. Press **Done** to resume editing the schematic. If a popup is blocked, click **Retry** on the affected row. You can also pop out individual panels and labs. Use **Return to studio** or close a companion window to dock it.

**Schematic source** edits the actual graph. Run or press Ctrl+Enter to update it. The live readout follows the selected object. **TensorScript** uses its own program. Use its insert or snapshot commands to send supported values to the schematic. The two editors preserve independent drafts. If the lab is already open, the tab focuses that instance. Close its separate panel to use it inside the code window.

### Save and restore

1. Move and resize the companion windows. Open Displays, enter a name and click **Save layout**. Saving under the same name updates the arrangement.
2. To reuse a layout in any project in this browser, choose its name and click **Restore**. Named layouts store the companion panel list, sizes and positions. They do not save mathematical work.
3. Use Project to save the work, including the current display plan. Opening the file stages the plan. Choose **Restore displays… → Restore** to request those windows. Older projects start without a plan.
4. Use **Bring all back** to work on one screen again.

The main browser window stays where you put it. Browsers can adjust positions, open a tab instead of a window, or require a click per window. Move windows manually if the suggested locations are unavailable. A project file with a display plan contains window coordinates and sizes. Bring all windows back before exporting if you want to omit those details.

## Linked objects

1. Select a top-level schematic node. Choose **Layout → Linked views** for two inspectors, or **Layout → Displays → Components + proof** to leave the Workbench geometry here and open two companions. Use Retry for any blocked window.
2. Expand **Linked** in a laboratory or choose a view in either inspector. Try Geometry, Components, Expression, Chart, Measures, Schematic or Proof. Choosing a different object here changes the Workbench selection and releases the shared pin.
3. **Pin here** keeps one panel on that identity while you select another object elsewhere. Edits to the pinned object still propagate. **Follow** returns to the shared target. A shared pin from the object list overrides ordinary selection until released. A deleted pin stays unavailable even if a new object takes its name. Return from a nested definition to Project to inspect top-level objects.
4. Save the project to retain pins, modes and proof row choices. Save a display layout separately to reuse window positions across projects.

Inspection follows evaluated values. Draft source must be run first. A laboratory keeps its own experiment until you explicitly use a compatible input. Discovery and Compare geometries can capture the target. Surface Sculptor and Arithmetic Modules can import an ordinary 3 × 3 Workbench map subject to their input checks.

### Replay a calculation

Run **B = stretch(2,3,4)** and select B. The first two rows have squared area 36. Change 3 to 4 and run again to get 64. Proof compares the Gram determinant with a sum of squared minors on the stored binary values. For higher ranks the last axis supplies columns and the preceding axes flatten into rows. The calculation uses the ordinary coordinate dot product, up to 32 columns. A single row gives its squared norm.

**Snapshot JSON** records the input for TensorScript. **Lean equations** exports scaled integer equalities for that sample. Run Lean separately for verification. The operation counts describe the two formulas and do not measure runtime or prove optimality. [TensorScript replay guide](https://github.com/nemonesciat/TensorScript/wiki/Linked-Objects)

## Observation Laboratory

Open **Build → Observation Laboratory**. The lab can pop out to another display. Project saves include the full sample, visible mask, quantity and prices.

* Start with Shear and Symmetry. Reveal (1,2) and (2,1). The disagreement settles the question even though 128 matrices remain. Hide either read to see two compatible matrices with opposite answers.
* Switch to Zero row, hide all entries and choose Determinant. Reveal the first row. Three zeroes force a zero determinant. A single fixed observer for the entire binary family needs all nine positions.
* Under Trace, increase the price of (1,1). Suggested read considers relevant entries and scores how many pairs with different answers a read separates per unit price. This heuristic uses only public data and revealed entries.
* Choose **Use linked 3 × 3** to take an independent snapshot. At each position the two possible values are zero and a known level. Imported nonzero values become public levels, and zero entries use level one. This is a finite promise about the input.

Visible cost prices the current mask. Hindsight uses the full sample to find a cheapest extra certificate. Fixed cost is the minimum price for one mask sufficient on all 512 inputs. These counts exclude the work of setting up and running the observer. Export includes hidden values. Use **TensorScript JSON** and run `tsr reconstruct experiment.observer.json` to replay the experiment.

## Adaptive instruments

Choose **Build → Adaptive instruments** or [open the demonstration](https://nemonesciat.github.io/Tensor-Space/instrument-113.html). The first gate reads A12. Its zero and nonzero branches each read A21, but they continue on opposite outcomes. The other two pairs work the same way. A single disagreement forces the answer false.

1. Click **Pin wiring**. The pinned row tracks the same sample, prices, levels and quantity as the active circuit. Use **Recall** to restore its gates.
2. Click the nonzero branch of gate 1, then **Stop**. The early stop leaves 256 inputs unresolved. Click either counterexample to replay its path. Click the same branch and then the title of gate 3 to repair it.
3. Choose **One gate** for a new circuit. Select its component. Choose a branch, then **＋ Gate** to connect a new test, a later gate title to share a suffix, or **Auto finish** to minimize conditional mean read cost. A gate added without selecting a branch starts unconnected. Removing a gate turns incoming wires into stops. **Undo edit** restores the previous design.
4. Change the sample or the prices. Step backwards and forwards through the read history. A gate can reuse a previously observed value at zero additional cost. Each run starts afresh.
5. **From Observation** copies that lab's input, quantity and prices without changing your gates. **Use linked 3 × 3** takes a snapshot with public nonzero levels or level one at zeros. Each entry independently takes zero or its level. Every policy starts with an empty cache.
6. Project saves retain the instrument and pinned comparison. **Export JSON** includes the active gates and full sample for **Import** or TensorScript. Run `tsr instrument observer.instrument.json` to reproduce the measurements. JSON gates and entries use offsets starting at zero.

The mean weights all 512 inputs equally. The worst price is the most spent on one input. Incomplete rows count price through the failed stops too. Compare solved counts first. Stop decodes from the full read history. Only fresh reads are priced. See [the TensorScript wiki](https://github.com/nemonesciat/TensorScript/wiki/Adaptive-Instruments) for the two optimization recurrences and their limits.

## Geometric Observer

Choose **Build → Geometric observer**. The diagram is a graph of patches and overlaps. Triangular loops have no filled face. Each seam transports a rational scalar unchanged or with its sign reversed. We require +1 on the first patch. Without that condition the zero section would always work.

### Detect a failure

1. Open **Two loops · obstruction**. There are 128 possible sign patterns. Initially 32 extend. Read AB and BC, then AC by clicking their labels. Each costs one.
2. The orange cycle returns −1 where +1 is required. Stop here. The total cost is 3, and the unread signs cannot undo this contradiction. Hide any of those three readings to see two possible completions with different outcomes.
3. Compare that sample with the best mean over independent fair signs. The left loop always costs 3 to inspect. Half the time it passes and the second loop costs 6 more. The mean is 6. Every fixed mask deciding existence must cover both loops and costs 9. Neither plan needs the bridge CD.
4. Try **Two loops · compatible** and **Finish · best mean**. After spending 9 you know the section exists. Switch to **Reconstruct section**. Only the bridge is missing. Reading it costs another 9 and determines the three signs on the right.

### Design another experiment

Edit the graph with one line per seam, for example **AB -1 3**. The fields are patch pair in alphabetical order, sign and price. Use one to nine distinct seams on a connected graph. Applying resets the reads. Hide and undo adjust the current mask, with no permanent charge for earlier experiments. The two recommendation buttons minimize conditional mean and worst remaining costs separately. The hindsight panel uses the actual hidden signs.

Save the project or export the full input and visible mask with **Export JSON**. Replay with `tsr geometric-observer seams.observer.json`. The verification panel reveals all seams. Open the full equations in Sheaves to inspect the final rational solution or detector. This replaces the current Sheaves example and protects unrun source edits. [TensorScript reference](https://github.com/nemonesciat/TensorScript/wiki/Geometric-Observer)
