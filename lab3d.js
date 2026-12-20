import * as THREE from './vendor/three.module.min.js';
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const mat=(c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.55,metalness:.05},o));
function label(text,size=.5){const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');g.font='600 34px Lexend,system-ui,sans-serif';g.textAlign='center';g.fillStyle='#1b2a3a';g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=7;g.strokeText(text,128,44);g.fillText(text,128,44);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false,transparent:true}));s.scale.set(size*4,size,1);s.renderOrder=10;return s}
function tube(pts,r,color){return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),48,r,8,false),mat(color))}
function pathAt(pts,u){const n=pts.length;let L=[0];for(let i=1;i<=n;i++)L.push(L[i-1]+pts[i-1].distanceTo(pts[i%n]));const d=((u%1)+1)%1*L[n];let i=1;while(i<n&&L[i]<d)i++;const a=pts[i-1],b=pts[i%n],f=(d-L[i-1])/(L[i]-L[i-1]||1);return a.clone().lerp(b,f)}
function floor(scene,y,w=14){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,w),mat(0xdfe8ee,{roughness:1}));m.rotation.x=-Math.PI/2;m.position.y=y;scene.add(m);const g=new THREE.GridHelper(w,w,0xb7c6d1,0xcdd9e1);g.position.y=y+.01;scene.add(g)}

/* ---------- scenes: each returns {controls,update(dt,t),cap(),cam:{pos,target}} ---------- */
const S={};
S.ramp=({scene,T})=>{
 const st={ang:20,t:0,wait:0},L=6,g=9.8;floor(scene,0,16);
 const ramp=new THREE.Group();scene.add(ramp);
 const slab=new THREE.Mesh(new THREE.BoxGeometry(L+.6,.18,2),mat(0x9aa8b4));slab.position.set(0,-.09,0);ramp.add(slab);
 for(let i=0;i<=6;i++){const m=new THREE.Mesh(new THREE.BoxGeometry(.05,.02,2),mat(0x2b3b4a));m.position.set(-L/2+i,.011,0);ramp.add(m);const lb=label(i+' m',.3);lb.position.set(-L/2+i,.4,1.25);ramp.add(lb)}
 const car=new THREE.Group();ramp.add(car);const body=new THREE.Mesh(new THREE.BoxGeometry(.9,.32,.6),mat(0xe0623a));body.position.y=.33;car.add(body);
 for(const x of[-.3,.3])for(const z of[-.34,.34]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,.1,18),mat(0x222a33));w.rotation.x=Math.PI/2;w.position.set(x,.14,z);car.add(w)}
 const set=()=>{const a=st.ang*Math.PI/180;ramp.rotation.z=a;ramp.position.set(-Math.cos(a)*L/2,Math.sin(a)*L/2+.1,0)};set();
 const arrow=new THREE.ArrowHelper(new THREE.Vector3(1,0,0),new THREE.Vector3(),1,0xd62d20,.25,.15);scene.add(arrow);
 return{cam:{pos:[-2.8,3.2,10],target:[-2.8,1.5,0]},
  controls:[{id:'ang',label:T.angle,min:5,max:45,val:20,step:1,unit:'°'}],
  update(dt,p){if(p.ang!==st.ang){st.ang=p.ang;set();st.t=0}
   const a=g*Math.sin(st.ang*Math.PI/180),tEnd=Math.sqrt(2*(L-.9)/a);
   if(st.wait>0){st.wait-=dt;if(st.wait<=0)st.t=0}else{st.t+=dt;if(st.t>=tEnd){st.t=tEnd;st.wait=1}}
   const s=.5*a*st.t*st.t;car.position.x=L/2-.45-s;st.v=a*st.t;st.s=s;st.a=a;
   const ang=st.ang*Math.PI/180,head=new THREE.Vector3(-Math.cos(ang),-Math.sin(ang),0);const wp=new THREE.Vector3();car.getWorldPosition(wp);arrow.position.copy(wp).add(new THREE.Vector3(0,.7,0));arrow.setDirection(head);arrow.setLength(.3+st.v*.15,.25,.15)},
  cap:()=>`${T.time} ${st.t.toFixed(1)} s · ${T.speed} ${(st.v||0).toFixed(1)} m/s · ${T.dist} ${(st.s||0).toFixed(1)} m · a = ${(st.a||0).toFixed(2)} m/s²`}};

