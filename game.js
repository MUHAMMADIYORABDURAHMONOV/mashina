'use strict';
const $=s=>document.querySelector(s);
// nomi, narxi, tezligi, uzunligi, kabina balandligi, rang, spoyler
const CARS=[['Chevrolet Cobalt',0,34,4,.8,0xffffff],['Toyota Camry',800,38,4.4,.75,0x333a44],['Chevrolet Malibu',1000,39,4.5,.72,0x8899aa],['BMW M3',2000,46,4.3,.7,0x1d4ed8,1],['BMW M5',2800,48,4.6,.7,0x0f172a],['Mercedes-Benz C63',2600,46,4.4,.7,0xb8bec8],['Mercedes-Benz G-Class',3000,40,4.2,1.2,0x111111],['Audi A6',2200,43,4.5,.72,0x991b1b],['Audi R8',5000,54,4.2,.55,0xeeeeee,1],['Porsche 911',5500,55,4.1,.6,0xfacc15,1],['Porsche Cayenne',3500,44,4.4,1,0x166534],['Ferrari 488',7000,58,4.3,.5,0xdc2626,1],['Lamborghini Huracan',7500,60,4.3,.45,0x22c55e,1],['Toyota Supra',3200,50,4.1,.6,0xf97316,1],['Chevrolet Camaro',3000,49,4.5,.6,0xeab308]];
const DISCS=[0xd1d5db,0xfbbf24,0xef4444,0x38bdf8];
let S={wheels:{},spoil:{},coins:500,own:[0],car:0,colors:{},disc:0,races:[],drift:0,level:0,dist:0};
try{Object.assign(S,JSON.parse(localStorage.getItem('carGame')))}catch{}
const save=()=>{try{localStorage.setItem('carGame',JSON.stringify(S))}catch{}};

