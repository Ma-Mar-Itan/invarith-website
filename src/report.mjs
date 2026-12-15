import {statSync} from 'node:fs'
import {esc} from './layout.mjs'

// Long reports keep figures and tables beside the comparisons they support.
function publicText(value){
 return typeof value==='string'&&value.trim()&&!/(?:https?:|www\.|file:|[a-z]:\\|\.docx\b|\.pdf\b|\.json\b|<[^>]+>)/i.test(value)
}
export function validateReport(r,checkFields,requireText){
 if(!['Mixed','Positive','Negative','Inconclusive'].includes(r.outcome))throw Error('Invalid report outcome')
 if(!Array.isArray(r.report)||!r.report.length)throw Error('Missing report')
 if(!publicText(r.title)||!publicText(r.summary))throw Error('Invalid report metadata')
 for(const section of r.report){
  checkFields(section,['heading','blocks'])
  if(!publicText(section.heading)||!Array.isArray(section.blocks)||!section.blocks.some(publicText))
   throw Error('Each report section needs a heading and text')
  for(const block of section.blocks){
   if(publicText(block))continue
   if(!block||typeof block!=='object')throw Error('Invalid report text')
   if('subheading' in block){
    checkFields(block,['subheading'])
    if(!publicText(block.subheading))throw Error('Invalid subheading')
   }else if('table' in block){
    checkFields(block,['caption','table'])
    const rows=block.table
    if(!publicText(block.caption)||!Array.isArray(rows)||rows.length<2||
     !rows.every(row=>Array.isArray(row)&&row.length>=2&&row.length===rows[0].length&&row.every(publicText)))
     throw Error('Invalid report table')
   }else{
    checkFields(block,['src','alt','caption','width','height'])
    requireText(block,['src','alt','caption'])
    if(!publicText(block.caption)||!publicText(block.alt)||!/^assets\/[a-z0-9_-]+\.(png|webp|jpg)$/.test(block.src)||
     !statSync('public/'+block.src,{throwIfNoEntry:false})?.isFile()||
     ![block.width,block.height].every(v=>Number.isSafeInteger(v)&&v>0))throw Error('Invalid report figure')
   }
  }
 }
}

function renderBlock(block){
 if(typeof block==='string')return `<p>${esc(block)}</p>`
 if(block.subheading)return `<h3>${esc(block.subheading)}</h3>`
 if(block.table){
  const [headers,...rows]=block.table
  return `<div class="report-table" role="region" tabindex="0" aria-label="${esc(block.caption)}">
  <table><caption>${esc(block.caption)}</caption>
  <thead><tr>${headers.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(([name,...values])=>`<tr><th scope="row">${esc(name)}</th>${values.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
 }
 return `<figure>
 <div class="plot" tabindex="0" role="region" aria-label="${esc(block.caption.split('.')[0])}">
 <img src="../${block.src}" width="${block.width}" height="${block.height}" loading="lazy" alt="${esc(block.alt)}"></div>
 <figcaption><button type="button" hidden aria-expanded="false">Enlarge figure</button>${esc(block.caption)}</figcaption>
 </figure>`
}
export function reportArticle(r){
 const date=new Date(r.date).toLocaleDateString('en-GB',{dateStyle:'long',timeZone:'UTC'})
 return `<article class="report">
 <div class="mast"><div class="wrap"><time class="label" datetime="${r.date}">${date}</time>
 <h1>${esc(r.title)}</h1></div></div>
 ${r.report.map(s=>`<section><h2>${esc(s.heading)}</h2>
 ${s.blocks.map(renderBlock).join('\n')}</section>`).join('\n')}
 </article>`
}