S.circuit=({scene,T})=>{
 const st={on:1,V:6},C=[new THREE.Vector3(-3,-1.5,0),new THREE.Vector3(3,-1.5,0),new THREE.Vector3(3,1.5,0),new THREE.Vector3(-3,1.5,0)];
 floor(scene,-2.2,12);
 const wire=0x4a5a6a;for(let i=0;i<4;i++){const a=C[i],b=C[(i+1)%4],d=b.clone().sub(a),m=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,d.length(),10),mat(wire));m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize());scene.add(m)}
 const bat=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,1.3,24),mat(0x2f7ad1));bat.position.set(-3,0,0);scene.add(bat);
 const plus=label('+',.5);plus.position.set(-3.7,.55,0);scene.add(plus);const minus=label('−',.5);minus.position.set(-3.7,-.55,0);scene.add(minus);
 const bulb=new THREE.Mesh(new THREE.SphereGeometry(.5,28,20),mat(0xfff1b0,{emissive:0xffd54a,emissiveIntensity:.1,transparent:true,opacity:.95}));bulb.position.set(0,1.5,0);scene.add(bulb);
 const base=new THREE.Mesh(new THREE.CylinderGeometry(.28,.28,.3,16),mat(0x6b7782));base.position.set(0,1.05,0);scene.add(base);
 const light=new THREE.PointLight(0xffd54a,0,9);light.position.copy(bulb.position);scene.add(light);
 const sw=new THREE.Group();sw.position.set(0,-1.5,0);scene.add(sw);const arm=new THREE.Mesh(new THREE.BoxGeometry(1,.07,.07),mat(0xd62d20));arm.position.x=.5;const pivot=new THREE.Group();pivot.position.x=-.5;pivot.add(arm);sw.add(pivot);
 for(const x of[-.5,.5]){const p=new THREE.Mesh(new THREE.SphereGeometry(.1,12,10),mat(0x222a33));p.position.x=x;sw.add(p)}
 const el=[];const pe=new THREE.SphereGeometry(.09,10,8),em=mat(0x2b6cff,{emissive:0x1a3fbf,emissiveIntensity:.5});
 for(let i=0;i<36;i++){const m=new THREE.Mesh(pe,em);scene.add(m);el.push(m)}
 let u=0;
 return{cam:{pos:[0,.5,9],target:[0,0,0]},
  controls:[{id:'on',label:T.switchOn,min:0,max:1,val:1,step:1,toggle:true},{id:'V',label:T.volts,min:1,max:12,val:6,step:1,unit:' V'}],
  update(dt,p){st.on=p.on;st.V=p.V;const I=st.on?st.V/6:0;u+=dt*.05*I;pivot.rotation.z=st.on?0:.7;
   bulb.material.emissiveIntensity=st.on?.2+st.V/12*2.2:.05;light.intensity=st.on?st.V/12*30:0;
   el.forEach((m,i)=>{const q=pathAt(C,i/el.length+u);m.position.copy(q);m.visible=!(Math.abs(q.x+3)<.46&&Math.abs(q.y)<.66)});},
  cap:()=>st.on?T.circOn:T.circOff}};

S.matter=({scene,T})=>{
 const N=96,box={x:2.6,y:1.7,z:1.7},st={s:0};const parts=[],geo=new THREE.SphereGeometry(.19,14,10),m=mat(0x2f7ad1);
 const cols=6,rows=4,lay=4;let k=0;for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)for(let l=0;l<lay;l++){const mesh=new THREE.Mesh(geo,m);const home=new THREE.Vector3((i-(cols-1)/2)*.5,-box.y+.3+j*.5,(l-(lay-1)/2)*.5);mesh.position.copy(home);scene.add(mesh);parts.push({mesh,home,v:new THREE.Vector3(),ph:Math.random()*TAU});k++}
 const frame=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(box.x*2,box.y*2,box.z*2)),new THREE.LineBasicMaterial({color:0x6b7a88}));scene.add(frame);
 return{cam:{pos:[0,.6,7.5],target:[0,0,0]},
  controls:[{id:'T',label:T.temp,min:0,max:100,val:10,step:1,unit:' °C'}],
  update(dt,p){const s=p.T/100;st.s=s;const free=sstep(.28,.75,s),liq=sstep(.1,.3,s)*(1-free),sp=.4+s*4;
   for(const q of parts){const m=q.mesh,v=q.v,k=free>0?0:(1-liq)*(1-liq)*30+liq*3;
    v.x+=(q.home.x-m.position.x)*k*dt+(Math.random()-.5)*sp*dt*12;v.y+=(q.home.y-m.position.y)*k*dt+(Math.random()-.5)*sp*dt*12;v.z+=(q.home.z-m.position.z)*k*dt+(Math.random()-.5)*sp*dt*12;
    if(free>0.5){const l=v.length()||1,target=sp*1.4;v.multiplyScalar(1+((target/l)-1)*Math.min(1,dt*2))}else{v.multiplyScalar(Math.max(0,1-dt*(2+8*(1-liq))))}
    if(liq>0&&free<.5)v.y-=dt*1.5*liq;
    m.position.addScaledVector(v,dt);
    for(const a of['x','y','z']){const lim=box[a]-.2;if(m.position[a]>lim){m.position[a]=lim;v[a]*=-1}if(m.position[a]<-lim){m.position[a]=-lim;v[a]*=-1}}}},
  cap:()=>st.s<.2?T.solid:st.s<.62?T.liquid:T.gas}};

S.atom=({scene,T})=>{
 const EL=['H','He','Li','Be','B','C','N','O','F','Ne','Na','Mg','Al','Si','P','S','Cl','Ar'],MA=[1,4,7,9,11,12,14,16,19,20,23,24,27,28,31,32,35,40],NAME=['Hydrogen','Helium','Lithium','Beryllium','Boron','Carbon','Nitrogen','Oxygen','Fluorine','Neon','Sodium','Magnesium','Aluminium','Silicon','Phosphorus','Sulphur','Chlorine','Argon'];
 const g=new THREE.Group();scene.add(g);let Z=0,els=[],info='';const sph=new THREE.SphereGeometry(1,16,12),pm=mat(0xe0453a),nm=mat(0x9aa4ae),em=mat(0x2b6cff,{emissive:0x1a3fbf,emissiveIntensity:.5});
 const build=z=>{while(g.children.length)g.remove(g.children[0]);els=[];Z=z;const A=MA[z-1],N=A-z,nn=A,R=.16+Math.cbrt(nn)*.1;
  for(let i=0;i<nn;i++){const ph=Math.acos(1-2*(i+.5)/nn),th=Math.PI*(1+Math.sqrt(5))*i,r=R*.8*Math.cbrt((i+1)/nn),m=new THREE.Mesh(sph,i%2===0&&i/2<z||i<z?pm:nm);const isP=i<z;m.material=isP?pm:nm;m.scale.setScalar(.14);m.position.set(r*Math.sin(ph)*Math.cos(th),r*Math.sin(ph)*Math.sin(th),r*Math.cos(ph));g.add(m)}
  const shells=[2,8,8];let left=z,sh=0,conf=[];while(left>0){const n=Math.min(shells[sh],left);conf.push(n);left-=n;sh++}
  conf.forEach((n,si)=>{const r=1.1+si*.8,ring=new THREE.Mesh(new THREE.TorusGeometry(r,.012,6,80),mat(0xb7c3cf));ring.rotation.x=Math.PI/2;g.add(ring);
   for(let i=0;i<n;i++){const e=new THREE.Mesh(sph,em);e.scale.setScalar(.1);g.add(e);els.push({e,r,a:i/n*TAU,w:(1.6-si*.4)*(si%2?-1:1),tilt:si*.5})}});
  info=`${NAME[z-1]} (${EL[z-1]}): ${T.protons} ${z}, ${T.neutrons} ${N}, ${T.electrons} ${z} → ${conf.join(', ')}`};
 build(6);
 return{cam:{pos:[0,3.2,6.4],target:[0,0,0]},
  controls:[{id:'Z',label:T.atomicNo,min:1,max:18,val:6,step:1}],
  update(dt,p,t){if(p.Z!==Z)build(p.Z);for(const o of els){o.a+=o.w*dt;const x=Math.cos(o.a)*o.r,z=Math.sin(o.a)*o.r;o.e.position.set(x,0,z)}g.rotation.x=.3},
  cap:()=>info}};