const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);document.body.prepend(renderer.domElement);
const camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.5,900);
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()});
const BOX=new THREE.BoxGeometry(1,1,1),CYL=new THREE.CylinderGeometry(1,1,1,14),SPH=new THREE.SphereGeometry(1,10,8),CONE=new THREE.ConeGeometry(1,1,8),mats={};
const mat=c=>mats[c]||(mats[c]=new THREE.MeshLambertMaterial({color:c}));
let scene,car,man,rivals,traffic,boxes,lights,smoke,skids,G,mode=-1,paused=true;
function mesh(g,c,x,y,z,sx,sy,sz,parent=scene){const m=new THREE.Mesh(g,mat(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m}
const flat=(x,z,w,d,c,y=0)=>mesh(BOX,c,x,y,z,w,.1,d);
function solid(x,z,w,d,h,c){mesh(BOX,c,x,h/2,z,w,h,d);boxes.push({x,z,w,d})}

const GEO={};
// yon profil: [uzunlik ulushi, balandlik]
const BODY={
 sedan:{low:[[-.5,.5],[-.5,1.05],[-.3,1.12],[.2,1.08],[.45,.92],[.5,.6]],top:[[-.32,1.05],[-.17,1.66],[.08,1.68],[.25,1.05]]},
 coupe:{low:[[-.5,.5],[-.5,1.08],[-.35,1.12],[.18,1.02],[.46,.8],[.5,.55]],top:[[-.38,1.05],[-.12,1.56],[.05,1.55],[.24,1]]},
 sport:{low:[[-.5,.5],[-.49,1.08],[-.25,1.12],[.12,.94],[.48,.62],[.5,.45]],top:[[-.28,1.02],[-.08,1.42],[.07,1.4],[.27,.86]]},
 suv:{low:[[-.5,.55],[-.5,1.28],[.22,1.28],[.47,1.12],[.5,.65]],top:[[-.48,1.22],[-.45,2.02],[.1,2.02],[.23,1.22]]}};
const typeOf=i=>[6,10].includes(i)?'suv':[8,11,12].includes(i)?'sport':[9,13,14].includes(i)?'coupe':'sedan';
function shape(key,pts,len,width,arches){
 if(GEO[key])return GEO[key];
 const p=new THREE.Shape();p.moveTo(pts[0][0]*len,pts[0][1]);pts.slice(1).forEach(q=>p.lineTo(q[0]*len,q[1]));
 if(arches){for(const z of[.32,-.32]){p.lineTo(z*len+.62,.45);p.absarc(z*len,.45,.62,0,Math.PI,false)}}
 const g=new THREE.ExtrudeGeometry(p,{depth:width,bevelThickness:.1,bevelSize:.08,bevelSegments:2,curveSegments:8});g.translate(0,0,-width/2);g.rotateY(-Math.PI/2);return GEO[key]=g;
}
function makeCar(i,color,tuned){
 const [,,,len,,base,wing]=CARS[i],c=color??base,type=typeOf(i),B=BODY[type],g=new THREE.Group();
 const style=tuned?S.wheels[i]??0:0,spoil=tuned?S.spoil[i]??(wing?2:0):wing?2:0,rim=tuned?DISCS[S.disc]:DISCS[0];
 mesh(shape(type+len+'l',B.low,len,1.95,true),c,0,0,0,1,1,1,g);
 mesh(shape(type+len+'g',B.top,len,1.65),0x14233b,0,0,0,1,1,1,g);
 const [,a,b]=B.top;mesh(BOX,c,0,Math.max(a[1],b[1])+.06,(a[0]+b[0])*len/2,1.72,.1,(b[0]-a[0])*len+.1,g);
 mesh(BOX,c,0,(a[1]+1)/2,(a[0]+b[0])*len/2,1.86,a[1]-1,.12,g);
 for(const x of[-.65,.65]){mesh(BOX,0xfff7c2,x,.74,len/2+.08,.45,.14,.08,g);mesh(BOX,0xff2222,x,.9,-len/2-.08,.5,.14,.08,g);mesh(BOX,c,x*1.7,1.2,len*.17,.3,.16,.2,g)}
 mesh(BOX,0x0b0b0b,0,.56,len/2+.07,.9,.22,.1,g);mesh(BOX,0x111111,0,.4,0,2,.16,len*.3,g);
 if(spoil){const y=[0,1.18,1.45,1.9][spoil]+(type==='suv'?.9:0),z=-len/2+.25;
  mesh(BOX,spoil===3?0x111111:c,0,y,z,[0,1.8,2,2.5][spoil],.08,[0,.25,.45,.7][spoil],g);
  if(spoil>1)for(const x of[-.7,.7])mesh(BOX,0x111111,x,(y+1)/2,z,.1,y-1,.15,g);
  if(spoil===3)for(const x of[-1.25,1.25])mesh(BOX,c,x,y,z,.08,.45,.8,g)}
 g.front=[];g.wheels=[];
 for(const x of[-1,1])for(const z of[len*.32,-len*.32]){
  const p=new THREE.Group(),w=new THREE.Group();p.position.set(x,.48,z);p.add(w);g.add(p);
  mesh(CYL,0x111111,0,0,0,.5,.4,.5,w).rotation.z=Math.PI/2;
  mesh(CYL,style===2?rim:0x374151,0,0,0,.34,.42,.34,w).rotation.z=Math.PI/2;
  const n=[5,10,6,3][style];
  for(let k=0;k<n;k++){const q=k*Math.PI*2/n,m=mesh(BOX,style===2?0x111111:rim,x*.22,Math.cos(q)*.18,Math.sin(q)*.18,.03,style===2?.1:.34,style===3?.14:style===1?.04:style===2?.1:.08,w);m.rotation.x=q}
  mesh(SPH,rim,x*.22,0,0,.06,.09,.09,w);
  g.wheels.push(w);if(z>0)g.front.push(p);
 }
 scene.add(g);return g;
}
function makeMan(shirt=0x2563eb){
 const g=new THREE.Group();mesh(BOX,shirt,0,1.35,0,.7,.8,.4,g);mesh(SPH,0xf1c7a3,0,2.05,0,.3,.3,.3,g);mesh(BOX,0x3b2418,0,2.28,-.03,.5,.2,.5,g);
 g.limbs=[[-.2,.95,0x1f2937],[.2,.95,0x1f2937],[.47,1.7,0xf1c7a3],[-.47,1.7,0xf1c7a3]].map(([x,y,c])=>{const p=new THREE.Group();p.position.set(x,y,0);mesh(BOX,c,0,-.45,0,.24,.9,.24,p);g.add(p);return p});
 g.visible=false;scene.add(g);return g;
}
const tree=(x,z)=>{solid(x,z,.8,.8,3,0x7c4a21);mesh(CONE,0x15803d,x,5,z,2.4,5,2.4)};
const mountain=(x,z,r)=>{mesh(CONE,0x6b7280,x,r*.6,z,r,r*1.2,r);mesh(CONE,0xffffff,x,r*1.02,z,r*.3,r*.36,r*.3);boxes.push({x,z,w:r*1.3,d:r*1.3})};
function sign(x,z,text){
 const c=document.createElement('canvas');c.width=c.height=64;const k=c.getContext('2d');k.fillStyle='#fff';k.beginPath();k.arc(32,32,28,0,7);k.fill();k.lineWidth=7;k.strokeStyle='#d00';k.stroke();k.fillStyle='#000';k.font='bold 26px Arial';k.textAlign='center';k.fillText(text,32,41);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c)}));s.position.set(x,3.6,z);s.scale.set(2,2,1);scene.add(s);solid(x,z,.2,.2,2.8,0x999999);
}

