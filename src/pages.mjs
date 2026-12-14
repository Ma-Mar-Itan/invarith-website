import {mast,section,link} from './layout.mjs'

export const lab=mast('Invarith','The lab','Invarith is an independent research group studying how computers can train models together.')+
section('01 / Question','Choose a question.',`<p>Suppose three computers are learning to read handwriting. One computer can train ten times faster than either of its neighbors. Should it get ten times as much say in what the group learns?</p>
<p>That question gives us something concrete to look for. If we change only the speed of one computer, does the model get better at reading that computer’s handwriting and worse at reading the others’?</p>`)+
section('02 / Method','Design the comparison.',`<p>First, we need a point of reference. In a prototype, we could give all three computers the same speed. Then we could speed up one computer while keeping the starting model, examples and total number of updates fixed.</p>
<p>We’d count how many updates each computer contributes and check the model against handwriting it hasn’t seen before.</p>`)+
section('03 / Evidence','Decide what the evidence supports.',`<p>An average score can hide a tradeoff. We’d also want to know which digits became easier to read, which became harder and how much those numbers varied across runs.</p>
<p>Even a consistent pattern in this example would leave a question open. Would it hold if the computers also lost contact with each other?</p>${link('areas-of-research.html','Read our research')}`)

export const questions=[
 ['uneven-speeds','Can faster machines dominate the shared result?',
 'A fast computer can send more updates. If it also sees a distinctive style of handwriting, the model might become especially good at recognizing that style.',
 'Change the relative training speeds while keeping the data split and total number of updates fixed.',
 'Count each computer’s share of the updates. Compare accuracy on the same unseen samples, grouped by handwriting style.'],
 ['intermittent-links','How useful is a late update?',
 'While an update is in transit, its recipient keeps learning. A correction that helped an earlier copy of the model might no longer help the current one.',
 'Deliver the same scheduled messages immediately in one run and with controlled delays in another.',
 'Record the age of each update when it arrives and track errors on a separate set of examples over time.'],
 ['local-data','What if one computer sees almost all the sevens?',
 'A model could perform well on average while struggling with a digit that only one computer sees regularly.',
 'Use the same set of examples twice. First distribute each digit evenly, then concentrate most sevens on one computer.',
 'Compare the fraction of sevens recognized correctly alongside the scores for every other digit and the overall average.']
]
export function research(related){
 return mast('Research','Decentralized swarm learning','How can a group of computers train a shared model when each machine sees different examples, works at a different speed and connects at different times?')+
 `<nav class="wrap index" aria-label="On this page"><a href="#how-it-works">How it works</a><a href="#questions">Open questions</a><a href="#evaluation">How to evaluate an answer</a></nav>`+
 section('01 / Mechanism','How it works',`<p>Each computer trains a local copy of a model. As the computers exchange updates, a pattern learned on one machine can influence the others. The copies can differ at any given moment and still be working toward the same goal.</p>
 <figure><div class="diagram"><div><b>A</b>Trains on handwritten ones and sevens.</div><div><b>B</b>Adjusts its local model using A’s update and its own examples.</div><div><b>C</b>Receives B’s next update.</div></div>
 <figcaption>An illustrative exchange. Each arrow carries a proposed change to the model.</figcaption></figure>
 <p>Imagine that A learns to distinguish a crossed seven from a one. In this example, computers send changes directly to one neighbor at a time. B can learn from A’s correction before passing an update of its own to C.</p>
 <p>The handwriting stays on each computer in this example. Whether updates themselves reveal information about the handwriting is a separate question.</p>`,'how-it-works')+
 section('02 / Questions','Open questions',`<p>Here are three ways to test what happens when the computers have different resources or different data. These are proposed comparisons.</p>
 ${questions.map(([id,title,desc,test,measure])=>`<section class="question" id="${id}"><h3><a href="#${id}">${title}</a></h3><p>${desc}</p><h4>Possible comparison</h4><p>${test}</p><h4>What to measure</h4><p>${measure}</p>${related(id)}</section>`).join('')}`,'questions')+
 section('03 / Evaluation','How to evaluate an answer',`<p>Start with the baseline. Which model did each computer start with, what examples did it see and how often could it communicate? Matching the number of updates answers a different question from matching the time available.</p>
 <p>Record the hardware, network conditions and total data exchanged. Repeat the comparison with different starting weights and data splits. Report the range of outcomes alongside the average so readers can judge how much the answer depends on the setup.</p>${link('how-we-work.html','How the lab works')}`,'evaluation')
}
export function recovery(missing,base){
 return mast(missing?'Error 404':'Invarith',missing?'Page not found.':'Looking for Invarith?')+
 `<div class="wrap recovery">${link(base+'index.html','Go to the homepage')}${link(base+'how-we-work.html','Explore the lab')}${link(base+'areas-of-research.html','Read our research')}</div>`
}