S.solar=({scene,T})=>{
 scene.background=new THREE.Color(0x0b1424);
 const P=[['Mercury',.9,.24,0xb1b1b1,.12],['Venus',1.3,.62,0xe3b866,.2],['Earth',1.8,1,0x2f7ad1,.22],['Mars',2.3,1.88,0xd0603a,.16],['Jupiter',3.2,11.9,0xd9a066,.5],['Saturn',4.1,29.5,0xe6cf94,.42],['Uranus',4.9,84,0x8fd8e0,.3],['Neptune',5.6,165,0x3f5fe0,.3]];
 const sun=new THREE.Mesh(new THREE.SphereGeometry(.6,32,24),new THREE.MeshBasicMaterial({color:0xffc83a}));scene.add(sun);const sl=label(T.sun,.4);sl.position.set(0,.9,0);scene.add(sl);
 scene.add(new THREE.PointLight(0xffffff,60,0,1.6));
 const pl=P.map(([n,r,per,c,s],i)=>{const orb=new THREE.Mesh(new THREE.RingGeometry(r-.008,r+.008,128),new THREE.MeshBasicMaterial({color:0x3a4a63,side:THREE.DoubleSide}));orb.rotation.x=Math.PI/2;scene.add(orb);
  const grp=new THREE.Group(),m=new THREE.Mesh(new THREE.SphereGeometry(s,24,18),mat(c,{roughness:.8}));grp.add(m);const lb=label(n,.3);lb.position.set(0,s+.28,0);grp.add(lb);scene.add(grp);
  if(n==='Saturn'){const rg=new THREE.Mesh(new THREE.RingGeometry(s*1.3,s*2,48),new THREE.MeshBasicMaterial({color:0xcbb27a,side:THREE.DoubleSide,transparent:true,opacity:.7}));rg.rotation.x=Math.PI/2.4;grp.add(rg)}
  let moon=null;if(n==='Earth'){moon=new THREE.Mesh(new THREE.SphereGeometry(.06,12,10),mat(0xdddddd));scene.add(moon)}
  return{grp,r,per,m,moon,a:i*1.1}});
 const stars=new THREE.BufferGeometry(),pos=[];for(let i=0;i<300;i++){const v=new THREE.Vector3().randomDirection().multiplyScalar(18+Math.random()*6);pos.push(v.x,v.y,v.z)}stars.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));scene.add(new THREE.Points(stars,new THREE.PointsMaterial({color:0xffffff,size:.08})));
 let yr=0;
 return{cam:{pos:[0,5.5,9.5],target:[0,0,0]},
  controls:[{id:'sp',label:T.yearSpeed,min:1,max:10,val:3,step:1}],
  update(dt,p){const k=p.sp*.15;yr+=dt*k;for(const o of pl){o.a+=dt*k*TAU/Math.pow(o.per,.62);o.grp.position.set(Math.cos(o.a)*o.r,0,Math.sin(o.a)*o.r);o.m.rotation.y+=dt*2;if(o.moon){const ma=o.a*12;o.moon.position.set(o.grp.position.x+Math.cos(ma)*.4,0,o.grp.position.z+Math.sin(ma)*.4)}}sun.rotation.y+=dt*.2},
  cap:()=>`${T.solarCap}`}};

