import {statSync} from 'node:fs'
import {esc,link,mast,section} from './layout.mjs'
import {validateReport,reportArticle} from './report.mjs'

const parts=[
 ['question','The question'],
 ['method','How we tested it'],
 ['evidence','What we measured'],
 ['result','What the results mean'],
 ['limits','Limitations']
]
const fields=['collection','slug','date','approved','title','summary','outcome',
 ...parts.map(([key])=>key),'sources','figures','related','questions']

function checkFields(item,allowed){
 if(!item||typeof item!=='object'||Array.isArray(item)||Object.keys(item).some(key=>!allowed.includes(key)))
  throw Error('Unexpected Research Log field. Keep private material outside the public repository.')
}

export function validateLog(r,requireText){
 if('report' in r){
  checkFields(r,['collection','slug','date','approved','title','summary','outcome','report'])
  return validateReport(r,checkFields,requireText)
 }
 checkFields(r,fields)
 requireText(r,parts.map(([key])=>key))
 if(!['Positive','Negative','Inconclusive'].includes(r.outcome))throw Error('Invalid experiment outcome')
 for(const key of ['sources','figures','related','questions']){
  if(key in r&&!Array.isArray(r[key]))throw Error('Expected a list for '+key)
 }
 for(const source of r.sources||[]){
  checkFields(source,['label','url'])
  requireText(source,['label','url'])
  const url=new URL(source.url)
  if(url.protocol!=='https:'||url.username||url.password)throw Error('Use public HTTPS sources')
 }
 for(const figure of r.figures||[]){
  checkFields(figure,['src','alt','caption'])
  requireText(figure,['src','alt','caption'])
  if(!/^assets\/[a-z0-9_-]+\.(webp|png|jpg)$/.test(figure.src)||!statSync('public/'+figure.src,{throwIfNoEntry:false})?.isFile())
   throw Error('Missing or invalid public figure')
 }
}

export function logIndex(rows){
 const intro=mast('Invarith','Research Log','A record of our experiments in decentralized learning, including positive, negative and inconclusive results.')
 const empty=section('Archive','No entries yet.',
  `<p>Each entry will explain what we tested, show the evidence and describe what remains uncertain.</p>${link('areas-of-research.html#questions','Explore our open questions')}`)
 return {body:intro+(rows?`<div class="wrap">${rows}</div>`:empty),noindex:!rows}
}

export function logArticle(r,metadata,archive,related){
 if(r.report)return reportArticle(r)
 const figures=(r.figures||[]).map(f=>`<figure><img src="../${esc(f.src)}" alt="${esc(f.alt)}"><figcaption>${esc(f.caption)}</figcaption></figure>`).join('')
 const sections=parts.map(([id,heading])=>{
  const paragraphs=r[id].trim().split(/\r?\n\s*\r?\n/).map(p=>`<p>${esc(p)}</p>`).join('')
  return `<section id="${id}"><h2>${heading}</h2>${paragraphs}${id==='evidence'?figures:''}</section>`
 }).join('')
 const sources=(r.sources||[]).map(s=>`<li><a href="${esc(s.url)}">${esc(s.label)}</a></li>`).join('')
 return `<article class="article log-entry">
 ${archive}<h1>${esc(r.title)}</h1><p class="label">${metadata}</p><p>${esc(r.summary)}</p>
 ${sections}
 ${sources?`<h2>Sources</h2><ol>${sources}</ol>`:''}
 ${related?`<h2>Related work</h2>${related}`:''}
 ${archive}</article>`
}
