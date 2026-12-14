'use strict';
(()=>{
const {sin,cos,PI,sqrt,pow,abs,min,max,exp,floor,round,atan2,hypot}=Math, tau=2*PI;
function seed(n){return ()=> (n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296}

const T=tau,frac=x=>x-floor(x),clamp=x=>min(1,max(0,x));
// Confluence. Each agent keeps its own short steering maneuver. The network
// reads the resulting positions directly, including detours, on every frame.
function confluenceInput(){
 let last=-1,press=0,burst=-5,ox=0,oy=0
 return (o,t)=>{
   const {w,h,m}=o,reset=last<0||t<last
   if(reset){last=t;burst=-5}
   const dt=min(.08,t-last);last=t
   const x=o.mouseX??w*.76,y=o.mouseY??h*.56
   const radius=m?min(70,max(44,w*.135)):min(105,max(62,w*.074))
   const inside=m?y>h*.46:x>w*.43
   const tapped=(o.pulse||0)!==press
   if(tapped){press=o.pulse;ox=x;oy=y;burst=inside?t:-5}
   const snap=tapped&&o.freeze
   const age=t-burst
   const strength=age<.46?1:0
   return {dt,reset,snap,radius,x,y,hover:inside&&o.pointer?1:0,ox,oy,strength}
 }
}
function createConfluence(canvas){
 const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false})
 if(!gl)return null
 const vertex=`#version 300 es
 precision highp float;
 layout(location=0) in vec4 grain;
 layout(location=1) in vec4 strand;
 uniform vec4 frame; // CSS width, height, time, integrated flow
 layout(location=2) in vec4 memory;
 out vec4 nextMotion;
 out vec4 endpoint;
 uniform vec4 flow;  // pointer x,y, contact, radius
 uniform vec4 physics; // time step, tap strength, reset, frozen preview
 uniform vec4 scale; // scene scale, pixel ratio, mobile, density adjustment
 uniform vec2 origin;

 out vec3 tint;
 out vec2 axis;
 out float widthRatio;
 out float opacity;


 vec3 surface(float q,float lane,float layer,float spread,float t){
   float mobile=scale.z;
   float roll=layer*2.0943951;
   float w=q*.0047;
   float sweep=sin(w*1.29-t*.39+.50*sin(.46*t+w*.63));
   float edge=sin(w*.89-t*.34+roll+lane*1.7);
   float fold=w-t*.29+roll+.42*sin(w*1.45-t*.37+roll)+lane*(.90+.34*sweep);
   float amplitude=148.+35.*sin(w*.87-t*.41+roll)+19.*cos(w*1.75-t*.63);
   float x=amplitude*sin(fold)+lane*32.+spread+12.*sin(2.65*fold+lane+w);
   float z=cos(fold)*.84+edge*.16;
   float y=q+42.*z-29.*lane*edge;
   float spine=97.*sweep+30.*sin(w*2.1-.56*t+.58*lane)-23.*sin(w*1.6-t*.22+roll);
   x+=spine;
   vec2 p=vec2(y*.545+x,-y+.24*x);
   if(mobile>.5)p=vec2(y+x*.16,x*.83-y*.19);
   vec2 center=mix(vec2(.747,.56),vec2(.5,.783),mobile)*frame.xy;
   p=p*scale.x+center;
   return vec3(p,z);
 }
 void main(){
   float t=frame.z;
   bool linked=gl_VertexID<50140;
   float layer=strand.x;
   float lane=grain.y;
   float speed=.045+.009*sin(3.5*lane+layer*2.4)+.006*(linked?fract(lane*41.389):strand.y);
   float f=fract(grain.x+frame.w*speed);
   float q=(f-.5)*2020.+(linked?1.35*sin(strand.z*6.28+frame.z*1.54):0.);
   float drift=sin(t*.61+grain.w*10.+q*.006);
   float spread=grain.z*(1.+.12*drift);
   vec3 p=surface(q,lane,layer,spread,t);
   vec2 d=surface(q+3.,lane,layer,spread,t).xy-p.xy;
   axis=normalize(vec2(d.x,d.y)+vec2(.0001));
   nextMotion=vec4(0.);
   float response=0.;
   // Forecast where this particle's moving lane will take it. A following
   // particle can change its route long before the pointer is abreast of it.
   vec4 state=physics.z>.5?vec4(0.):memory;
   float R=flow.w;
   vec2 delta=p.xy-(physics.y>.0?origin:flow.xy);
   vec2 course=vec2(0.);
   float attention=.5+.5*sin(lane*16.+layer*2.+grain.x*2.);
   float personal=.48*strand.y+.52*attention;
   float horizon=.55+.28*personal;
   float speedLimit=R*.95;
   if((flow.z>.0||physics.y>.0)&&dot(delta,delta)<R*R*2.56){
     // Predict in screen space, accounting for the ribbon itself undulating.
     float futureQ=q+speed*2020.*horizon;
     float futureT=t+horizon;
     float futureSpread=grain.z*(1.+.12*sin(futureT*.61+grain.w*10.+futureQ*.006));
     vec2 path=surface(futureQ,lane,layer,futureSpread,futureT).xy-p.xy;
     float span=max(length(path),.001);
     vec2 heading=normalize(path+axis*4.);
     vec2 lateral=vec2(-heading.y,heading.x);
     float forward=-dot(heading,delta);
     float crossTrack=dot(lateral,delta);
     float sight=clamp(span+R*.44,R*.76,R*1.31);
     float clearance=R*(.24+.12*personal);
     // Preserve the chosen passing side while the lane crosses the pointer.
     float carry=dot(state.zw,lateral);
     float bias=R*(strand.z-.5)*.085;
     float side=carry>R*.038?1.:(carry<-R*.038?-1.:(crossTrack+bias>=0.?1.:-1.));
     float approach=1.-smoothstep(.13*sight,sight,forward);
     float behind=smoothstep(-.60*R,-.045*R,forward);
     float alignment=1.-smoothstep(.20*clearance,1.85*clearance,abs(crossTrack));
     float separation=clamp(clearance-side*crossTrack*.78,0.,clearance*1.55);
     float turn=approach*behind*alignment;
     course=lateral*(side*separation*turn);
     speedLimit=clamp(.79*span/horizon,.68*R,1.44*R);
   }
   // Re-plan continuously. Two time-based filters ease into the course and
   // limit lateral travel, including when the cursor suddenly changes position.
   if(dot(course,course)+dot(state,state)>.0001){
     float dt=physics.x;
     float agility=10.+personal*4.;
     vec2 plan=mix(state.zw,course,1.-exp(-agility*dt));
     vec2 stepToPlan=(plan-state.xy)*(1.-exp(-agility*dt));
     stepToPlan*=min(1.,speedLimit*dt/max(.00001,length(stepToPlan)));
     vec2 offset=state.xy+stepToPlan;
     if(physics.w>.5){offset=course;plan=course;}
     if(dot(offset,offset)+dot(plan,plan)>.0001){
       nextMotion=vec4(offset,plan);
       p.xy+=offset;
       response=clamp(length(offset)/(.41*R),0.,1.);
       axis=normalize(axis+stepToPlan/max(1.,R*dt*1.4));
     }
   }
   gl_Position=vec4(p.xy/frame.xy*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
   float face=clamp(.56+.46*p.z,0.,1.);
   float caustic=.5+.5*sin(lane*44.+q*.0036-t*.53+layer*4.7);
   float highlight=.5+.5*cos(q*.009-t*.75+layer*3.+lane*2.25);
   float glint=pow(highlight,5.);
   float height=.65+.35*smoothstep(0.,.32,p.y/frame.y);
   float mask=smoothstep(.43,.605,p.x/frame.x);
   if(scale.z>.5)mask=smoothstep(.46,.63,p.y/frame.y);
   float bright=pow(strand.w,6.);
   float light=(.53+.57*face)*(.66+.46*caustic+.45*glint);
   float opacityScale=smoothstep(0.,.09,min(f,1.-f))*height*mask;
   tint=mix(vec3(.11,.46,1.),vec3(.53,.93,1.),face);
   tint=mix(tint,vec3(.93,1.,1.),bright*.66+glint*.13);
   float sz=(1.7+2.14*grain.w+2.18*bright)*(.65+.48*face);
   float s=clamp(scale.x,.68,1.42);
   gl_PointSize=max(1.55,sz*s*scale.y*(1.+.34*response));
   widthRatio=.44+.19*grain.w+.2*bright;
   opacity=opacityScale*light*(.28+.76*bright)*scale.w*(linked?.82:1.);
   // Gracefully release links before the neighbors take different routes.
   float linkAlpha=opacityScale*light*(.043+.16*strand.z)*(.46+.54*strand.w);
   endpoint=vec4(p.xy,linkAlpha*(1.-smoothstep(.025,.37,response)),float(gl_VertexID%218));
 }
`
 const fragment=`#version 300 es
 precision highp float;
 in vec3 tint;
 in vec2 axis;
 in float widthRatio;
 in float opacity;
 out vec4 color;
 void main(){
   vec2 d=gl_PointCoord*2.-1.;
   vec2 p=vec2(dot(d,axis),dot(d,vec2(-axis.y,axis.x))/widthRatio);
   float r=dot(p,p);
   float a=opacity*exp(-2.65*r)*(1.-smoothstep(.64,1.,r));
   color=vec4(a*tint,a);
 }`
 // One instanced quad per pair of consecutive members of a small traveling group.
 const linkVertex=`#version 300 es
 precision highp float;
 layout(location=0) in vec4 a;
 layout(location=1) in vec4 b;
 uniform vec3 viewport;
 out float intensity;
 out float across;
 void main(){
   vec2 line=b.xy-a.xy;
   float distancePx=length(line);
   float strength=(1.-smoothstep(12.,22.,distancePx/viewport.z))*min(a.z,b.z);
   if(a.w>216.5||strength<.001){
      gl_Position=vec4(-2.,-2.,0.,1.);intensity=0.;across=0.;return;
   }
   across=gl_VertexID%2==0?-1.:1.;
   vec2 pos=gl_VertexID<2?a.xy:b.xy;
   pos+=vec2(-line.y,line.x)/max(.01,distancePx)*across*1.05;
   gl_Position=vec4(pos/viewport.xy*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
   intensity=strength*1.33;
 }`
 const linkFragment=`#version 300 es
 precision highp float;
 in float intensity;
 in float across;
 out vec4 color;
 void main(){
   float a=intensity*exp(-3.8*across*across);
   color=vec4(a*vec3(.48,.85,1.),a);
 }`
 function compile(type,src){
  const s=gl.createShader(type)
  gl.shaderSource(s,src);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  return s
 }
 const program=gl.createProgram()
 for(let sh of [compile(gl.VERTEX_SHADER,vertex),compile(gl.FRAGMENT_SHADER,fragment)]){
   gl.attachShader(program,sh);gl.deleteShader(sh)
 }
 gl.transformFeedbackVaryings(program,['nextMotion','endpoint'],gl.SEPARATE_ATTRIBS)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const loc={}
 for(let name of ['frame','flow','scale','origin','physics'])loc[name]=gl.getUniformLocation(program,name)
 let buffer=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
 for(let i=0;i<2;i++){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16)
 }
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.clearColor(0,0,0,0)
 const rng=seed(7162),count=155000,lines=230,steps=218,linked=lines*steps,data=new Float32Array(count*8)
 let p=0
 function push(x,y,scatter,size,layer,speed,spark,weight){
   data[p++]=x;data[p++]=y;data[p++]=scatter;data[p++]=size;data[p++]=layer
   data[p++]=speed;data[p++]=spark;data[p++]=weight
 }
 for(let i=0;i<count;i++){
   let layer=i%3,lane=rng()*2-1,loose=pow(rng(),8);lane+=.049*sin(lane*18.85+layer)
   let scatter=(rng()+rng()+rng()-1.5)*(2+loose*76)
   push(rng(),lane,scatter,rng(),layer,rng(),rng(),rng())
 }
 // Interleave the same visible grains into traveling groups. Neighboring grains
 // share cruising speed, while their timing and passing choices stay independent.
 p=0
 for(let j=0;j<lines;j++){
   const lane=(j%3?2*rng()-1:(j/lines)*2-1),layer=j%3,phase=rng()
   for(let n=0;n<steps;n++){
     push(frac(phase+(n+rng()*.26)/steps),lane,(rng()-.5)*1.2,rng(),layer,rng(),rng(),rng())
   }
 }
 gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
 const input=confluenceInput()
 const stores=[0,1].map(()=>{
   const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b)
   gl.bufferData(gl.ARRAY_BUFFER,count*16,gl.DYNAMIC_COPY)
   return b
 })
 const endpoints=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,endpoints)
 gl.bufferData(gl.ARRAY_BUFFER,count*16,gl.DYNAMIC_COPY)
 const linkProgram=gl.createProgram()
 for(let sh of [compile(gl.VERTEX_SHADER,linkVertex),compile(gl.FRAGMENT_SHADER,linkFragment)]){
   gl.attachShader(linkProgram,sh);gl.deleteShader(sh)
 }
 gl.linkProgram(linkProgram)
 if(!gl.getProgramParameter(linkProgram,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(linkProgram))
 const sizeLoc=gl.getUniformLocation(linkProgram,'viewport')
 const links=gl.createVertexArray()
 gl.bindVertexArray(links)
 for(let i=0;i<2;i++){
   gl.enableVertexAttribArray(i)
   gl.vertexAttribPointer(i,4,gl.FLOAT,false,16,16*i)
   gl.vertexAttribDivisor(i,1)
 }
 gl.bindVertexArray(null)
 gl.bindBuffer(gl.ARRAY_BUFFER,null)
 let read=0
 function render(o,t){
   const {w,h,m,ratio}=o
   const scale=m?min(w/598,h/1140):min(w/1370,h/768)
   const local=input(o,t)
   gl.viewport(0,0,canvas.width,canvas.height)
   gl.clear(gl.COLOR_BUFFER_BIT)
   gl.uniform4f(loc.frame,w,h,t,t)
   gl.uniform4f(loc.flow,local.x,local.y,local.hover,local.radius)
   gl.uniform4f(loc.physics,local.dt,local.strength,Number(local.reset),Number(local.snap))
   gl.uniform2f(loc.origin,local.ox,local.oy)
   const amount=m?74000:w<720?69000:count
   gl.uniform4f(loc.scale,scale,ratio,m?1:0,m?.98:w<720?1.04:1.)
   gl.bindBuffer(gl.ARRAY_BUFFER,stores[read])
   gl.enableVertexAttribArray(2)
   gl.vertexAttribPointer(2,4,gl.FLOAT,false,16,0)
   gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,stores[1-read])
   gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,1,endpoints)
   gl.beginTransformFeedback(gl.POINTS)
   gl.drawArrays(gl.POINTS,0,amount)
   gl.endTransformFeedback()
   gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,null)
   gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,1,null)
   gl.disableVertexAttribArray(2)
   read=1-read
   gl.useProgram(linkProgram)
   gl.uniform3f(sizeLoc,w,h,scale)
   gl.bindVertexArray(links)
   gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,linked-1)
   gl.bindVertexArray(null)
   gl.useProgram(program)
 }
 render.release=()=>{
   gl.deleteVertexArray(links);gl.deleteProgram(linkProgram);gl.deleteBuffer(endpoints)
   gl.deleteProgram(program);gl.deleteBuffer(buffer);stores.forEach(b=>gl.deleteBuffer(b))
 }
 return render
}