S.heart=({scene,T})=>{
 scene.background=new THREE.Color(0xf6eef0);const R=2.6,curve=u=>new THREE.Vector3(Math.cos(u)*R,Math.sin(u)*Math.cos(u)*R*1.1,0);
 const pts=[];for(let i=0;i<=120;i++)pts.push(curve(i/120*TAU-Math.PI/2));
 const vessel=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,true),160,.09,10,true),mat(0xcfa3ab,{transparent:true,opacity:.35}));scene.add(vessel);
 const lung=new THREE.Mesh(new THREE.SphereGeometry(.85,24,18),mat(0xf3b3c0,{transparent:true,opacity:.55}));lung.position.set(-R,0,0);scene.add(lung);
 const body=new THREE.Mesh(new THREE.SphereGeometry(.85,24,18),mat(0x9fb4d6,{transparent:true,opacity:.55}));body.position.set(R,0,0);scene.add(body);
 const heart=new THREE.Mesh(new THREE.SphereGeometry(.42,28,20),mat(0xc0392b,{roughness:.4}));scene.add(heart);
 for(const [t,x,y,s] of[[T.lungs,-R,1.3,.38],[T.bodyCap,R,1.3,.38],[T.heartN,0,.95,.38]]){const l=label(t,s);l.position.set(x,y,0);scene.add(l)}
 const N=64,cells=[],cg=new THREE.SphereGeometry(.075,10,8);for(let i=0;i<N;i++){const c=new THREE.Mesh(cg,new THREE.MeshStandardMaterial({color:0xd62d20}));scene.add(c);cells.push(c)}
 let u=0,beat=0;const red=new THREE.Color(0xd62d20),blue=new THREE.Color(0x3b57c9);
 const oxy=w=>{if(w<Math.PI/2)return 1-sstep(-.3,.3,w);return sstep(Math.PI-.3,Math.PI+.3,w)};
 return{cam:{pos:[0,0,9],target:[0,0,0]},
  controls:[{id:'bpm',label:T.heartRate,min:50,max:180,val:75,step:5,unit:' bpm'}],
  update(dt,p){const hz=p.bpm/60;beat+=dt*hz;u+=dt*hz*.12;const ph=beat%1,pulse=ph<.25?Math.sin(ph/.25*Math.PI):0;heart.scale.setScalar(1+.22*pulse);
   cells.forEach((c,i)=>{const w=((i/N+u)%1)*TAU-Math.PI/2;c.position.copy(curve(w));c.material.color.copy(blue).lerp(red,oxy(w))})},
  cap:()=>T.heartCap}};

S.photo=({scene,T})=>{
 floor(scene,-1.6,10);const st={rate:0,li:.5,bub:0};
 const beaker=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,2.6,32,1,true),mat(0xcfe6f5,{transparent:true,opacity:.25,side:THREE.DoubleSide}));beaker.position.y=-.3;scene.add(beaker);
 const water=new THREE.Mesh(new THREE.CylinderGeometry(1.06,1.06,2.1,32),mat(0x8ec5e6,{transparent:true,opacity:.35}));water.position.y=-.55;scene.add(water);
 const weed=new THREE.Group();for(let i=0;i<9;i++){const leaf=new THREE.Mesh(new THREE.SphereGeometry(.5,10,8),mat(0x2e9b45));leaf.scale.set(.1,.55,.04);const a=i/9*TAU;leaf.position.set(Math.cos(a)*.18,-.6+(i%3)*.08+.3,Math.sin(a)*.18);leaf.rotation.z=Math.cos(a)*.5;leaf.rotation.x=Math.sin(a)*.5;weed.add(leaf)}weed.position.y=-.9;scene.add(weed);
 const lampM=mat(0xfff1b0,{emissive:0xffd54a,emissiveIntensity:1}),lamp=new THREE.Mesh(new THREE.SphereGeometry(.32,20,16),lampM);lamp.position.set(2.9,.1,0);scene.add(lamp);const spot=new THREE.PointLight(0xffe9a0,20,10);spot.position.copy(lamp.position);scene.add(spot);
 const bubs=[],bg=new THREE.SphereGeometry(.055,10,8),bm=mat(0xffffff,{transparent:true,opacity:.8,emissive:0xaad4ff,emissiveIntensity:.3});let acc=0;
 const lb=label(T.o2,.3);lb.position.set(0,1.7,0);scene.add(lb);
 return{cam:{pos:[1,.8,6.8],target:[.6,-.2,0]},
  controls:[{id:'li',label:T.lightLevel,min:0,max:1,val:.5,step:.05}],
  update(dt,p){st.li=p.li;lampM.emissiveIntensity=.2+p.li*2;spot.intensity=p.li*30;st.rate=p.li*p.li*4;acc+=dt*st.rate;
   while(acc>1&&bubs.length<60){acc-=1;const b=new THREE.Mesh(bg,bm);b.position.set((Math.random()-.5)*.3,-.5,(Math.random()-.5)*.3);b.userData.s=.7+Math.random()*.4;scene.add(b);bubs.push(b)}
   for(let i=bubs.length-1;i>=0;i--){const b=bubs[i];b.position.y+=dt*b.userData.s;b.position.x+=Math.sin(b.position.y*8+i)*dt*.04;if(b.position.y>.5){scene.remove(b);bubs.splice(i,1);st.bub++}}},
  cap:()=>`${T.photoCap} ${T.bubbles}: ${st.bub}`}};

S.pend=({scene,T})=>{
 const st={L:1.2,A:30,th:30*Math.PI/180,w:0,n:0,last:0,t:0,per:0};floor(scene,-3.4,12);
 const bar=new THREE.Mesh(new THREE.BoxGeometry(3,.12,.4),mat(0x6b7782));bar.position.y=2.2;scene.add(bar);
 const grp=new THREE.Group();grp.position.set(0,2.2,0);scene.add(grp);const rod=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,1,8),mat(0x333));grp.add(rod);const bob=new THREE.Mesh(new THREE.SphereGeometry(.22,24,18),mat(0xe0623a));grp.add(bob);
 const sc=1.8;const arcPts=[];
 const ghost=new THREE.Mesh(new THREE.SphereGeometry(.22,16,12),mat(0xe0623a,{transparent:true,opacity:.18}));scene.add(ghost);
 const place=()=>{const Ls=st.L*sc;rod.scale.y=Ls;rod.position.y=-Ls/2;bob.position.y=-Ls;const a=st.A*Math.PI/180;ghost.position.set(Math.sin(a)*Ls,2.2-Math.cos(a)*Ls,0)};place();
 const reset=()=>{st.th=st.A*Math.PI/180;st.w=0;st.n=0;st.t=0;st.per=0;st.prevSign=1;place()};reset();
 return{cam:{pos:[0,.5,8],target:[0,-.4,0]},
  controls:[{id:'A',label:T.amp,min:5,max:60,val:30,step:1,unit:'°'},{id:'L',label:T.len,min:.4,max:2,val:1.2,step:.1,unit:' m'}],
  update(dt,p){if(p.A!==st.A||p.L!==st.L){st.A=p.A;st.L=p.L;reset()}
   const g=9.8,h=Math.min(dt,.02);let rem=dt;while(rem>0){const s=Math.min(h,rem);st.w+=-(g/st.L)*Math.sin(st.th)*s;st.th+=st.w*s;rem-=s}
   st.t+=dt;if(st.prevSign>0&&st.th<=0){if(st.n>0)st.per=(st.t-st.last);st.last=st.t;st.n++}st.prevSign=st.th>0?1:-1;
   grp.rotation.z=st.th},
  cap:()=>`${T.period} T = 2π√(L/g) ≈ ${(TAU*Math.sqrt(st.L/9.8)).toFixed(2)} s · ${T.swings}: ${st.n}`}};

