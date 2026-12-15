import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const logo=readFileSync('src/wordmark.svg','utf8')
// Change the cache key when the CSS changes, independent of checkout line endings.
const cssVersion=createHash('sha256').update(readFileSync('public/assets/site.css','utf8').replaceAll('\r\n','\n')).digest('hex').slice(0,12)
export const origin=process.env.SITE_URL||'https://ma-mar-itan.github.io/invarith-website/'
if(!origin.endsWith('/'))throw Error('SITE_URL needs a trailing slash')
export const pages=[
 ['index.html','Home','Invarith is an R&D startup advancing decentralized swarm learning. Discover how independent computers can contribute to a shared model.'],
 ['how-we-work.html','The lab','How Invarith chooses research questions, designs comparisons and evaluates evidence in decentralized machine learning.'],
 ['areas-of-research.html','Research','Explore decentralized swarm learning through an example and questions about device speeds, communication delays and local data.'],
 ['research-log.html','Research Log','Invarith’s experiment notes on decentralized learning, including methods, evidence, limitations and positive, negative or inconclusive results.'],
 ['white-papers.html','White Papers','White papers from Invarith on decentralized machine learning.'],
 ['projects.html','Projects','Public projects from Invarith, including experiments and prototypes.'],
 ['contact.html','Looking for Invarith?','Find the lab and its research.'],
 ['404.html','Page not found','Return to Invarith.']
]
export const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const arrow='<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 10h15m-7-7 7 7-7 7"/></svg>'
export const link=(url,title,cls='text-link')=>`<a class="${cls}" href="${esc(url)}">${esc(title)} ${arrow}</a>`
export function layout({file,title,description,body,noindex=false,parent}){
 const base=file==='404.html'?new URL(origin).pathname:file.includes('/')?'../':''
 const home=file==='index.html'
 const pageTitle=home?'Invarith — Decentralized swarm learning':title+' — Invarith'
 const canonical=origin+(home?'':file)
 const items=pages.slice(1,6).map(([path,label])=>`<a href="${base+path}"${path===file?' aria-current="page"':parent===path?' aria-current="location"':''}>${label}</a>`).join('')
 const brand=`<a class="brand" aria-label="Invarith home" href="${base}index.html">${logo}</a>`
 const header=`<header class="wrap">${brand}
 <button hidden class="menu" aria-expanded="false" aria-controls="site-nav" aria-label="Menu"><span></span><span></span></button>
 <nav aria-label="Main" id="site-nav">${items}</nav></header>`
 return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(pageTitle)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#041da9">
${noindex?'<meta name="robots" content="noindex">':'<link rel="canonical" href="'+canonical+'">'}
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(pageTitle)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${origin}assets/social.jpg">
<meta property="og:image:alt" content="Invarith. Many computers. One model.">
<meta property="og:url" content="${canonical}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${base}assets/favicon.svg">
<link rel="stylesheet" href="${base}assets/site.css?v=${cssVersion}">
<script defer src="${base}assets/site.js"></script>
${home?'<script defer src="assets/confluence.js"></script>':''}</head>
<body id="top" class="${home?'home':'inside'}">
<a href="#main" class="skip">Skip to content</a>
${home?'':`<div class="top">${header}</div>`}
<main id="main">${home?body.replace('<!--header-->',header):body}</main>
<footer><div class="wrap"><div>${brand}<p>Independent research in decentralized machine learning.</p></div>
<nav aria-label="Footer">${items}</nav><a class="back" href="#top">Back to top ↑</a></div></footer>
</body></html>`
}
export const mast=(label,title,lead='')=>`<section class="mast"><div class="wrap"><div class="label">${esc(label)}</div><h1>${esc(title)}</h1>${lead?`<p>${esc(lead)}</p>`:''}</div></section>`
export const section=(tag,title,copy,id='')=>`<section class="wrap section"${id?' id="'+id+'"':''}><div><div class="label">${esc(tag)}</div><h2>${esc(title)}</h2></div><div class="copy">${copy}</div></section>`