// Canvas fallback samples the same three surfaces along narrow, moving streamlines.
function flowCanvas(o){
 const {w,h,m,c}=o,k=m?min(w/598,h/1140):min(w/1370,h/768)
 const r=seed(71),n=m?108:189,segments=100
 const streams=Array.from({length:n},(_,i)=>{
   let lane=r()*2-1
   lane+=.049*sin(lane*18.85+i%3)
   const group=m?116:171,phase=r()
  return {lane,roll:T*(i%3)/3,speed:.045+.009*sin(3.5*lane+i%3*2.4)+.006*r(),
    particles:Array.from({length:group},(_,j)=>[frac(phase+(j+.21*r())/group),(r()-.5)*(2+pow(r(),8)*61),r(),0,0,0,0,r(),r(),0,0,0,0]),light:r()}
 })
 const X=new Float32Array(segments+1),Y=X.slice(),D=X.slice()
 const input=confluenceInput()
 function ease(a,b,v){let f=clamp((v-a)/(b-a));return f*f*(3-2*f)}
 const edge=m?c.createLinearGradient(0,0,0,h):c.createLinearGradient(0,0,w,0)
 edge.addColorStop(m?.45:.43,'#0000');edge.addColorStop(m?.63:.61,'#000')
 return now=>{
   const t=now,f=now,{dt,reset,snap,radius,x:mx,y:my,hover,ox,oy,strength}=input(o,t)
   const rr=radius*radius
   c.globalCompositeOperation='lighter'
   for(let {lane,roll,speed,particles,light} of streams){
    c.beginPath()
    for(let j=0;j<=segments;j++){
     let q=(j/segments-.5)*2020,u=q*.0047
     let sweep=sin(u*1.29-t*.39+.5*sin(.46*t+u*.63)),edge=sin(u*.89-t*.34+roll+lane*1.7)
     let fold=u-t*.29+roll+.42*sin(u*1.45-t*.37+roll)+lane*(.90+.34*sweep)
     let amplitude=148+35*sin(u*.87-t*.41+roll)+19*cos(u*1.75-t*.63)
     let x=amplitude*sin(fold)+lane*32+12*sin(2.65*fold+lane+u),z=cos(fold)*.84+edge*.16
     let y=q+42*z-29*lane*edge
     x+=97*sweep+30*sin(u*2.1-.56*t+.58*lane)-23*sin(u*1.6-t*.22+roll)
     let a=m?w*.5+(y+x*.16)*k:w*.747+(y*.545+x)*k,b=m?h*.783+(x*.83-y*.19)*k:h*.56+(-y+.24*x)*k
     X[j]=a;Y[j]=b;D[j]=z
    }

    c.beginPath()
    for(let part of particles){
      const p=part[0],scatter=part[1],size=part[2]
      let v=frac(p+f*speed)*segments,j=floor(v),u=v-j
      let x=X[j]+u*(X[j+1]-X[j])+(m?.19:1)*scatter*k,y=Y[j]+u*(Y[j+1]-Y[j])+(m?1:.22)*scatter*k
      let s=(.8+size*1.21)*(.94+D[j]*.38)*max(k,.66)
      if(reset)part.fill(0,3,7)
      const dx=x-(strength?ox:mx),dy=y-(strength?oy:my)
      const attention=.5+.5*sin(lane*16+roll+p*2),personal=.48*part[7]+.52*attention
      const horizon=.55+.28*personal
      let gx=0,gy=0,limit=.95*radius
      if((hover||strength)&&dx*dx+dy*dy<rr*2.56){
        const q=(v/segments-.5)*2020+speed*2020*horizon,u=q*.0047,ft=t+horizon
        const sweep=sin(u*1.29-ft*.39+.5*sin(.46*ft+u*.63)),edge=sin(u*.89-ft*.34+roll+lane*1.7)
        const fold=u-ft*.29+roll+.42*sin(u*1.45-ft*.37+roll)+lane*(.9+.34*sweep)
        const amplitude=148+35*sin(u*.87-ft*.41+roll)+19*cos(u*1.75-ft*.63)
        const z=cos(fold)*.84+edge*.16
        const fx=amplitude*sin(fold)+lane*32+12*sin(2.65*fold+lane+u)+97*sweep+30*sin(u*2.1-ft*.56+.58*lane)-23*sin(u*1.6-ft*.22+roll)+scatter
        const fy=q+42*z-29*lane*edge
        let ax=(m?w*.5+(fy+fx*.16)*k:w*.747+(fy*.545+fx)*k)-x
        let ay=(m?h*.783+(fx*.83-fy*.19)*k:h*.56+(-fy+.24*fx)*k)-y
        const span=max(.001,hypot(ax,ay));ax/=span;ay/=span
        const along=-dx*ax-dy*ay,cross=dy*ax-dx*ay
        const sight=min(radius*1.31,max(.76*radius,span+.44*radius))
        const clearance=radius*(.24+.12*personal)
        const carry=-ay*part[5]+ax*part[6]
        const side=abs(carry)>radius*.038?Math.sign(carry):cross+radius*(part[8]-.5)*.085>=0?1:-1
        const gain=(1-ease(.13*sight,sight,along))*ease(-.60*radius,-.045*radius,along)*(1-ease(.20*clearance,1.85*clearance,abs(cross)))
        const separation=side*min(clearance*1.55,max(0,clearance-side*cross*.78))*gain
        gx=-ay*separation;gy=ax*separation
        limit=min(radius*1.44,max(.68*radius,.79*span/horizon))
      }
      let turn=0
      if(gx||gy||part[3]||part[4]||part[5]||part[6]){
        const gain=1-exp(-(10+personal*4)*dt)
        part[5]+=gain*(gx-part[5]);part[6]+=gain*(gy-part[6])
        const sx=(part[5]-part[3])*gain,sy=(part[6]-part[4])*gain
        const speedGate=min(1,limit*dt/max(.00001,hypot(sx,sy)))
        part[3]+=sx*speedGate;part[4]+=sy*speedGate
        if(snap){part[3]=part[5]=gx;part[4]=part[6]=gy}
        if(part[3]**2+part[4]**2+part[5]**2+part[6]**2<=.0001)part.fill(0,3,7)
        turn=clamp(hypot(part[3],part[4])/(.41*radius))
        x+=part[3];y+=part[4];s*=1+.34*turn
      }
      part[9]=x;part[10]=y;part[11]=turn;part[12]=s
    }
    // Links use the two current centers, never a line along the reference curve.
    c.beginPath()
    for(let j=1;j<particles.length;j++){
      const a=particles[j-1],b=particles[j]
      if(a[11]>.18||b[11]>.18||(a[9]-b[9])**2+(a[10]-b[10])**2>(k*25)**2)continue
      c.moveTo(a[9],a[10]);c.lineTo(b[9],b[10])
    }
    c.lineWidth=.75;c.strokeStyle='#8bdfff';c.globalAlpha=.08+.16*light;c.stroke()
    c.beginPath()
    for(let part of particles){
      let s=part[12];c.rect(part[9]-s*.5,part[10]-s*.5,s,s)
    }
    c.fillStyle=light>.75?'#ddffff':'#7ce2ff';c.globalAlpha=.24+light*.52;c.fill()
   }
   c.globalAlpha=1;c.globalCompositeOperation='destination-in';c.fillStyle=edge;c.fillRect(0,0,w,h)
 }
}