S.refract=({scene,T})=>{
 floor(scene,-1.5,12);const st={i:40,r:0,n:1.5};
 const glass=new THREE.Mesh(new THREE.BoxGeometry(5,2,2.4),mat(0x9fd4e8,{transparent:true,opacity:.35,roughness:.1}));glass.position.set(0,-.5,0);scene.add(glass);
 const nrm=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,5,6),mat(0x888888));scene.add(nrm);nrm.position.y=.5;
 const rayM=mat(0xff3b30,{emissive:0xff3b30,emissiveIntensity:.8});
 const seg=()=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,1,8),rayM);scene.add(m);return m};
 const r1=seg(),r2=seg(),r3=seg();
 const put=(m,a,b)=>{const d=b.clone().sub(a),L=d.length();m.position.copy(a).addScaledVector(d,.5);m.scale.set(1,L,1);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize())};
 const l1=label(T.incAng,.3),l2=label(T.refAng,.3);scene.add(l1,l2);
 const set=()=>{const i=st.i*Math.PI/180,sr=Math.sin(i)/st.n,r=Math.asin(sr);st.r=r*180/Math.PI;
  const top=new THREE.Vector3(0,.5,0),from=new THREE.Vector3(-Math.sin(i)*3.2,.5+Math.cos(i)*3.2,0);
  const bot=new THREE.Vector3(Math.tan(r)*2,-1.5,0);const out=bot.clone().add(new THREE.Vector3(Math.sin(i)*3,-Math.cos(i)*3,0));
  put(r1,from,top);put(r2,top,bot);put(r3,bot,out);l1.position.set(-1.7,1.9,0);l2.position.set(1.6,-.2,0)};set();
 return{cam:{pos:[0,1.2,8.5],target:[0,0,0]},
  controls:[{id:'i',label:T.incAng,min:5,max:80,val:40,step:1,unit:'°'},{id:'n',label:T.glassN,min:1.2,max:2,val:1.5,step:.05}],
  update(dt,p){if(p.i!==st.i||p.n!==st.n){st.i=p.i;st.n=p.n;set()}},
  cap:()=>`${T.refCap} n = sin i / sin r = ${st.n} · i = ${st.i}° → r = ${st.r.toFixed(1)}°`}};

S.wave=({scene,T})=>{
 const st={A:.8,f:1,t:0},N=120,X=8;floor(scene,-2.2,12);
 const balls=[];const bg=new THREE.SphereGeometry(.09,10,8);
 for(let i=0;i<N;i++){const b=new THREE.Mesh(bg,mat(i%10===0?0xe0623a:0x2b6cb0));scene.add(b);balls.push(b)}
 const mark=new THREE.Mesh(new THREE.SphereGeometry(.17,16,12),mat(0xe0623a));scene.add(mark);
 const lb=label(T.waveLen,.35);lb.position.set(0,2,0);scene.add(lb);
 const ax=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,X,6),mat(0x999999));ax.rotation.z=Math.PI/2;scene.add(ax);
 return{cam:{pos:[0,1.2,9.5],target:[0,0,0]},
  controls:[{id:'A',label:T.waveAmp,min:.2,max:1.4,val:.8,step:.1},{id:'f',label:T.freq,min:.4,max:2.5,val:1,step:.1,unit:' Hz'}],
  update(dt,p){st.A=p.A;st.f=p.f;st.t+=dt;const k=TAU/3,w=TAU*st.f;
   balls.forEach((b,i)=>{const x=(i/(N-1)-.5)*X;b.position.set(x,st.A*Math.sin(k*x-w*st.t),0)});
   mark.position.set(0,st.A*Math.sin(-w*st.t),0)},
  cap:()=>`${T.waveCap} v = f × λ = ${st.f.toFixed(1)} × 3 = ${(st.f*3).toFixed(1)} m/s`}};

S.acid=({scene,T})=>{
 floor(scene,-1.7,10);const st={c:.5,n:0};
 const beaker=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,2.8,32,1,true),mat(0xcfe6f5,{transparent:true,opacity:.25,side:THREE.DoubleSide}));beaker.position.y=-.3;scene.add(beaker);
 const liqM=mat(0xf2e46b,{transparent:true,opacity:.4});const liq=new THREE.Mesh(new THREE.CylinderGeometry(1.06,1.06,2,32),liqM);liq.position.y=-.7;scene.add(liq);
 const zn=new THREE.Mesh(new THREE.BoxGeometry(.7,.12,.4),mat(0x9aa3ab,{metalness:.6,roughness:.3}));zn.position.set(0,-1.3,0);scene.add(zn);
 const lb=label(T.hydrogen,.3);lb.position.set(0,1.5,0);scene.add(lb);
 const lz=label(T.zinc,.28);lz.position.set(1.7,-1.3,0);scene.add(lz);
 const bubs=[],bg=new THREE.SphereGeometry(.07,10,8),bm=mat(0xffffff,{transparent:true,opacity:.85,emissive:0xaad4ff,emissiveIntensity:.3});let acc=0;
 return{cam:{pos:[0,.8,7],target:[0,-.2,0]},
  controls:[{id:'c',label:T.conc,min:0,max:1,val:.5,step:.05}],
  update(dt,p){st.c=p.c;liqM.color.setHSL(.15-p.c*.1,.8,.7);acc+=dt*p.c*p.c*30;
   while(acc>1&&bubs.length<80){acc-=1;const b=new THREE.Mesh(bg,bm);b.position.set((Math.random()-.5)*.6,-1.25,(Math.random()-.5)*.3);b.userData.s=.8+Math.random()*.6;scene.add(b);bubs.push(b)}
   for(let i=bubs.length-1;i>=0;i--){const b=bubs[i];b.position.y+=dt*b.userData.s;b.position.x+=Math.sin(b.position.y*9+i)*dt*.05;if(b.position.y>.3){scene.remove(b);bubs.splice(i,1);st.n++}}},
  cap:()=>`${T.acidCap} ${T.bubbles}: ${st.n}`}};