function buildRace(){
 const curve=new THREE.CatmullRomCurve3([[0,-90],[90,-90],[150,-30],[100,20],[140,90],[20,110],[-110,80],[-130,-20],[-80,-90]].map(p=>new THREE.Vector3(p[0],0,p[1])),true);
 const pts=curve.getSpacedPoints(300).slice(0,300);
 pts.forEach((p,i)=>{const n=pts[(i+1)%300],a=Math.atan2(n.x-p.x,n.z-p.z),len=p.distanceTo(n)+1.5;
  flat(p.x,p.z,18,len,0x3f4350,.01+(i%2)*.004).rotation.y=a;
  if(i%3===0)for(const s of[-9.5,9.5])mesh(BOX,i%6?0xffffff:0xdc2626,p.x+Math.cos(a)*s,.1,p.z-Math.sin(a)*s,1,.25,len*2).rotation.y=a;
  if(i%15===0)tree(p.x+Math.cos(a)*18,p.z-Math.sin(a)*18)});
 const a0=Math.atan2(pts[1].x-pts[0].x,pts[1].z-pts[0].z);
 for(let k=-8;k<=8;k+=2)flat(pts[0].x+Math.cos(a0)*k,pts[0].z-Math.sin(a0)*k,2,2,k%4?0xffffff:0x000000,.1).rotation.y=a0;
 place(pts[0].x,pts[0].z-3,a0);
 rivals=[0,1,2].map(i=>({m:makeCar([3,11,12][i]),t:.004*(i+1),v:27+i*3,side:[-5,5,0][i],done:0}));
 Object.assign(G,{curve,pts,idx:0,prog:0,count:3});moveRivals(0);
}
function moveRivals(dt){
 for(const r of rivals){r.t+=r.v*dt/G.curve.getLength();const u=r.t%1,p=G.curve.getPointAt(u),d=G.curve.getTangentAt(u);
  r.m.position.set(p.x+d.z*r.side,0,p.z-d.x*r.side);r.m.rotation.y=Math.atan2(d.x,d.z);
  if(r.t>=3&&!r.done)r.done=G.time}
}
function buildDrift(){
 flat(0,0,500,500,0x3f4350);
 for(const s of[-250,250]){solid(s,0,2,502,2,0xdc2626);solid(0,s,502,2,2,0xdc2626)}
 for(let x=-180;x<=180;x+=90)for(let z=-180;z<=180;z+=90)if(x||z){solid(x,z,5,5,2,0xfacc15);
  for(let k=0;k<12;k++)flat(x+Math.cos(k/2)*18,z+Math.sin(k/2)*18,1,1,0xffffff,.1)}
 place(0,0,0);merge();
}
function buildParking(){
 const n=S.level%15,side=n%2?1:-1,tx=side*(4+n%5*4),tz=18,gap=5.4-n*.12,ang=n>=8&&n%2?Math.PI/2:0;
 flat(0,0,80,80,0x4b5060);
 for(const s of[-40,40]){solid(s,0,1,81,1,0xaaaaaa);solid(0,s,81,1,1,0xaaaaaa)}
 const w=ang?7:gap-1,d=ang?gap-1:7;
 flat(tx,tz,w,d,0x22c55e,.06);for(const s of[-1,1]){ang?flat(tx,tz+s*d/2,w,.25,0xffffff,.1):flat(tx+s*w/2,tz,.25,d,0xffffff,.1)}
 for(const s of[-1,1]){const x=tx+(ang?0:s*gap),z=tz+(ang?s*gap:0),m=makeCar((n+s+5)%15);m.position.set(x,0,z);m.rotation.y=ang;boxes.push({x,z,w:ang?4.4:2.2,d:ang?2.2:4.4})}
 for(let i=0;i<n+3;i++){const z=-14+(i*7)%24,x=((i*17+n*5)%56)-28,path=tx*(z+25)/43;
  if(Math.abs(x-path)>6.5-n*.2){mesh(CONE,0xf97316,x,.8,z,.7,1.6,.7);boxes.push({x,z,w:1,d:1})}}
 place(0,-25,0);Object.assign(G,{tx,tz,ang,pen:0,hold:0});
}
function buildTravel(){
 flat(200,0,1600,1200,0x4d8b3f,-.1);
 const L=[-240,-180,-120,-60,0,60,120,180,240],inner=L.slice(1,-1);
 for(const v of L){flat(v,0,18,498,0x9ca3af,0);flat(0,v,498,18,0x9ca3af,.004);flat(v,0,12,492,0x374151,.03);flat(0,v,492,12,0x374151,.035)}
 for(const v of L)for(let k=-240;k<=240;k+=8)if(k%60){flat(v,k,.3,3,0xffffff,.09);flat(k,v,3,.3,0xffffff,.09)}
 for(let x=-210;x<=210;x+=60)for(let z=-210;z<=210;z+=60){
  if((x+z*3)%7===0){flat(x,z,40,40,0x65a30d,.02);for(const [a,b] of[[-12,-12],[12,12],[-12,12],[12,-12],[0,0]])tree(x+a,z+b);continue}
  for(const [a,b] of[[-10,-10],[10,10],[-10,10],[10,-10]]){
   const h=8+Math.abs(x*3+z+a*b)%22;solid(x+a,z+b,15,15,h,[0xcbd5e1,0xfca5a5,0x93c5fd,0xfde68a,0xa7f3d0][Math.abs(x+z*2+a+b*3)%5]);
   for(let y=3;y<h-1;y+=4)mesh(BOX,0x1e3a5f,x+a,y,z+b,15.2,1.5,15.2)}}
 const lamp=new THREE.MeshBasicMaterial();
 for(const x of inner)for(const z of inner){solid(x+8,z+8,.3,.3,5,0x333333);
  const l=new THREE.Mesh(SPH,lamp);l.position.set(x+8,5.4,z+8);l.scale.setScalar(.6);scene.add(l);lights.push(l);if((x+z)%120===0)sign(x-8,z+9,'60')}
 flat(445,0,410,12,0x374151,.05);flat(650,-200,12,412,0x374151,.06);
 for(let x=260;x<640;x+=18){tree(x,12);tree(x+9,-14)}
 for(let i=0;i<14;i++){mountain(275+i*28,i%2?75:-75,26+i%3*8);mountain(-480+i*75,380,55);mountain(-480+i*75,-380,55)}
 place(3,-30,0);merge();
 traffic=Array.from({length:26},(_,i)=>({m:makeCar((i*4)%15),axis:i%2,line:L[(i*2+2)%9],dir:i%4<2?1:-1,p:-230+i*18}));
 G.people=Array.from({length:60},(_,i)=>{const m=makeMan([0xef4444,0x22c55e,0xeab308,0x7c3aed,0xf97316,0xffffff][i%6]);m.visible=true;
  return{m,axis:i%2,side:[-60,0,60,-120,120][i%5]+(i%4<2?7.8:-7.8),p:-100+(i*37)%200,dir:i%3?1:-1,step:i}});
 movePeople(0);
}
function movePeople(dt){
 for(const q of G.people){
  const at=p=>q.axis?[p,q.side]:[q.side,p],next=q.p+q.dir*2*dt,[x,z]=at(next);
  if(Math.hypot(x-car.position.x,z-car.position.z)>3.5){q.p=next;q.step+=dt*7}
  if(Math.abs(q.p)>236)q.dir*=-1;
  const [px,pz]=at(q.p);q.m.position.set(px,0,pz);q.m.rotation.y=q.axis?q.dir*Math.PI/2:q.dir>0?0:Math.PI;
  q.m.visible=Math.hypot(px-camera.position.x,pz-camera.position.z)<170;
  q.m.limbs.forEach((l,i)=>l.rotation.x=Math.sin(q.step)*(i%2?-.6:.6));
 }
}
// bir xil jismlarni birlashtirib chizish (telefonda tezroq)
function merge(){
 const sets={},fixed=Object.values(mats);
 for(const m of[...scene.children])if(m.isMesh&&fixed.includes(m.material))(sets[m.geometry.uuid+m.material.uuid]||=[]).push(m);
 for(const a of Object.values(sets)){const n=new THREE.InstancedMesh(a[0].geometry,a[0].material,a.length);
  a.forEach((m,i)=>{m.updateMatrix();n.setMatrixAt(i,m.matrix);scene.remove(m)});n.frustumCulled=false;scene.add(n)}
}
function place(x,z,h){car.position.set(x,0,z);G.h=h}

