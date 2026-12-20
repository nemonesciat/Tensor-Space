# Manifold construction studio

[Open the workshop](https://nemonesciat.github.io/Tensor-Space/atlas-064.html#atlas) · [TensorScript mathematics](https://github.com/nemonesciat/TensorScript/wiki/Atlas) · [Executable example](https://github.com/nemonesciat/TensorScript/blob/main/examples/atlas.tsr)

## Which turns come from paint?

Press **Travel**. At the first seam, east on A becomes north on B. The upper view uses each patch's own coordinates. Below, the next tile is rotated or reflected to match the previous tile. The unfolding uses only seam identifications. It keeps the effect of the metric visible. Tiles may overlap in this display.

Choose **Clear paint** and replay. A transported vector now has a constant direction in the unfolded view. Choose **Undo** to restore the painted experiment. Watch the metric length, the pairing α(x) and the trace of T as the coordinate components change. Increase steps per segment to check numerical error.

## Build your own

1. Choose **New square**, then **+ Patch**. Click E on A and S on B to join them. The small dots mark corresponding ends. Check **Reverse next join** before the second click to reverse the free edge coordinate. A tile may connect to itself. Each edge can occur in one pair.
2. Choose **Paint**. Set the radius and strength and click near the intended route. Each stamp changes the local length scale. Negative strengths compress. **Erase** removes the nearest stamp in a tile. The brush fades at every edge so the metric and its first two derivatives match across rigid joins.
3. Choose **Route**. Click inside the starting tile, then click on a joined edge where you want to cross. Click inside the arrival tile to move its waypoint. Continue through more joins. **Reverse route** uses the current input components at the opposite end. **Restart route** unlocks previously traversed links for removal.
4. Try **Twisted band**. Compare the transverse vector before and after one lap. Click the east edge again at its midpoint in Route mode to extend the circuit. The second traversal reverses the transverse direction again.

## Reproduce the measurement

**Save project** retains the atlas, paint, current route, inputs and playback position. **Save .tsr** exports the numerical experiment on the traversed patches. **Edit here** can send literal component changes back to the studio. **Insert schematic** captures the combined endpoint map and mixed tensor as typed sheets with an executable reframe operation.

This version supports up to six square charts, five conformal stamps per chart and eight edge crossings. Each visit uses one interior waypoint. Travel advances by segment parameter. The unfolding is a coordinate diagram, not an isometric embedding. Corner singularities are possible and routes avoid vertices. The setup does not certify that every possible gluing forms a smooth closed surface.