S.solids=({scene,T})=>{
 const st={r:1,h:2,shape:0};floor(scene,-1.8,10);
 const g=new THREE.Group();scene.add(g);const m=mat(0x2b9aa8,{transparent:true,opacity:.85});
 const cyl=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,40),m),cone=new THREE.Mesh(new THREE.ConeGeometry(1,1,40),mat(0xe0923a,{transparent:true,opacity:.85})),sph=new THREE.Mesh(new THREE.SphereGeometry(1,40,28),mat(0x7a5ac8,{transparent:true,opacity:.85}));
 g.add(cyl,cone,sph);const names=[T.cylinder,T.cone,T.sphere];
 cyl.position.x=-3;cone.position.x=0;sph.position.x=3;let sw=0;
 return{cam:{pos:[0,2,10],target:[0,0,0]},
  controls:[{id:'r',label:T.radius,min:.5,max:1.3,val:1,step:.1},{id:'h',label:T.height,min:.6,max:2.4,val:2,step:.1}],
  update(dt,p){st.r=p.r;st.h=p.h;cyl.rotation.y+=dt*.5;cone.rotation.y+=dt*.5;sph.rotation.y+=dt*.5;
   cyl.scale.set(p.r,p.h,p.r);cyl.position.y=-1.8+p.h/2;cone.scale.set(p.r,p.h,p.r);cone.position.y=-1.8+p.h/2;sph.scale.setScalar(p.r);sph.position.y=-1.8+p.r;
   g.position.x=0},
  cap:()=>{const r=st.r,h=st.h,P=Math.PI;return `${T.cylinder} πr²h = ${(P*r*r*h).toFixed(2)} · ${T.cone} ⅓πr²h = ${(P*r*r*h/3).toFixed(2)} · ${T.sphere} 4⁄3πr³ = ${(4/3*P*r*r*r).toFixed(2)}`}}};

S.induct=({scene,T})=>{
 floor(scene,-1.8,12);const st={emf:0,x:0,v:0};
 const coil=new THREE.Group();for(let i=0;i<7;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(.9,.05,8,36),mat(0xb87333,{metalness:.6,roughness:.35}));r.rotation.y=Math.PI/2;r.position.x=-.6+i*.2;coil.add(r)}scene.add(coil);
 const mg=new THREE.Group();const n=new THREE.Mesh(new THREE.BoxGeometry(.8,.4,.4),mat(0xd62d20)),sp=new THREE.Mesh(new THREE.BoxGeometry(.8,.4,.4),mat(0x2b6cb0));n.position.x=.4;sp.position.x=-.4;mg.add(n,sp);scene.add(mg);
 const ln=label('N',.3),ls=label('S',.3);ln.position.set(.4,.5,0);ls.position.set(-.4,.5,0);mg.add(ln,ls);
 const gal=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,.15,28),mat(0xeeeeee));gal.rotation.x=Math.PI/2;gal.position.set(0,-1.2,0);scene.add(gal);
 const nd=new THREE.Mesh(new THREE.BoxGeometry(.04,.45,.04),mat(0xd62d20));nd.geometry.translate(0,.2,0);nd.position.set(0,-1.2,.1);scene.add(nd);
 const gl=label(T.galv,.28);gl.position.set(0,-.55,0);scene.add(gl);
 let t=0;
 return{cam:{pos:[0,1.2,9],target:[0,-.3,0]},
  controls:[{id:'sp',label:T.magSpeed,min:.5,max:3,val:1.5,step:.1}],
  update(dt,p){t+=dt*p.sp*.6;const x=Math.sin(t)*3;const vx=Math.cos(t)*3*p.sp*.6;mg.position.x=x;
   const g=Math.exp(-x*x/1.2);st.emf=-vx*(-2*x/1.2)*g*.35*-1;nd.rotation.z=-clamp(st.emf*.5,-1.2,1.2)},
  cap:()=>`${T.inductCap} ${T.emf}: ${st.emf.toFixed(2)} V`}};

