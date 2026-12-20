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
