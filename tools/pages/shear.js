// Project (x + k*y, y, z) onto a fixed pair of orthonormal viewing axes.
// Each grid circle has a centre and two perpendicular radius vectors.
function mesh(k) {
  function project([x,y,z]) {
    const u = (x + k*y)*0.96 + 0.28*z
    const v = -0.8*y + 0.6*(0.28*(x + k*y) - 0.96*z)
    return [126*u,126*v]
  }
  let svg=''
  function circle(center,a,b,strong) {
    const [x,y]=project(center)
    const transform=[...project(a),...project(b),270+x,165+y].join(' ')
    svg+='<circle r="1" transform="matrix('+transform+')" vector-effect="non-scaling-stroke" stroke-opacity="'+(strong ? .98 : .41)+'" stroke-width="'+(strong ? 1.8 : .8)+'"/>'
  }
  for(let i=-6;i<=6;i++){
    const theta=i*Math.PI/14, r=Math.cos(theta)
    circle([0,Math.sin(theta),0],[r,0,0],[0,0,r],i===0)
    circle([0,0,0],[r,0,Math.sin(theta)],[0,1,0],i===0)
  }
  return svg
}
const slider=document.querySelector('#shear')
function draw() {
  const k=Number(slider.value)
  document.querySelector('output').value=k.toFixed(2)
  document.querySelector('#mapped').innerHTML=mesh(k)
}
document.querySelector('#original').innerHTML=mesh(0)
slider.addEventListener('input',draw)
draw()
