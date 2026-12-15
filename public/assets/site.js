'use strict'
const header=document.querySelector('header')
const menu=header.querySelector('.menu')
const nav=header.querySelector('nav')
function setOpen(open){
 menu.setAttribute('aria-expanded',String(open))
 nav.classList.toggle('open',open)
}
menu.hidden=false
header.classList.add('interactive')
menu.addEventListener('click',()=>setOpen(menu.getAttribute('aria-expanded')!=='true'))
header.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){
   setOpen(false);menu.focus()
 }
})
nav.addEventListener('click',()=>setOpen(false))
const demo=document.querySelector('.example')
for(const button of document.querySelectorAll('.report figure button')){
 const plot=button.closest('figure').querySelector('.plot')
 button.hidden=false
 button.addEventListener('click',()=>{
  const large=plot.classList.toggle('large')
  button.setAttribute('aria-expanded',String(large))
  button.textContent=large?'Fit to page':'Enlarge figure'
  if(large)plot.focus({preventScroll:true})
 })
}
if(demo){
 const buttons=[...demo.querySelectorAll('.steps button')]
 const text=[...demo.querySelectorAll('.caption p')]
 const route=demo.querySelector('.transfer'),packet=route.querySelector('circle')
 const groups=[...demo.querySelectorAll('.cluster')]
 function show(i){
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
  text.forEach((t,j)=>t.hidden=j!==i)
  groups[1].setAttribute('transform',i===2?'rotate(45)':'rotate(0)')
  route.style.visibility=i===0?'hidden':'visible'
  route.setAttribute('transform',i===2?'translate(240 0)':'translate(0 0)')
  packet.getAnimations?.().forEach(a=>a.cancel())
  if(i&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
   packet.animate([{transform:'translateX(-68px)'},{transform:'translateX(73px)'}],{duration:460,easing:'ease-in-out',fill:'forwards'})
 }
 buttons.forEach((b,i)=>b.addEventListener('click',()=>show(i)))
 show(0);demo.querySelector('.steps').hidden=false
}
