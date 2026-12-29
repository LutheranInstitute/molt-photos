/* #attentionisallyouneed · Yael Méndez · code MIT · OSW edition: self-hosted, no CDN, no vendor-only APIs */
(function(){
const ball=document.getElementById('ball'),mark=document.getElementById('mark');
if(!(function(){let ok=false;try{const c=document.createElement('canvas');ok=!!(window.THREE&&(c.getContext('webgl')||c.getContext('experimental-webgl')))}catch(e){}
 if(!ok){document.getElementById('stage').style.display='none';document.getElementById('basic').style.display='block';document.documentElement.style.cssText='overflow:auto;height:auto';document.body.style.cssText='display:block;overflow:auto;height:auto';return false}return true})())return;
const go=()=>{
{const lk=document.createElement('link');lk.rel='icon';lk.href=ball.src;document.head.appendChild(lk)}
mark.src=ball.src;
let _s=20261229;const rnd=()=>{_s=_s+0x6D2B79F5|0;let t=Math.imul(_s^_s>>>15,1|_s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const T=38,CY=0x3df0ff,GD=0xffc24a,GR=0x9bff4a,PU=0xb06cff,OR=0xff8a2a,GG=0x00ff9d;
const MONO='"JetBrains Mono",ui-monospace,monospace';
const cl=x=>Math.min(1,Math.max(0,x)),ss=x=>{x=cl(x);return x*x*(3-2*x)},eo=x=>1-Math.pow(1-cl(x),3);
const hex=c=>'#'+c.toString(16).padStart(6,'0');
const st=document.getElementById('stage'),cv=document.getElementById('c');
const R=new THREE.WebGLRenderer({canvas:cv,antialias:true});R.setClearColor(0);
const S=new THREE.Scene();S.fog=new THREE.FogExp2(0,.02);
const cam=new THREE.PerspectiveCamera(50,9/16,.1,300);
S.add(new THREE.AmbientLight(0x88aabb,.9));
const L1=new THREE.PointLight(CY,1.6,40);L1.position.set(0,2,6);S.add(L1);
const L2=new THREE.PointLight(GD,1.2,40);L2.position.set(2,-2,6);S.add(L2);
function fit(){const s=Math.min(innerWidth,innerHeight*9/16);st.style.width=s+'px';st.style.height=s*16/9+'px';st.style.setProperty('--u',s/100+'px');R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.setSize(s,s*16/9,false)}
addEventListener('resize',fit);fit();

function cvs(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));return new THREE.CanvasTexture(c)}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
const aeTex=col=>cvs(256,256,g=>{g.shadowColor=col;g.shadowBlur=40;g.fillStyle=col;g.font='700 170px '+MONO;g.textAlign='center';g.textBaseline='middle';g.fillText('æ',128,132);g.fillText('æ',128,132)});
const glowTex=cvs(128,128,g=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(61,240,255,.9)');r.addColorStop(1,'rgba(61,240,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128)});
const sprite=(tex,s,op=1)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false}));m.scale.set(s,s,1);return m};
const grp=()=>{const g=new THREE.Group();S.add(g);return g};
function saucer(sc){const g=new THREE.Group();
 const hull=new THREE.Mesh(new THREE.SphereGeometry(1,28,14),new THREE.MeshStandardMaterial({color:0x8fb3c2,metalness:.5,roughness:.3,emissive:0x0a2a33}));hull.scale.set(1,.24,1);g.add(hull);
 const dome=new THREE.Mesh(new THREE.SphereGeometry(.5,20,10,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0x66f0ff,transparent:true,opacity:.55,emissive:0x1a8a99}));dome.position.y=.15;g.add(dome);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.98,.035,8,48),new THREE.MeshBasicMaterial({color:GD}));ring.rotation.x=Math.PI/2;ring.position.y=-.02;g.add(ring);
 const gl=sprite(glowTex,2.6,.8);gl.position.y=-.35;g.add(gl);g.scale.setScalar(sc);return g}

/* stars + floor */
{const n=1200,p=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=(rnd()-.5)*90;p[i*3+1]=(rnd()-.4)*80;p[i*3+2]=-90+rnd()*98}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));
 S.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xcff,size:.22,transparent:true,opacity:.85,fog:false})))}
const floor=new THREE.Group();{const v=[];for(let x=-40;x<=40;x+=2)v.push(x,0,-80,x,0,8);for(let z=-80;z<=8;z+=2)v.push(-40,0,z,40,0,z);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
 floor.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x2fd6c0,transparent:true,opacity:.38})))}
floor.position.y=-4;S.add(floor);

