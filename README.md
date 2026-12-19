# Tensor Space 0.1

Open **Tensor Space.html** in a desktop browser with WebGL 2 enabled. Everything needed to run the workbench is inside this file. No server or internet connection is needed.

## First experiments

1. **Stretch & shear** starts with A = (1,1,1), a stretch B doubling the first coordinate, and a shear C adding the second coordinate to the first. Read the network from left to right and its formula from right to left. The result is (3,1,1). Change the top left entry of B to 0 and press Enter. Its sphere becomes a disk. The output is now (1,1,1). Select Collapse to turn the network into its output vector, then Undo.
2. **Prime collapse** starts with the diagonal map (1,2,1) followed by an identity. In Real its rank is 3. In Modular at 2 it has rank 2. Choose 3 and rank returns to 3. The prime switch acts on stored integers. Editing a residue replaces the stored real part with the integer you type.
3. **Phase cancellation** pairs (1,1,0) with (i,−i,1). Change −i to i to see zero become 2i. Pairing is bilinear. Conjugation is never implicit.
4. **Trace loop** sums the diagonal to give 6. Click either socket to cut the trace and see the full matrix. Click filled then hollow on that same map to reconnect it.

Drag the background to orbit, right-drag to pan, scroll to zoom. Drag a body to reposition it. Fit recenters the camera. Select a body or name to inspect its connected component. To wire two objects, click the filled output then a free hollow input, or drag between them. Escape cancels. Disconnect cuts all incident wires. Save exports a JSON scene. Open restores the graph, positions and field. Undo retains up to 80 edits in memory. Save before closing.

## Conventions and limits

This prototype models chains and traces on one three-dimensional space. A map has one input and one output. Vectors supply outputs and covectors consume inputs. Scalars stand alone. The component editor uses columns for inputs and rows for outputs. The displayed matrix rank for vectors, covectors and scalars refers to their rectangular arrays. Tensor order counts free legs. Higher-order vertices, arbitrary dimensions, branching, p-adic precision and Smith form are outside 0.1.

Real maps use a sampled unit sphere with interior grid lines and marked basis images. Each body is independently scaled to fit. Arrows show direction and the inspector gives the magnitude. Covector arrows use Euclidean identification. Positional layout has no algebraic effect. Colored arrays show entries, with magnitude scaled per object and hue encoding phase or residue. Flow lights only show direction.

Real mode uses real parts, Complex uses full entries and Modular reduces integer real parts at primes 2, 3, 5, 7 or 11. Collapse stores only the active result. Identity replaces the full matrix. Real and complex calculations use JavaScript floating point. Rank uses a relative minor tolerance of 1e-10 and can be unreliable near degeneracies. Modular arithmetic is exact within the editor limits. Each real and imaginary part is bounded by one million in magnitude. A scene can contain up to 26 objects.

## Development

Use Node 24 and npm. Run npm ci, npm run check, npm run build and npm test from this directory. Edit index.html, main.ts and math.ts. The build script embeds Three.js, OrbitControls, KaTeX and local WOFF2 fonts. The tests cover algebra and static packaging. They do not launch a browser.
