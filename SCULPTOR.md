# Geometric surface sculptor

[Open the studio](https://nemonesciat.github.io/Tensor-Space/sculptor-065.html#sculptor) · [Mathematics and TensorScript](https://github.com/nemonesciat/TensorScript/wiki/Sculptor) · [Example](https://github.com/nemonesciat/TensorScript/blob/main/examples/sculpt.tsr)

## Turn a hill into a well

Choose Dome, then Invert. At the center, both principal curvatures reverse sign. Their product stays positive. Choose Saddle, change the brush radius, then drag the center upward. Move the white probe to compare Gaussian curvature from the intrinsic metric with the determinant of the shape operator. The two calculations use the same polynomial with different derivative formulas. Agreement is a numerical check.

- Pull vertically on the mesh to edit a neighborhood. The envelope holds the edges flat. Edit individual coefficients under **Control net**.
- Shift-drag or drag the background to orbit. Use the wheel to zoom and Reset view to recover the initial camera.
- Probe selects the visible surface under the pointer. The sliders also reach occluded coordinates. The white line is the upward normal. Gold and violet mark maximum and minimum principal directions, hidden where they coincide.
- Colors use a soft scale. Coral means negative, blue means zero and teal means positive. Area stretch starts at one. Use the probe for values.

## Send the surface to an atlas

Choose a tile and **Apply to atlas**. The atlas recomputes transport with the graph metric for each visit to that tile. Its previous paint is retained but inactive. The upper atlas chart colors sculpted patches by area stretch. Select **Restore paint on current tile** to revert. **Load shape** reads an existing sculpted net or a flat square for a painted patch. Undo also recovers the previous working net.

The studio displays a single square graph in 3D. The joins are intrinsic identifications. A globally consistent embedding of every atlas in three dimensions is not assumed.

## Place a 3×3 map

Select a map in the Workbench inspector and choose **Place on surfaces…**. This captures its current numerical value, including the output of a composed schematic. To resample after editing the diagram use **Use selected 3×3 map**. Open the comparison to see a gold input ring and cyan image overlaid in the tangent plane.

- At the probe, an orthonormal tangent frame E gives the compressed map EᵀAE. Its normal output is discarded. The input and output share a fitted display scale.
- On a unit sphere and the curvature −1 hyperbolic plane, the xy block acts on tangent vectors at the origin of each chart. The displays apply radial functions 2 tan(r/2) and 2 tanh(r/2) respectively to the tangent lengths. These are stereographic and scaled Poincaré disk views after the exponential map. The sphere omits radii at or beyond π.
- The map metric panel uses the xy restriction of I + AᵀA. Its unit circle uses all three output rows of A. This constant positive definite metric is flat. The displayed image uses the xy block.

Each panel fits independently. The fit and the chart both affect visible lengths. These are snapshots of linear maps. The tool does not transport a complete network or infer a preferred projection for arbitrary tensor slots.

## Save the experiment

Save the project for the working surface, view, sampled map and atlas. **Save .tsr** records the surface calculation at the probe. **Insert sheets** sends the metric, second fundamental form and shape operator to the schematic. **Mesh .obj** exports a triangular mesh. **Samples .csv** exports heights, curvature and area factors on a regular grid. These last four exports concern the surface alone.