/* G0 title */
const G0=grp();const core0=sprite(aeTex(hex(GD)),5,.9);core0.position.set(0,1.2,-8);G0.add(core0);
const fly=saucer(1);G0.add(fly);

/* G1 tokens + attention */
const G1=grp();
const TK=[['attention',4312],['is',318],['all',439],['you',345],['need',2105]],newSlot=[4,3,0,1,2],slotY=k=>2-k*1.1;
function chip(txt,id,col){const t=cvs(320,160,g=>{g.fillStyle='rgba(4,16,20,.88)';rr(g,8,8,304,144,22);g.fill();g.strokeStyle=col;g.lineWidth=4;g.stroke();g.fillStyle='#e8fff6';g.font='700 46px '+MONO;g.textAlign='center';g.fillText(txt,160,86);g.fillStyle=col;g.font='28px '+MONO;g.fillText('#'+id,160,128)});
 return new THREE.Mesh(new THREE.PlaneGeometry(2,.95),new THREE.MeshBasicMaterial({map:t,transparent:true}))}
const chips=TK.map(([w,id],i)=>{const m=chip(w,id,i%2?hex(GD):hex(CY));G1.add(m);return m});
const arcs=[];for(let i=0;i<5;i++)for(let j=i+1;j<5;j++){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(36*3),3));
 const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:CY,transparent:true,opacity:0,blending:THREE.AdditiveBlending}));G1.add(l);arcs.push({i,j,g,l})}
const fr=(a,b,s)=>{const x=Math.sin(a*12.9898+b*78.233+s*37.7)*43758.5453;return x-Math.floor(x)};
const cA=new THREE.Color(CY),cB=new THREE.Color(GD),cT=new THREE.Color();
function upd1(t){const e=ss((t-8)/1.5),v=ss((t-5.6)/1);
 chips.forEach((c,k)=>{const a=ss((t-4.1-k*.12)/1.2),y0=slotY(k),y1=slotY(newSlot[k]);c.position.set(0,(y0+(y1-y0)*e)*a,0);c.material.opacity=a});
 arcs.forEach(({i,j,g,l})=>{const pi=chips[i].position,pj=chips[j].position,side=(i+j)%2?1:-1,dy=Math.abs(pi.y-pj.y),off=Math.min(1.3,.15+.22*dy);
  const w0=Math.pow(fr(i,j,0),2),w1=Math.pow(fr(i,j,5),2),w=w0+(w1-w0)*e,pos=g.attributes.position;
  for(let n=0;n<36;n++){const u=n/35,a=(1-u)*(1-u),b=2*u*(1-u),c=u*u,cx=side*(1+2*off),cy=(pi.y+pj.y)/2;
   pos.setXYZ(n,side*(a+c)+cx*b,pi.y*a+cy*b+pj.y*c,0)}
  pos.needsUpdate=true;cT.copy(cA).lerp(cB,w);l.material.color.copy(cT);l.material.opacity=v*(.1+.9*w)*(.75+.25*Math.sin(t*2.2+i+j))})}

/* G2 patches */
const G2=grp(),N=8,TS=.5;
const sauTex=cvs(512,512,g=>{let r=g.createRadialGradient(256,256,20,256,256,360);r.addColorStop(0,'#06222b');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(0,0,512,512);
 let b=g.createLinearGradient(0,320,0,512);b.addColorStop(0,'rgba(61,240,255,.55)');b.addColorStop(1,'rgba(61,240,255,0)');g.fillStyle=b;g.beginPath();g.moveTo(215,320);g.lineTo(297,320);g.lineTo(380,500);g.lineTo(132,500);g.fill();
 let h=g.createLinearGradient(0,210,0,320);h.addColorStop(0,'#d4f1f7');h.addColorStop(.5,'#4f8795');h.addColorStop(1,'#0c2c35');g.fillStyle=h;g.beginPath();g.ellipse(256,270,225,62,0,0,7);g.fill();
 g.fillStyle='rgba(130,245,255,.55)';g.strokeStyle='#bff';g.lineWidth=3;g.beginPath();g.ellipse(256,222,95,72,0,Math.PI,0);g.fill();g.stroke();
 g.strokeStyle='#ffb030';g.lineWidth=7;g.beginPath();g.ellipse(256,272,200,44,0,0,Math.PI);g.stroke();
 g.strokeStyle='#3df0ff';g.lineWidth=3;for(let k=0;k<3;k++){g.beginPath();g.ellipse(256,470,60+k*30,12+k*6,0,0,7);g.stroke()}
 g.fillStyle='#ffc24a';g.font='700 48px '+MONO;g.textAlign='center';g.fillText('æ',256,60)});
