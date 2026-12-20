# Dissection history · 0.44

[Open Projection order](https://nemonesciat.github.io/Tensor-Space/#projectionOrder) or open the [saved project](examples/projection-order.json) in the Workbench.

## One slot or two?

Select M and choose **History…** in the Inspector. Start with **Different slots**. Press **Replay**. Each bar shows the Frobenius norm of the difference between that step and the reference branch's final output. Step 0 is the input. At the final step choose **Check exact**. Both orders give the same answer.

Now try **Same slot**. The first projection is onto the first coordinate axis and the second is onto the diagonal. The input is the identity sheet. With the first slot acting on rows, the two routes give

```
A then B        B then A        Difference
½  0            ½  ½            0  −½
½  0            0  0            ½   0
```

The final gap is √(1/2). Hover over row 1, column 2. Check exact reports −1/2. Each projection discards information the next one could have used. On distinct slots the two sums act on independent indices, so changing their order leaves the result unchanged. A check on one tensor alone establishes equality only on that input.

## Build a comparison

- Open History on any top-level sheet. **+ Projection** appends a named direction and the piece to keep. Choose Edit to replace one step. The picker computes principal directions on that step's input.
- Click a step or a bar, or scrub the slider. **Fork here** copies everything through that cursor into an independent branch and makes the previous branch the reference. Fork before appending if you want a different continuation.
- Use ↑ and ↓ to reorder the active route. Bypass keeps a step in the history and passes its input through unchanged. Select Enable to restore it. Up to eight branches with twelve steps each are available per sheet.
- The three heatmaps share a scale. The last index runs horizontally. Rows enumerate the other indices in row-major order. The initial page contains a largest discrepancy. Amber denotes negative entries and cyan positive ones.
- **Apply history** commits the comparison to the sheet. **Save project** writes all its branches, directions, bypass settings, reference and cursor to disk. Cancel discards panel edits. Workbench Undo restores the previous committed state. Changing a sheet's name or shape drops the incompatible history. Values are recomputed when the panel reopens.
- **Apply + insert current steps** also generates live Workbench nodes for the enabled prefix. These follow the original tensor as t varies. Later edits to the saved history do not rewrite previously inserted nodes.

## Evidence

**Save comparison .tsr** exports the active prefix against the entire reference branch. TensorScript compares the supplied safe integer components and directions by cross multiplication. At least one enabled projection is required, with at most sixteen across the two routes and dimensions up to eight, subject to compiler limits. No decimal directions are silently rounded. The [language notes](https://github.com/nemonesciat/TensorScript/blob/main/LANGUAGE.md#comparing-projection-routes) explain the denominators.

If equality fails, the exported assertion intentionally fails too. Inspect Gap and divide by dA times dB. The calculation checks a snapshot. It does not certify a general theorem, the original floating-point inputs or an entire parameter interval.