function start(m){
 mode=m;scene=new THREE.Scene();scene.background=new THREE.Color(0x8ecdf5);scene.fog=new THREE.Fog(0x8ecdf5,120,420);
 scene.add(new THREE.HemisphereLight(0xffffff,0x445533,.9));const sun=new THREE.DirectionalLight(0xffffff,.6);sun.position.set(40,80,20);scene.add(sun);
 boxes=[];rivals=[];traffic=[];lights=[];smoke=[];skids=[];
 G={people:[],h:0,vx:0,vz:0,time:0,over:false,onFoot:false,yaw:0,y:0,vy:0,step:0,hit:0,score:0,combo:0,drifting:0,m:0};
 car=makeCar(S.car,S.colors[S.car],true);man=makeMan();
 if(m!==3)flat(0,0,600,600,0x4d8b3f,-.1);
 [buildRace,buildDrift,buildParking,buildTravel][m]();
 car.rotation.y=G.h;camera.position.set(car.position.x-Math.sin(G.h)*10,5,car.position.z-Math.cos(G.h)*10);
 document.body.classList.remove('foot');$('#screen').innerHTML='';$('#msg').textContent='';paused=false;
}

// Ovoz: fayllarsiz, Web Audio orqali yaratiladi
let squeals,squealGain,ac,engine,engineGain,screech,screechGain,muted=false,view=0,orbit=0,drag=null,bumpAt=0;
function initAudio(){
 if(typeof AudioContext==='undefined'&&typeof webkitAudioContext==='undefined')return;
 if(ac){if(ac.state==='suspended')ac.resume();return}
 ac=new(typeof AudioContext!=='undefined'?AudioContext:webkitAudioContext)();
 const chain=(src,freq,type)=>{const f=ac.createBiquadFilter(),g=ac.createGain();f.type=type;f.frequency.value=freq;g.gain.value=0;src.connect(f);f.connect(g);g.connect(ac.destination);src.start();return g};
 engine=ac.createOscillator();engine.type='sawtooth';engineGain=chain(engine,600,'lowpass');
 const buf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 screech=ac.createBufferSource();screech.buffer=buf;screech.loop=true;screechGain=chain(screech,1100,'bandpass');
 squealGain=ac.createGain();squealGain.gain.value=0;
 const band=ac.createBiquadFilter();band.type='bandpass';band.frequency.value=1300;band.Q.value=2;band.connect(squealGain);squealGain.connect(ac.destination);
 const wobble=ac.createOscillator(),depth=ac.createGain();wobble.frequency.value=11;depth.gain.value=35;wobble.connect(depth);wobble.start();
 squeals=[820,1237].map(f=>{const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=f;depth.connect(o.frequency);o.connect(band);o.start();return o});
}
function beep(freq,time,type='square',vol=.12,delay=0){
 if(!ac||muted)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+delay;
 o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+time);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+time);
}
// "bip-bip": ikkita qisqa, bir tekis signal
function horn(){
 if(!ac||muted)return;
 for(const start of[0,.24])for(const f of[410,515]){
  const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+start;o.type='square';o.frequency.value=f;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16,t+.01);g.gain.setValueAtTime(.16,t+.14);g.gain.linearRampToValueAtTime(0,t+.17);
  o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+.18);
 }
}
function sounds(){
 if(!ac)return;const live=!paused&&!muted&&mode>=0,v=live?Math.hypot(G.vx,G.vz):0,t=ac.currentTime;
 engine.frequency.setTargetAtTime(45+(v%14)*6+Math.min(v,120)*1.5+(keys.w?15:0),t,.05);
 engineGain.gain.setTargetAtTime(live&&!G.onFoot?.07+(keys.w?.05:0):0,t,.05);
 const power=live&&G.slide&&!G.onFoot?Math.min(1,G.side/16):0;
 screechGain.gain.setTargetAtTime(power?.2+power*.35:0,t,.05);
 squealGain.gain.setTargetAtTime(power?.12+power*.22:0,t,power?.04:.15);
 squeals.forEach((o,i)=>o.frequency.setTargetAtTime([820,1237][i]*(.85+power*.35),t,.1));
 if(power)engine.frequency.setTargetAtTime(150+power*90,t,.08);
}
const nextView=()=>{view=(view+1)%4;orbit=0};
const mute=()=>{muted=!muted;$('#sndBtn').textContent=muted?'🔇':'🔊'};
addEventListener('pointerdown',initAudio);addEventListener('keydown',initAudio);
addEventListener('keydown',e=>{if(e.repeat)return;if(e.code==='KeyC')nextView();if(e.code==='KeyM')mute();if(e.code==='KeyH'&&!paused)horn()});
$('#camBtn').onclick=nextView;$('#sndBtn').onclick=mute;$('#hornBtn').onclick=horn;
const cv=renderer.domElement;
cv.onpointerdown=e=>drag={id:e.pointerId,x:e.clientX};
cv.onpointermove=e=>{if(drag&&drag.id===e.pointerId){orbit-=(e.clientX-drag.x)*.008;drag.x=e.clientX}};
cv.onpointerup=cv.onpointercancel=cv.onpointerleave=()=>drag=null;

