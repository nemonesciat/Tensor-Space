# Workbench, Explorer and Proofs

[Open the Geometry workshop](https://nemonesciat.github.io/Tensor-Space/workshop-095.html#geometryStudio) or choose **Workbench → Labs → Geometry studio**. All four panes also appear in the Studio editor selector.

## Find the right surface

**Workbench** is the project entrance. Workshop shows your working arrangement. Schematic, 3D view and Source focus one editor in the available workspace. Choose Workshop to return to your splits and floating windows. Use the up chevron to hide tools and the timeline temporarily. The Tools button restores them. File, Build, Labs and Layout each expand one row of commands. Layout contains the classic split, floating-window and dock controls.

**Studio** opens movable editors. Move tabs by dragging or with Arrange. The minus control on a single-tab pane tucks it into a neighboring docked group when one is available. Click its tab there, or choose Restore immediately to undo the layout change. Maximize a pane to examine a plot. Save the whole project to retain the arrangement.

**Explorer** contains the specialized workspaces. They share the project file, with their own inputs. Network wires contractions. Spaces compares the action of a network chain across domains. Model applies fields to parametric surfaces and imported XYZ points. Three legs examines exact 2 × 2 × 2 tensors and flattenings. Curvature decomposes four-dimensional algebraic curvature at a point. Proofs remains a direct destination.

With WebGL available, drag a map from Studio Objects onto Explorer or choose it from the Explorer list. **Place in Model** replaces the Model input with a numerical snapshot. Further source edits require a new snapshot. Keep the original project if you need the previous model.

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
- Search by name, operation or type. Use the selected object's arrows for a custom order. **Objects** hides the list. Each pane can follow selection or track a named object in its current scope. A missing name shows a warning. Reusing a name reconnects a pin.
- Choose Guided, Modeling, Analysis or Proof from **Layouts**. These are editor arrangements. Proof groups dependencies, expressions and measurements and confers no proof status. Name a layout and click **Save layout** to keep it in the current project. Saving with the same name replaces it. Use **Project → Save** to retain layouts when reopening. A standalone schematic stores the math separately.
- A desk supports eight panes, 24 tabs and twelve named arrangements. Atlas and Gluing use the same applied programs as their full windows. Other standalone laboratory windows and proof traces remain separate.
