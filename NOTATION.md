# From a photograph to a diagram

Open Workbench → Workshops → Notation. Choose an optional reference image for side-by-side inspection. Images stay local and are omitted from saved projects. The app parses text. A person or a vision agent must read the image.

Give the agent this instruction with the photograph.

> Transcribe one equation per line. Follow each wire from slot to slot. Give each joined pair a fresh lowercase letter. Preserve the order of free legs and distinguish crossings from joins. Use the examples below. State uncertainties separately and stop if a metric, derivative, missing label or ambiguous junction changes the meaning. Never guess component values.

~~~text
C^i_k = A^i_j B^j_k
w^i = C^i_j v^j
~~~

The component equivalents are C[i,k] = A[i,j] B[j,k] and w[i] = C[i,j] v[j]. Other examples include s = A_jj and u_i = T_{ijk} x_j y_k. Supported patterns are the workbench's matrix product, action, trace, transpose, outer product, pairing, pullback and rank-three binding or contraction. Use braces for grouped Latin indices. Explicit mixed notation checks variance within a line before converting to fixed Euclidean components. All-lower indices follow the Euclidean convention. There is no metric insertion or general abstract-index type inference.

~~~sh
node tensor.mjs transcribe equations.txt > project.json
node tensor.mjs run project.json
node tensor.mjs figure project.json --out plate
~~~

Use Node 24 and a UTF-8 shell. The first command reports sample input names on stderr. Replace their definitions with known values in Source before interpreting numbers. Check the normalized source, output order and repeated letters against the photo. The preview shows the last result. Open the project and select intermediate results to inspect individual contractions.