S.charges=({scene,T})=>{
 floor(scene,-1.8,12);const st={q:1,d:3};
 const A=new THREE.Mesh(new THREE.SphereGeometry(.4,24,18),mat(0xd62d20)),B=new THREE.Mesh(new THREE.SphereGeometry(.4,24,18),mat(0x2b6cb0));scene.add(A,B);
 const la=label('+',.45),lb=label('−',.45);la.position.y=.8;lb.position.y=.8;A.add(la);B.add(lb);
 const arA=new THREE.ArrowHelper(new THREE.Vector3(1,0,0),new THREE.Vector3(),1,0xe0923a,.3,.2),arB=new THREE.ArrowHelper(new THREE.Vector3(-1,0,0),new THREE.Vector3(),1,0xe0923a,.3,.2);scene.add(arA,arB);
 const dots=[];for(let i=0;i<40;i++){const d=new THREE.Mesh(new THREE.SphereGeometry(.05,8,6),mat(0xffd54a,{emissive:0xffd54a,emissiveIntensity:.5}));scene.add(d);dots.push(d)}
 return{cam:{pos:[0,1.5,9],target:[0,-.2,0]},
  controls:[{id:'d',label:T.distance2,min:1.5,max:5,val:3,step:.1,unit:' m'},{id:'same',label:T.sameCh,toggle:1,val:0}],
  update(dt,p){st.d=p.d;st.same=p.same;B.material.color.set(p.same?0xd62d20:0x2b6cb0);lb.material.map.dispose&&0;
   A.position.set(-p.d/2,0,0);B.position.set(p.d/2,0,0);const F=9e9*1e-12/(p.d*p.d)*1e3;st.F=F;const L=Math.min(2,.3+F*.9),dir=p.same?-1:1;
   arA.position.set(-p.d/2,.9,0);arA.setDirection(new THREE.Vector3(dir,0,0));arA.setLength(L,.3,.2);arB.position.set(p.d/2,.9,0);arB.setDirection(new THREE.Vector3(-dir,0,0));arB.setLength(L,.3,.2);
   dots.forEach((d,i)=>{const u=((performance.now()/2500+i/40)%1);const a=i/40*TAU;const r=.6+u*2;const ox=-p.d/2;d.position.set(ox+Math.cos(a)*r,Math.sin(a)*r*.8,0);d.visible=r<2.4})},
  cap:()=>`${T.coul} F ∝ 1/r² → r = ${st.d.toFixed(1)} m, F = ${(st.F||0).toFixed(2)} (${T.units})`}};

S.mitosis=({scene,T})=>{
 scene.background=new THREE.Color(0xf3eef8);const st={ph:0};
 const cellM=mat(0xd9c3f0,{transparent:true,opacity:.35,roughness:.2});
 const cell=new THREE.Mesh(new THREE.SphereGeometry(1.6,32,24),cellM);scene.add(cell);
 const cell2=new THREE.Mesh(new THREE.SphereGeometry(1.2,32,24),cellM);scene.add(cell2);
 const chroms=[];const cm=[mat(0xd62d20),mat(0x2b6cb0)];
 for(let i=0;i<8;i++){const g=new THREE.Group();const a=new THREE.Mesh(new THREE.CapsuleGeometry(.06,.35,4,8),cm[i%2]),b=new THREE.Mesh(new THREE.CapsuleGeometry(.06,.35,4,8),cm[i%2]);a.position.x=-.05;b.position.x=.05;g.add(a,b);scene.add(g);chroms.push({g,a,b,ang:i/8*TAU,r:.5+Math.random()*.3,h:(i%4-1.5)*.28})}
 const names=[T.prophase,T.metaphase,T.anaphase,T.telophase];const lb=label('',.35);let name='';
 const setName=n=>{if(n!==name){name=n}};
 return{cam:{pos:[0,0,7],target:[0,0,0]},controls:[],
  update(dt){st.ph=(st.ph+dt*.06)%1;const p=st.ph;
   const stage=p<.25?0:p<.5?1:p<.75?2:3;setName(names[stage]);
   const sp=p<.5?0:sstep(.5,.85,p);const sep=sp*1.6;
   cell.visible=true;cell.scale.set(1+sp*.5,1-sp*.1,1);cell.position.x=0;cell2.visible=false;
   chroms.forEach(c=>{const col=p<.25?sstep(0,.25,p):1;
     if(p<.25){const k=col;c.g.position.set(Math.cos(c.ang)*c.r*(1-k*.6),Math.sin(c.ang)*c.r*(1-k*.6),0);c.g.rotation.z=c.ang;c.a.position.x=-.05;c.b.position.x=.05;c.g.rotation.y=0}
     else if(p<.5){c.g.position.set(0,c.h*2,0);c.g.rotation.z=Math.PI/2;c.a.position.x=-.05;c.b.position.x=.05}
     else{c.g.position.set(0,c.h*2,0);c.g.rotation.z=Math.PI/2;c.a.position.set(-sep,0,0);c.b.position.set(sep,0,0);c.a.rotation.z=0;c.b.rotation.z=0;c.a.position.x=-sep;c.b.position.x=sep}
   })},
  cap:()=>`${name} · ${T.mitCap}`}};

S.bond=({scene,T})=>{
 scene.background=new THREE.Color(0x101a2b);scene.add(new THREE.AmbientLight(0xffffff,.4));
 const st={t:0};const Na=new THREE.Mesh(new THREE.SphereGeometry(.9,32,24),mat(0x9b59b6)),Cl=new THREE.Mesh(new THREE.SphereGeometry(1.1,32,24),mat(0x27ae60));scene.add(Na,Cl);
 const lbN=label('Na',.4),lbC=label('Cl',.4);lbN.position.y=1.3;lbC.position.y=1.5;Na.add(lbN);Cl.add(lbC);
 const el=new THREE.Mesh(new THREE.SphereGeometry(.17,14,10),mat(0xffd54a,{emissive:0xffd54a,emissiveIntensity:.7}));scene.add(el);
 return{cam:{pos:[0,.5,8],target:[0,0,0]},controls:[],
  update(dt){st.t=(st.t+dt*.18)%1;const t=st.t;const a=sstep(.05,.5,t),back=sstep(.85,1,t);const gap=4.2-a*1.9+back*2.1;
   Na.position.x=-gap/2;Cl.position.x=gap/2;Na.scale.setScalar(1-a*.18);Cl.scale.setScalar(1+a*.12);
   const k=sstep(.4,.7,t);const from=new THREE.Vector3(-gap/2+.9,.2,0),to=new THREE.Vector3(gap/2-1.1,.2,0);
   if(t<.4){const ang=t*30;el.position.set(-gap/2+Math.cos(ang)*1.2,Math.sin(ang)*1.2,0)}else{el.position.lerpVectors(from,to,k);el.position.y+=Math.sin(k*Math.PI)*.8}
   if(t>.7){const ang=t*30;el.position.set(gap/2+Math.cos(ang)*1.55,Math.sin(ang)*1.55,0)}
   st.ion=t>.7},
  cap:()=>st.ion?T.bondCap2:T.bondCap1}};

