import fs from 'node:fs'
import { esc, library, space, script, research } from './library.mjs'
export function publish(lessons) {
 const src='https://github.com/nemonesciat/Tensor-Space/blob/main/src/library/lessons.ts'
 const entries=lessons.map(({id,name,group,question,tryIt,why})=>{
   const launch=space+'app.html#'+id
   const body=`<article><div class="eyebrow">${esc(group)} / ${esc(name)}</div><h1>${esc(question)}</h1>
   <p class="links"><a class="cta" href="${launch}">Open experiment ↗</a><a href="${space}explore/">All experiments</a></p>
   <h2>Try it</h2><p>${esc(tryIt)}</p><h2>What to look for</h2><p>${esc(why)}</p>
   <hr><p>Use the experiment to explore a claim. Check its assumptions before drawing a general conclusion.</p>
   <p class="links"><a href="${src}">Lesson source</a><a href="${script}">TensorScript reference</a><a href="${research}questions/">Research questions</a></p></article>`
   return {id,route:'experiments/'+id+'/',group,title:name,summary:question,tryIt,why,source:src,launch,keys:id+' '+why,body}
 })
 const curves=Array.from({length:13},(_,i)=>'<ellipse cx="165" cy="98" rx="124" ry="49" transform="rotate('+((i-6)*8)+' 165 98)"/>').join('')
 const hero=`<div class="hero"><div><div class="eyebrow">Tensor Space / Field guide</div><h1>Choose an experiment</h1>
 <p class="lead">Start with a question. Change one input, follow it across views and compare the outcome with your prediction.</p>
 <div class="links"><a class="cta" href="${space}experiments/geometryStudio/">Geometry workshop</a><a href="${space}experiments/w/">Explore the W tensor</a></div></div>
 <div class="panel"><svg viewBox="0 -10 330 225" aria-hidden="true" fill="none" stroke="currentColor" stroke-opacity=".46">${curves}<path d="M30 170 299 26" stroke="#79e7cb" stroke-width="2" stroke-opacity="1"/><circle cx="263" cy="45" r="5" fill="#79e7cb"/></svg><a href="${space}experiments/studio/">One map, three views ↗</a></div></div>`
 const description='Interactive tensor experiments covering contraction, curvature, projection, geodesics and proof diagrams. Each lesson opens a reproducible starting state.'
 const tag=library(false,entries,hero,description,[
   ['Can flattenings hide degeneracy?', 'w'],['One map three views','studio'],['How does tensor gluing work?','tensorGluing'],
   ['How can I explore Ricci flow?', 'ricciFlow'],['Mathematical proof diagram','proofCanvas'],['What is a geodesic atlas?', 'geodesicAtlas'],
   ['Geometry workshop','geometryStudio'],['How can I connect two contractions?','spatialBoard']])
 for(const file of ['index.html','lessons.html']){
   const home=file==='index.html'
   const html=fs.readFileSync('site/'+file,'utf8').replace('<title>',(home?'<link rel="start" href="'+space+'">':'')+'<meta name="description" content="'+description+'"><link rel="canonical" href="'+space+(home?'app.html':file)+'"><link rel="alternate" type="application/json" href="'+space+'data/catalogue.json"><title>')
   const document=home ? html.replace('<html lang="en">','<html lang="en"><head>')
     .replace('</style><header>', '</style></head><body><header>')
     .replace('</script></html>', '</script></body></html>') : html
   if(home && (!document.includes('</head><body>') ||
      !document.slice(0,document.indexOf('</head>')).includes('<head>') ||
      !document.slice(0,document.indexOf('</head>')).includes('app.html'))) throw Error('Invalid application head')
   fs.writeFileSync('site/'+(home?'app.html':file),document.replace('</h2><p>Start with Examples.', '</h2><p><a style="color:#79e7cb" href="explore/">Search the experiment guides</a></p><p>Start with Examples.').replace('<a href="index.html">Tensor Space ↗</a>','<a href="app.html">Tensor Space ↗</a> · <a href="explore/">Search all experiments</a> · <a href="'+script+'">TensorScript</a>'))
 }
 const landing=fs.readFileSync('tools/pages/landing.html','utf8')
   .replace('<!--verification-->',tag)
   .replaceAll('{{count}}',String(lessons.length))
 if(!landing.split('</head>')[0].includes(tag))throw Error('Missing landing page verification')
 fs.writeFileSync('site/index.html',landing)
 for(const file of ['landing.css','shear.js'])fs.copyFileSync('tools/pages/'+file,'site/'+file)
}
