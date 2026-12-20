# Path Laboratory

[Draw a path](https://nemonesciat.github.io/Tensor-Space/paths-063.html#paths) · [Measure curvature](https://nemonesciat.github.io/Tensor-Space/paths-063.html#curvatureProbe) · [TensorScript mathematics](https://github.com/nemonesciat/TensorScript/wiki/Paths)

## One destination, two routes

Choose **Arch → Pin route → Mirror v → Travel** on the sphere. The purple arrow marks the pinned arrival. Cyan carries the same initial vector over the reflected arch. Switch to Plane. The two arrivals now agree. The pin stores a route and recomputes its transport with the current metric and inputs. Comparison requires identical endpoints.

Drag gold anchors and blue Bézier handles. **Draw freehand** replaces the route with up to fifteen straight cubic segments. **Extend** adds straight segments up to sixteen total. **Close loop** joins the endpoints. **Reverse** starts at the former destination with the current input components. Flatten switches the display to chart coordinates while preserving the metric. Each surface uses a single chart with coordinates in [−1,1]². The sphere uses longitude and latitude in radians. The saddle has height uv.

Scrub the parameter to inspect the transported basis (white), vector (cyan), covector levels (violet) and image under the transported mixed tensor (coral). Level spacing is illustrative. Arrow lengths are capped. For the numerical values follow α(x) and tr T, which should remain constant within integration error. Time advances uniformly by segment parameter.

## Estimate Gaussian curvature

On **Square loop**, each green copy halves displacements from the starting point. The measured value divides the principal signed return angle by signed area with the metric frozen at the start. Reverse changes both signs. On the unit sphere the square of side h starting at (0,0) gives sin(h)/h. Try the saddle at the origin for a negative limit and the plane for zero.

Use simple loops away from chart boundaries. Angle wrapping, nearly cancelling signed areas, tiny loops and integration errors can spoil the estimate. Increase steps per segment, compare the five rows with the metric-derived K and export the measurements to CSV. These are numerical experiments.

## Keep the experiment

Save the project for the editable scene. **Edit here** runs an independent TensorScript draft and can apply literal x, a and T components back to the lab. **Save .tsr** exports the current route, compatible pin and tensor transformations. For a valid loop it includes that scale's angle, area, estimate and metric comparison. Select a smaller scale to export it separately. **Insert schematic** captures the endpoint transport matrices and applies them to T. It does not reconstruct the curve from the matrices.
