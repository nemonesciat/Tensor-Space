const delta = (i: string, j: string) => 'max(0,1-abs(' + i + '-' + j + '))'
const d = delta('i', 'j')
const elastic = ['ij', 'kl', 'ik', 'jl', 'il', 'jk'].map((pair) => delta(pair[0], pair[1]))
const [ij, kl, ik, jl, il, jk] = elastic
export const physics = [
  [
    'Relativity',
    'Minkowski metric',
    '4×4 · ct, x, y, z · c = 1',
    'Covariant metric with one negative time direction.',
    'Eta = sheet(i:4,j:4; ' + d + ';1,1=-1)',
  ],
  [
    'Relativity',
    'Lorentz boost',
    '3×3 · t₀, x, y · c = 1',
    'Rapidity t along x. The last node computes ΛᵀηΛ. Compare it with the metric.',
    'Boost = matrix(cosh(t),-sinh(t),0,-sinh(t),cosh(t),0,0,0,1)\nMetric = stretch(-1,1,1)\nLower = compose(Metric,Boost)\nPullback = compose(Boost,Lower)',
  ],
  [
    'Relativity',
    'Perfect fluid stress energy',
    '4×4 · rest frame · c = 1',
    'Contravariant diagonal tensor with energy density 3 and isotropic pressure t.',
    'Fluid = sheet(i:4,j:4;t*' + d + ';1,1=3)',
  ],
  [
    'Relativity',
    'Electromagnetic field',
    '4×4 · time first · c = 1',
    'Antisymmetric covariant example with F₀₁ = −t and F₁₂ = 1. Sheet indices start at 1.',
    'Field = sheet(i:4,j:4;0;1,2=-t;2,1=t;2,3=1;3,2=-1)',
  ],
  [
    'Relativity',
    'Constant curvature Riemann',
    '3×3×3×3 · orthonormal spatial frame',
    'Sectional curvature t. Swap the last two indices to reverse the sign.',
    'Riemann = sheet(i:3,j:3,k:3,l:3;t*(' + ik + '*' + jl + '-' + il + '*' + jk + '))',
  ],
  [
    'Quantum',
    'Pauli X',
    '2×2 · |0⟩, |1⟩',
    'Swaps the computational basis states.',
    'SigmaX = sheet(i:2,j:2;1-' + d + ')',
  ],
  [
    'Quantum',
    'Pauli Y',
    '4×4 · Re₀, Re₁, Im₀, Im₁',
    'Real representation of [[0,−i],[i,0]]. The four coordinates encode two complex amplitudes.',
    'SigmaY = sheet(i:4,j:4;0;1,4=1;2,3=-1;3,2=-1;4,1=1)',
  ],
  [
    'Quantum',
    'Pauli Z',
    '2×2 · |0⟩, |1⟩',
    'Reverses the phase of the second amplitude.',
    'SigmaZ = sheet(i:2,j:2;0;1,1=1;2,2=-1)',
  ],
  [
    'Quantum',
    'Spin one',
    '3×3 · +1, 0, −1 · ℏ = 1',
    'Jz in its eigenbasis. Its square projects onto the outer two levels.',
    'SpinZ = stretch(1,0,-1)\nSquared = compose(SpinZ,SpinZ)',
  ],
  [
    'Quantum',
    'Bell density operator',
    '4×4 · 00, 01, 10, 11',
    'Trace-one projector onto (|00⟩ + |11⟩)/√2.',
    'Bell = sheet(i:4,j:4;0;1,1=0.5;1,4=0.5;4,1=0.5;4,4=0.5)',
  ],
  [
    'Hamiltonians',
    'Avoided crossing',
    '2×2 · two levels',
    'Unit coupling and detuning ±t. Energies are ±√(1+t²).',
    'Levels = sheet(i:2,j:2;1;1,1=t;2,2=-t)',
  ],
  [
    'Hamiltonians',
    'Tight binding',
    '3×3 · sites 1, 2, 3',
    'Open chain with hopping −1 and a tunable central potential.',
    'Chain = matrix(0,-1,0,-1,t,-1,0,-1,0)',
  ],
  [
    'Hamiltonians',
    'Harmonic oscillator',
    '2×2 · q, p',
    'Unit mass and frequency. The symplectic generator advances phase space by time t.',
    'Generator = sheet(i:2,j:2;0;1,2=1;2,1=-1)\nFlow = sheet(i:2,j:2;cos(t);1,2=sin(t);2,1=-sin(t))',
  ],
  [
    'Hamiltonians',
    'Coupled oscillators',
    '4×4 · q₁, q₂, p₁, p₂',
    'Hessian of the quadratic energy for unit oscillators with spring stiffness t².',
    'Hessian = sheet(i:4,j:4;' + d + ';1,1=1+t*t;2,2=1+t*t;1,2=-t*t;2,1=-t*t)',
  ],
  [
    'Mechanics',
    'Cauchy stress',
    '3×3 · Cartesian',
    'Stress with shear t. Apply it to the x normal to measure traction.',
    'Stress = matrix(3,t,0,t,2,0,0,0,1)\nNormal = vector(1,0,0)\nTraction = apply(Stress,Normal)',
  ],
  [
    'Mechanics',
    'Isotropic elasticity',
    '3×3×3×3 · Cartesian',
    'Stiffness with Lamé parameters λ = 2 and μ = 1.',
    'Stiffness = sheet(i:3,j:3,k:3,l:3;2*' +
      ij +
      '*' +
      kl +
      '+' +
      ik +
      '*' +
      jl +
      '+' +
      il +
      '*' +
      jk +
      ')',
  ],
  [
    'Mechanics',
    'Rigid body inertia',
    '3×3 · principal axes',
    'Compute angular momentum from angular velocity.',
    'Inertia = stretch(2,3,4)\nOmega = vector(1,t,1)\nMomentum = apply(Inertia,Omega)',
  ],
  [
    'Multivariate',
    'Covariance',
    '3×3 · standardized variables',
    'First pair has correlation t/2, bounded by the project slider.',
    'Covariance = matrix(1,t/2,0,t/2,1,0,0,0,1)',
  ],
  [
    'Multivariate',
    'Anisotropic diffusion',
    '3×3 · Cartesian',
    'Flux equals minus the diffusivity applied to the concentration gradient.',
    'NegativeD = stretch(-3,-1,-0.5)\nGradient = vector(t,1,1)\nFlux = apply(NegativeD,Gradient)',
  ],
].map(([area, name, basis, note, source]) => ({ area, name, basis, note, source }))
export function insertPhysics(project: string, source: string) {
  const names = new Set(source.match(/^\w+(?= =)/gm))
  const taken = new Set(project.match(/\w+/g))
  let prefix = '',
    i = 0
  while ([...names].some((n) => taken.has(prefix + n))) prefix = 'P' + ++i + '_'
  return project + '\n' + source.replace(/\w+/g, (n) => (names.has(n) ? prefix + n : n))
}
