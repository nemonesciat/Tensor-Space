# Metric sculptor

Choose **Workbench → Labs → Metric sculptor**, or open it from the Manifold Laboratory.

### Three experiments

1. [Focusing hill](https://nemonesciat.github.io/Tensor-Space/sculpt-052.html#sculptMetric). Press **First focus**. Scrub across the orange mark under the plot. Neighboring infinitesimal separations flatten and reverse. Orbit the cloud to see its thin edge. The displayed sample is the closest step to the interpolated zero.
2. [Spreading well](https://nemonesciat.github.io/Tensor-Space/sculpt-052.html#sculptWell). Press **End**. Drag the numbered pin upward through zero. At zero height, rays are straight and J is one. Keep raising it and watch the heading change sign.
3. [Two pins](https://nemonesciat.github.io/Tensor-Space/sculpt-052.html#sculptPair). Select **Overhead**, then Shift-drag the second pin. Try restoring the original exit heading. Does the cloud recover its original volume?

### Controls

Drag vertically to change height. Start on empty ground to create a pin. Use **Move pins** or Shift-drag to reposition it. In overhead view the drawing is a coordinate chart. Width, height and position are also editable by sliders. Up to three Gaussian pins fit the current TensorScript formula budget. **Undo** keeps up to 50 edits. **Flatten** removes the pins.

The relief plots log length scale φ. It is a graph, not an isometric embedding. Teal and orange show the sign of Gaussian curvature. For a single positive pin, the center is positive and the outer ring negative. The change of sign occurs at the pin's width. The dashed line shows the straight central path of the flat reference.

The gold ray starts at (−3.2, 0) with unit spatial speed. The graph below shows its signed transverse Jacobi factor J against proper time. The three-dimensional cloud represents an initially stationary infinitesimal neighborhood. Its volume ratio is |J|. The eleven separately launched rays illustrate finite paths. The cloud has a fixed display scale during playback, fitted again after metric edits.

### Take the metric with you

**Insert separation map** adds diag(1,J,1) at the active sample to the schematic. **Open in Manifold Laboratory** creates a separate draft and launches the full four-dimensional calculation with the same initial data. Compare at End or at equal times. **Save .tsr** exports the metric and curvature definitions. When reopening the file, choose Tidal cloud and enter the velocity and interval given in the comment. The file does not store the sculpting controls or undo history.

[Equations and numerical checks](https://github.com/nemonesciat/TensorScript/blob/main/RELIEF.md)
