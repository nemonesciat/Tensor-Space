# Workbench · Tensor Space 0.17

A schematic is a small executable program. Every named definition produces one node. A reference to a name creates a dependency. The editor evaluates the graph in dependency order, so forward references work. Cycles, missing objects and incompatible types stop the edit and leave the previous graph available.

## Workshops

Open Workshops from a top-level schematic and switch tabs freely. Edits stay in the dialog while switching views. Save work before closing or opening another record. Library follows dependencies and loads built-in projects. Sculpt creates a sequence of linked tensor operations. Debug follows evaluated steps and measures how results change with t. Arithmetic compares finite observations. Fields edits surface charts and supports saving and reopening them. Lemmas checks symbolic identities, and Lean compares the notebook to recorded checks. See [review exercises](REVIEW.md) for a worked path through each tab.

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
| plus(A,B), minus(A,B) | Sum and difference of two maps |
| compose(A,B), inverse(A), transpose(A) | AB, the inverse when well-conditioned, or the Euclidean transpose |
| det(A), trace(A) | Signed volume factor or index contraction |
| apply(A,v), add(v,w), scale(s,v), norm(v) | Map action, vector sum, scalar multiplication or Euclidean length |
| pair(alpha,v), pull(A,alpha), outer(v,alpha) | Evaluation, pullback or the map w ↦ v alpha(w) |
| slices(X,Y,Z), bind(T,a), contract(T,a,b) | Bilinear tensor, partially applied map or output vector |

**Save project** writes a tensor-space.schematic/1 JSON record with source, t and manual node positions. Opening a project recomputes results. The file carries no executable JavaScript. The editor uses floating-point components in a fixed real three-dimensional basis. Numerical agreement is evidence for an experiment. Use the separate exact and proof tools for claims in their supported domains.

## Compound nodes

Open **Build a commutator**. Shift-click the titles of ab, ba and difference, then press Ctrl+G. Alternatively press **Group** and choose them in the dialog. Name the group Commutator. The incoming map wires become parameters. The outgoing result is still an input to trace.

Double-click the new title or choose **Enter Commutator**. Select an internal operation and use **Edit definition** to find it in the shared source. Run an edit to update all calls. **Parent** returns one level. Dragging, grouping and adding cards operate on the project level. Inside a compound you can rewire ports or edit the full source. Nested calls are allowed, recursive calls are refused.

Here is a complete program with a compound that uses another compound.

```
def Commutator(x:map, y:map) -> result
  xy = compose(x,y)
  yx = compose(y,x)
  result = minus(xy,yx)
end

def Twice(a:map, b:map) -> out
  first = Commutator(a,b)
  out = Commutator(a,first)
end

A = shear(t)
B = rotate(1)
M = Twice(A,B)
```

Use scalar, vector, covector, map or bilinear as parameter types. Pass external objects explicitly. The slider t is shared. For multiple results write a comma-separated list after the arrow, for example `-> xy, yx`, then call each by name as in `Products.xy(A,B)`. A call without a suffix takes the first result. Keep scalar functions and their uses together when grouping. If grouping would create a cycle, include the intervening nodes.

**My functions** lists the project's definitions. Keep a named collection locally, or export a library JSON file for another computer. Insert or import it into a different project and open **Add**. Definitions are copied into the project. Editing them updates that project's instances only. Name conflicts are rejected. Definition bodies are evaluated when called. Each scope accepts up to 48 definitions, with ten levels of calls and a total budget of 1,024 evaluated nodes.

## A visual proof of Jacobi

Open the [single-node project](examples/jacobi.schematic.json) with **Workbench → Open**. Double-click J to see the cyclic sum and enter any bracket to examine its products. To use Commutator, Twice and Jacobi in another project, import the [bracket library](examples/brackets.library.json) through **My functions**.

Choose **The Jacobi identity**. The selected map J is the sum of three cyclic double commutators. Use **Expand J** to unfold the calls, then **Distribute products**. The highlighted products agree letter for letter and have opposite signs. Advance through six pairs or choose **Cancel all**. The order of factors is never sorted.

Try replacing minus with plus in the shared definition. Run the project and expand J again. The same twelve ordered terms now have positive signs. For another control, use **Build a commutator** at t = 0. The shear becomes the identity, so the numerical difference vanishes. The two words AB and BA still do not cancel as a general statement.

Expansion works on maps through compose, plus, minus and compound definitions. Other maps are treated as opaque symbols. It checks a formal associative-algebra calculation with signs, independent of floating-point components. A complete cancellation establishes a zero expression under those algebraic rules. Unmatched terms are inconclusive. This checker does not invoke Lean. Expansion stops at 256 terms or 1,500 visits.

## Proof studio and timeline

Select a linear map and choose **Expand**. The claim starts with zero on the right. Choose a different map in the same scope to compare expressions. For instance, open **The commutator product rule**, expand **lhs** and choose **rhs**. The question is whether [A,BC] = [A,B]C + B[A,C].

1. **Distribute products** expands the difference into ordered words. Read the positive column on the left and the negative column on the right.
2. Pick +BAC, then −BAC. A line records the cancellation. Reversing B and A would change the product, so the editor rejects that match.
3. Use **Play** to continue, pause to inspect a step, or drag the slider. Moving ahead fills any new steps with valid pairs. Click a recorded product to return to its cancellation.
4. Rewind to **Distribute**. Choose **Branch here** and type a name, or choose a different valid pair to branch automatically. The branch menu retains up to 16 paths. Each path can use a different cancellation order.
5. **Save proof** downloads the schematic, comparison, branch histories and current step. Use **Workbench → Open** to replay a proof. The ordinary **Save project** button saves the schematic alone. Try [the two-branch Jacobi proof](examples/jacobi.proof.json).