const keys={},joy={x:0,y:0};
const NAMES={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',KeyE:'e',Space:' ',ShiftLeft:'shift',ShiftRight:'shift',ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'};
function press(k,on){if(on&&!keys[k]&&k==='e')toggleFoot();keys[k]=on}
addEventListener('keydown',e=>{if(e.code==='Escape'){pause();return}const k=NAMES[e.code];if(k&&!paused){e.preventDefault();press(k,true)}});
addEventListener('keyup',e=>{const k=NAMES[e.code];if(k)keys[k]=false});
addEventListener('blur',()=>Object.keys(keys).forEach(k=>keys[k]=false));
document.querySelectorAll('#pad button').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();press(b.dataset.k,true)};b.onpointerup=b.onpointercancel=b.onpointerleave=()=>press(b.dataset.k,false)});
const J=$('#joy'),knob=J.firstElementChild;
function stick(e){const r=J.getBoundingClientRect();let x=(e.clientX-r.left-60)/45,y=(e.clientY-r.top-60)/45,l=Math.max(1,Math.hypot(x,y));joy.x=x/l;joy.y=y/l;knob.style.transform=`translate(${joy.x*35}px,${joy.y*35}px)`}
J.onpointerdown=e=>{J.setPointerCapture(e.pointerId);stick(e)};J.onpointermove=e=>{if(J.hasPointerCapture(e.pointerId))stick(e)};
J.onpointerup=J.onpointercancel=()=>{joy.x=joy.y=0;knob.style.transform=''};

function toggleFoot(){
 if(paused||G.over)return;
 if(!G.onFoot){
  if(Math.hypot(G.vx,G.vz)>3)return;
  const side=[1,-1].find(s=>!hits(car.position.x+Math.cos(G.h)*2.4*s,car.position.z-Math.sin(G.h)*2.4*s,.4));
  if(!side)return;
  man.position.set(car.position.x+Math.cos(G.h)*2.4*side,0,car.position.z-Math.sin(G.h)*2.4*side);G.yaw=G.h;G.onFoot=true;G.vx=G.vz=0;
 }else{if(man.position.distanceTo(car.position)>4.5)return;G.onFoot=false;joy.x=joy.y=0}
 man.visible=G.onFoot;document.body.classList.toggle('foot',G.onFoot);
}
function hits(x,z,r){
 return boxes.some(b=>Math.hypot(Math.max(Math.abs(x-b.x)-b.w/2,0),Math.max(Math.abs(z-b.z)-b.d/2,0))<r)
  ||G.people.some(o=>Math.hypot(x-o.m.position.x,z-o.m.position.z)<r+.35)
  ||[...rivals,...traffic].some(o=>Math.hypot(x-o.m.position.x,z-o.m.position.z)<r+1.2);
}
const carHits=(x,z,h)=>[-1.3,0,1.3].some(o=>hits(x+Math.sin(h)*o,z+Math.cos(h)*o,1.05));

