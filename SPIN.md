# Spin lab

In Workbench, open **Spin lab**. Choose **The 720° turn** and click pulse 1 to jump to 2π. The arrow points north and the state is −|0⟩. Click pulse 2 for 4π. The arrow points north again and the state is |0⟩. The amber probability is zero at both stops. The violet reference signal goes from zero to one.

## Where the sign shows up

The qubit starts in |0⟩. Each constant pulse of duration τ implements

    H = (X σₓ + Y σᵧ + Z σ_z) / 2        ℏ = 1
    U = cos(r τ/2) I − i sin(r τ/2) (X σₓ + Y σᵧ + Z σ_z)/r
    r = √(X² + Y² + Z²)

With zero field, U is the identity. Durations on the controls are multiples of π. Pulses multiply on the left in time order. The scene evaluates the analytic propagator at each time in floating point.

For ψ = α|0⟩ + β|1⟩, the arrow is (2 Re(α*β), 2 Im(α*β), |α|² − |β|²). A global sign disappears from that arrow. To make the sign relative, imagine a second path carrying an untouched |0⟩. An ideal balanced recombiner gives the plus port amplitude (|0⟩ + ψ)/2, so its probability is (1 + Re α)/2. This is a second experiment with a coherent reference. An isolated qubit cannot reveal its global phase.

## Try a sequence

- **Time reversal** returns to the initial spinor. Alter the last pulse to see a residual.
- **Ramsey fringes** converts phase accumulated during the middle pulse into a population difference.
- **Off-resonant Rabi oscillations** shows how detuning limits the transfer probability.
- **Order matters** swaps X and Y quarter turns. Compare the final X and Y components even when the Z reading agrees.

Drag the sphere to orbit. Scrub the two plots or the time slider. Select a numbered pulse to edit it. Editing a field shows the sequence endpoint. **Append inverse** adds the negated fields in reverse order and pauses at the join. A sequence can have up to twelve pulses.

**Insert current rotation and spinor operator** takes a numerical snapshot rounded to twelve decimal places. SpinU is the 4×4 real representation of U in (Re₀, Re₁, Im₀, Im₁) order. SpinR acts on the north vector in the Workbench. Save the project to keep the snapshot. The live pulse sequence is local to this session. The simulation assumes a closed two-level system and ideal reference optics.