// Mount the renderer only on the home page.
const hero=document.querySelector('.hero')
let canvas=hero.querySelector('canvas'),gpu,ctx,draw,model,visible=true,ready=false
const control=hero.querySelector('.pause'),motion=matchMedia('(prefers-reduced-motion: reduce)')
let elapsed=2.4,previous=0,ticket=0,touch=null,slow=0,quality=1
let paused=motion.matches
try { paused=paused||sessionStorage.getItem('invarith.pause')==='1' } catch {}
function animate(stamp){
 ticket=0
 if(!visible||document.hidden||paused||!ready)return
 const delta=previous?stamp-previous:0
 if(delta>0&&delta<7.5){schedule();return}
 previous=stamp
 elapsed+=min(.06,delta*.001)
 slow=delta>34?slow+1:max(0,slow-1)
 if(slow>54&&quality>.58){quality*=.76;slow=0;resize()}
 paint();schedule()
}
function schedule(){
 if(!paused&&ready&&visible&&!document.hidden&&!ticket)ticket=requestAnimationFrame(animate)
}
function reconcile(){
 previous=0
 if(ticket)cancelAnimationFrame(ticket)
 ticket=0
 control.querySelector('span').textContent=paused?'Play':'Pause'
 control.setAttribute('aria-label',paused?'Play animation':'Pause animation')
 control.classList.toggle('still',paused)
 if(model)model.pointer=false
 schedule()
}
function stop(){
 ready=false
 canvas.hidden=true
 control.hidden=true
 hero.classList.remove('rendered')
 reconcile()
}
function paint(){
 if(!ready)return
 try{
  if(gpu)gpu(model,elapsed)
  else{
   ctx.save()
   ctx.setTransform(model.ratio,0,0,model.ratio,0,0)
   ctx.clearRect(0,0,model.w+1,model.h+1)
   draw(elapsed)
   ctx.restore()
  }
  hero.classList.add('rendered')
 }catch{stop()}
}
function resize(){
 const w=hero.clientWidth,h=hero.clientHeight
 if(!w||!h||(!gpu&&!ctx))return
 const ratio=quality*min(max(devicePixelRatio,gpu?1.5:1),gpu?2.5:2,3360/w,2750/h)
 if(model&&model.w===w&&model.h===h&&model.ratio===ratio)return
 canvas.width=round(w*ratio);canvas.height=round(h*ratio)
 model={c:ctx,w,h,ratio,m:w/h<1.03}
 if(ctx)draw=flowCanvas(model)
 ready=true;paint();control.hidden=!ready;reconcile()
}
function fallback(){
 const next=canvas.cloneNode(false)
 canvas.replaceWith(next);canvas=next;model=null;gpu=null
 ctx=canvas.getContext('2d')
 if(!ctx){stop();return}
 resize()
}
function locate(e){
 const box=canvas.getBoundingClientRect()
 model.mouseX=e.clientX-box.left;model.mouseY=e.clientY-box.top
}
function leave(){if(model)model.pointer=false;touch=null}
hero.addEventListener('pointermove',e=>{
 if(paused||!model)return
 if(e.target!==canvas){leave();return}
 if(touch&&hypot(touch.x-e.clientX,touch.y-e.clientY)>9)touch=null
 if(e.pointerType==='touch')return
 locate(e);model.pointer=true
})
hero.addEventListener('pointerdown',e=>{if(e.target===canvas&&e.isPrimary&&e.button===0)touch={x:e.clientX,y:e.clientY}})
hero.addEventListener('pointerup',e=>{
 if(e.target===canvas&&!paused&&model&&touch&&e.isPrimary&&hypot(touch.x-e.clientX,touch.y-e.clientY)<9){
  locate(e);model.pulse=(model.pulse||0)+1
 }
 touch=null
})
for(const e of ['pointerleave','pointercancel'])hero.addEventListener(e,leave)
window.addEventListener('blur',leave)
document.addEventListener('visibilitychange',reconcile)
control.addEventListener('click',()=>{
 paused=!paused
 try{sessionStorage.setItem('invarith.pause',paused?'1':'0')}catch{}
 reconcile()
})
motion.addEventListener('change',e=>{if(e.matches){paused=true;reconcile()}})
try{
 try{gpu=createConfluence(canvas)}catch{gpu=null}
 if(!gpu)fallback()
 else{canvas.addEventListener('webglcontextlost',fallback,{once:true});resize()}
 new ResizeObserver(resize).observe(hero)
 new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;reconcile()}).observe(hero)
}catch{stop()}
})()
