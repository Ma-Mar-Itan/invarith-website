import {section,link} from './layout.mjs'
const groups=['A','B','C'].map((letter,i)=>{
 const dots=Array.from({length:157},(_,j)=>{
   const theta=2.399963*j+2.4*i
   const dist=3.2*Math.sqrt(j)
   const x=(Math.cos(theta)*dist*1.2).toFixed(2)
   const y=(Math.sin(theta)*dist*.82+9*Math.sin(.05*x+i)).toFixed(2)
   return `<circle cx="${x}" cy="${y}" r="${(1+1.6*((j*13)%17)/17).toFixed(1)}" fill="${j%4?'#b5ecff':'white'}" opacity="${.5+.5*((j*3)%11)/11}"/>`
 }).join('')
 return `<g transform="translate(${80+240*i} 105)"><g class="cluster">${dots}</g><text y="71">${letter}</text><text class="numbers" y="-61">${['1  7','2  5','3  8'][i]}</text></g>`
}).join('')
const example=`<section class="lesson" aria-labelledby="lesson-title"><div class="wrap">
 <div class="lesson-heading"><div><div class="label">Swarm learning</div><h2 id="lesson-title">Follow one update.</h2></div>
 <p>Imagine three computers learning to recognize handwritten digits. Each sees different handwriting. How could a correction learned on one computer help the others?</p></div>
 <div class="example">
 <div class="steps" hidden role="group" aria-label="Training steps">${['Train locally','Exchange updates','Combine and repeat'].map((v,i)=>`<button type="button" aria-pressed="${i===0}"><span>0${i+1}</span>${v}</button>`).join('')}</div>
 <svg viewBox="0 0 640 200" role="img" aria-label="Computers A, B and C each train on different examples of handwritten digits. A can pass an update to B, which can then share with C.">
 <g class="transfer"><path d="M122 105H277 M269 99L277 105L269 111" fill="none" stroke="#9cedff" stroke-width="2"/><circle cx="193" cy="105" r="5" fill="white"/><text x="199" y="81">Model update</text></g>${groups}</svg>
 <div class="caption" aria-live="polite" aria-atomic="true">
 <p>Each computer starts with a copy of the model and trains on its own examples.</p>
 <p>A sends B a proposed change to the model. In this example, the handwriting samples stay on A.</p>
 <p>B combines the incoming update with its own work. The next exchange can carry that contribution to C.</p>
 </div></div>
 <div class="lesson-end"><span>Illustrative example</span>${link('areas-of-research.html#questions','Explore the research questions')}</div>
 </div></section>`
export function home(recent){
 return `<section class="hero" aria-labelledby="claim">
 <picture class="poster"><source media="(max-aspect-ratio: 103/100)" srcset="assets/ribbon-portrait.webp"><img src="assets/ribbon.webp" alt="" fetchpriority="high"></picture>
 <canvas aria-hidden="true"></canvas><div class="shade"></div>
 <!--header-->
 <div class="intro"><h1 id="claim">Many computers.<br> One model.</h1>
 <p>Invarith is an R&amp;D startup advancing decentralized swarm learning.</p>
 ${link('how-we-work.html','Explore the lab','cta')}</div>
 <button hidden class="pause" aria-label="Pause animation"><i aria-hidden="true"></i><span>Pause</span></button>
 </section>${example}
 ${section('A research question','What if one computer learns faster than the others?',`<p>A faster computer can send more updates in the same amount of time. If it sees mostly one kind of handwriting, how much influence should those extra updates have?</p>${link('areas-of-research.html#uneven-speeds','How to test this idea')}`)}
 ${recent||section('The lab','How we work',`<p>At Invarith, we study what happens when independent computers learn together. We start with a question, define a comparison and use prototypes to test our assumptions.</p>${link('how-we-work.html','Meet the lab')}`)}`
}