const tiles=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++){
 const gm=new THREE.PlaneGeometry(TS,TS),uv=gm.attributes.uv;for(let k=0;k<4;k++)uv.setXY(k,(i+uv.getX(k))/N,(N-1-j+uv.getY(k))/N);
 const m=new THREE.Mesh(gm,new THREE.MeshBasicMaterial({map:sauTex,transparent:true,side:2}));
 const ed=new THREE.LineSegments(new THREE.EdgesGeometry(gm),new THREE.LineBasicMaterial({color:CY,transparent:true,opacity:0}));m.add(ed);G2.add(m);
 tiles.push({m,ed,tx:(i-3.5)*TS,ty:(3.5-j)*TS,d:rnd()*2.2,sx:(rnd()-.5)*10,sy:(rnd()-.5)*14,sz:rnd()*8-3,rx:(rnd()-.5)*6,ry:(rnd()-.5)*6,idx:j*N+i})}
function upd2(t){const gap=1+.14*ss((t-14.8)/.8),r=(t-15.6)/2*64;
 tiles.forEach(o=>{const p=eo((t-11.4-o.d)/1.5),q=1-p;
  o.m.position.set(o.tx*gap*p+o.sx*q,o.ty*gap*p+o.sy*q,o.sz*q);o.m.rotation.set(o.rx*q,o.ry*q,0);o.m.material.opacity=cl(p*3);
  const d=o.idx-r,passed=o.idx<r;o.ed.material.color.setHex(passed?GD:CY);o.ed.material.opacity=ss((t-14.6)/.6)*.45+(passed?.5:0)+Math.exp(-d*d/8)*.6});
 G2.position.y=Math.sin(t*1.2)*.1}

/* G3 MCP */
const G3=grp(),core3=sprite(aeTex(hex(GD)),2.4,1);core3.position.set(0,.6,0);G3.add(core3);
const orb=[0,1,2].map(k=>{const s=saucer(.38);G3.add(s);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(90*3),3));
 const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:[CY,GD,GR][k],transparent:true,opacity:.8,blending:THREE.AdditiveBlending}));G3.add(l);return{s,g,k}});
const orbP=(k,t,v)=>{const w=.9+k*.15,ph=k*2.094;return v.set(Math.cos(w*t+ph)*1.7,.6+Math.sin(w*t*1.3+ph)*.9,Math.sin(w*t+ph)*1.4)};
function lock(col){const g=new THREE.Group(),bg=new THREE.BoxGeometry(1,.8,.25),body=new THREE.Mesh(bg,new THREE.MeshBasicMaterial({color:0x061a20}));
 body.add(new THREE.LineSegments(new THREE.EdgesGeometry(bg),new THREE.LineBasicMaterial({color:col})));g.add(body);
 const f=sprite(aeTex(hex(col)),.9,1);f.position.z=.2;g.add(f);
 const sh=new THREE.Group();sh.position.set(.3,.4,0);const arc=new THREE.Mesh(new THREE.TorusGeometry(.3,.07,8,24,Math.PI),new THREE.MeshBasicMaterial({color:col}));arc.position.x=-.3;sh.add(arc);g.add(sh);g.userData.sh=sh;return g}
const locks=[CY,0xdff6ff,GD].map((c,k)=>{const l=lock(c);l.position.set(-1.5+k*1.5,-2.7,0);l.scale.setScalar(.8);G3.add(l);
 const g=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(l.position.x,-2.2,0),new THREE.Vector3(0,.4,0)]);
 const ln=new THREE.Line(g,new THREE.LineBasicMaterial({color:c,transparent:true,opacity:0,blending:THREE.AdditiveBlending}));G3.add(ln);return{l,ln}});
const tv=new THREE.Vector3();
function upd3(t){const h=ss((t-18.4)/1);core3.material.opacity=h;core3.scale.setScalar(2.4*(1+.06*Math.sin(t*3)));
 orb.forEach(({s,g,k})=>{s.scale.setScalar(.38*ss((t-18.6-k*.3)/.8));s.position.copy(orbP(k,t,tv));s.rotation.z=Math.cos((.9+k*.15)*t)*.25;
  const p=g.attributes.position;for(let n=0;n<90;n++){orbP(k,t-n*.035,tv);p.setXYZ(n,tv.x,tv.y,tv.z)}p.needsUpdate=true});
 locks.forEach(({l,ln},k)=>{const e=ss((t-19.4-k*.9)/.6),sh=l.userData.sh;sh.position.y=.4+.2*e;sh.rotation.y=e*2.6;ln.material.opacity=e*.9*(.7+.3*Math.sin(t*6+k))})}