function drive(dt){
 const on=!G.onFoot&&!G.over&&!(G.count>0),k=n=>on&&keys[n];
 let fx=Math.sin(G.h),fz=Math.cos(G.h),s=G.vx*fx+G.vz*fz;
 const steer=(k('a')?1:0)-(k('d')?1:0),oh=G.h;
 G.h+=steer*(k(' ')?2.8:2)*Math.max(-1,Math.min(1,s/12))*dt;
 fx=Math.sin(G.h);fz=Math.cos(G.h);s=G.vx*fx+G.vz*fz;let l=G.vx*fz-G.vz*fx;
 if(k('w'))s+=(k('shift')?CARS[S.car][2]*.8:CARS[S.car][2]*.45)*dt;
 if(k('s')&&s>-12)s-=(s>0?35:12)*dt;
 s*=Math.exp(-(k(' ')?1.2:G.onFoot?4:k('w')?0:.35)*dt);
 const road=mode!==0||Math.min(...G.pts.map(p=>Math.hypot(p.x-car.position.x,p.z-car.position.z)))<10;
 if(!road)s*=Math.exp(-1.5*dt);
 l*=Math.exp(-(k(' ')?.9:mode===1&&k('w')&&steer?1.6:7)*dt);
 G.vx=fx*s+fz*l;G.vz=fz*s-fx*l;
 const x=car.position.x+G.vx*dt,z=car.position.z+G.vz*dt;
 const n=Math.max(1,Math.ceil(Math.hypot(G.vx,G.vz)*dt/.8));
 if(Array.from({length:n},(_,i)=>(i+1)/n).some(q=>carHits(car.position.x+G.vx*dt*q,car.position.z+G.vz*dt*q,G.h))){
  if(mode===2&&G.time-G.hit>1&&Math.abs(s)>.5){G.pen+=10;G.hit=G.time}
  if(Math.abs(s)>2&&G.time-bumpAt>.4||G.time<bumpAt){beep(70,.25,'sawtooth',.3);bumpAt=G.time}
  G.vx*=-.3;G.vz*=-.3;G.h=oh;G.combo=0;
 }else{car.position.set(x,0,z);if(mode===3){G.m+=Math.abs(s)*dt;if(G.m>=100){G.m-=100;S.dist+=100;S.coins+=10;save()}}}
 car.rotation.y=G.h;
 car.front.forEach(w=>w.rotation.y=steer*.5);car.wheels.forEach(w=>w.rotation.x+=s*dt*2);
 const drifting=Math.abs(l)>3.5&&Math.abs(s)>5;
 G.slide=drifting;G.side=Math.abs(l);
 if(drifting){
  for(const o of[-.9,.9]){const px=x-fx*1.4+fz*o,pz=z-fz*1.4-fx*o;
   const m=mesh(BOX,0x0a0a0a,px,.12,pz,.4,.02,.9);m.rotation.y=Math.atan2(G.vx,G.vz);skids.push(m);
   const p=mesh(SPH,0xdddddd,px,.5,pz,.4,.4,.4);p.life=.7;smoke.push(p)}
  while(skids.length>400)scene.remove(skids.shift());
 }
 if(mode===1){
  if(drifting){G.drifting+=dt;G.combo+=Math.abs(l)*dt*8*(1+G.drifting*.4)}
  else{G.drifting=0;if(G.combo){const p=Math.round(G.combo);G.score+=p;S.coins+=Math.round(p/20);S.drift=Math.max(S.drift,G.score);G.combo=0;save()}}
 }
}
function walk(dt){
 let x=(keys.d?1:0)-(keys.a?1:0)+joy.x,f=(keys.w?1:0)-(keys.s?1:0)-joy.y;
 const len=Math.hypot(x,f),sp=keys.shift?10:5;
 G.yaw-=x*1.4*dt;
 if(len>.1){const a=G.yaw+Math.atan2(-x,f),nx=man.position.x+Math.sin(a)*sp*dt,nz=man.position.z+Math.cos(a)*sp*dt;
  man.rotation.y=a;const was=Math.sin(G.step);G.step+=sp*dt*1.7;if(was*Math.sin(G.step)<0&&!G.y)beep(110,.06,'triangle',.15);
  if(!hits(nx,nz,.45)&&Math.hypot(nx-car.position.x,nz-car.position.z)>1.5){man.position.x=nx;man.position.z=nz}}
 if(keys[' ']&&G.y===0){G.vy=7;beep(300,.15,'sine')}
 G.vy-=18*dt;G.y=Math.max(0,G.y+G.vy*dt);if(!G.y)G.vy=0;man.position.y=G.y;
 const swing=len>.1?Math.sin(G.step)*(keys.shift?1.1:.6):0;
 man.limbs.forEach((p,i)=>p.rotation.x=i%2?-swing:swing);
}
function finish(title,text){G.over=true;save();[523,659,784].forEach((f,i)=>beep(f,.3,'triangle',.2,i*.15));screen(`<h1>${title}</h1><p>${text}</p><br><button onclick="start(${mode})">Yana o‘ynash</button> <button onclick="menu()">Menyu</button>`);paused=true}

