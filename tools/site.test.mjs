import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {layout,origin,pages} from '../src/layout.mjs'
import {collections} from '../src/archive.mjs'

const read=f=>readFileSync('docs/'+f,'utf8')
const records=JSON.parse(readFileSync('src/content.json','utf8'))
const prefix=new URL(origin).pathname

test('Every generated page has one primary heading, correct sitemap policy and working local links',()=>{
 const sitemap=read('sitemap.xml')
 const cssVersion=createHash('sha256').update(read('assets/site.css').replaceAll('\r\n','\n')).digest('hex').slice(0,12)
 for(const file of [...pages.map(([file])=>file),...collections(records).details.map(r=>r.file)]){
  const html=read(file)
  assert.equal(html.match(/<h1\b/g)?.length,1,file)
  assert.match(html,/<title>[^<]+<\/title>/)
  const base=file==='404.html'?prefix:file.includes('/')?'../':''
  assert.ok(html.includes(`<link rel="stylesheet" href="${base}assets/site.css?v=${cssVersion}">`),file+' current stylesheet')
  const current=file==='research-log.html'?' aria-current="page"':file.startsWith('research-log/')?' aria-current="location"':''
  const logLink=`<a href="${base}research-log.html"${current}>Research Log</a>`
  assert.equal(html.split(logLink).length-1,2,file+' header and footer')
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
test('Research Log archive, metadata, outcome labels and permalinks',()=>{
 const empty=collections([]).index('research-log')
 assert.equal(empty.noindex,true)
 assert.match(empty.body,/No entries yet/)
 assert.doesNotMatch(empty.body,/class="row"/)
 const items=['Positive','Negative','Inconclusive'].map((outcome,i)=>({
  collection:'research-log',slug:'test-'+i,date:'2000-01-0'+(i+1),approved:true,outcome,
  title:'<Title>',summary:'Summary',question:'Question',method:'Method',evidence:'A < B\n\nSecond paragraph',
  result:'Result',limits:'Limits',questions:['local-data'],sources:[{label:'A & B',url:'https://example.org/'}]
 }))
 const preview=collections(items)
 const index=preview.index('research-log')
 assert.equal(index.noindex,false)
 assert.doesNotMatch(index.body,/No entries yet/)
 assert.deepEqual(preview.details.map(d=>d.file),[2,1,0].map(i=>'research-log/test-'+i+'.html'))
 for(const d of preview.details){
  for(const html of [preview.recent,index.body,preview.related('local-data')])assert.ok(html.includes('href="'+d.file+'"'))
  const html=layout(d)
  assert.ok(html.includes('rel="canonical" href="'+origin+d.file+'"'))
  assert.match(html,/href="\.\.\/research-log\.html" aria-current="location"/)
  assert.match(html,/<h1>&lt;Title&gt;<\/h1>/)
  assert.match(html,/A &lt; B<\/p><p>Second paragraph/)
  assert.match(html,/A &amp; B/)
  assert.equal((html.match(/<section id=/g)||[]).length,5)
 }
 for(const {outcome} of items)assert.ok(index.body.includes(outcome))
})
test('Research Log rejects unchecked, incomplete and malformed entries',()=>{
 const item={collection:'research-log',slug:'test',date:'2000-01-01',approved:true,outcome:'Negative',
  title:'Title',summary:'Summary',question:'Question',method:'Method',evidence:'Evidence',result:'Result',limits:'Limits'}
 for(const key of Object.keys(item)){
  const copy={...item}
  delete copy[key]
  assert.throws(()=>collections([copy]),key)
 }
 for(const change of [{approved:false},{approved:'true'},{outcome:'Pending'},{evidence:'  '},{notes:'Unrecognized field'},
  {figures:[{src:'../draft.png',alt:'A',caption:'B'}]},{figures:[{src:'assets/does-not-exist.png',alt:'A',caption:'B'}]},
  {sources:[{label:'Test',url:'file:///private'}]},{sources:[{label:'Test',url:'https://name:secret@example.org/'}]}]){
  assert.throws(()=>collections([{...item,...change}]))
 }
})
test('Benchmark Report Number One is listed once and contains only public report material',()=>{
 const slug='benchmark-report-number-one'
 const file='research-log/'+slug+'.html'
 const record=records.find(r=>r.slug===slug)
 const html=read(file)
 const title='Benchmark Report Number One'
 assert.equal(record.title,title)
 assert.ok(html.includes('<title>'+title+' — Invarith</title>'))
 assert.ok(html.includes('<h1>'+title+'</h1>'))
 assert.ok(html.includes('<link rel="canonical" href="'+origin+file+'">'))
 const listing=read('research-log.html')
 assert.equal(listing.split('href="'+file+'"').length-1,1)
 assert.ok(listing.includes(title))
 assert.ok(collections([record]).recent.includes('href="'+file+'"'))
 const body=html.match(/<article class="report">([\s\S]*?)<\/article>/)[1]
 assert.doesNotMatch(body,/<a\b|href=|https?:|www\.|file:|\.docx|\.json|\.pdf|[a-z]:\\/i)
 assert.equal(body.match(/<figure>/g).length,7)
 assert.equal(body.match(/<figcaption>/g).length,7)
 assert.equal(body.match(/<table>/g).length,2)
 assert.equal(body.match(/<img [^>]+alt="[^"]+"/g).length,7)
 for(const change of [{approved:false},{sources:[]},{report:[]},{report:[{heading:'Check',blocks:['https://example.org/']}]}]){
  assert.throws(()=>collections([{...record,...change}]))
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