/* G4 signal */
const G4=grp();
{const sc=new THREE.Mesh(new THREE.PlaneGeometry(3.1,1.7),new THREE.MeshBasicMaterial({color:0x07140a}));sc.position.y=.35;G4.add(sc);
 const bz=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(3.3,1.9)),new THREE.LineBasicMaterial({color:0x4a4f4a}));bz.position.y=.35;G4.add(bz)}
const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(200*3),3));
const wave=new THREE.Line(wg,new THREE.LineBasicMaterial({color:GR}));wave.position.set(0,.35,.01);G4.add(wave);
const knobG=new THREE.Group();knobG.position.set(0,-2.55,0);G4.add(knobG);
{const k=new THREE.Mesh(new THREE.CylinderGeometry(1.25,1.25,.5,64),new THREE.MeshStandardMaterial({color:0x2a2c2e,metalness:.7,roughness:.35}));k.rotation.x=Math.PI/2;knobG.add(k);
 const tk=new THREE.Mesh(new THREE.BoxGeometry(.05,.5,.02),new THREE.MeshBasicMaterial({color:0xffb030}));tk.position.set(0,.75,.26);knobG.add(tk);
 for(let i=0;i<9;i++){const a=Math.PI*(.15+.7*i/8),m=new THREE.Mesh(new THREE.BoxGeometry(.04,.22,.02),new THREE.MeshBasicMaterial({color:i==4?0xffb030:GR}));m.position.set(Math.cos(a)*1.55,-2.55+Math.sin(a)*1.55,.1);m.rotation.z=a-Math.PI/2;G4.add(m)}
 const lamp=new THREE.Mesh(new THREE.SphereGeometry(.1,12,8),new THREE.MeshBasicMaterial({color:0xffa020}));lamp.position.set(-1.4,-.9,.1);G4.add(lamp)}
function upd4(t){const u0=t-24.5,pos=wg.attributes.position;
 for(let i=0;i<200;i++){const u=i/199;pos.setXYZ(i,-1.5+3*u,.7*Math.exp(-u*5)*Math.sin(u*40-u0*9)*ss(u0/.5),0)}pos.needsUpdate=true;knobG.rotation.z=-ss(u0/2.6)*.7}

/* G5 internet of agents */
const G5=grp(),NS=26,nodes=[];
for(let i=0;i<NS;i++){const y=1-2*(i+.5)/NS,r=Math.sqrt(1-y*y),a=i*2.39996;nodes.push(new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r).multiplyScalar(3.1));
 const s=saucer(.3);s.position.copy(nodes[i]);G5.add(s)}
const core5=sprite(aeTex(hex(GD)),2.2,.95);G5.add(core5);
const edges=[],ev=[],ec=[],pal=[CY,GG,PU,OR].map(c=>new THREE.Color(c));
for(let i=0;i<NS;i++)for(let j=i+1;j<NS;j++)if(nodes[i].distanceTo(nodes[j])<2.9){edges.push([i,j]);const c=pal[(i+j)%4];ev.push(...nodes[i].toArray(),...nodes[j].toArray());ec.push(c.r,c.g,c.b,c.r,c.g,c.b)}
{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(ev,3));g.setAttribute('color',new THREE.Float32BufferAttribute(ec,3));
 G5.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.55,blending:THREE.AdditiveBlending})))}
const NP=70,pg=new THREE.BufferGeometry(),pp=new Float32Array(NP*3),pe=[...Array(NP)].map(()=>[Math.floor(rnd()*edges.length),rnd(),.2+rnd()*.4]);
pg.setAttribute('position',new THREE.BufferAttribute(pp,3));G5.add(new THREE.Points(pg,new THREE.PointsMaterial({color:0xfff2c0,size:.14,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})));
function upd5(t){const e=ss((t-27.6)/1.2);G5.rotation.y=(t-27.5)*.22;G5.rotation.x=.25;G5.scale.setScalar(.3+.7*eo((t-27.5)/1.6));core5.scale.setScalar(2.2*(1+.07*Math.sin(t*3)));
 pe.forEach((q,n)=>{const [a,b]=edges[q[0]],u=(q[1]+t*q[2])%1;tv.copy(nodes[a]).lerp(nodes[b],u);pp.set([tv.x,tv.y,tv.z],n*3)});pg.attributes.position.needsUpdate=true}

