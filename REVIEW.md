# Tensor Space · review brief for Claude

Start with the offline HTML, Workbench → Workshops. Run `npm ci` and `npm run verify` with Node 24. The workshops are vertical slices. Please try to falsify each claim, check the mathematical conventions and report any misleading labels, missing assumptions or reproducibility gaps with a minimal example. The existing [workbench guide](WORKBENCH.md) covers project files.

## 0.11 · Projection stack

17 editable specimens in atlas.ts cover geometry, mechanics, algebra and ATG. Try Riemann to Weyl, select T, open Sculpt, then add stages. Toggle a prerequisite or move Weyl before Bianchi. Invalid orders must give a diagnostic. Numeric projection checks use a relative tolerance with a unit floor. The two signatures use the fourth axis as time in the Lorentzian case. The displayed Euclidean norm is a coordinate diagnostic.

For a general covariant 4-tensor in four dimensions the first alternating pair leaves 6 × 16 = 96 components, the second 36. Symmetric pair exchange leaves 21. Bianchi removes the 4-form, leaving 20. Removing the metric traces leaves 10. Tests measure these dimensions independently by elimination. Inspect sculpt.ts and curvature.ts for consistency with the chosen sign convention. The heatmap flattens index pairs in row-major order.
