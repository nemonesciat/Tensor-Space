# Publication Studio

Choose **Workbench → Figure** or **Workshops → Publish**. Select a node or load a saved schematic, proof, lemma notebook or figure JSON. Start with **Aligned vs crossed** for matched panels, or **Index notation** for free and contracted legs. The tree repeats shared inputs in argument order. Trees are limited to 56 occurrences and depth 10. Use a smaller intermediate result for large networks.

![Two pairings of four maps](figures/aligned.svg)

The pairing plate illustrates the ordered distributive identity. A completed proof route certifies the symbolic equality of the named expressions. It does not establish any bound on arithmetic memory. A schematic carries its parameter value. Notebook checks include assumptions and only an exact source and Lean export match earns the recorded Lean label. No new Lean run is implied.

## Agent workflow

Run from the repository root with Node 24. No browser, account or renderer required.

```sh
node tensor.mjs figure examples/aligned-crossed.proof.json --out my-pair
node tensor.mjs figure examples/indexed.schematic.json --node C --style mono --number 2 --out contraction
node tensor.mjs figure contraction.json --format svg
```

Use an existing output directory and a prefix without an extension. Existing files are protected unless you pass `--force`. Omit the prefix to stream one format to stdout. Choose `--format svg|pdf|tex|json`, `--view auto|tree|indices|pairing`, `--title`, `--caption`, or `--link` for optional HTTPS replay metadata in SVG and JSON. The pairing template matches the supplied example source. Use printable ASCII labels for portability. PDF uses standard fonts with approximate text centering. Include the TikZ fragment with the tikz package and scale to the column width with graphicx if needed.

Share the JSON deliberately. It embeds the complete input including source, settings and any link. Replaying it recomputes evidence. No file is uploaded. Tailor captions to the figure's actual claim.

## Geometric figures

Choose **Workbench → Figure** with a map selected. Geometry uses the current probe and camera angles, with fresh framing for print. Drag yaw and pitch or edit the probe coordinates and press Enter. To reproduce the book examples, choose **Jacobi in 3D** or **Memory price in 3D** in the figure source menu. The original pairing diagram remains available.

![Jacobi identity, signed maps and their head-to-tail sum](figures/jacobi.svg)

The signed matrices act on the same vector. The numbered arrows show those results translated head to tail. Each wireframe is the orthographic projection of a transformed unit sphere centered at the origin. A flat projection can hide a gap. The reported norm uses all three coordinates. The symbolic calculation expands the ordered products independently of the probe. For Jacobi it cancels twelve terms in six pairs. Floating-point evaluation is reported separately.

![The effect of exchanging partners](figures/memory.svg)

At p = (1.1, 0.8, 0.5) the four arrows give a nonzero resultant. The exact statement concerns the factorization of the difference. Its Euclidean length at this probe is illustrative and does not measure the minimum arithmetic memory of a tensor.

![Repeated linear action](figures/dynamics.svg)

**Dynamics** takes the selected matrix as one step and shows powers zero through three at one fixed scale. When you select an already iterated node the entire node is one step.

![Component contributions](figures/components.svg)

**Components** accepts compose, apply and contract nodes including the corresponding indexed operations. For matrix multiplication the three contributions are outer products. For the rank-three contraction each output receives a full sheet of weighted terms. Shading is normalized separately for inputs and contributions. Numbers are rounded for print. The JSON data includes the underlying values.

~~~sh
node tensor.mjs figure examples/jacobi.proof.json --view geometry --probe 1,0.8,0.5 --yaw 30 --pitch 22 --out triangle
node tensor.mjs figure examples/aligned-crossed.proof.json --view geometry --probe 1.1,0.8,0.5 --out price
node tensor.mjs figure examples/aligned-crossed.proof.json --node AC --view dynamics --out stages
node tensor.mjs figure examples/indexed.schematic.json --node C --view components --out product
~~~

Geometry supports up to four signed terms. Angles are in degrees. An edge-on view can collapse an arrow or superimpose labels. Adjust the angles before publication. All three modes support monochrome, SVG, PDF, TikZ and replay JSON.