/* captions */
const Q=[
[.3,3.9,'mid','<span class="hash h"></span>','#attentionisallyouneed'],
[1.6,3.9,'bot','<span class="sm">it’s a vision model world.</span>'],
[4.6,10.8,'top','<span class="hash">text → tokens</span><br><span class="sm">LLMs transform text to tokens.</span>'],
[8.2,10.8,'bot','<span class="h2">#allyouneedisattention</span>'],
[11.5,17.8,'top','<span class="hash">pixels → patches → tokens</span>'],
[13,17.8,'bot','<span class="sm">vision models read the world in patches.</span>'],
[18.5,24.2,'top','<span class="hash">#mcp</span>'],
[19,24.2,'p1','<span class="uri c1">ftp:// · file transfer</span>'],[19.9,24.2,'p2','<span class="uri c2">https:// · web</span>'],[20.8,24.2,'p3','<span class="uri c3">mcp:// · a2a</span>'],[22,24.2,'p4','<span class="uri c4">æ:/// · human intent</span>'],
[24.8,27.3,'top','<div class="big">Cambia de señal.<br>No de control.</div><div class="hash mt">&gt;_æ:</div>'],
[27.9,33,'top','<span class="hash">#internetofagents</span><br><span class="sm">The Internet of Things never arrived.<br>The Internet of Agents is already here.</span>'],
[30.4,33,'bot','<span class="h2">#agenticengineering</span>'],
[33.4,37.6,'mid','<div class="big end">American<br>Engineering.</div>'],
[34.6,37.6,'bot','<span class="sm">#attentionisallyouneed #allyouneedisattention<br>#mcp #agenticengineering #internetofagents</span><br><span class="sm gold">@yaelmendez · æ://motion-pictures</span>']
];
[[4,11,'01 / TOKENS'],[11,18,'02 / PATCHES'],[18,24.5,'03 / PROTOCOLS'],[24.5,27.5,'04 / SEÑAL'],[27.5,33,'05 / INTERNET OF AGENTS'],[33.4,37.6,'06 / OPENSOURCEWARE']].forEach(c=>Q.push([c[0]+.2,c[1],'chap','<span>'+c[2]+'</span>']));
const ES={' · file transfer':' · transferencia de archivos',' · human intent':' · intención humana','text → tokens':'texto → tokens','pixels → patches → tokens':'píxeles → parches → tokens','it’s a vision model world.':'es un mundo de modelos de visión.','LLMs transform text to tokens.':'Los LLM convierten texto en tokens.','vision models read the world in patches.':'los modelos de visión leen el mundo en parches.','tools · context · identity — one protocol':'herramientas · contexto · identidad — un protocolo','The Internet of Things never arrived.<br>The Internet of Agents is already here.':'El Internet de las Cosas nunca llegó.<br>El Internet de los Agentes ya está aquí.'};
let es=false;
const cues=document.getElementById('cues');
Q.forEach(q=>{const d=document.createElement('div');d.className='cue '+q[2];d.innerHTML=q[3];cues.appendChild(d);q.el=d;q.h=q[3]});
const setLang=()=>Q.forEach(q=>{if(q[4])return;let h=q.h;if(es)for(const k in ES)h=h.split(k).join(ES[k]);q.el.innerHTML=h});
const fade=document.getElementById('fade'),scrim=document.getElementById('scrim'),bar=document.getElementById('bar'),hint=document.getElementById('hint');
/* scene table: the one place that knows when things change. a=start (s), g=group shown */
const SC=[{a:0,g:0},{a:4,g:1},{a:11,g:2},{a:18,g:3},{a:24.5,g:4},{a:27.5,g:5},{a:33,g:5}];
const scOf=t=>{for(let i=SC.length-1;i>0;i--)if(t>=SC[i].a)return i;return 0};
const CUTS=[...SC.map(s=>s.a),T];
const G=[G0,G1,G2,G3,G4,G5];
function camAt(sc,t){const p=cam.position;let l=[0,0,0];
 if(sc==0){p.set(0,1.2,9-t*.5);l=[0,1,-8]}
 else if(sc==1){p.set(Math.sin(t*.4)*.5,.3,9.2);l=[0,.1,0]}
 else if(sc==2){p.set(Math.sin((t-11)*.45)*1.5,.2,8.6)}
 else if(sc==3){p.set(Math.sin(t*.3)*.5,.5,9.5);l=[0,-.3,0]}
 else if(sc==4){p.set(0,0,6)}
 else{p.set(0,.3,Math.min(14,10+(t-27.5)*.8))}
 cam.lookAt(l[0],l[1],l[2])}
