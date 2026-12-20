# Workbench · Tensor Space 0.8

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
