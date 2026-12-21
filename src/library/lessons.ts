import { journeys } from './journeys.ts'
import { experiments } from '../motion/experiments.ts'
import { atlas } from './atlas.ts'
export type Lesson = {
  id: string
  name: string
  group: string
  question: string
  tryIt: string
  why: string
  t?: number[]
  map?: number[][]
  preset?: number
  kind?: string
}
export const lessons: Lesson[] = []
function add(
  group: string,
  id: string,
  name: string,
  question: string,
  tryIt: string,
  why: string,
  extra: Partial<Lesson>,
) {
  lessons.push({ group, id, name, question, tryIt, why, ...extra })
}
const three = 'Three legs',
  geo = 'Geometry',
  ar = 'Arithmetic',
  net = 'Networks',
  cur = 'Curvature',
  pr = 'Proofs'
function tensor(
  id: string,
  name: string,
  values: number[],
  q: string,
  action: string,
  why: string,
) {
  add(three, id, name, q, action, why, { t: values })
}
tensor(
  'w',
  'W tensor',
  [0, 1, 1, 0, 1, 0, 0, 0],
  'Can three full flattenings hide degeneracy?',
  'Change the bottom right entry of T₁ from 0 to 1. Watch Δ.',
  'W has three nonzero entries with one index equal to 1. Its flattenings all have rank 2 but Δ is zero. With the new corner t, Δ = 4t.',
)
tensor(
  'ghz',
  'GHZ · copy',
  [1, 0, 0, 0, 0, 0, 0, 1],
  'How does a vertex copy a basis label?',
  'Set the two inputs to different basis vectors, then match them.',
  'Only 000 and 111 survive. The output is coordinatewise multiplication. Matching basis labels survive and different ones give zero.',
)
tensor(
  'product',
  'Simple tensor',
  [1, 2, 2, 4, 3, 6, 6, 12],
  'What does one outer product look like?',
  'Compare the three pairs of rows below the vertex.',
  'The entries factor as (1,3) ⊗ (1,2) ⊗ (1,2). Each flattening has rank one.',
)
tensor(
  'bell',
  'Entangled pair',
  [1, 0, 0, 1, 0, 0, 0, 0],
  'Which leg separates from the other two?',
  'Find the flattening with a zero second row.',
  'The output leg is fixed. The two input legs form the identity pairing.',
)
tensor(
  'alternating',
  'Alternating area',
  [0, 1, -1, 0, 0, 0, 0, 0],
  'What disappears when x and y coincide?',
  'Swap the inputs, then choose Equal inputs. Inspect the proof below.',
  'The first coordinate is x₀y₁ − x₁y₀. It vanishes for equal inputs over every commutative ring, including characteristic two.',
)
tensor(
  'complex',
  'Complex multiplication',
  [1, 0, 0, -1, 0, 1, 1, 0],
  'Where is i² = −1 stored?',
  'Choose Two e₁ inputs, then compare primes 2 and 3.',
  'The first slice subtracts the imaginary product and the second adds cross terms. The determinant discriminant is −4.',
)
tensor(
  'dual',
  'Dual numbers',
  [1, 0, 0, 0, 0, 1, 1, 0],
  'Can a nonzero input square to zero?',
  'Choose Two e₁ inputs and look at the output.',
  'The second basis element ε satisfies ε² = 0. These are the product rules for first-order infinitesimals.',
)
tensor(
  'xor',
  'Parity gate',
  [1, 0, 0, 1, 0, 1, 1, 0],
  'Which basis label records parity?',
  'Compare different basis inputs with two e₁ inputs.',
  'The output label is the sum of the two input labels modulo 2. The coefficients themselves are ordinary integers.',
)
tensor(
  'weighted',
  'Weighted copy',
  [2, 0, 0, 0, 0, 0, 0, 4],
  'Does rank zero mean both channels are alike?',
  'At p = 2 raise precision from 1 to 3.',
  'The two Smith factors are 2 and 4. They vanish together modulo 2, but the first reappears modulo 4.',
)
tensor(
  'ordered',
  'Ordered product',
  [1, 0, 0, 0, 0, 1, 0, 0],
  'Does swapping inputs change the output?',
  'Swap e₀ and e₁. Compare T with its input transpose.',
  'This vertex multiplies y by the first coordinate of x. Diagonal inputs hide the order.',
)
tensor(
  'spin',
  'Two-state branching',
  [3, 1, 1, 2, 1, 2, 2, 3],
  'How do two child states contribute to a parent?',
  'Choose Equal inputs and inspect each slice sum.',
  'With (1,1) at both leaves the two parent weights are 7 and 8. Compare their divisibility at 2.',
)
tensor(
  'zero',
  'Zero tensor',
  [0, 0, 0, 0, 0, 0, 0, 0],
  'Can you build a rank-one example?',
  'Change one entry to 1.',
  'A single basis product has matrix rank one in every flattening. All other entries stay zero.',
)
function map(
  group: string,
  id: string,
  name: string,
  m: number[][],
  q: string,
  action: string,
  why: string,
) {
  add(group, id, name, q, action, why, { map: m })
}
add(
  ar,
  'five',
  'One map, five spaces',
  'Which prime loses which direction?',
  'Change the top left 2 to 1 and press Enter.',
  'The lattice index drops from 30 to 15. Only the panel at 2 gains a dimension.',
  { preset: 1 },
)
map(
  ar,
  'powers',
  'Powers of two',
  [
    [1, 0, 0],
    [0, 2, 0],
    [0, 0, 4],
  ],
  'Can two invisible directions return at different depths?',
  'Open the prime profile in the inspector and raise depth to 3.',
  'The exponents at 2 are 0, 1 and 2. A factor 2ᵉ becomes visible at depth e + 1.',
)
map(
  ar,
  'smith',
  'Hidden factors',
  [
    [2, 2, 0],
    [2, 6, 0],
    [0, 0, 8],
  ],
  'Can a shear conceal the divisors?',
  'Subtract the first row from the second by editing it to 0, 4, 0.',
  'The determinant and Smith factors 2, 4, 8 stay fixed under an integral row addition.',
)
map(
  ar,
  'unimodular',
  'Integer shear',
  [
    [1, 3, 0],
    [0, 1, 2],
    [0, 0, 1],
  ],
  'Does a large distortion lose lattice points?',
  'Increase the 3 to 8.',
  'Determinant one gives an integer inverse. All three Smith factors are units.',
)
map(
  ar,
  'singular',
  'A missing direction',
  [
    [1, 2, 3],
    [2, 4, 6],
    [0, 0, 1],
  ],
  'Which channel never returns?',
  'Compare the prime profile at 2 and 5.',
  'The second row doubles the first. A zero Smith factor stays invisible at every depth.',
)
map(
  geo,
  'rotation',
  'Quarter turn',
  [
    [0, -1, 0],
    [1, 0, 0],
    [0, 0, 1],
  ],
  'Can a moving frame leave a sphere unchanged?',
  'Compare the coloured axes and the reference cube.',
  'An orthogonal map preserves lengths and this one preserves orientation.',
)
map(
  geo,
  'reflection',
  'Mirror plane',
  [
    [-1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  'How can a sphere turn inside out?',
  'Change −1 to 1 and compare determinant signs.',
  'Reflection preserves lengths while reversing orientation.',
)
map(
  geo,
  'projection',
  'Orthogonal projection',
  [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
  ],
  'Where did the third dimension go?',
  'Orbit the flat image. Restore the bottom right entry to 1.',
  'Projection kills the z axis and fixes the xy plane.',
)
map(
  geo,
  'nilpotent',
  'Nilpotent shift',
  [
    [0, 1, 0],
    [0, 0, 1],
    [0, 0, 0],
  ],
  'What happens after three applications?',
  'Follow the coordinate axes from e₃ to e₂ to e₁.',
  'The map has rank two, its square has rank one, and its cube vanishes.',
)
map(
  geo,
  'cross',
  'Cross product with e₃',
  [
    [0, -1, 0],
    [1, 0, 0],
    [0, 0, 0],
  ],
  'Which vectors have zero cross product with e₃?',
  'Compare with Quarter turn.',
  'This skew map rotates the xy plane and kills the direction parallel to e₃.',
)
map(
  geo,
  'stress',
  'Principal stresses',
  [
    [3, 1, 0],
    [1, 3, 0],
    [0, 0, 1],
  ],
  'Can principal directions differ from coordinate axes?',
  'Compare the directions (1,1,0) and (1,−1,0).',
  'Their stretch factors are 4 and 2. The third principal value is 1.',
)
for (const [id, name, q, action, why, n] of [
  [
    'stretch',
    'Stretch and shear',
    'How does the order of maps matter?',
    'Move the bottom slider one stage at a time.',
    'First stretch x, then add y to x. Reversing the order doubles the shear contribution.',
    '2',
  ],
  [
    'torus',
    'Torus automorphism',
    'What happens at the edge of the square?',
    'Compare both coloured loops on the square and the torus.',
    'Opposite sides are identified. The two winding columns have determinant one.',
    '3',
  ],
  [
    'boost',
    'Lorentz boost',
    'Can a distorted lattice keep its light cone?',
    'Compare Metric with Grid. Change 1.25 to 1.',
    'The initial map preserves the mixed metric. Changing one entry breaks that identity.',
    '4',
  ],
])
  add(geo, id, name, q, action, why, { preset: Number(n) })
for (const [i, [id, name, q, action, why]] of [
  [
    'chain',
    'Follow a vector',
    'Where does the vector end up?',
    'Select B and change the first 2 to 0.',
    'The output changes from (3,1,1) to (1,1,1). The shear restores an x component.',
  ],
  [
    'phase',
    'Phase cancellation',
    'Can two nonzero contributions disappear?',
    'Change −i to i in the covector.',
    'The bilinear pairing changes from zero to 2i. There is no implicit conjugation.',
  ],
  [
    'prime',
    'Prime collapse',
    'How does rank depend on the prime?',
    'Switch between 2 and 3.',
    'The middle direction disappears only at 2.',
  ],
  [
    'trace',
    'Close a trace',
    'Why does a loop give a scalar?',
    'Detach one socket to reveal the matrix.',
    'Closing the two legs sums the diagonal entries 2, 1 and 3.',
  ],
].entries())
  add(net, id, name, q, action, why, { kind: 'network', preset: i + 1 })
for (const [i, [id, name, q, why]] of [
  [
    'mixed',
    'Mixed curvature · tidal spheres',
    'How does Ricci contract four slots?',
    'Hover a Ricci entry to see the terms contributing to its sum.',
  ],
  [
    'constant',
    'Constant curvature',
    'What stays fixed as a plane rotates?',
    'All sectional curvatures are one and the scalar is twelve.',
  ],
  [
    'weyl',
    'Weyl · sphere and light beam',
    'Can a beam change shape with zero Ricci?',
    'Weyl gives trace-free tidal distortion even though the Ricci contribution vanishes.',
  ],
  [
    'ricci',
    'Trace-free Ricci',
    'Can the scalar vanish while Ricci survives?',
    'The Ricci diagonal sums to zero. Its entries need not vanish individually.',
  ],
  [
    'flat',
    'Flat spacetime',
    'What happens without tidal forces?',
    'Initially parallel infinitesimal separations stay constant.',
  ],
].entries())
  add(
    cur,
    id,
    name,
    q,
    [2, 4].includes(i)
      ? 'Choose Start sphere, then Play. Drag to orbit. Below, compare the light beam.'
      : 'Compare Weyl and Ricci on the spheres, then select a plane pair below.',
    why,
    { kind: 'curvature', preset: i + 1 },
  )
add(
  pr,
  'pair',
  'What the diagonal hides',
  'Which terms cancel in pairs?',
  'Check the amber group, then separate the slots.',
  'Independent inputs distinguish the two off-diagonal entries.',
  { kind: 'pair' },
)
add(
  pr,
  'memory',
  'How many states does a tensor need?',
  'Can the square conceal a difference between bilinear forms?',
  'Choose test 3. Raise the cap from 2 to 3, then inspect the Lean statements.',
  'At 2 the value 2 has valuation one. Its square costs two levels, so the first separating cap is three.',
  { kind: 'memory', preset: 0 },
)
add(
  pr,
  'lean',
  'Tensor products in Lean',
  'Why do generating functions multiply?',
  'Select a cell in the exponent table.',
  'Repeated exponents contribute separate terms to the same coefficient.',
  { kind: 'lean' },
)
add(
  pr,
  'forms',
  'Exterior derivative',
  'Why does d² vanish?',
  'Hover over a signed term of the second derivative.',
  'Interchanging the two inserted differentials reverses the sign.',
  { kind: 'exterior' },
)
add(
  pr,
  'cartan',
  'Lie derivative',
  'Where does the lost alternating term go?',
  'Vary a and compare the slot readings with dα.',
  'The exterior derivative detects 2a. Reduction modulo two loses that coefficient.',
  { kind: 'proof' },
)
import { models } from '../algebra/model.ts'
for (const [id, q, tryIt, why] of [
  [
    'mobius',
    'What happens after a half twist?',
    'Switch to Wireframe and follow one edge around the strip.',
    'The two ends meet with opposite parameter directions. The mesh displays the embedding with a duplicated seam.',
  ],
  [
    'torusknot',
    'How can one tube wind around itself?',
    'Drag t to twist the trefoil and turn on Input.',
    'The local rotation depends on height. The original shape stays visible as an amber mesh.',
  ],
  [
    'catenoid',
    'How does a neck change the area?',
    'Adjust t and compare the area estimates.',
    'Changing the neck radius changes both the radius and the slope of the surface.',
  ],
  [
    'helicoid',
    'How can a plane wind around an axis?',
    'Use the slider to apply a height-dependent rotation.',
    'Each horizontal ruling is a straight line. The twist changes its angle.',
  ],
  [
    'saddle',
    'Which way does a saddle curve?',
    'Orbit to view the two axes. Move t to shear the surface.',
    'The input is quadratic with opposite signs in the two directions.',
  ],
  [
    'ripple',
    'Can a tensor turn a plane into a wave?',
    'Show Input and Arrows. Move t through zero.',
    'A matrix entry depends on z. It adds t sin(2z) times x to the height.',
  ],
  [
    'shell',
    'Can you see a harmonic on a sphere?',
    'Move t through zero, then edit the frequency 4 and apply.',
    'The radius uses the angular dependence of a degree-four spherical harmonic.',
  ],
  [
    'sphere',
    'How does a sphere become an ellipsoid?',
    'Change t or use the selected map from Spaces.',
    'The default principal stretches are 1+t/2, 1 and 1−t/2.',
  ],
  [
    'enneper',
    'Where does the surface fold?',
    'Turn on Wireframe and orbit around the self-intersection.',
    'A polynomial parametrization lets distinct parameter points meet in space.',
  ],
  [
    'toroidal',
    'How accurate is a mesh integral?',
    'Raise resolution from 24 to 96 and apply. Compare the area with 4π² × 1.5 × 0.55.',
    'The triangles approximate a torus of major radius 1.5 and tube radius 0.55.',
  ],
])
  add('Model', id, models[id].name, q, tryIt, why, { kind: 'model' })
tensor(
  'squares',
  'Squares and products',
  [1, 0, 0, 0, 0, 0, 0, 1],
  'Which products disappear when the inputs must agree?',
  'In the output grid compare mod 2, 4 and 8. Select (2, 0) mod 8 and try its witness.',
  'Independent inputs reach all 64 pairs modulo 8. Equal inputs give squares in each coordinate. Only 0, 1 and 4 are squares, so just 9 pairs remain.',
)
tensor(
  'delayed',
  'A hidden alternating form',
  [0, 2, -2, 0, 0, 0, 0, 0],
  'Can a zero map wake up at the next precision?',
  'Compare the output grid mod 2 and mod 4. Select the new output, then set equal inputs.',
  'The first output is twice the signed area. It vanishes mod 2 and on every diagonal. Independent basis vectors give 2 mod 4.',
)
tensor(
  'mixedcopy',
  'Sheared copy',
  [2, 0, 0, 4, 0, 0, 0, 4],
  'Does an output shear change how many values survive?',
  'Compare the grid with Weighted copy at depth 3. Look for the shift in the equal-input cells.',
  'Adding the second output to the first is reversible. It moves (0,4) to (4,4) modulo 8 and preserves both image sizes.',
)
add(
  'Model',
  'inside',
  'Inside a tensor field',
  'What does a twist look like from within?',
  'Drag to look. Turn on Original grid and sweep Deformation. Try Outside, then switch Ride point off.',
  'The rotation angle depends on height. A vertical segment bends even though each horizontal layer rotates rigidly. At full strength the local volume factor is one.',
  { kind: 'model' },
)
add(
  'Geometry',
  'walk',
  'Walk a geodesic triangle',
  'Will the arrow return pointing the same way?',
  'Press Play. At the finish switch to Plane or reverse the route. Try the traveler’s map.',
  'The three right angles on the sphere give an excess of 90°. Parallel transport around this loop turns the arrow by that amount. The plane has zero excess.',
  { kind: 'walk' },
)
for (const [id, name, question, action, why] of [
  [
    'order',
    'Shear and rotate',
    'Does the order of two maps matter?',
    'Select M, swap the order and compare out. Move t through zero.',
    'Both maps preserve volume. At t = 0 the shear is the identity and the two products agree.',
  ],
  [
    'contraction',
    'Contract a cross product',
    'Can a three-index tensor become a map?',
    'Select M and explore it in ambient space. Compare out with check.',
    'Fixing a gives the map b ↦ a × b. Its image lies in the plane perpendicular to a.',
  ],
  [
    'duality',
    'Pull back a functional',
    'Which way does a covector travel?',
    'Change the vector and run. Compare left and right.',
    'Evaluating α on Av agrees with evaluating the pulled-back functional on v.',
  ],
  [
    'projector',
    'Build a projection',
    'Can two wires build a projector?',
    'Compare once and twice. Change 0.5 to 1 in both entries of alpha.',
    'The square of v ⊗ α is α(v) times the original operator.',
  ],
  [
    'growth',
    'Repeated scaling',
    'What happens to length under three applications?',
    'Lock the scale and move t. Compare the image with the dashed unit circle.',
    'Rotation preserves length. Each step multiplies length by 1 + t/2 on this slider, so the final ratio is its cube.',
  ],
  [
    'pulse',
    'Volume wave',
    'Can stretching preserve volume?',
    'Move t and watch gain and volume. Edit wave and run.',
    'The reciprocal scale cancels the first scale whenever gain is nonzero.',
  ],
])
  add('Workbench', id, name, question, action, why, { kind: 'bench' })
add(
  'Workbench',
  'jacobi',
  'The Jacobi identity',
  'Do the three nested brackets cancel?',
  'Drag the white point p. Watch the arrows close, then expand J to find out why.',
  'Each of the six orderings of A, B and C appears twice with opposite signs. Associativity and distributivity suffice.',
  { kind: 'bench' },
)
add(
  'Workbench',
  'commutator',
  'Build a commutator',
  'Can a diagram become a function?',
  'Choose Group, check ab, ba and difference, and name the group Commutator. Find it in Add.',
  'A and B become typed inputs. The output is AB − BA. Every instance shares one definition.',
  { kind: 'bench' },
)
add(
  'Workbench',
  'indexed',
  'Einstein index notation',
  'Where does the repeated index go?',
  'Hover over Σ j to trace the wires. Select w to see the matrix act on v.',
  'A repeated right-hand index is summed. The output keeps i and k, so C is a matrix.',
  { kind: 'bench' },
)

add(
  'Workbench',
  'derivation',
  'The commutator product rule',
  'Does [A,BC] equal [A,B]C + B[A,C]?',
  'Expand lhs. Choose rhs as the other side. Distribute, then choose opposite terms. Rewind and try a different pair.',
  'The middle products BAC enter with opposite signs. The remaining products give ABC − BCA. No factors have to commute.',
  { kind: 'bench' },
)

add(
  'Workbench',
  'observer',
  'Moving observer · curvature',
  'How does a moving observer split a tidal map?',
  'Choose Common origin. Move t to boost along x with speed tanh(t). Compare Full, Weyl and RicciPart. Check WeylTrace.',
  'The electric part is R(eᵢ,u,eⱼ,u) in a boosted orthonormal frame with time last. The Weyl contribution is trace-free. Relative acceleration has the opposite sign. This is a local algebraic model.',
  { kind: 'bench' },
)

add(
  'Workbench',
  'manifold',
  'Manifold laboratory',
  'How does a metric determine curvature?',
  'Play the sphere path. Choose S, then compare the hyperbolic half-plane and flat polar chart.',
  'The unit sphere has scalar curvature 2. The hyperbolic plane has −2. Polar coordinates have nonzero connection coefficients even on a flat plane.',
  { kind: 'manifold' },
)
add(
  'Workbench',
  'typed',
  'Metric duals · typed sheets',
  'What changes when we raise a slot?',
  'Inspect M and back. Double-click A to change one entry. Inspect residual.',
  'The inverse metric raises a lower slot. Lowering with the original metric recovers A up to roundoff.',
  { kind: 'bench' },
)
add(
  'Workbench',
  'spectrum',
  'Tensor spectroscopy',
  'How much does each direction contribute?',
  'Choose M → Spectrum… Compare First slot only with Two per slot. Insert the sheets and vary t.',
  'At t = 0.5 the first cut costs 1 in Frobenius norm. All three cuts together cost √5. Their separate squared losses overlap, so √7 is an upper bound.',
  { kind: 'bench' },
)

add(
  'Workbench',
  'projectionOrder',
  'Projection order',
  'When can we exchange two projections?',
  'Select M → History. Try Different slots and Check exact, then Same slot. Replay to compare the steps.',
  'Projections on distinct slots commute. For this identity sheet the two orders on slot one differ by −1/2 at entry (1,2). An exact match on one input alone would not prove commutation.',
  { kind: 'bench' },
)

add(
  'Workbench',
  'dissection',
  'Dissect a tensor',
  'What remains when we remove one direction from a single slot?',
  'Select R and choose Dissect. Hover over a cell, try the leading principal line and insert the split. Dissect the remainder on a different slot.',
  'Each column of the selected unfolding splits orthogonally. Along and remainder reconstruct the input. Save exact .tsr before turning the initial integer direction to check all components in TensorScript.',
  { kind: 'bench' },
)

add(
  'Workbench',
  'sheets',
  'Curvature sheets',
  'How do 81 components contract to nine?',
  'Choose Edit sheets on R. Set k = 1 and l = 2. Change row 1, column 2. Apply, then select Ric and M.',
  'In this Euclidean constant curvature example, summing Rᵢⱼᵢₗ over i gives 2K times the identity. Editing one cell independently can break curvature symmetries.',
  { kind: 'bench' },
)

for (const x of atlas)
  add(x.area + ' · Atlas', x.id, x.name, x.task, x.task, x.answer, { kind: 'bench' })

for (const [id, x] of Object.entries(experiments))
  add('Timeline', id, x.name, x.question, x.action, x.why, { kind: 'bench' })

journeys.forEach(([id, name, question, task, why], preset) =>
  add('Workbench', id, name, question, task, why, { kind: 'feedback', preset }),
)

add(
  'Workbench',
  'fall',
  'Weyl · radial free fall',
  'Can a vacuum stretch a falling cloud?',
  'Play the fall. Compare Full Riemann with Ricci and Weyl at End.',
  'The radial tide is −2/r³ and both transverse tides are 1/r³ in this unit mass model. Ricci vanishes. The full cloud still changes volume.',
  { kind: 'tides' },
)
add(
  'Workbench',
  'metric-isotropic',
  'Ricci · isotropic expansion',
  'Can a cloud grow without changing shape?',
  'Press End, then isolate Weyl. Compare the three axis lengths.',
  'In this expanding chart the comoving observer sees all three initially stationary separations grow by cosh(τ).',
  { kind: 'tides' },
)
add(
  'Workbench',
  'metric-mixed',
  'Tidal cloud · mixed curvature',
  'Do Weyl and Ricci shapes add?',
  'Press End. Compare the layers and inspect T and J. Insert a separation map into the schematic.',
  'The tidal matrices add. The full separation factors here are 1+s², 1 and 1−s²/4. Evolving the parts separately gives different shapes.',
  { kind: 'tides' },
)

add(
  'Workbench',
  'sculptMetric',
  'Metric sculptor · a focusing hill',
  'Can a local metric change bring neighboring geodesics together?',
  'Drag pin 1 upward. Choose First focus and compare the cloud before and after.',
  'The sign of J changes when initially parallel infinitesimal separations cross. The colored surface shows K, while height represents log length scale.',
  { kind: 'relief', preset: 0 },
)
add(
  'Workbench',
  'sculptWell',
  'Metric sculptor · a spreading well',
  'What changes when a hill becomes a well?',
  'Press End. Raise the height from negative to positive. Compare the outgoing heading and signed separation.',
  'The geodesic responds to the gradient. Deviation depends on curvature along the entire path.',
  { kind: 'relief', preset: 1 },
)
add(
  'Workbench',
  'sculptPair',
  'Metric sculptor · competing pins',
  'Can a second pin undo the first?',
  'Move pin 2 across the gold path. Compare the heading and volume at End. Open the metric in the Manifold Laboratory.',
  'A straight exit direction need not restore the initial separation. Each contribution changes the path sampled by the next.',
  { kind: 'relief', preset: 2 },
)

add(
  'Workbench',
  'direction',
  'Directional sculpting',
  'Can you bend rays without changing area density?',
  'Drag the purple knob around the pin. Pull outward, then inward. Open Area & duals.',
  'Stretch multiplies lengths along perpendicular axes by reciprocal factors. The unit circles narrow along the direction where lengths cost more.',
  { kind: 'relief', preset: 4 },
)
add(
  'Workbench',
  'gram',
  'Area and duals',
  'What does a Gram determinant measure?',
  'Drag u and v. Swap them, then make them parallel. Reset the square and change Height.',
  'Area is √det Gram on this positive plane. Swapping reverses orientation. Parallel vectors have zero area even if both lengths are positive.',
  { kind: 'relief', preset: 5 },
)
add(
  'Workbench',
  'turningAxes',
  'Turning principal directions',
  'How do overlapping directional fields combine?',
  'Turn the two pins independently. Choose Gold ray under Area & duals and press Play.',
  'Directions combine by doubled-angle components. Perpendicular contributions can cancel where their weights match.',
  { kind: 'relief', preset: 6 },
)

add(
  'Workbench',
  'metricCalculus',
  'Paint a scalar field',
  'Does steepest ascent depend on the metric?',
  'Turn Axis while watching the violet arrow. Color by Δg f, stamp a well, then Flatten to compare.',
  'The differential records change along each vector. The metric converts it to the gradient. The Laplace–Beltrami operator traces the covariant Hessian. Flatten removes metric pins and keeps your field.',
  { kind: 'relief', preset: 7 },
)

add(
  'Workbench',
  'stitched',
  'Stitched sheets · four axes',
  'Can a neighbor be on the opposite edge?',
  'Step once. Follow the gold outlines, then rewind and change how the x faces join.',
  'The 256 scalar samples form an order-four array. A seam changes adjacency. Pairwise transfer conserves the total.',
  { kind: 'sheets' },
)

add(
  'Workbench',
  'stokes',
  'Exterior calculus · Stokes’ theorem',
  'How does the interior determine circulation?',
  'Drag a gold vertex. Reverse orientation, then switch on Interior edges.',
  'Each shared edge runs in both directions. Only the outer boundary survives. The two quadratures approximate the same integral.',
  { kind: 'stokes' },
)

add(
  'Workbench',
  'film',
  'Geometric integration · Soap film',
  'What can a wire tell us about every film it bounds?',
  'Flatten and pin. Drag the gold center upward, then down. Double n to refine the flux.',
  'The induced area changes. For a fixed smooth one-form, Stokes ties the integrated exterior derivative to the same oriented wire.',
  { kind: 'film' },
)

add(
  'Workbench',
  'seams',
  'Stitched manifolds · Crossing a seam',
  'Can coordinates jump while the measured quantity stays fixed?',
  'Press Travel. Compare the cyan and violet components across the gold seams. Edit the shear of B.',
  'Each Jacobian changes upper slots and its inverse transpose changes lower slots. Pairings survive the coordinate change.',
  { kind: 'seams' },
)

add(
  'Workbench',
  'holonomy',
  'Holonomy · Around a Möbius band',
  'What returns after one lap and after two?',
  'Press Travel twice. Compare a diagonal tensor with the initial mixed tensor, then try the sphere.',
  'The return map combines parallel transport with the closing identification. A reflected seam and a half-turn rotation have different determinants.',
  { kind: 'holonomy' },
)

add(
  'Workbench',
  'paths',
  'Path Laboratory',
  'Can two routes disagree at the same destination?',
  'Pin route, Mirror v, then press Travel. Try Plane and compare.',
  'Parallel transport depends on the connection and can depend on the route. The pin uses the current surface and inputs.',
  { kind: 'paths', preset: 0 },
)
add(
  'Workbench',
  'curvatureProbe',
  'Measure curvature',
  'Can a transported arrow detect curvature?',
  'Choose End, compare the five loop sizes, then Reverse and switch to Saddle.',
  'The rotation per signed tangent area approaches Gaussian curvature for small simple loops.',
  { kind: 'paths', preset: 1 },
)

add(
  'Workbench',
  'atlas',
  'Manifold construction',
  'Which turns come from the metric?',
  'Press Travel, compare both views, then clear paint and replay. Choose New square to build your own.',
  'Each seam identifies tangent frames. The unfolded view removes those identifications from the display. The painted metric determines the Levi-Civita connection.',
  { kind: 'atlas' },
)

add(
  'Workbench',
  'sculptor',
  'Geometric surface sculptor',
  'Does a hill have the same curvature as a well?',
  'Pull the surface, orbit with Shift, then choose Dome and Invert. Compare K and H.',
  'The induced metric is unchanged by height inversion. With the upward normal, both principal curvatures reverse sign.',
  { kind: 'sculptor' },
)

add(
  'Workbench',
  'diagramGeometry',
  'Diagram geometry',
  'Can opposite contributions fail to cancel?',
  'Compare gap, then change one side to Plane. Drag north onto south.',
  'Each wire transports its tensor to the next node. Different routes can produce different arrival directions.',
  { kind: 'diagramGeometry' },
)

add(
  'Workbench',
  'ribbonNetwork',
  'Network on a Möbius strip',
  'Which tensor components detect the twist?',
  'Change winding on seed → around from −1 to −2. Compare odd and even.',
  'Each transverse index contributes a minus sign at the twisted seam. Even parity survives.',
  { kind: 'ribbonNetwork' },
)

add(
  'Workbench',
  'atlasNetwork',
  'Paint a tensor network',
  'Does the metric change a reunion across charts?',
  'Compare gap. Flatten all, then choose Paint metric and click a branch on My atlas.',
  'The flat control keeps every seam and route. The remaining change measures the effect of the metric on parallel transport.',
  { kind: 'atlasNetwork' },
)

add(
  'Workbench',
  'livingAtlas',
  'Living atlas',
  'What does a transported tensor look like between nodes?',
  'Orbit the folded surface. Scrub a wire or try Twisted sheet and watch component 2.',
  'Transport follows the intrinsic metric. Folding a seam changes only the illustration.',
  { kind: 'livingAtlas' },
)

add(
  'Workbench',
  'dynamicGeometry',
  'Dynamic geometry · Paper XIV',
  'Can a tensor change its next journey?',
  'Watch two arrivals, then set gain to zero. Compare the frozen and no-turn controls.',
  'Paper XIV supplies the phase and memory. Each arriving tensor writes a metric stamp for the next leg in this numerical experiment.',
  { kind: 'dynamicGeometry' },
)

add(
  'Workbench',
  'tensorGluing',
  'Tensor Gluing Laboratory',
  'Can local formulas agree on a whole overlap?',
  'Probe the equator, then jump to the largest gap. Repair C or blend the fields. Compare the coefficient differences.',
  'A single point can hide a conflict. Compare polynomial coefficients to test all points on a nonempty overlap.',
  { kind: 'tensorGluing' },
)

add(
  'Workbench',
  'liveWorld',
  'Live wires',
  'How does a change propagate?',
  'Choose Wire. Pick S then v. Change t, then open Schematic to follow the result.',
  'Two maps compose in click order. A map acts on a vector. Two vectors add. Poses affect only the display.',
  { kind: 'liveWorld' },
)
add(
  'Workbench',
  'world',
  'Explorer World',
  'What changes when you move a tensor?',
  'Drag a copy from Workbench. Rotate it, then change the shared input. Compare the output lengths.',
  'Each object keeps its own pose. The common probe evaluates the current values in their shared Euclidean frame.',
  { kind: 'world' },
)
add(
  'Workbench',
  'geometryStudio',
  'Geometry workshop',
  'Can local agreement settle a regional question?',
  'Link disks, drag B and compare the probe with the regional test. Try zero strength in Curvature.',
  'The optional conformal field uses the Atlas centers and radius. It leaves the reference metric in both labs unchanged.',
  { kind: 'geometryStudio' },
)
add(
  'Workbench',
  'studio',
  'One map, three views',
  'Where does a linear map stretch the unit sphere most?',
  'Select M, click the chart and turn the sphere. Pin a pane to S and vary t.',
  'The chart and sphere sample the same input directions. Color shows output length divided by the component norm. The chart stretches the poles.',
  { kind: 'studio' },
)

add(
  'Workbench',
  'geodesicAtlas',
  'Geodesic Atlas and Cut Locus Laboratory',
  'When do local tensors glue?',
  'Link Gluing, drag B, then pin Gluing and change the radius. Cut AC and BC to test the point route independently.',
  'The transition matrices compare frames at one point. Matching trace and determinant alone does not ensure compatibility.',
  { kind: 'geodesicAtlas' },
)

add(
  'Workbench',
  'neighborhood',
  'Geodesic Neighborhood Laboratory',
  'How much geometry can one point predict?',
  'Play to the antipode and check the logarithm. Compare the plane, quartic and hidden metrics. Click a direction in the tangent disk and raise the order.',
  'Curvature predicts the cubic correction. Its derivatives reveal more, but even equal finite jets can hide different geometry farther out.',
  { kind: 'neighborhood' },
)

add(
  'Workbench',
  'covariantTaylor',
  'Covariant Taylor laboratory',
  'Does a vector with constant components stay parallel?',
  'Play the latitude. Compare both returns at the endpoint. Raise the order, then try the parallel meridian and metric examples.',
  'The Levi-Civita connection records the changing basis. Transport brings each value back to the origin of its path. The route gap persists as the approximation improves.',
  { kind: 'covariantTaylor' },
)

add(
  'Workbench',
  'inspector',
  'Local Geometry Inspector',
  'Where does a higher Taylor order help?',
  'Compare the wave at A and B. Switch from order 2 to 3, then halve the radius. Click a map to recenter a probe.',
  'At the crest, the cubic terms vanish. At the zero crossing they correct the slope approximation. Errors are sampled in the chosen frame.',
  { kind: 'inspector' },
)

add(
  'Workbench',
  'intersections',
  'Intersection and singularity laboratory',
  'Do crossing sheets imply a singular Jacobian?',
  'Click a gold curve, switch sheets and shrink the local radius. Compare the fold at the origin.',
  'Distinct inputs can map to the same point with rank two on each sheet. The fold loses a derivative direction at y = 0.',
  { kind: 'intersections' },
)

add(
  'Workbench',
  'eversion',
  'Topology · Sphere eversion',
  'Can four sheets meet while each still has a tangent plane?',
  'Play to halfway. Select each crossing probe. Compare the vectors and Gram determinants. Jump to the end to compare the normal and dyad.',
  'Different material points may share a position. Their differentials remain distinct. The Gram test measures local area at the sample.',
  { kind: 'eversion' },
)

add(
  'Workbench',
  'spacetime',
  'Spacetime · Light cones and geodesics',
  'Can light bend in vacuum?',
  'Play Deflection, then choose Capture. Switch cone coordinates. Try the photon orbit and perturb its angle.',
  'Schwarzschild has zero Einstein tensor and nonzero tidal curvature. The static chart ends at the horizon. Ingoing time keeps both null directions visible.',
  { kind: 'spacetime' },
)

add(
  'Workbench',
  'metricEinstein',
  'Metric geometry · Einstein divergence',
  'Why does the Einstein tensor have zero divergence?',
  'Select Γ, Riemann and G. Follow the three time terms, then compare with Ricci on the same metric.',
  'The covariant divergence includes corrections on both slots. The trace term cancels half the scalar gradient wherever the metric is invertible.',
  { kind: 'metricEinstein' },
)

add(
  'Workbench',
  'connection',
  'Covariant differentiation · From connection to Bianchi',
  'How does a connection generate the cyclic cancellation?',
  'Choose a contribution and follow its derivative stages. Compare exterior and full tangent derivatives. Remove a premise to expose the gap.',
  'Torsion freedom gives the algebraic identity. The exterior differential identity uses commuting partials. The full tangent calculation also needs the two base slot corrections.',
  { kind: 'connection' },
)

add(
  'Workbench',
  'bianchi',
  'Bianchi · Curvature identities',
  'Which permutations close the cyclic sum?',
  'Step through the three arrows. Remove a symmetry, then inspect the uncancelled products.',
  'Each arrow projects exact coefficients. The first identity uses torsion freedom. The second expansion uses commutation of mixed partials. The fourth lesson assumes the differential identity and contracts it.',
  { kind: 'bianchi' },
)

add(
  'Workbench',
  'algebra',
  'Symbolic algebra · Coupled fields',
  'Which assumption makes the residual vanish?',
  'Select F, compare transposed entries, then remove symmetry. Try the coupled response in three dimensions.',
  'The first cancellation needs both signed swaps. The trace of 4P − tr(P)I is (4 − n)tr(P) in dimension n.',
  { kind: 'algebra' },
)

add(
  'Workbench',
  'phaseDiscovery',
  'Two-parameter discovery',
  'Where does rank drop?',
  'Select rank, then explore the two diagonals. Branch at the center and replay the saved grid in Notebook.',
  'For the block with rows (p,q) and (q,p), the determinant is p² − q². The third direction stays fixed. Rank falls to two on either diagonal and one at their meeting point.',
  { kind: 'phase' },
)
add(
  'Workbench',
  'discovery',
  'Discovery · Rank and symmetry',
  'Does a rank drop coincide with symmetry?',
  'Select Rank 3 → 2, then Symmetry gained. Refine around either sample or apply it to Workbench.',
  'For this example det A = p. The first column vanishes at zero, but symmetry requires p = 1. The sweep gives numerical evidence. The formulas explain both events.',
  { kind: 'discovery' },
)

add(
  'Workbench',
  'notebook',
  'Research notebook · Metric strength',
  'How does changing the metric gain affect the same initial state?',
  'Play, pause and record an observation. Change the gains and compare. Recall the observation to restore your trial.',
  'The unit surface satisfies xᵀGx = 1. At zero gain it stays spherical. Later differences include the history of the feedback.',
  { kind: 'notebook' },
)

add(
  'Workbench',
  'proofCanvas',
  'Mathematical proof canvas',
  'Which assumptions does your conclusion need?',
  'Select the right sphere output, then input 2 on glue. Trace the goal and inspect the Lean export.',
  'Inputs match by proposition. User rules remain hypotheses. Try swapping a conjunction using only logic.',
  { kind: 'proofCanvas' },
)

add(
  'Workbench',
  'surgeryProof',
  'Geometric surgery · Proof workspace',
  'Can the two pieces recover the parent?',
  'Play the left branch. Switch to Right S³, then inspect Reflection and Reconstruct.',
  'The trace separates sampled agreement from the hypotheses needed to recover the original three-sphere.',
  { kind: 'surgeryProof' },
)

add(
  'Workbench',
  'ricciFlow',
  'Ricci Flow Laboratory',
  'What happens at a narrowing neck?',
  'Press Play, magnify the neck, then cut and cap at the numerical cutoff.',
  'Each circular section stands for a two-sphere. Compare the central radius with a round three-sphere. Surgery is an illustrative cut at a regular slice.',
  { kind: 'ricciFlow' },
)

add(
  'Workbench',
  'sharedGeometry',
  'Self-organizing geometry · Paper XIV',
  'Can B steer A through the metric?',
  'Play the encounter. Compare the mint path with its dashed replay when B cannot write.',
  'All tensors move in the old field before writing their contributions together. The new directions steer the next round.',
  { kind: 'sharedGeometry' },
)

add(
  'Workbench',
  'spatialBoard',
  '3D schematic · two contractions',
  'How does the same tensor reach two outputs?',
  'Select M and choose Trace. Orbit the board and compare out with check in the geometric preview.',
  'Both routes contract T with a and b. Moving a card changes its position on the board. Rewiring its inputs changes the calculation.',
  { kind: 'spatialBoard' },
)

add(
  'Workbench',
  'blankBoard',
  'Blank schematic',
  'Build your own tensor network',
  'Choose a first object, add another with + Add, or write TensorScript in Source.',
  'The two boards share one calculation. A blank schematic contains no predefined tensors.',
  { kind: 'blankBoard' },
)

add(
  'Workbench',
  'zeroBoard',
  'Zero tensor · 3 × 3 map',
  'What happens when one entry becomes nonzero?',
  'Double-click Zero’s title to edit the matrix. Change the top-left entry to 1 and apply.',
  'The zero map sends every vector to the origin. A single 1 on the diagonal projects onto the corresponding coordinate axis.',
  { kind: 'bench' },
)