function frame(t){
 const sc=SC[scOf(t)].g;
 G.forEach((g,i)=>g.visible=i==sc);floor.visible=sc<4;floor.position.z=(t*1.5)%2;
 if(sc==0){fly.position.set(-3.5+t*1.8,1.8+Math.sin(t*2)*.2,-4);fly.rotation.z=-.15;core0.scale.setScalar(4+t*.4)}
 if(sc==1)upd1(t);if(sc==2)upd2(t);if(sc==3)upd3(t);if(sc==4)upd4(t);if(sc==5)upd5(t);
 camAt(sc,t);R.render(S,cam);
 Q.forEach(q=>{const o=Math.min(1,cl((t-q[0])/.5),cl((q[1]-t)/.5));q.el.style.opacity=o;
  if(q[4]){q.el.firstChild.textContent=q[4].slice(0,Math.max(0,Math.floor((t-q[0])*15)))}});
 fade.style.opacity=Math.max(...CUTS.map(c=>cl(1-Math.abs(t-c)/.3)));
 scrim.style.opacity=ss((t-33)/1)*.8;bar.style.width=(t/T*100)+'%';hint.style.opacity=t<3?.6:0;mark.style.opacity=Math.min(1,cl((t-33.2)/.6),cl((37.6-t)/.5));if(rec)drawRec(t)}

/* synthesized score, driven by t */
let AC=null,out,padG,padLP,pad=[],snd=false,recDest=null,tAt=null;
function startAudio(){if(AC)return;AC=new (window.AudioContext||window.webkitAudioContext)();out=AC.createGain();out.gain.value=.55;out.connect(AC.destination);recDest=AC.createMediaStreamDestination();out.connect(recDest);
 padLP=AC.createBiquadFilter();padLP.type='lowpass';padLP.frequency.value=600;padG=AC.createGain();padG.gain.value=1;padG.connect(padLP);padLP.connect(out);
 [1,1.5,2].forEach((m,i)=>{const o=AC.createOscillator();o.type=i?'sine':'sawtooth';o.frequency.value=55*m;const g=AC.createGain();g.gain.value=i?.14:.05;o.connect(g);g.connect(padG);o.start();pad.push(o)})}
