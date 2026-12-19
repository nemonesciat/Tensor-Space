# Price geometry in Tensor Space

Design notes for the proof viewer. The [ATG replay bundle](https://github.com/nemonesciat/Arithmetic-Tensor-Geometry/tree/main/companions/price-geometry) accompanies [Paper IV](https://github.com/nemonesciat/Arithmetic-Tensor-Geometry/blob/main/notes/ternary-growth/paper-iv-spin.pdf), Sections 19–20. No changes to the scene schema or running application are required. Treat this as a separate exact arithmetic lesson.

## The experiment to build first

1. Load cuts.json as a local fixture. Display the lower envelope of lines (M[n]+r)/8^n. Each line represents a uniform cut at binary height 3n. Its slope is the number of blocks per leaf. The price r is charged per block.
2. Select the switch from 8 to 39. Ask the learner to predict which block size wins on either side. Show both active lines and a third line of their choice. At equality, show the zero cross product and allow the user to inspect every competing line.
3. Put the slope index n on a separate step plot. A global linear scale hides the jump. Zoom the vertical axis by subtracting the selected line in exact arithmetic before converting to display coordinates. Never take the difference of two rounded heights.
4. Reveal the nearest multiple of 1/392 to the switch price. The integer grid index is 38880. Combine it with M[8] to recover 13308395237/205520896. Repeat at 43 to 376. Show both the unrounded and rounded values as rationals. Give the learner control of the rounding denominator and let them see the effect of changing it.
5. Mark the last visible line as truncated. The finite data alone cannot certify the next switch or prove transcendence. Link the missing step to the phase argument in Section 20.

## Validation and proof status

The atg-cut-1 fixture has indices 0 through 480. Read the costs and fractions as decimal strings with BigInt numerators and positive denominators. The bundled Node checker reconstructs all costs using the original three valuations, independently of the Python phase calculation. Run node check.mjs in the bundle. It verifies every corner against every candidate and rejects four mutations. No build-time dependency on the book is needed.

Show separate indicators for exact arithmetic replay, a written theorem, and Lean coverage. In PriceGeometry.lean, rational_limit assumes a finite normalized dynamical system and convergence. phase_error propagates a known defect, and rounded_error transfers a known estimate. The fixture does not verify the infinite hypotheses.

## A second view for evolving regions

Keep the individual-read price F separate from the block price C. At a fixed rational read price show the current normalized lattice, the common exponent removed at each step and its accumulated value. Pair generators through W, add priced coordinate projections, then normalize. A point in the span is not necessarily one physical answer. Show the three-price equalities in price.py by comparing the two determinant valuations and that of the combined normalized generators. Equal determinants alone cannot establish equality of lattices.

Highlight where the unit hypothesis enters. Pairing one available coordinate axis with itself reaches every output coordinate at a known valuation. Changing one entry to a nonunit invalidates that argument. Label this as a lost proof step, not a demonstrated failure of periodicity. Avoid drawing a smooth curvature flow through discrete states.
