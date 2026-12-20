// Each specimen is ordinary editable workbench source.
type Specimen = {
  id: string
  area: string
  name: string
  source: string
  task: string
  answer: string
}
export const atlas: Specimen[] = []
function add(id: string, area: string, name: string, source: string, task: string, answer: string) {
  atlas.push({ id, area, name, source: source.split('|').join('\n'), task, answer })
}
const geometry = 'Geometry',
  mechanics = 'Mechanics',
  algebra = 'Algebra',
  atg = 'ATG'
const d = (a: string, b: string) => 'max(0,1-abs(' + a + '-' + b + '))'
const metric = 'G = matrix(1,0,0,0,1,0,0,0,-1)'
add(
  'atlas-boost',
  geometry,
  'Lorentz boost · 2+1',
  metric +
    '|B = matrix(cosh(t),0,sinh(t),0,1,0,sinh(t),0,cosh(t))|Bt = transpose(B)|GB = compose(G,B)|pullback = compose(Bt,GB)|M = minus(pullback,G)',
  'Sweep rapidity t and compare B with M.',
  'The boost preserves the metric with time last. The residual vanishes up to roundoff.',
)
add(
  'light',
  geometry,
  'Null direction',
  metric +
    '|x = vector(cos(t),sin(t),1)|y = apply(G,x)|a = covector(cos(t),sin(t),1)|M = pair(a,y)',
  'Vary the angle. Why is a nonzero vector null?',
  'The two positive squares add to one and cancel the time contribution.',
)
add(
  'riemann',
  geometry,
  'Riemann to Weyl · sculpt',
  'T = sheet(i:4,j:4,k:4,l:4; sin(i*j+k+2*l+t*i*l)+cos(i+3*j*k-l))|M = skew12(T)',
  'Select T. Open Sculpt and apply the default stack.',
  'Antisymmetry, exchange and Bianchi leave 20 curvature components in four dimensions. Removing traces leaves ten.',
)
add(
  'spaceform',
  geometry,
  'Four-dimensional space form',
  'T = sheet(i:4,j:4,k:4,l:4; t*(' +
    d('i', 'k') +
    '*' +
    d('j', 'l') +
    '-' +
    d('i', 'l') +
    '*' +
    d('j', 'k') +
    '))|Ric = traceAxes(T,1,3)|M = weyl4(T)',
  'Compare the Ricci and Weyl sheets.',
  'Ricci is 3t times the identity. The Weyl part vanishes.',
)
add(
  'volumeform',
  geometry,
  'Oriented volume',
  'M = sheet(i:3,j:3,k:3; (j-i)*(k-i)*(k-j)/2)',
  'Change k in Edit sheets.',
  'An odd permutation reverses the sign and repeated indices give zero.',
)
add(
  'symplectic',
  geometry,
  'Symplectic form',
  'J = sheet(i:4,j:4; 0; 1,3=1; 2,4=1; 3,1=-1; 4,2=-1)|M = sym12(J)',
  'Compare J with its symmetric part.',
  'The canonical form pairs each position with its momentum and has zero symmetric part.',
)
add(
  'atlas-stress',
  mechanics,
  'Cauchy traction',
  'S = matrix(4,t,0,t,2,0,0,0,1)|n = vector(cos(t),sin(t),0)|M = apply(S,n)',
  'Compare the traction with the surface normal.',
  'Shear and unequal principal stresses can tilt traction away from the normal.',
)
add(
  'strain',
  mechanics,
  'Small-strain tensor',
  'L = sheet(i:3,j:3; 0; 1,2=t; 3,3=1)|E = sym12(L)|M = plane(E,1,2)',
  'Compare the shear entries in L and E.',
  'The symmetric part shares the shear equally between the off-diagonal entries.',
)
add(
  'elastic',
  mechanics,
  'Isotropic elasticity',
  'lam = scalar(2)|mu = scalar(1+t/4)|M = sheet(i:3,j:3,k:3,l:3; lam*' +
    d('i', 'j') +
    '*' +
    d('k', 'l') +
    '+mu*(' +
    d('i', 'k') +
    '*' +
    d('j', 'l') +
    '+' +
    d('i', 'l') +
    '*' +
    d('j', 'k') +
    '))',
  'Set k = 1 and l = 2. Compare the two shear terms.',
  'Minor symmetries make both entries equal to the shear modulus.',
)
add(
  'inertia',
  mechanics,
  'Inertia of a point mass',
  'I = stretch(1,1,1)|r = vector(cos(t),sin(t),0)|a = covector(cos(t),sin(t),0)|P = outer(r,a)|M = minus(I,P)',
  'Point the probe along r.',
  'A unit mass one unit from the origin contributes no moment about its radial axis.',
)
add(
  'conduct',
  mechanics,
  'Anisotropic heat flow',
  'K = stretch(-3,-1,-0.25)|gradient = vector(cos(t),sin(t),0)|M = apply(K,gradient)',
  'Sweep the gradient direction.',
  'Fourier flow is weighted by conductivity along each principal axis.',
)
add(
  'atlas-reflection',
  algebra,
  'Householder reflection',
  'H = matrix(cos(2*t),sin(2*t),0,sin(2*t),-cos(2*t),0,0,0,1)|M = compose(H,H)',
  'Inspect H before and after composition.',
  'Reflecting twice gives the identity.',
)
add(
  'atlas-nilpotent',
  algebra,
  'Nilpotent chain',
  'N = matrix(0,1,0,0,0,1,0,0,0)|N2 = compose(N,N)|M = compose(N2,N)',
  'Follow the image of the third basis vector.',
  'Three applications send every vector to zero.',
)
add(
  'lie',
  algebra,
  'Infinitesimal rotation',
  'X = matrix(0,-1,0,1,0,0,0,0,0)|Xt = transpose(X)|M = plus(X,Xt)',
  'Compare X with its transpose.',
  'The generator is skew-symmetric.',
)
add(
  'tied',
  atg,
  'Tied versus independent probes',
  'A = matrix(0,1,0,-1,0,0,0,0,0)|x = covector(1,0,0)|y = vector(1,t,0)|z = apply(A,y)|M = pair(x,z)',
  'Set t to zero to tie the probes. Then separate them.',
  'An alternating form vanishes on every diagonal pair. Independent inputs recover the off-diagonal entry.',
)
add(
  'nine',
  atg,
  'Nine probes · biquadratic',
  'C = matrix(2,1,0,1,3,2,0,2,1)|x = covector(1,t*t,t)|y = vector(t*t,1,t)|z = apply(C,y)|M = pair(x,z)',
  'Replace x and y independently with the three lifted probes (1,0,0), (0,1,0), (1,1,1).',
  'In each slot the third reading minus the first two extracts the mixed coefficient. Repeat in both slots.',
)
add(
  'cap',
  atg,
  'Memory · a hidden difference',
  'A = matrix(1,0,0,0,2,0,0,0,0)|x = covector(0,1,0)|y = vector(0,1,0)|z = apply(A,y)|reading = pair(x,z)|M = scalar(reading^2)',
  'Compare the square to zero modulo 4 and modulo 8.',
  'The reading 2 squares to 4. The first distinguishing cap at prime 2 is three.',
)
