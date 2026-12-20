# Seeing repeated scaling

Choose **Workbench → Schematic → Repeated scaling**. The selected map is P = (S A)³ where A rotates by 0.35 radians and S = 1 + t/2. With the scale locked, the dashed circle is a unit reference. At t = 0 the ellipsoid coincides with the unit sphere. At t = 0.5 the radius is 1.953125. The ratio readout uses full 3D lengths so a projected arrow may appear shorter. Zoom out if needed. Reset view restores auto-fit.

Select any map and choose **Add repeated map**. Edit the new node's scalar factor and whole step count (0 through 12). The source operation `iterate(A,s,n)` returns the matrix (sA)ⁿ. Zero steps gives the identity. This result is saved in a project and can feed other nodes.

**Explore in ambient space** copies the computed map. Choose **Outside** and **Original grid**. Vary **Per step** and **Steps** while keeping the camera still. Each additional step acts on the previous output, so a field F gives q₀ = p and qₖ₊₁ = s F(qₖ). Deformation blends between the input and the final point. Fit outside reframes the volume. Inside, turn off Ride point for a stationary observer. A moving observer can make uniform dilation hard to recognize.

The ambient controls are temporary and start at one step with multiplier one when arriving from a map. They leave the surface, source and exported data unchanged. Use the workbench operation to save a repeated linear transformation. Large powers can exceed the domain of a field or the display range.