function blip(f,d=.15,type='sine',v=.2,dt=0){if(!AC||!snd)return;const n=(tAt??AC.currentTime)+dt,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,n);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g);g.connect(out);o.start(n);o.stop(n+d+.02)}
const ROOT=[55,65.4,49,73.4,55,55];
function setPad(t){const sc=SC[scOf(t)].g,n=AC.currentTime,r=ROOT[sc];[1,1.5,2].forEach((m,i)=>pad[i].frequency.setTargetAtTime(r*m,n,.5));padLP.frequency.setTargetAtTime(450+sc*260,n,.5)}
const EV=[];
[523,659,784,988,1175].forEach((f,k)=>EV.push([4.1+k*.12,()=>blip(f,.2,'triangle',.14)]));
EV.push([8,()=>{blip(200,.9,'sawtooth',.08);blip(400,.6,'sine',.12,.1)}]);
for(let i=0;i<14;i++){const f=300+rnd()*900;EV.push([11.4+i*.15,()=>blip(f,.06,'square',.05)])}
for(let i=0;i<16;i++)EV.push([15.6+i*.125,()=>blip(400+i*60,.08,'triangle',.1)]);
for(let k=0;k<3;k++)EV.push([19.4+k*.9,()=>{blip(880,.2,'square',.07);blip(1320,.25,'square',.07,.12)}]);
[19,19.9,20.8,22].forEach((a,i)=>EV.push([a,()=>blip([523,659,784,1047][i],.25,'triangle',.12)]));
EV.push([24.5,()=>{for(let n=0;n<6;n++)blip(220,.5,'sine',.28*Math.pow(.6,n),n*.16)}]);
for(let i=0;i<20;i++){const f=600+rnd()*1200;EV.push([27.8+i*.25,()=>blip(f,.12,'sine',.07)])}
EV.push([33.4,()=>[110,165,220,330].forEach((f,n)=>blip(f,2.6,'sine',.16,n*.05))]);
const snb=document.getElementById('snd'),lgb=document.getElementById('lng');
[snb,lgb].forEach(b=>b.addEventListener('pointerdown',e=>e.stopPropagation()));
snb.onclick=()=>{snd=!snd;if(snd){startAudio();AC.resume()}else if(AC)AC.suspend();snb.textContent=snd?'🔇 mute':'🔊 sound'};
lgb.onclick=()=>{es=!es;lgb.textContent=es?'ES':'EN';setLang()};
/* record · download · open source */
const RW=720,RH=1280,rc=document.createElement('canvas');rc.width=RW;rc.height=RH;const rx=rc.getContext('2d');
let rec=null,recT=0,chunks=[],blob=null,mime='',ext='webm';
const recB=document.getElementById('rec'),dlB=document.getElementById('dl'),srcB=document.getElementById('src');
function walk(n,cls,o){n.childNodes.forEach(c=>{if(c.nodeType==3){if(c.textContent)o.push({s:c.textContent,c:cls})}else if(c.tagName=='BR')o.push({br:1});else{if(c.tagName=='DIV'&&o.length)o.push({br:1});walk(c,c.className||cls,o)}})}
function sty(c,own){if(own=='chap')return[2.8,700,1,'#ffc24a'];if(c.indexOf('gold')>-1)return[3.4,400,1,'#ffc24a'];if(c.indexOf('uri')>-1)return[4.2,700,1,c.indexOf('c1')>-1?'#3df0ff':c.indexOf('c2')>-1?'#dff6ff':c.indexOf('c3')>-1?'#ffc24a':'#00ff9d'];if(c.indexOf('big')>-1)return[c.indexOf('end')>-1?10.5:9.5,700,0,c.indexOf('end')>-1?'#f2e6c4':'#e8fff6'];if(c.indexOf('h2')>-1)return[5,700,1,'#ffc24a'];if(c.indexOf('hash')>-1)return[5,700,1,'#00ff9d'];return[3.4,400,1,'#9fdde0']}
function drawRec(t){const u=RW/100;rx.globalAlpha=1;rx.drawImage(cv,0,0,RW,RH);
 const so=+scrim.style.opacity;if(so>0){const g=rx.createRadialGradient(RW/2,RH*.45,RW*.1,RW/2,RH*.45,RH*.6);g.addColorStop(0,'rgba(0,0,0,.85)');g.addColorStop(1,'rgba(0,0,0,.2)');rx.globalAlpha=so;rx.fillStyle=g;rx.fillRect(0,0,RW,RH)}
 rx.textAlign='center';rx.textBaseline='top';
 Q.forEach(q=>{const op=+q.el.style.opacity;if(!(op>.01))return;const tk=[];walk(q.el,q[2],tk);const L=[[]];tk.forEach(k=>k.br?L.push([]):L[L.length-1].push(k));
  const rows=L.filter(l=>l.length).map(l=>({t:l.map(k=>k.s).join(''),s:sty(l[0].c,q[2])}));
  const H=rows.reduce((a,r)=>a+r.s[0]*1.25*u,0);let y=q[2].length==2&&q[2][0]=='p'?RH*(.15+.045*(q[2][1]-1)):q[2]=='top'?RH*.09:q[2]=='chap'?RH*.052:q[2]=='mid'?RH*.38:RH*.95-H;
  rows.forEach(r=>{const[sz,w,mono,col]=r.s;rx.font=w+' '+sz*u+'px '+(mono?'"JetBrains Mono",monospace':'"Space Grotesk",sans-serif');rx.letterSpacing=q[2]=='chap'?'0.2em':'0px';rx.globalAlpha=op;
   rx.shadowColor=mono&&sz>4?col:'#000';rx.shadowBlur=(mono&&sz>4?3:2)*u;
   if(col=='#f2e6c4'){const g=rx.createLinearGradient(RW*.2,0,RW*.8,0);g.addColorStop(0,'#e8fff6');g.addColorStop(1,'#ffc24a');rx.fillStyle=g}else rx.fillStyle=col;
   rx.fillText(r.t,RW/2,y);y+=sz*1.25*u})});
 rx.shadowBlur=0;rx.globalAlpha=+mark.style.opacity;if(rx.globalAlpha>0)rx.drawImage(ball,RW*.4,RH*.21,RW*.2,RW*.2);rx.globalAlpha=+fade.style.opacity;rx.fillStyle='#000';rx.fillRect(0,0,RW,RH);rx.globalAlpha=1}
function startRec(){if(!window.MediaRecorder){recB.textContent='no recorder';return}
 if(!snd){snd=true;startAudio();AC.resume();snb.textContent='🔇 mute'}
 mime=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/webm;codecs=vp9,opus','video/webm'].find(m=>MediaRecorder.isTypeSupported(m))||'';ext=mime.indexOf('mp4')>-1?'mp4':'webm';
 const vs=rc.captureStream(30);if(recDest)recDest.stream.getAudioTracks().forEach(a=>vs.addTrack(a));
 chunks=[];dlB.hidden=true;rec=new MediaRecorder(vs,mime?{mimeType:mime,videoBitsPerSecond:6e6}:{videoBitsPerSecond:6e6});
 rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
 rec.onstop=()=>{blob=new Blob(chunks,{type:mime||'video/webm'});rec=null;recB.textContent='● rec';recB.classList.remove('on');dlB.hidden=false;dlB.textContent='↓ '+ext+' · '+(blob.size/1048576).toFixed(1)+' MB'};
 t=0;paused=false;recT=0;rec.start(250);recB.classList.add('on')}
