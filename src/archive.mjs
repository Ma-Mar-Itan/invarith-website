import {existsSync,statSync} from 'node:fs'
import {mast,section,link,esc,origin} from './layout.mjs'
import {questions} from './pages.mjs'
import {logArticle,logIndex,validateLog} from './research-log.mjs'

const paper=r=>r.collection==='white-papers'
const log=r=>r.collection==='research-log'
const path=r=>r.collection+'/'+r.slug+'.html'
const titles={'white-papers':'White Papers',projects:'Projects','research-log':'Research Log'}
const title=c=>titles[c]
const date=s=>new Date(s).toLocaleDateString('en-GB',{dateStyle:'long',timeZone:'UTC'})
const slug=/^[a-z0-9]+(-[a-z0-9]+)*$/
const nonempty=s=>typeof s==='string'&&s.trim()
const requireText=(obj,keys)=>{
 for(const key of keys)if(!nonempty(obj[key]))throw Error('Required text missing in '+key)
}
function validate(r){
 requireText(r,['title','summary','slug','date','collection'])
 if(!Object.hasOwn(titles,r.collection)||!slug.test(r.slug)||r.approved!==true)
  throw Error('Check archive, slug and approval for '+r.title)
 if(!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||new Date(r.date).toISOString().slice(0,10)!==r.date||r.date>new Date().toISOString().slice(0,10))throw Error('Invalid or future release date')
 for(const q of r.questions||[])if(!questions.some(([id])=>id===q))throw Error('Unknown question '+q)
 if(log(r))return validateLog(r,requireText)
 requireText(r,paper(r)?['version']:['status','type','scope','limits'])
 if(paper(r)&&(!Array.isArray(r.authors)||!r.authors.length||!r.authors.every(nonempty)))throw Error('Missing authors')
 if(!paper(r)&&!['Prototype','Released','Archived'].includes(r.status))throw Error('Unknown status')
 if(!Array.isArray(r.sections)||!r.sections.length)throw Error('Missing article')
 for(const s of r.sections)requireText(s,['heading','body'])
 if(r.pdf&&(!/^assets\/[a-zA-Z0-9_-]+\.pdf$/.test(r.pdf)||!existsSync('public/'+r.pdf)||!statSync('public/'+r.pdf).isFile()))throw Error('Invalid PDF')
 for(const url of [r.repository,r.demo,r.doi])if(url&&new URL(url).protocol!=='https:')throw Error('Use HTTPS links')
}
function meta(r){
 if(log(r))return `<time datetime="${r.date}">${date(r.date)}</time> · ${r.outcome}`
 return paper(r)?`${r.authors.map(esc).join(', ')} · ${date(r.date)} · ${esc(r.version)}`:
 `${esc(r.type)} · ${esc(r.status)} · Updated ${date(r.date)}`
}
function row(r){
 return `<div class="row"><div><span class="label">${log(r)?'Research Log':paper(r)?'White paper':'Project'}</span><p>${meta(r)}</p></div><div><h2>${link(path(r),r.title)}</h2><p>${esc(r.summary)}</p></div></div>`
}
function detail(r,all){
 const related=(r.related||[]).map(id=>link('../'+path(all.get(id)),all.get(id).title)).join('')
 const archive=link('../'+r.collection+'.html',title(r.collection))
 if(log(r))return logArticle(r,meta(r),archive,related)
 const pdf=r.pdf?link('../'+r.pdf,`Download PDF · ${r.version} · ${Math.ceil(statSync('public/'+r.pdf).size/1024)} KB`):''
 const contents=r.sections.map((s,i)=>`<a href="#part-${i+1}">${esc(s.heading)}</a>`).join('')
 const list=(heading,entries)=>entries?.length?`<h2>${heading}</h2><ol>${entries.map(v=>'<li>'+esc(v)+'</li>').join('')}</ol>`:''
 return `<article class="article">${archive}<h1>${esc(r.title)}</h1><p class="label">${meta(r)}</p><p>${esc(r.summary)}</p>${pdf}
 ${paper(r)?'':'<h2>Scope</h2><p>'+esc(r.scope)+'</p>'}
 <details open><summary>Contents</summary>${contents}</details>
 ${r.sections.map((s,i)=>`<section id="part-${i+1}"><h2>${esc(s.heading)}</h2><p>${esc(s.body)}</p></section>`).join('')}
 ${paper(r)?'':'<h2>Limitations</h2><p>'+esc(r.limits)+'</p>'}
 ${list('References',r.references)}${list('Revision history',r.history)}
 ${paper(r)?`<h2>Citation</h2><p>${esc(r.authors.join(', '))}. ${esc(r.title)}. Invarith, ${date(r.date)}, ${esc(r.version)}. ${esc(r.doi||origin+path(r))}</p>`:''}
 ${r.repository?link(r.repository,'View repository'):''}${r.demo?link(r.demo,'Run demo'):''}${related}${archive}</article>`
}
export function collections(records){
 const all=new Map()
 for(const r of records){
  validate(r)
  if(all.has(r.slug))throw Error('Duplicate slug '+r.slug)
  all.set(r.slug,r)
 }
 for(const r of records)for(const id of r.related||[])if(!all.has(id)||id===r.slug)throw Error('Bad relationship '+id)
 const sorted=[...records].sort((a,b)=>b.date.localeCompare(a.date))
 const index=c=>{
  const matches=sorted.filter(r=>r.collection===c)
  if(c==='research-log')return logIndex(matches.map(row).join(''))
  const empty=c==='white-papers'?section('Archive','We haven’t published any white papers yet.',link('areas-of-research.html','Explore our research')):section('Archive','We haven’t released any public projects yet.',link('how-we-work.html','How the lab works'))
  return {body:mast('Invarith',title(c))+(matches.length?'<div class="wrap">'+matches.map(row).join('')+'</div>':empty),noindex:!matches.length}
 }
 const links=[...new Set(sorted.map(r=>r.collection))].map(c=>link(c+'.html',title(c))).join('')
 return {
  index,
  recent:sorted.length?`<section class="wrap recent"><h2>From the lab</h2>${sorted.slice(0,3).map(row).join('')}${links}</section>`:'',
  related:q=>sorted.filter(r=>r.questions?.includes(q)).map(r=>link(path(r),r.title)).join(''),
  details:sorted.map(r=>({file:path(r),parent:r.collection+'.html',title:r.title,description:r.summary,body:detail(r,all)}))
 }
}
