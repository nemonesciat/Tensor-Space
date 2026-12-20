# Dynamic geometry · Can a tensor change its next journey?

[Launch the workshop](https://nemonesciat.github.io/Tensor-Space/dynamic-070.html#dynamicGeometry) · [TensorScript reference](https://github.com/nemonesciat/TensorScript/wiki/Atlas#dynamic-geometry)

1. Choose **Paper XIV · loop**. Pause and click the first bar on the timeline. Step to arrival 1 with the arrow buttons. Both vectors have crossed the same flat patch. The arrival now changes the metric near point 2.
2. Step to arrival 2. The mint vector travels in the modified metric. The dashed vector travels in the frozen metric. Both use the same display axes. Drag to orbit and scroll to zoom.
3. At arrival 12, compare the first two components. The default vector ends near (−0.237, −0.972). The frozen vector remains (1, 0). Set **Gain** to zero and the gap disappears.
4. Restore **Paper XIV · loop** and choose **No memory turn** as the comparison. This keeps metric feedback and removes the memory correction to phase tripling. That control ends near (0.931, −0.364).
5. Try **Mixed tensor**, switch the final-slot row and choose **Recompute**. In the Living Atlas, **Drive metric** transfers the sampled tensor's components, slot dimensions, variance and unit into a fresh flat chart. Edit **Route** to change the itinerary. The original atlas and its seams stay in their own lab.

## Reading the experiment

Paper XIV supplies the autonomous driver. With $u=e^{i\\theta}$ and complex memory $w$, the default step uses

$$\\theta'=3\\theta+2\\arctan(\\operatorname{Re}(w\\bar u)/16)\\pmod{2\\pi},\\qquad w'=u+w/4.$$

The following coupling is an experimental numerical model. Transport the tensor along a prescribed straight chart segment. At arrival take the first two entries of a selected final-slot row, dot them with the current phase direction and divide by the full component norm (zero signal for a zero tensor). Multiply by gain to set a signed local change in log length scale. Existing stamps fade by retention and the newest five nonzero stamps survive. Resume with the same orthonormal components at that point. Later transport therefore depends on earlier arrivals. The driver evolves independently of these stamps.

Height represents log length scale. K reports intrinsic Gaussian curvature of the chart metric. The bars show signed stamp strengths and the violet curve shows relative component difference. This frame-dependent rule runs on one square with equal playback time per leg. Paper XIV's results do not establish properties of the coupled metric.

## Replay

**Save .tsr** exports all legs using `vertex3`, `metricStep` and `resumeAt`. Use **Open TensorScript** to inspect the program or run `node --experimental-strip-types src/cli.mjs geometry dynamic.tsr` in TensorScript 0.29. **CSV** records the incoming driver state, arrival components and post-update scale and curvature for each leg. Compare 24 and 96 steps to check numerical sensitivity.

## Shared geometry

[Open Encounter](https://nemonesciat.github.io/Tensor-Space/shared-071.html#sharedGeometry). Follow A in mint. The dashed paths replay the experiment with B travelling but unable to write. By round 2 the headings differ. At round 3 the positions diverge. At round 12 A ends near v = −0.597 while its control ends near v = +0.616. The gap is Euclidean distance in chart coordinates. Both sets of paths are drawn on the live relief.

- Set B's influence to 0 and choose **Recompute**. With **Mute B**, both runs now agree. Try −1 to reverse the sign of B's contribution.
- Select **Three travellers** for eight rounds with a third input. Compare **Frozen metric** and **No memory turn**. The latter keeps phase tripling.
- **Save .tsr** and **Control .tsr** reproduce the two runs in TensorScript 0.30. **CSV** records round endpoints, strengths, driver state and coordinate gaps.

Each initial heading defines a unit vector, a rank-one tensor. Each round uses advanceAt to choose a straight segment from the current components with boundary taper. Transport uses the previous field throughout the round. sharedStep then sums the arrivals' signed contributions in log length and advances one common Paper XIV driver. Current stamps take priority, with the strongest faded older stamps filling the remaining slots up to five. resumeAt starts the next round in the new orthonormal frame. These are interacting chart trajectories. Neither self-organization in the limit nor convergence to an attractor is assumed.
