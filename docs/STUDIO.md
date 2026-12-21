# One map in three views

[Open the guided studio](https://nemonesciat.github.io/Tensor-Space/studio-094.html#studio) or choose **Workbench → Studio** in an existing schematic. The current selection opens in all following editors.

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
- A desk supports eight panes, 24 tabs and twelve named arrangements. This first version works with Workbench results. Atlas and Gluing still use their own shared disk controls. Arbitrary laboratory windows and proof traces are separate.