function update(dt){
 if(G.count>0){const n=Math.ceil(G.count);G.count-=dt;if(Math.ceil(G.count)<n)beep(G.count>0?440:880,.3)}else G.time+=dt;
 G.onFoot&&walk(dt);drive(dt);
 let hud=`🪙 ${S.coins}   ${Math.round(Math.hypot(G.vx,G.vz)*3.6)} km/soat\n`,msg='';
 if(mode===0){
  if(G.count>0)msg=Math.ceil(G.count);else moveRivals(dt);
  let best=0,d=1e9;G.pts.forEach((p,i)=>{const q=Math.hypot(p.x-car.position.x,p.z-car.position.z);if(q<d){d=q;best=i}});
  const step=((best-G.idx+450)%300)-150;if(d<14&&Math.abs(step)<20){G.prog+=step;G.idx=best}
  const place=1+rivals.filter(r=>r.t*300>G.prog).length;
  hud+=`Aylana ${Math.max(1,Math.min(3,Math.floor(G.prog/300)+1))}/3   O‘rin ${place}/4\nVaqt ${G.time.toFixed(1)}`;
  if(G.prog>=900){const rank=1+rivals.filter(r=>r.done).length,coin=[500,300,200,100][rank-1];S.coins+=coin;S.races=[...S.races,{rank,time:+G.time.toFixed(1)}].slice(-5);finish(rank===1?'🏆 G‘alaba!':`${rank}-o‘rin`,`Vaqt: ${G.time.toFixed(1)} s, +${coin} tanga`)}
 }
 if(mode===1)hud+=`Ball ${G.score}  +${Math.round(G.combo)}\nRekord ${S.drift}`;
 if(mode===2){
  hud+=`Bosqich ${S.level%15+1}/15   Vaqt ${G.time.toFixed(1)}\nJarima ${G.pen}`;
  const ok=!G.onFoot&&Math.hypot(car.position.x-G.tx,car.position.z-G.tz)<1.2&&Math.abs(Math.sin(G.h-G.ang))<.22&&Math.hypot(G.vx,G.vz)<1;
  G.hold=ok?G.hold+dt:0;if(ok)msg='To‘xtab turing…';
  if(G.hold>1){const coin=Math.max(20,200-G.pen);S.coins+=coin;S.level++;finish('✅ Bosqich tugadi',`Vaqt: ${G.time.toFixed(1)} s, jarima: ${G.pen}, +${coin} tanga`)}
 }
 if(mode===3){
  hud+=`Masofa ${(S.dist/1000).toFixed(1)} km`;
  const green=Math.floor(G.time/8)%2;lights.forEach(l=>l.material.color.set(green?0x22ff55:0xff2222));
  movePeople(dt);
  for(const t of traffic){
   let n=t.p+t.dir*12*dt;
   const red=(t.axis?!green:green)&&[-180,-120,-60,0,60,120,180].some(c=>{const gapTo=(c-t.p)*t.dir;return gapTo>9&&gapTo<12});
   const at=q=>t.axis?[q,t.line-3*t.dir]:[t.line-3*t.dir,q],[ax,az]=at(t.p+t.dir*5),who=G.onFoot?man:car;
   if(red||G.people.some(q=>Math.hypot(ax-q.m.position.x,az-q.m.position.z)<2.5)||Math.hypot(ax-who.position.x,az-who.position.z)<3.5||Math.hypot(ax-car.position.x,az-car.position.z)<3.5)n=t.p;
   if(Math.abs(n)>244)n=-244*t.dir;
   t.p=n;const [px,pz]=at(n);t.m.position.set(px,0,pz);t.m.rotation.y=t.axis?t.dir*Math.PI/2:t.dir>0?0:Math.PI;
  }
 }
 for(let i=smoke.length-1;i>=0;i--){const p=smoke[i];p.life-=dt;p.position.y+=dt*2;p.scale.addScalar(dt*1.5);if(p.life<0){scene.remove(p);smoke.splice(i,1)}}
 if(G.onFoot&&man.position.distanceTo(car.position)<4.5)msg='E — Mashinaga o‘tirish';
 $('#hud').textContent=hud;$('#msg').textContent=msg;
 if(!drag&&Math.hypot(G.vx,G.vz)>2)orbit*=Math.exp(-3*dt);
 const who=G.onFoot?man:car,h=(G.onFoot?G.yaw:G.h)+orbit,fx=Math.sin(h),fz=Math.cos(h);
 // 0: orqadan, 1: uzoqdan, 2: haydovchi ko‘zi, 3: tepadan
 const [back,up]=[G.onFoot?[7,4]:[10,5],[18,10],[G.onFoot?-.5:-2.3,G.onFoot?2.3:1.9],[8,45]][view];
 if(!G.onFoot){camera.position.x+=G.vx*dt;camera.position.z+=G.vz*dt}
 camera.position.lerp(new THREE.Vector3(who.position.x-fx*back,up+who.position.y,who.position.z-fz*back),view===2?1:1-Math.exp(-6*dt));
 if(view===2)camera.lookAt(who.position.x+fx*15,1.5+who.position.y,who.position.z+fz*15);else camera.lookAt(who.position.x,1.5,who.position.z);
}

