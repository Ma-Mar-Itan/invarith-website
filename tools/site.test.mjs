import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {origin,pages} from '../src/layout.mjs'
import {collections} from '../src/archive.mjs'

const read=f=>readFileSync('docs/'+f,'utf8')
const records=JSON.parse(readFileSync('src/content.json','utf8'))
const prefix=new URL(origin).pathname

test('Every generated page has one primary heading, correct sitemap policy and working local links',()=>{
 const sitemap=read('sitemap.xml')
 for(const file of [...pages.map(([file])=>file),...collections(records).details.map(r=>r.file)]){
  const html=read(file)
  assert.equal(html.match(/<h1\b/g)?.length,1,file)
  assert.match(html,/<title>[^<]+<\/title>/)
  assert.equal(sitemap.includes('<loc>'+origin+(file==='index.html'?'':file)+'</loc>'),!html.includes('content="noindex"'))
  for(const [,ref] of html.matchAll(/(?:href|src|srcset)="([^"]+)"/g)){
   const url=new URL(ref,origin+file)
   if(url.origin!==new URL(origin).origin)continue
   assert.ok(url.pathname.startsWith(prefix),ref)
   const target=url.pathname.slice(prefix.length)||'index.html'
   assert.ok(existsSync('docs/'+target),file+' → '+ref)
   if(url.hash)assert.ok(read(target).includes('id="'+url.hash.slice(1)+'"'),ref)
  }
 }
})
test('Homepage compressed size and script budgets',()=>{
 const size=f=>gzipSync(readFileSync('docs/'+f)).length
 const js=size('assets/site.js')+size('assets/confluence.js')
 const weight=js+size('index.html')+size('assets/site.css')+size('assets/favicon.svg')+Math.max(size('assets/ribbon.webp'),size('assets/ribbon-portrait.webp'))
 console.log({js,weight})
 assert.ok(js<75000&&weight<350000)
})
test('Publishing gate, archive order, related work and detail pages',()=>{
 const first={slug:'record-a',title:'<A>',approved:true,collection:'white-papers',date:'2000-01-01',summary:'Test',authors:['A'],version:'1',sections:[{heading:'Test',body:'Text'}]}
 const second={...first,slug:'record-b',collection:'projects',title:'B',date:'2001-01-01',type:'Simulation',scope:'Test',limits:'Test',status:'Prototype',related:[first.slug],questions:['local-data']}
 const preview=collections([first,second])
 assert.ok(preview.recent.indexOf('record-b.html')<preview.recent.indexOf('record-a.html'))
 assert.match(preview.details[0].body,/white-papers\/record-a.html/)
 assert.match(preview.related('local-data'),/record-b.html/)
 assert.match(preview.index('white-papers').body,/&lt;A&gt;/)
 assert.equal(preview.index('projects').noindex,false)
 assert.equal(collections([]).index('projects').noindex,true)
 assert.throws(()=>collections([first,first]))
 assert.throws(()=>collections([second]))
 for(const change of [{approved:false},{authors:[]},{date:'2999-02-01'},{date:'2000-02-30'},{pdf:'assets/missing.pdf'},{questions:['missing']},{slug:'../x'},{sections:[]}]){
   assert.throws(()=>collections([{...first,...change}]))
 }
})
