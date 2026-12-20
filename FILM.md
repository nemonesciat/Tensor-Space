# Geometric integration studio

Open **Workbench → Labs → Geometry & fields → Geometric integration · Soap film** or [start the workshop](https://nemonesciat.github.io/Tensor-Space/film-060.html#film). The surface follows prescribed formulas. It does not solve a minimal-surface problem.

1. Choose **Round wire**, **Flatten bulge** and **Pin values**. The flat unit disk has area π. For the default one-form, both oriented integrals are 2π in the continuum.
2. Drag the gold center up and down. The rise term vanishes at the rim for all four shapes. Orbit by dragging elsewhere, zoom with the wheel and use **Fit view** to return. The gold arrows follow the boundary. The rim and probe remain visible through the film.
3. Choose **Signed flux per du dv**. Compare the parameter inset with the surface. Move the violet probe in the inset to inspect the induced metric, area density and components of the pulled one-form and its Hodge dual in the du,dv basis.
4. Pin the dome. Use **Lens at probe** to replace the log scale with a Gaussian centered at the current ambient position. Change the color to **Flux per metric area**. The area changes while the two integrals stay fixed. Each color scale is relative to its displayed peak. Compare numerical values across views.
5. Reverse orientation. Change n from 4 to 8 to 16 to 32. The gap is signed and measures disagreement between independent midpoint rules. The display mesh resolution is separate from the quadrature. Sampling cannot certify smoothness, injectivity or convergence.
6. Use **Save .tsr** to replay the last applied calculation in TensorScript 0.19. Project files also keep the studio settings, probe and camera. Pins and display colors are temporary. The [wiki derivation](https://github.com/nemonesciat/TensorScript/wiki/Film) gives the analytic answer and explains custom parametrizations.

The one-form editor accepts three comma-separated integer polynomials in x,y,z. The metric editor accepts a scalar log scale σ for exp(2σ) I. Formula presets apply immediately. Press **Apply formulas** for typed changes. The original [Stokes laboratory](STOKES.md) supports drawing polygonal loops.
