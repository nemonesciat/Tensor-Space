# Adaptive observation

Open Workbench → Observe. Each row and column represents a primitive direction modulo four. The question at a cell is the 2-adic valuation of F(x,y), capped at three. Thus 3 includes zero and every multiple of eight. In each slot the basis for the coefficient matrix is (u²,v²,uv), in that order. The nine coefficients are listed by row.

Choose **Initial samples**. On the hard path the first nine answers leave 256 possible valuation grids. Advance eight more times to see the count halve at every step. Drag back to step nine and choose **Find a separating question**. With **Reveal components** enabled you can compare two candidate coefficient arrays that agree on every paid answer and disagree at this cell. **Ask here** replaces the future with a branch. **Reset** restores the supplied replay.

Before the initial samples are complete the count is of possible nine-entry sample arrays modulo eight. Each cell's possibilities are computed by adding the contributions of the independent entries modulo eight. Once parity is determined, multiplying by the inverse of the odd pivot preserves valuations. Enumerating the 65,536 normalized arrays for the hard mask gives 16,384 distinct grids before imposing the remaining answers. The known-parity path skips three forced calls. The all-odd example ends immediately after nine measurements.

The learner transcript contains only paid observations. Revealing the fixed verifier form is optional. Its exact integer values depend on the chosen representative. No claim of a universal lower bound follows from this replay.

[ATG source fixture](https://github.com/nemonesciat/Arithmetic-Tensor-Geometry/blob/main/companions/visual-proofs/adaptive-17.json) · [Independent checker](https://github.com/nemonesciat/Arithmetic-Tensor-Geometry/blob/main/companions/visual-proofs/replay-adaptive.mjs)
