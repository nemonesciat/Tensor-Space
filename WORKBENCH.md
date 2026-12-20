# Workbench · Tensor Space 0.7

A schematic is a small executable program. Every named definition produces one node. A reference to a name creates a dependency. The editor evaluates the graph in dependency order, so forward references work. Cycles, missing objects and incompatible types stop the edit and leave the previous graph available.

## First experiment

Open **Examples → Shear and rotate**. At t = 0.5 the source reads

```
S = shear(t)
R = rotate(pi/2)
M = compose(R, S)
v = vector(0, 1, 0)
out = apply(M, v)
volume = det(M)
```

Select **M** and choose **Swap order**. The output changes from approximately (−1, 0.5, 0) to (−1, 0, 0). The determinant remains 1. Now move t to zero. Why do the two maps agree?

- **Connect** by clicking the output dot on R, then input 1 on out. This bypasses M. Check the changed source line and choose Undo. Clicking the armed output again cancels a connection.
- **Edit** by selecting a node title and choosing **Edit definition**. Run the draft with Ctrl+Enter or **Run**. Revert draft restores the last valid source.
- **Add** opens the operation library. Shift+A opens it outside text controls. Entries use compatible nodes or scalar defaults. Replace the inputs using the inspector or the source.
- **Arrange** restores automatic placement. Drag titles to position nodes. **Dock** switches the side of the inspector on wide screens.
- **Explore in ambient space** copies the selected map at the current t into Model. This replaces the active model with a snapshot and a Möbius strip as the surface example. Save any model edits first. Return to Workbench and send again to update the snapshot. The ambient view uses WebGL 2.

## Make the function itself an input

```
wave(u) = 1 + 0.6*sin(pi*u)
drift(u) = 1 + u^2
gain = wave(t)
M = stretch(gain, 1/gain, 1)
volume = det(M)
```

Connect drift to the first input on gain. This changes the call to drift(t). The second port supplies the argument. Both functions keep the volume factor at 1 in exact arithmetic. Try defining a function that vanishes at t = 0 to see why the reciprocal needs a domain restriction.

## Build a tensor from slices

Open **Contract a cross product**. Each of X, Y and Z stores one output slice of the alternating tensor in the standard oriented Euclidean basis. The last lines are

```
T = slices(X,Y,Z)
a = vector(t,0,1)
b = vector(0,1,0)
M = bind(T,a)
out = contract(T,a,b)
check = apply(M,b)
```

For each output i, the contraction is aᵀ Tᵢ b. Binding just a produces a map whose row i is aᵀ Tᵢ. The two paths give (−1, 0, t). Send M into Ambient Space and select Outside. The image is a plane perpendicular to a. Turn on Original grid for comparison.

## Language reference

Write one definition per line. A # begins a comment. Use short case-sensitive names starting with a letter. The parameter t ranges from −2 to 2. Scalar expressions accept pi, explicit multiplication, +, − (typed as -), /, ^ and parentheses. Scalar functions include sin, cos, tan, sinh, cosh, tanh, sqrt, abs, exp, log, atan, atan2, min and max.

User-defined functions take one scalar parameter. Their bodies can use that parameter, t, pi and built-in scalar functions. Give calls their own name before using the result inside another expression. Use named inputs for tensor operations. The source limits are 48 definitions, 512 characters per definition, 256 per scalar expression and 16,000 overall.

| Operations | Result |
| --- | --- |
| scalar(s), vector(x,y,z), covector(x,y,z) | A real number, column or linear functional |
| matrix(a,b,c,d,e,f,g,h,i) | A 3 × 3 map in row order |
| stretch(x,y,z), shear(s), rotate(r) | Diagonal scaling, x ← x + sy, or rotation about z in radians |
| compose(A,B), inverse(A), transpose(A) | AB, the inverse when well-conditioned, or the Euclidean transpose |
| det(A), trace(A) | Signed volume factor or index contraction |
| apply(A,v), add(v,w), scale(s,v), norm(v) | Map action, vector sum, scalar multiplication or Euclidean length |
| pair(alpha,v), pull(A,alpha), outer(v,alpha) | Evaluation, pullback or the map w ↦ v alpha(w) |
| slices(X,Y,Z), bind(T,a), contract(T,a,b) | Bilinear tensor, partially applied map or output vector |

**Save project** writes a tensor-space.schematic/1 JSON record with source, t and manual node positions. Opening a project recomputes results. The file carries no executable JavaScript. The editor uses floating-point components in a fixed real three-dimensional basis. Numerical agreement is evidence for an experiment. Use the separate exact and proof tools for claims in their supported domains.