The checker unfolds compound definitions and uses associative composition, distributivity, addition and subtraction. Other maps remain opaque symbols. Every imported branch is checked against the included source, including steps after the playhead. Reaching zero establishes the identity in this algebra. A leftover term means these rules were insufficient. Numerical probe readings and Lean certification are separate from this symbolic check.

## Live probe

Use **Split** to see the diagram and geometry together. Drag the dividers or focus one and press an arrow key. **Diagram**, **3D view** and **Inspector** let you make room. Project files save the source, node positions and t. Pane sizes, camera and probe are local viewing choices.

Choose **The Jacobi identity**. Keep J selected. The white point p is the input to all three maps. Each colored arrow is one output. **Common origin** compares their directions. **Head to tail** adds them. Drag p, adjust x, y and z, or vary t. Drag the background to orbit and use the wheel to zoom. Switch to **Arrows** to isolate the triangle. **Ellipsoids** and **Lattices** show the images of a unit sphere and a grid centered at the origin.

Try replacing minus(xy,yx) with plus(xy,yx) in the shared definition and press **Run**. Look for a pink arrow from the origin to the sum. The gap is the length of the sum in three dimensions. A gap below 10⁻¹⁰ counts as closed at this probe. In particular, p = 0 always closes for linear maps. Restore subtraction and use **Expand J** to see why every input works.

A map sum can display up to twelve signed terms. Select a bilinear node to see T(p,p) and the geometry of T(p,·). A covector displays its Euclidean dual and its pairing with p. A vector displays its own coordinates. A scalar scales p.

## Einstein index notation

Open [the indexed project](examples/indexed.schematic.json) or choose **Einstein index notation**. Select C and hover over or focus **Σ j** to trace the contributing wires. Select w to see C act on the fixed vector v. Changing p samples C when C itself is selected.

The following ordered patterns use three-dimensional Euclidean coordinates. Each free letter occurs once on each side. Each summed letter occurs twice on the right. Use lowercase letters, spaces or * between factors, and [] for a scalar output. Input types distinguish vectors and covectors. This first version does not infer metric signatures or handle arbitrary index permutations.

| Indexed expression | Operation |
| --- | --- |
| C[i,k] = A[i,j] B[j,k] | compose(A,B) |
| w[i] = C[i,j] v[j] | apply(C,v) |
| s[] = C[j,j] | trace(C) |
| D[i,j] = C[j,i] | transpose(C) |
| P[i,j] = v[i] alpha[j] | outer(v,alpha) |
| g[] = alpha[j] v[j] | pair(alpha,v) |
| h[i] = A[j,i] alpha[j] | pull(A,alpha) |
| M[i,k] = T[i,j,k] v[j] | bind(T,v) |
| z[i] = T[i,j,k] v[j] w[k] | contract(T,v,w) |

## Tensor sheets

Choose **Workbench → ＋ Tensor sheet**. Enter axes such as `i:3,j:4,k:2,l:3` and press **Set axes**. Each letter is a local, one-based index. Choose any two axes for rows and columns. The other selectors move through slices. Swapping the view keeps every override at its original coordinates.

Try `a=2; b=sin(t)` under **New scalar nodes** and `a*i + b*j + k*l` as the default formula. Each cell displays the evaluated number beneath its formula. Type a number or expression to override a cell. Clear it to restore the default. You can paste a tab-separated rectangle starting at a focused cell. **Reset slice** clears overrides only on that slice. **Apply tensor** commits the changes as one workbench edit. The new parameters become scalar nodes and can be reused. Axis letters take precedence over scalar names within the sheet. The parameter t remains available throughout.

Double-click a sheet node to reopen it. The workbench heatmap shows the first two axes with the remaining indices fixed at 1. Cyan means positive and amber means negative. **Apply + create 3D map** turns the displayed 3×3 slice into a linked linear map in the chosen row and column order. **Apply + trace axes** sums across equal values of the two displayed indices for every combination of the remaining indices. It requires two equal sizes and at least four indices. The resulting sheet can be inspected and traced again.

Try [Curvature sheets](examples/curvature.schematic.json). The Euclidean example uses Rᵢⱼₖₗ = K(δᵢₖδⱼₗ − δᵢₗδⱼₖ). At K = 0.5 the contraction over i and k gives the identity and S = 3. Set k = 1 and l = 2. Enter `3*K` in row 1, column 2. After applying, Ric has diagonal (1, 2, 1) and S = 4. Independent edits can break the curvature symmetries.

The same operations work in source.

```
T = sheet(i:3,j:3,k:3,l:3; t*(i-j); 1,2,1,2=7)
v = entry(T,1,2,1,2)
M = plane(T,1,2,1,2)
D = traceAxes(T,1,3)
```

The two axis numbers in plane are followed by the fixed coordinates in original axis order. The trace uses Euclidean coordinates. Upper and lower index variance and general metric contractions are outside this editor. Tensor order means number of indices. Sheets allow 2–8 indices, sizes 1–12 and up to 16,384 components per sheet. Formula-based sheets use compact source. Explicit overrides count toward the existing 16,000-character program limit.
