# Tensor spectroscopy

[Open the experiment](https://nemonesciat.github.io/Tensor-Space/#spectrum) and select **M → Spectrum…** in the inspector. You can also start from any top-level real sheet. Each card unfolds one slot into rows. The bars show its singular values relative to the largest in that slot. Hover or focus a bar to read the associated left singular vector. Select a bar to retain that many directions, or slide down to zero to remove the whole signal.

## A loss you can count twice

At the starting value $t=1/2$, the only nonzero entries of $M$ are $M_{111}=6$, $M_{222}=3$, $M_{333}=1$ and $M_{123}=2$. The squared Frobenius norm is 50.

1. Choose **First slot only**. Dropping the third direction removes just $M_{333}$. Both predicted and measured errors are 1.
2. Choose **Two per slot**. The first two cuts each discard the same unit entry. The third discards that entry and $M_{123}$. The separate squared losses are 1, 1 and 5. Their sum gives an upper bound of 7 on the squared error. The measured squared error is 5, leaving 90% of the energy.
3. Inspect a residual cell. All three grids highlight its address and share a color scale. The last index runs horizontally.
4. Choose **Insert reconstruction + residual**. Vary $t$ and inspect the new sheets. At $t=0$ the multilinear rank becomes $(2,2,3)$. Use Undo to remove the insertion.

The generated Workbench source uses fresh names as needed.

```text
Reduced = compress(M,2,2,2)
Residual = subtractSheets(M,Reduced)
```

The dimensions stay fixed while the directions are recomputed from the input on each evaluation. Save the project to preserve this calculation. These are numerical Workbench operations. They carry no Lean certificate.

## What the bounds mean

Assume Euclidean inner products in the displayed coordinates. For each slot $i$, take the leading $k_i$ left singular vectors of the original unfolding and form the orthogonal projector $P_i$ onto their span. Apply these projectors in their respective slots to obtain the truncated higher-order SVD reconstruction $\widehat T$. Write $e_i^2=\sum_{j>k_i}\sigma_{ij}^2$. Then

$$
\max_i e_i^2 \leq \lVert T-\widehat T\rVert_F^2 \leq \sum_i e_i^2.
$$

The slot projectors commute. In their joint orthonormal product basis each discarded coefficient contributes once to the measured squared loss and once per rejecting slot to the sum. A single cut therefore gives equality. Joint truncation need not minimize error over all tensors with the specified multilinear rank bounds.

The reported rank counts singular values above $10^{-10}\sigma_{i1}$ per slot. Rank here means the tuple of unfolding ranks. Signs of singular vectors are arbitrary and near ties can make individual directions unstable. Cutting inside a repeated block can change the reconstruction with the chosen basis. For a zero sheet the energy fraction is undefined.