const screen=h=>$('#screen').innerHTML=h;
function menu(){
 paused=true;mode=-1;$('#screen').className='';$('#hud').textContent=$('#msg').textContent='';
 screen(`<h1>3D CAR GAME</h1><p>🪙 ${S.coins} | ${CARS[S.car][0]}</p><div class="grid">${['RACING — POYGA','DRIFT','PARKING — PARKOVKA','TRAVEL — SAYOHAT'].map((n,i)=>`<button class="mode" onclick="start(${i})"><img src="images/mode${i}.jpg" alt="${n}"><br>${n}</button>`).join('')}</div><button onclick="garage()">🚗 Garaj</button> <button onclick="results()">📊 Natijalar</button>`);
}
let sel=0,show;
const SWATCH=[0xffffff,0x111111,0x9ca3af,0xdc2626,0xf97316,0xfacc15,0x16a34a,0x06b6d4,0x1d4ed8,0x7c3aed,0xdb2777];
const hex=c=>'#'+c.toString(16).padStart(6,'0');
function garage(){sel=S.car;mode=-1;paused=true;drawGarage()}
function drawGarage(){
 if(S.own.includes(sel)){S.car=sel;save()}
 scene=new THREE.Scene();scene.background=new THREE.Color(0x111827);scene.add(new THREE.HemisphereLight(0xffffff,0x334155,1));
 const sun=new THREE.DirectionalLight(0xffffff,.7);sun.position.set(5,10,7);scene.add(sun);
 mesh(CYL,0x374151,0,-.15,0,4,.25,4);show=makeCar(sel,S.colors[sel],true);
 camera.position.set(6,3.6,6);camera.lookAt(0,-1.6,0);
 const own=S.own.includes(sel),row=(title,html)=>`<p><b>${title}</b><br>${html}</p>`;
 const opt=(names,cur,key)=>names.map((n,i)=>`<button class="${i===cur?'on':''}" onclick="tune('${key}',${i})">${n}</button>`).join(' ');
 $('#screen').className='garage';
 screen(`<button onclick="menu()">← Menyu</button> 🪙 ${S.coins}
 <div class="list">${CARS.map((c,i)=>`<button class="${i===sel?'on':''}" onclick="sel=${i};drawGarage()">${S.own.includes(i)?'':'🔒 '}${c[0]}</button>`).join('')}</div>
 <p><b>${CARS[sel][0]}</b>, tezlik cheksiz, tezlanish ${CARS[sel][2]}</p>`+(own?
 row('Rang',SWATCH.map(c=>`<button class="sw" style="background:${hex(c)}" aria-label="${hex(c)}" onclick="tune('colors',${c})"></button>`).join(' ')+` <input type="color" value="${hex(S.colors[sel]??CARS[sel][5])}" onchange="tune('colors',parseInt(this.value.slice(1),16))">`)+
 row('Disk shakli',opt(['5 spitsa','Ko‘p spitsa','Yaxlit','3 spitsa'],S.wheels[sel]??0,'wheels'))+
 row('Disk rangi',opt(['Kumush','Oltin','Qizil','Havorang'],S.disc,'disc'))+
 row('Spoyler',opt(['Yo‘q','Kichik','Sport','Katta GT'],S.spoil[sel]??(CARS[sel][6]?2:0),'spoil'))
 :`<button onclick="pick(${sel})">Sotib olish: ${CARS[sel][1]} tanga</button>`));
}
function tune(key,v){if(key==='disc')S.disc=v;else S[key][sel]=v;save();drawGarage()}
function pick(i){
 if(S.coins<CARS[i][1]){alert('Tanga yetarli emas');return}
 S.coins-=CARS[i][1];S.own.push(i);S.car=i;save();drawGarage();
}
function results(){screen(`<h1>Natijalar</h1><p>Poygalar: ${S.races.map(r=>`${r.rank}-o‘rin (${r.time} s)`).join(', ')||'hali yo‘q'}</p><p>Drift rekordi: ${S.drift}</p><p>Parkovka: ${Math.min(S.level,15)}/15</p><p>Masofa: ${(S.dist/1000).toFixed(1)} km</p><p>Tangalar: ${S.coins}</p><p>Mashinalar: ${S.own.map(i=>CARS[i][0]).join(', ')}</p><br><button onclick="menu()">Menyu</button>`)}
function pause(){
 if(mode<0||G.over)return;
 if(paused){if($('#resume'))resume();return}
 paused=true;Object.keys(keys).forEach(k=>keys[k]=false);
 screen(`<h1>Pauza</h1><br><button id="resume" onclick="resume()">Davom etish</button> <button onclick="start(${mode})">Qaytadan</button> <button onclick="menu()">Menyu</button>`);
}
function resume(){screen('');paused=false}
$('#pauseBtn').onclick=pause;
let last=0;
function loop(t){requestAnimationFrame(loop);const dt=Math.min((t-last)/1000,.04);last=t;if(!scene)return;if(!paused)update(dt);sounds();if(mode<0&&show&&show.parent===scene)show.rotation.y+=dt*.5;renderer.render(scene,camera)}
menu();requestAnimationFrame(loop);
