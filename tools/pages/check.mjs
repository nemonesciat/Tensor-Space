import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import { lessons } from '../../src/library/lessons.ts'

const read = file => fs.readFileSync('site/'+file,'utf8')
const base = 'https://nemonesciat.github.io/Tensor-Space/'
const home = read('index.html')
const app = read('app.html')
const sitemap = read('sitemap.xml')
const menu = read('lessons.html')
const records = JSON.parse(read('data/catalogue.json'))
const token = JSON.parse(fs.readFileSync('tools/pages/verification.json','utf8')).google
assert.ok(home.includes('href="app.html">Launch Tensor Space'))
assert.ok(app.includes('id="stage"') && app.includes('id="guide"'))
assert.ok(home.split('</head>')[0].includes('content="'+token+'"'))
assert.ok(sitemap.includes('<loc>'+base+'</loc>') && sitemap.includes('<loc>'+base+'app.html</loc>'))
assert.equal(records.length,lessons.length)
const route = new vm.Script(home.match(/<script id="route">([\s\S]*?)<\/script>/)[1])
function check(pathname,search,hash,expected) {
  const calls=[]
  const location={pathname,hash,search,replace:url=>calls.push(url)}
  const context={location,window:{addEventListener(){}}}
  route.runInNewContext(context)
  assert.deepEqual(calls,expected)
}
check('/Tensor-Space/','','',[])
check('/Tensor-Space/index.html','','',['app.html'])
check('/Tensor-Space/','?a=1','#w',['app.html?a=1#w'])
for(const {id} of lessons){
  const uri='app.html#'+id
  for(const prefix of ['/Tensor-Space/','/Tensor-Space/index.html']) check(prefix,'','#'+id,[uri])
  assert.equal(records.find(x=>x.id===id).launch,base+uri)
  assert.ok(menu.includes('href="'+uri+'"'))
  assert.ok(read('experiments/'+id+'/index.html').includes('href="'+base+uri+'"'))
}
const aliases=fs.readdirSync('site').filter(x=>/-\d+\.html$/.test(x))
assert.ok(aliases.includes('workshop-095.html'))
const original=fs.readFileSync('Tensor Space.html')
for(const name of aliases)assert.ok(fs.readFileSync('site/'+name).equals(original),name)
const plot={}, originalMesh={}, output={}
let update
const slider={value:'1',addEventListener:(_,fn)=>update=fn}
const nodes={'#shear':slider,'#original':originalMesh,'#mapped':plot,output}
vm.runInNewContext(read('shear.js'),{document:{querySelector:id=>nodes[id]}})
for(const value of ['-1.5','0','1.5']){
  slider.value=value
  update()
  assert.equal(output.value,Number(value).toFixed(2))
  assert.equal(plot.innerHTML===originalMesh.innerHTML,value==='0')
  assert.ok(!plot.innerHTML.includes('NaN'))
}
console.log('Checked', lessons.length,'experiments,', aliases.length,'legacy app pages, verification and shear controls.')