/* ---------- player ---------- */
let cur=null;
export function dispose(){if(!cur)return;cancelAnimationFrame(cur.raf);cur.ro&&cur.ro.disconnect();cur.io&&cur.io.disconnect();document.removeEventListener('visibilitychange',cur.vis);cur.renderer.dispose();cur.scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{m.map&&m.map.dispose();m.dispose()})}});cur=null}
export function ids(){return Object.keys(S)}
export function mount(root,id,T){
 dispose();const make=S[id];if(!make)return false;
 const canvas=root.querySelector('canvas'),ui=root.querySelector('.lab-ui'),cap=root.querySelector('.lab-cap');
 let renderer;try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'})}catch(e){root.classList.add('nogl');return false}
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.outputColorSpace=THREE.SRGBColorSpace;
 const scene=new THREE.Scene();scene.background=new THREE.Color(0xeaf2f8);const camera=new THREE.PerspectiveCamera(45,1,.1,100);
 scene.add(new THREE.HemisphereLight(0xffffff,0x8fa0ad,1.1));const dl=new THREE.DirectionalLight(0xffffff,1.6);dl.position.set(4,8,6);scene.add(dl);
 const sc=make({scene,camera,T});const params={};sc.controls.forEach(c=>params[c.id]=c.val);
 const tgt=new THREE.Vector3(...sc.cam.target),pos=new THREE.Vector3(...sc.cam.pos).sub(tgt),sph=new THREE.Spherical().setFromVector3(pos),home=sph.clone(),home0=home.radius;
 const apply=()=>{sph.phi=clamp(sph.phi,.2,Math.PI-.2);sph.radius=clamp(sph.radius,home.radius*.45,home.radius*1.8);camera.position.setFromSpherical(sph).add(tgt);camera.lookAt(tgt)};apply();
 const ptrs=new Map();let pinch=0;
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,[e.clientX,e.clientY]);if(ptrs.size===2){const a=[...ptrs.values()];pinch=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])}});
 canvas.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;const o=ptrs.get(e.pointerId);if(ptrs.size===1){sph.theta-=(e.clientX-o[0])*.008;sph.phi-=(e.clientY-o[1])*.008}ptrs.set(e.pointerId,[e.clientX,e.clientY]);if(ptrs.size===2){const a=[...ptrs.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);if(pinch)sph.radius*=pinch/d;pinch=d}apply()});
 const up=e=>{ptrs.delete(e.pointerId);pinch=0};canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
 canvas.addEventListener('wheel',e=>{e.preventDefault();sph.radius*=1+Math.sign(e.deltaY)*.08;apply()},{passive:false});
 const state={playing:!matchMedia('(prefers-reduced-motion: reduce)').matches,speed:1,vis:true,tabOn:true};
 // UI
 ui.innerHTML='';const mk=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
 const bar=mk('div','lab-bar');const play=mk('button','chip',state.playing?T.pause:T.play);play.type='button';play.onclick=()=>{state.playing=!state.playing;play.textContent=state.playing?T.pause:T.play};
 const spd=mk('button','chip','1×');spd.type='button';spd.onclick=()=>{state.speed=state.speed===1?.5:state.speed===.5?.25:state.speed===.25?2:1;spd.textContent=state.speed+'×'};
 const rst=mk('button','chip',T.resetView);rst.type='button';rst.onclick=()=>{sph.copy(home);apply()};
 bar.append(play,spd,rst);ui.append(bar);
 sc.controls.forEach(c=>{const row=mk('label','lab-row');const nm=mk('span','',c.label),val=mk('b','',''),inp=document.createElement('input');inp.type=c.toggle?'checkbox':'range';
  const show=()=>{val.textContent=c.toggle?'':(c.val+(c.unit||''))};
  if(c.toggle){inp.checked=!!c.val;inp.onchange=()=>{params[c.id]=inp.checked?1:0}}else{inp.min=c.min;inp.max=c.max;inp.step=c.step;inp.value=c.val;inp.oninput=()=>{c.val=+inp.value;params[c.id]=+inp.value;show()}}
  show();row.append(nm,inp,val);ui.append(row)});
 const resize=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();const old=home.radius;home.radius=home0*Math.max(1,1.3/camera.aspect);sph.radius*=home.radius/old;apply()};
 const ro=new ResizeObserver(resize);ro.observe(canvas);resize();
 const io=new IntersectionObserver(es=>{state.vis=es[0].isIntersecting});io.observe(canvas);
 const vis=()=>{state.tabOn=!document.hidden};document.addEventListener('visibilitychange',vis);
 let last=performance.now(),acc=0,capT=0;const clock=0;
 cur={renderer,scene,ro,io,vis,raf:0};
 const loop=now=>{cur.raf=requestAnimationFrame(loop);const dt=Math.min((now-last)/1000,.05);last=now;if(!state.vis||!state.tabOn)return;
  if(state.playing)sc.update(dt*state.speed,params,now/1000);
  renderer.render(scene,camera);capT+=dt;if(capT>.12){capT=0;cap.textContent=sc.cap()}};
 // draw one frame even when paused
 sc.update(0,params,0);loop(performance.now());
 return true}
