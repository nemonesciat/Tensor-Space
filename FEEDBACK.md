# Memory and angle

Open **Workbench → Workshops → Feedback** or follow a lesson below. The floating lab is also available under Labs. Drag the ring to orbit, choose A or B, and click a memory dot in the middle. Save an SVG plate or export the samples, selected tangent and settings as JSON.

1. [Two histories, one angle](https://nemonesciat.github.io/Tensor-Space/#feedback). At 20° compare 00000 with 11111. Advance Future by one. The two hands move to about 69.054° and 56.404°. Switch to XIII and both reach 60°. The histories are reconstructed under each model.
2. [Inside a memory fiber](https://nemonesciat.github.io/Tensor-Space/#memoryFiber). Zoom to prefix 0000. Each dot represents one continuation. Color distinguishes the next digit. The labeling bound counts worst-case bits for all prefixes. The sufficient diameter at b = 16 refers to uncertainty on the invariant set.
3. [The tangent map](https://nemonesciat.github.io/Tensor-Space/#feedbackGain). Choose a history and advance to a tick. Insert Jacobian sends a rounded numerical 3×3 derivative at that tick to the schematic. The columns use radians, real memory and imaginary memory. Inspect rounded ray takes the same state to TensorScript at integer scale one million. The norm check is exact for that rounded input. The separate fixed example uses z = y = 1 and b = 16.
4. [Coupled tensor updates](https://nemonesciat.github.io/Tensor-Space/#recurrent). Use Next twice under Recurrent system. Inspect this tick to run that source in the Definition explorer. Restore source returns to the draft saved by the experiment selector. For your own typed literals enter comma-separated pairs such as X=nextX, Y=nextY. Every output reads the preceding state. Failed assertions stop an update. There are up to 32 ticks subject to integer and source limits. Save individual ticks as .tsr files. Custom pairings last until the next run.

## What the image encodes

For u = exp(iθ), memory w and p = Re(w conjugate(u)), Paper XIV gives

    θ′ = 3θ + 2 atan(p/b) mod 2π
    w′ = u + w/4

The Paper XIII control on its attracting radius omits the arctangent term. The selector uses zero internally as a switch for that model. For XIV the angular sensitivity to p is 2b/(b²+p²). This is why a perpendicular displacement has no immediate angular effect. The Jacobian is local in an angular chart.

The ring depicts a solid torus with 27 sampled strands. Each slice holds the physical angle fixed and samples up to 729 pasts. Digits run newest first with a zero tail, 22 past steps and 21 correction sweeps. The residual reports finite iteration convergence. These samples illustrate the construction and cannot certify the topology or the infinite history.

[TensorScript examples and replay API](https://github.com/nemonesciat/TensorScript/blob/main/RECURRENCE.md)