const save=(name,b)=>{const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000)};
const txt=p=>fetch(p).then(r=>{if(!r.ok)throw r.status;return r.text()});
const dataURL=p=>fetch(p).then(r=>{if(!r.ok)throw r.status;return r.blob()}).then(b=>new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(f.result);f.readAsDataURL(b)}));
const inl=s=>s.split('</scr'+'ipt').join('<\\/scr'+'ipt');
/* { } source: one self-contained HTML (page + css + js + three.js + fonts inlined), like the original single file */
async function bundle(){let h=await txt('index.html'),c=await txt('film.css');
 for(const f of (c.match(/assets\/fonts\/[\w.-]+\.woff2/g)||[]))c=c.split(f).join(await dataURL(f));
 const b=await dataURL('assets/ball.webp'),[bo,th,fi]=await Promise.all(['boot.js','assets/three.min.js','film.js'].map(txt));
 h=h.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n?/,'').split('assets/ball.webp').join(b)
  .replace('<link rel="stylesheet" href="film.css">',()=>'<style>\n'+c+'</style>')
  .replace('<script src="boot.js"></script>',()=>'<script>'+inl(bo)+'</script>')
  .replace('<script src="assets/three.min.js"></script>',()=>'<script>'+inl(th)+'</script>')
  .replace('<script src="film.js"></script>',()=>'<script>\n'+inl(fi)+'</script>');return h}
[recB,dlB,srcB].forEach(b=>b.addEventListener('pointerdown',e=>e.stopPropagation()));
recB.onclick=()=>{rec?rec.stop():startRec()};
dlB.onclick=()=>{if(blob)save('attentionisallyouneed.'+ext,blob)};
srcB.onclick=async()=>{try{save('attentionisallyouneed.html',new Blob([await bundle()+'\n'],{type:'text/html'}))}catch(e){const a=document.createElement('a');a.href='index.html';a.download='attentionisallyouneed.html';document.body.appendChild(a);a.click();a.remove()}};
/* offline score for the MP4: same graph, scheduled on an OfflineAudioContext */
function renderAudio(sr){const oc=new OfflineAudioContext(2,Math.ceil(T*sr),sr),o=oc.createGain();o.gain.value=.55;o.connect(oc.destination);
 const lp=oc.createBiquadFilter();lp.type='lowpass';lp.frequency.value=600;const pgn=oc.createGain();pgn.connect(lp);lp.connect(o);
 const M=[1,1.5,2],os=M.map((m,i)=>{const x=oc.createOscillator();x.type=i?'sine':'sawtooth';x.frequency.value=55*m;const g=oc.createGain();g.gain.value=i?.14:.05;x.connect(g);g.connect(pgn);x.start(0);return x});
 SC.forEach(s=>{const r=ROOT[s.g];os.forEach((x,i)=>x.frequency.setTargetAtTime(r*M[i],s.a,.5));lp.frequency.setTargetAtTime(450+s.g*260,s.a,.5)});
 const sv=[AC,out,snd];AC=oc;out=o;snd=true;EV.forEach(([a,f])=>{tAt=a;f()});tAt=null;[AC,out,snd]=sv;return oc.startRendering()}
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches,EXPORT=/[?&]export=1/.test(location.search);
let t=RM?35:0,last=performance.now(),paused=RM;
if(RM)hint.textContent='reduced motion · tap to play';
if(EXPORT){document.documentElement.classList.add('export');window.ATT={T,frame,renderAudio,ready:true};return}
st.addEventListener('pointerdown',()=>{paused=!paused;hint.textContent=paused?'paused · tap to play':'tap · pause';if(AC&&snd)paused?AC.suspend():AC.resume()});
(function loop(now){const dt=Math.min(.1,(now-last)/1000);last=now;if(!paused){const p=t;t+=dt;if(t>=T)t-=T;if(snd)EV.forEach(([a,f])=>{if(t>=p?(a>p&&a<=t):(a>p||a<=t))f()})}
 if(rec){paused=false;recT+=dt;recB.textContent='■ '+Math.max(0,Math.ceil(T-recT))+'s';if(recT>=T&&rec.state=='recording')rec.stop()}if(paused)hint.style.opacity=.8;if(snd)setPad(t);frame(t);requestAnimationFrame(loop)})(performance.now());
};
const fl=['700 46px','400 28px'].map(w=>document.fonts.load(w+' "JetBrains Mono"')).concat(['500','700'].map(w=>document.fonts.load(w+' 10px "Space Grotesk"')));
Promise.race([Promise.all(fl),new Promise(r=>setTimeout(r,2500))]).catch(()=>{}).then(go);
})();
