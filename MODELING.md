# Model a tensor field

Open **Examples → Wave field**. The source is a flat sheet with y = 0. The second row of the matrix gives Y = y + t x sin(2z). Before moving the slider, predict which points will stay fixed for every t.

1. Enable **Input** and **Arrows**. Points with x = 0 or sin(2z) = 0 stay on the sheet.
2. Select **Pin comparison** and reverse the sign of t. The two sheets meet on the fixed lines. Try **Wireframe** to see through them.
3. Change the middle row's first entry to `t*sin(4*z)` and select **Apply equations**. How many fixed lines now cross the sheet?
4. Change the density from `Y^2` to `1`. The integral now measures the deformed area. Increase the resolution and check how much the estimate changes.

Drag to orbit, scroll to zoom and choose **Fit** after large edits. Move, Rotate and Scale change the display pose only. **Reset pose** restores the view. Keep up to six pinned snapshots for comparison. **Undo** recalls previous model definitions and data.

## Turn an experiment into a plugin

Choose **Load plugin** and open [fluted-torus.json](examples/fluted-torus.json). Edit a variable, apply the equations and choose **Export plugin**. The resulting JSON can be loaded in another copy of Tensor Space. Plugins use a restricted expression language and contain no executable scripts. The menu, pins, pose and loaded data last for the session. Keep the data file separately.

A `tensor-space.model/1` definition has a name, a parameter `t` between −2 and 2 and a grid resolution `res` from 8 to 100. The evaluator reads four stages in order.

| Field | Meaning |
| --- | --- |
| `vars` | Up to 16 assignments in dependency order, one per line. Start with u ∈ [0, 2π], v ∈ [−1, 1], t and pi. |
| `surface` | Three expressions giving x, y, z. Loaded records supply these values directly. |
| `tensor` | Nine expressions in row order. Each can use the input coordinates. Multiply this matrix by the input column to obtain X, Y, Z. **Use selected map** copies a real 3 × 3 map from the network. |
| `density` | A scalar expression that can also use X, Y, Z. Colour runs from violet to mint over the sampled range. |

Use explicit products (`2*x`), powers (`x^2`), parentheses and up to 256 characters per expression. Functions include sin, cos, tan, sinh, cosh, tanh, atan, atan2, min, max, sqrt, abs, exp and log. Input and output coordinates and density must be finite and at most 10⁹ in absolute value.

For surfaces the functional sums each output triangle's area times the average of its three vertex densities. It counts overlapping sheets with multiplicity. Parameter seams have separate vertices. The model applies an ambient matrix to position vectors. It does not implement intrinsic tangent transport or infer topology from a mesh.

## Apply a field to measurements

1. Choose **Wave field**, then **Load CSV** and open [measurements.csv](examples/measurements.csv).
2. Choose **Load plugin** and open [weighted.json](examples/weighted.json). The model sets T = gain × I for each record and computes weight × (X² + Y² + Z²).
3. Check the displayed sum against 4 + 9 + 16 + 1.5 = **30.5**. **Export result CSV** writes the input and output triples and each contribution in row order.
4. To return to a surface, select a built-in model. To try plain coordinates, load [helix.csv](examples/helix.csv) and choose **Twist**.

Use 1–25,000 numeric rows and at most 3 MB. A headerless file needs exactly three comma-separated numbers per row. With a header, use 3–24 distinct names beginning with a letter and containing letters, digits or underscores. The first three columns always become x, y, z. Additional columns are available as `col_gain`, `col_weight` and so on. For records u runs from 0 to 1 by row position and v is zero. Reordering records affects expressions that use u.

## Step inside an ambient field

Choose **Examples → Inside a tensor field** or open **Model → Ambient space → Try a twist**. The grid samples a cube from −3 to 3 along each axis. Gold rings and their short radial marks let you track depth and rotation.

1. Turn on **Original grid**. Move **Deformation** from 0% to 100%. At fraction s the position is (1−s)p + s T(p)p. Intermediate shapes follow linear interpolation. They need not preserve volume even if the final map does.
2. Drag to look. Click the scene and move with W A S D, Q down and E up, or use the on-screen buttons. Motion changes the reference point p inside the original cube.
3. Switch **Ride point** off. The camera stays at p while the lattice changes. Switch it on to carry the camera to the image of p. Only position follows the deformation. The camera keeps your chosen viewing directions.
4. Select **Outside** to orbit the volume. The coral marker shows the camera position. **Home** returns to the initial inside viewpoint.
5. In **Network**, connect real 3 × 3 maps and select a member of the chain. Return to **Model → Ambient space → Use network chain**. **Through map** lets you inspect the input and each cumulative product. A followed by B acts as BAp. The copy includes only the map stages. Reapply after editing the network. Loops and complex maps cannot supply this real spatial action.

The probe estimates the derivative J of the displayed point map using centered differences (step 0.0001). It reports the lengths of J applied to the three coordinate unit vectors and the signed volume factor det J. For a spatially varying field this derivative includes the change in T along each step. In the twist lesson compare the vertical stretch with the volume factor at 100%. A negative determinant reverses orientation. A collapse can leave an inside observer looking along an edge or at empty space. Inspect the result from outside.

This is a sampled Euclidean deformation. It does not simulate light propagation or an observer's intrinsic metric. The surface chart and density are separate from the volume. Fields that need u, v or CSV columns have no specified extension to the cube. Use x, y, z, t or constants for ambient fields. **Export plugin** preserves the current equations, including the selected product. Camera, deformation fraction and stage history are session controls.
