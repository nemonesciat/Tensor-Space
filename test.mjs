import test from 'node:test'
import assert from 'node:assert/strict'
import {chain,det,rank,parse,dot,mod,fmt} from './math.ts'
import fs from 'node:fs'
import vm from 'node:vm'
const m=rows=>rows.map(r=>r.map(x=>[x,0]))
const A=m([[2,0,0],[0,1,0],[0,0,1]]),B=m([[1,1,0],[0,1,0],[0,0,1]])
const nodes=[{id:'A',m:m([[1],[1],[1]]),next:'B'},{id:'B',m:A,next:'C'},{id:'C',m:B,next:''}]
test('composition from any selection',()=>{
 for(const a of nodes)assert.deepEqual(chain(nodes,a).m,m([[3],[1],[1]]))
 assert.notDeepEqual(dot(A,B),dot(B,A))
 assert.throws(()=>dot(nodes[0].m,A))
})
test('trace and closed cycles',()=>{
 const s={id:'S',m:m([[2,1,0],[0,1,1],[1,0,3]]),next:'S'}
 assert.deepEqual(chain([s],s).m,m([[6]]))
 const pair=[{...nodes[1]},{...nodes[2],next:'B'}]
 for(const a of pair)assert.deepEqual(chain(pair,a).m,m([[4]]))
})
test('phase cancellation and bilinear pairing',()=>{
 const row=[[parse('i'),parse('-i'),parse('1')]]
 assert.deepEqual(dot(row,m([[1],[1],[0]])),m([[0]]))
 assert.deepEqual(dot(row,[[[0,1]],[[0,0]],[[0,0]]]),m([[-1]]))
 for(const z of ['i','-i','2-3i','-0.5+0.2i','1+i','0'])assert.deepEqual(parse(fmt(parse(z))),parse(z))
 for(const bad of ['','NaN','3+2','i+1','1/2'])assert.throws(()=>parse(bad))
})
test('rank collapse at two and recovery at three',()=>{
 assert.equal(rank(A),3);assert.equal(rank(A,2),2);assert.equal(rank(A,3),3)
 assert.deepEqual(det(A,2),[0,0]);assert.equal(mod(-1,5),4)
 assert.equal(rank(m([[0,0,0],[0,0,0],[0,0,0]])),0)
})
test('all 512 binary 3x3 ranks agree with image cardinality',()=>{
 for(let i=0;i<512;i++){
 const M=m([0,1,2].map(j=>[0,1,2].map(k=>(i>>(j*3+k))&1)))
 const image=new Set()
 for(let v=0;v<8;v++)image.add(JSON.stringify(dot(M,m([[v&1],[(v>>1)&1],[v>>2]]),2)))
 assert.equal(2**rank(M,2),image.size)
 }
})
test('offline bundle syntax, inline fonts and controls',()=>{
 const html=fs.readFileSync('Tensor Space.html','utf8')
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)]
 assert.equal(scripts.length,1);new vm.Script(scripts[0][1])
 assert.ok(html.includes('data:font/woff2;base64,'))
 assert.doesNotMatch(html,/<script src=|<link rel="stylesheet"|url\(fonts\//)
 const source=fs.readFileSync('main.ts','utf8')
 for(const [,id] of source.matchAll(/\$\('([\w]+)'\)/g))assert.ok((html+source).includes('id="'+id+'"'),id)
})
