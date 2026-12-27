/* Ruby website: three live 3D scenes. Everything is modelled and textured in code, so no model files are needed.
   Each maker takes an element, adds a canvas to it and returns controls. Scenes draw only when visible and changed. */
window.Ruby3D=(()=>{
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,ptr={x:0,y:0};
addEventListener('pointermove',e=>{ptr.x=e.clientX/innerWidth*2-1;ptr.y=e.clientY/innerHeight*2-1;loops.forEach(l=>l.poke())},{passive:true});
const loops=[];
function run(el,ren,scene,cam,frame){let dirty=true,seen=true,busy=false,last=0,slow=0,lite=false;const drag={az:0};
 const cv=ren.domElement;cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab';
 const size=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();ren.shadowMap.needsUpdate=true;poke()};
 const tick=t=>{busy=false;if(!seen)return;const more=frame(t,drag);if(last&&(slow=t-last>60?slow+1:Math.max(0,slow-1))>16&&!lite&&!window.__full){lite=true;ren.setPixelRatio(1);ren.shadowMap.enabled=false;scene.traverse(o=>{if(o.material)o.material.needsUpdate=true});size()}
  last=more?t:0;ren.render(scene,cam);if(more)poke()};
 function poke(){if(!busy&&seen){busy=true;requestAnimationFrame(tick)}}
 const ro=new ResizeObserver(size);ro.observe(el);const io=new IntersectionObserver(e=>{seen=e[0].isIntersecting;if(seen)poke()});io.observe(el);
 let p=null,mv=0;cv.addEventListener('pointerdown',e=>{p=e.clientX;mv=0});cv.addEventListener('pointermove',e=>{if(p===null)return;const d=e.clientX-p;p=e.clientX;mv+=Math.abs(d);drag.az=Math.max(-.9,Math.min(.9,drag.az-d*.007));poke()});addEventListener('pointerup',()=>{p=null});
 /* scrolling past also turns the object a little */
 let sc=null;if(!calm)addEventListener('scroll',()=>{if(!seen)return;const r=el.getBoundingClientRect(),n=(r.top+r.height/2)/innerHeight;if(sc!==null)drag.az=Math.max(-.9,Math.min(.9,drag.az+(n-sc)*.55));sc=n;poke()},{passive:true});
 const l={poke,moved:()=>mv>8};loops.push(l);return l}
const ease=(a,b,k)=>a+(b-a)*(calm?1:k);

function computer(el){
const V=(x,y,z)=>new THREE.Vector3(x,y,z),OUT={board:[0,0,0],cpu:[0,.3,2],fan:[0,.6,4.3],ram:[.7,.5,2.5],gpu:[0,-.3,3],disk:[-.3,-.1,3.4],psu:[.1,-.1,3.2],cell:[.5,-.5,1.6]},KEYS=Object.keys(OUT);
const G={},home={},pos={},goal={};let scene,cam,ren,rotor,dust,tubes={},led,cord;
const col=c=>new THREE.Color(c).convertSRGBToLinear();
function mat(c,m=0,r=.6,x){return new THREE.MeshStandardMaterial(Object.assign({color:col(c),metalness:m,roughness:r},x))}
/* textures are painted on canvases, so nothing has to be downloaded */
function paint(w,h,f,colour=true){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(colour)t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t}
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
function add(g,geo,m,x=0,y=0,z=0){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o}
const box=(g,w,h,d,m,x,y,z)=>add(g,new THREE.BoxGeometry(w,h,d),m,x,y,z);
function rr(w,h,r){const s=new THREE.Shape(),a=w/2,b=h/2;s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);return s}
function hole(s,x,y,r){const p=new THREE.Path();p.absarc(x,y,r,0,Math.PI*2,true);s.holes.push(p)}
function slab(g,s,d,m,x,y,z,b=.015){const e=new THREE.ExtrudeGeometry(s,{depth:Math.max(.001,d-2*b),bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelOffset:-b,bevelSegments:2,curveSegments:20});e.translate(0,0,-d/2+b);return add(g,e,m,x,y,z)}
const rbox=(g,w,h,d,m,x,y,z,r=.05,b)=>slab(g,rr(w,h,r),d,m,x,y,z,b);
function cyl(g,r,h,m,x,y,z,n=32,r2=r){const o=add(g,new THREE.CylinderGeometry(r,r2,h,n),m,x,y,z);o.rotation.x=Math.PI/2;return o}
function tube(g,pts,r,m,n=40){return add(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),n,r,7),m)}
function face(g,w,h,t,x,y,z,o){const m=add(g,new THREE.PlaneGeometry(w,h),mat('#fff',0,.5,Object.assign({map:t},o)),x,y,z);m.castShadow=false;return m}
function many(g,geo,m,list){const o=new THREE.InstancedMesh(geo,m,list.length),d=new THREE.Object3D();list.forEach((p,i)=>{d.position.set(p[0],p[1],p[2]);d.rotation.set(p[3]||0,p[4]||0,p[5]||0);d.scale.setScalar(p[6]||1);d.updateMatrix();o.setMatrixAt(i,d.matrix)});o.castShadow=o.receiveShadow=true;g.add(o);return o}
function screw(g,x,y,z,r=.07){const s=mat('#b9bcc0',1,.3);cyl(g,r,.05,s,x,y,z,18);const k=mat('#22242a',.4,.7);box(g,r*1.2,.018,.01,k,x,y,z+.025);box(g,.018,r*1.2,.01,k,x,y,z+.025)}
function blades(g,r,x,y,z,m,n=9,hub=.36,deep=.2){const f=new THREE.Group();f.position.set(x,y,z);const P=[],I=[],A=8,Bn=7;
 for(let k=0;k<n;k++){const o=P.length/3;for(let i=0;i<=A;i++)for(let j=0;j<=Bn;j++){const u=i/A,t=j/Bn,q=r*(hub+(.985-hub)*u),a=k*Math.PI*2/n+u*u*.55+t*(.62-.12*u);P.push(Math.cos(a)*q,Math.sin(a)*q,(.5-t)*deep+Math.sin(t*Math.PI)*.035)}
  for(let i=0;i<A;i++)for(let j=0;j<Bn;j++){const a=o+i*(Bn+1)+j,b=a+Bn+1;I.push(a,b,a+1,b,b+1,a+1)}}
 const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));q.setIndex(I);q.computeVertexNormals();const bm=m.clone();bm.side=THREE.DoubleSide;add(f,q,bm);
 cyl(f,r*hub,deep*1.05,m,0,0,.01);cyl(f,r*hub*.72,.012,mat('#c9ccd1',.6,.35),0,0,deep*.53+.012);g.add(f);return f}
function fan120(g,s,m,bm){const h=rr(s,s,s*.07);hole(h,0,0,s*.465);for(const a of[-1,1])for(const b of[-1,1])hole(h,a*s*.435,b*s*.435,s*.02);slab(g,h,.4,m,0,0,0,.02);for(let k=0;k<4;k++){const b=box(g,s*.93,.05,.05,m,0,0,-.16);b.rotation.z=k*Math.PI/4}return blades(g,s*.445,0,0,.03,bm,9,.36,.26)}
const spinners=[];
function setup(){
 ren=new THREE.WebGLRenderer({antialias:true,alpha:true});ren.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
 ren.outputEncoding=THREE.sRGBEncoding;ren.toneMapping=THREE.ACESFilmicToneMapping;ren.toneMappingExposure=.86;ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;ren.shadowMap.autoUpdate=false;
 el.prepend(ren.domElement);scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(30,1,.1,120);
 /* a photo studio made of soft boxes: metal needs something to reflect */
 {const s=new THREE.Scene(),b=(w,h,d,x,y,z,c,i)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);s.add(m)};
  b(40,30,40,0,0,0,'#8c8a88',.42);b(16,.2,12,0,13,4,'#fff',9);b(.2,14,8,-17,4,6,'#eaf2ff',5);b(.2,16,5,17,3,8,'#fff3e2',6);b(10,6,.2,3,4,18,'#ffffff',3);b(40,.2,40,0,-13,0,'#6b625c',.5);
  const p=new THREE.PMREMGenerator(ren);scene.environment=p.fromScene(s,.03).texture;p.dispose()}
 const key=new THREE.DirectionalLight('#fff6ea',2.5);key.position.set(5,10,13);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:2,far:36});key.shadow.bias=-.0006;key.shadow.normalBias=.025;key.shadow.radius=3;scene.add(key);
 /* materials */
 const spangle=paint(512,512,(c,w,h)=>{c.fillStyle='#8f8f8f';c.fillRect(0,0,w,h);for(let i=0;i<900;i++){const v=105+rnd()*85|0;c.fillStyle=`rgba(${v},${v},${v},.35)`;c.beginPath();const x=rnd()*w,y=rnd()*h;for(let k=0;k<5;k++)c.lineTo(x+(rnd()-.5)*50,y+(rnd()-.5)*50);c.fill()}},false);spangle.wrapS=spangle.wrapT=THREE.RepeatWrapping;spangle.repeat.set(.3,.3);
 const brush=paint(256,256,(c,w,h)=>{c.fillStyle='#808080';c.fillRect(0,0,w,h);for(let i=0;i<700;i++){const v=80+rnd()*110|0;c.fillStyle=`rgba(${v},${v},${v},.3)`;c.fillRect(0,rnd()*h,w,1)}},false);
 const steel=mat('#b8bbbd',.92,.75,{roughnessMap:spangle}),chrome=mat('#d5d7da',1,.24),alu=mat('#c6c9cc',1,.42,{roughnessMap:brush}),black=mat('#17181a',.1,.55),paintB=mat('#1b1c1f',.45,.5),gold=mat('#e0b04a',1,.3),plastic=mat('#26272b',0,.42),ivory=mat('#e4e0d4',0,.5),copper=mat('#c07a4c',1,.33);
 /* case */
 const c=new THREE.Group();scene.add(c);
 {const s=rr(8.1,8.3,.05);for(const[x,y,w,h]of[[1.55,2,.55,1.5],[1.55,-.2,.55,1.3],[-.4,-2.35,1.6,.45]]){const p=rr(w,h,.16);s.holes.push(new THREE.Path(p.getPoints(8).map(v=>v.add(new THREE.Vector2(x,y))).reverse()))}slab(c,s,.07,steel,0,0,-1.76,.01);box(c,8.1,8.3,.03,paintB,0,0,-1.98)}
 box(c,8.2,.07,3.7,steel,0,-4.13,-.1);box(c,8.2,.07,3.7,steel,0,4.13,-.1);box(c,8.5,.06,3.86,paintB,.12,4.2,-.08);box(c,8.5,.06,3.86,paintB,.12,-4.2,-.08);
 for(const y of[-4.07,4.07])box(c,8,.16,.05,steel,0,y,1.74);
 const perf=(rx,ry)=>{const t=paint(64,64,(x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);x.fillStyle='#000';for(const[a,b]of[[16,16],[48,48],[48,-16],[16,80],[-16,48],[80,16]]){x.beginPath();x.arc(a,b,13,0,7);x.fill()}},false);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);return t};
 const side=(w,h,t,x,y,z)=>{const m=add(c,new THREE.PlaneGeometry(w,h),mat('#b8bbbd',.9,.5,{alphaMap:t,alphaTest:.5,side:THREE.DoubleSide}),x,y,z);m.rotation.y=Math.PI/2;return m};
 /* rear wall: solid frame, fan vent, slot covers, port shield */
 box(c,.07,.9,3.6,steel,-4.1,3.72,-.1);side(2.35,2.3,perf(11,11),-4.1,2.15,.55);box(c,.07,2.3,.12,steel,-4.1,2.15,1.68);box(c,.05,2.9,.95,chrome,-4.08,2.3,-1.15);for(let k=0;k<7;k++)box(c,.05,.24,1.55,chrome,-4.08,.55-k*.33,-.65);box(c,.07,2.6,1.6,steel,-4.1,-.3,.95);box(c,.07,.4,3.6,steel,-4.1,-1.75,-.1);box(c,.07,2.2,.45,steel,-4.1,-3.05,1.5);
 {const f=new THREE.Group();f.position.set(-3.82,2.15,.55);f.rotation.y=Math.PI/2;c.add(f);spinners.push(fan120(f,2.15,black,mat('#2a2b2f',0,.38)))}
 /* front wall, bezel and intake fan */
 side(3.5,8.1,perf(16,38),3.98,0,-.1);box(c,.1,8.2,.2,steel,3.98,0,1.65);const bz=rbox(c,3.86,8.5,.42,mat('#1d1e21',.05,.42),4.36,0,-.08,.16,.07);bz.rotation.y=Math.PI/2;
 for(let k=0;k<26;k++)box(c,.03,.045,2.7,mat('#08090a',0,.8),4.575,-3.3+k*.17,-.08);box(c,.03,.06,3,chrome,4.58,1.45,-.08);
 led=box(c,.03,.07,.34,mat('#3a3b3f',0,.3),4.585,2.35,-.08);{const b=add(c,new THREE.CylinderGeometry(.24,.24,.05,32),chrome,4.59,2.9,-.08);b.rotation.z=Math.PI/2}for(const z of[-.7,.55])box(c,.03,.3,.12,mat('#0b3f8f',0,.4),4.59,2.9,z);
 {const f=new THREE.Group();f.position.set(3.74,1.7,-.1);f.rotation.y=-Math.PI/2;c.add(f);spinners.push(fan120(f,2.15,black,mat('#2a2b2f',0,.38)))}
 /* drive cage */
 for(const x of[1.7,3.8])box(c,.05,3,1.2,steel,x,-2.6,-1.1);box(c,2.1,.05,1.2,steel,2.75,-1.08,-1.1);
 for(const x of[-3.2,3.3])for(const z of[-1.4,1.2])cyl(c,.24,.2,black,x,-4.32,z).rotation.x=0;
 {const t=paint(256,256,(x)=>{const g=x.createRadialGradient(128,128,20,128,128,128);g.addColorStop(0,'rgba(20,14,12,.62)');g.addColorStop(.6,'rgba(20,14,12,.35)');g.addColorStop(1,'rgba(20,14,12,0)');x.fillStyle=g;x.fillRect(0,0,256,256)});const m=new THREE.Mesh(new THREE.PlaneGeometry(13,7.4),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(0,-4.42,0);scene.add(m);
  const f=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.ShadowMaterial({opacity:.28}));f.rotation.x=-Math.PI/2;f.position.y=-4.43;f.receiveShadow=true;scene.add(f)}
 cord=tube(c,[[-4.15,-3.3,-.1],[-4.9,-3.35,0],[-5.5,-4.2,.5],[-6.6,-4.32,1.3],[-10,-4.32,2.2]],.11,black);
 const P=(k,x,y,z)=>{const g=new THREE.Group();home[k]=V(x,y,z);scene.add(g);G[k]=g;return g};
 /* motherboard */
 let g=P('board',-1.3,1.15,-1.5);
 const pcb=(w,h,base,lit,n,txt)=>paint(w,h,(x)=>{x.fillStyle=base;x.fillRect(0,0,w,h);x.strokeStyle=lit;x.lineWidth=2;for(let i=0;i<n;i++){let a=rnd()*w,b=rnd()*h;const m=2+rnd()*7|0,dx=rnd()<.5?1:-1,L=30+rnd()*170,v=rnd()<.5;x.globalAlpha=.55;for(let k=0;k<m;k++){x.beginPath();const o=k*6;if(v){x.moveTo(a+o,b);x.lineTo(a+o,b+L);x.lineTo(a+o+dx*45,b+L+45);x.lineTo(a+o+dx*45,b+L*1.7)}else{x.moveTo(a,b+o);x.lineTo(a+L,b+o);x.lineTo(a+L+45,b+o+dx*45);x.lineTo(a+L*1.8,b+o+dx*45)}x.stroke()}}x.globalAlpha=1;for(let i=0;i<n*5;i++){x.fillStyle=rnd()<.6?'#c9b26a':'#cfd4d0';const a=rnd()*w,b=rnd()*h;x.beginPath();x.arc(a,b,2.2,0,7);x.fill();x.fillStyle='#0c1a12';x.beginPath();x.arc(a,b,1,0,7);x.fill()}x.fillStyle='#dfe8df';x.strokeStyle='#dfe8df';x.lineWidth=1.5;if(txt)txt(x,w,h)});
 const bt=pcb(1024,1264,'#0b3a24','#17583a',150,(x,w,h)=>{x.font='14px Arial';for(let i=0;i<150;i++)x.fillText('RCLQU'[i%5]+(100+i*7%800),rnd()*w,rnd()*h);for(let i=0;i<60;i++)x.strokeRect(rnd()*w,rnd()*h,14+rnd()*26,10+rnd()*16);x.font='bold 34px Arial';x.fillText('RUBY LAB  RB-1 REV 1.0',60,745);x.font='bold 20px Arial';x.fillText('CPU_FAN',500,60);x.fillText('DIMM A1 A2 B1 B2',770,640);x.fillText('PCIE_X16',70,860)});
 rbox(g,4.5,5.55,.07,mat('#0f3a26',0,.5),0,0,0,.04,.008);face(g,4.48,5.53,bt,0,0,.038,{roughness:.42,metalness:.08});
 for(const x of[-2.1,.3,2.1])for(const y of[-2.6,-.55,2.6])screw(g,x,y,.06,.075);
 const cx=.05,cy=1.05;rbox(g,1.12,1.2,.1,ivory,cx,cy,.09,.04);{const s=rr(1.02,1.1,.05);s.holes.push(new THREE.Path(rr(.72,.72,.03).getPoints(4).reverse()));slab(g,s,.05,chrome,cx,cy,.16)}tube(g,[[cx+.6,cy+.5,.14],[cx+.6,cy-.5,.14],[cx+.66,cy-.56,.2]],.018,chrome,10);
 [1.2,1.4,1.6,1.8].forEach((x,i)=>{rbox(g,.11,2.5,.17,i%2?mat('#1c4fa0',0,.45):plastic,x,1.05,.11,.02);for(const y of[-.28,2.38])box(g,.1,.16,.28,ivory,x,y,.15)});
 rbox(g,3.2,.13,.2,plastic,-.45,-.9,.12,.03);box(g,3.1,.03,.01,mat('#050505'),-.45,-.9,.225);for(const y of[-1.6,-2.05])rbox(g,y<-2?1:.95,.12,.2,y<-2?ivory:plastic,-1.35,y,.12,.03);
 rbox(g,.32,1.06,.24,ivory,2.06,.95,.14,.02);many(g,new THREE.BoxGeometry(.07,.06,.02),black,Array.from({length:24},(_,i)=>[2.0+(i%2)*.12,.5+(i>>1)*.082,.262]));rbox(g,.36,.34,.24,ivory,-1.55,2.5,.14,.02);
 for(let k=0;k<4;k++)rbox(g,.3,.13,.16,mat('#a32020',0,.45),2.05,-1.12+k*.19,.11,.015);
 {const h=new THREE.Group();h.position.set(1.75,-1.68,.05);g.add(h);rbox(h,.85,.85,.08,alu,0,0,.05,.03);for(let k=0;k<9;k++)box(h,.035,.82,.2,alu,-.36+k*.09,0,.18)}
 {const h=new THREE.Group();h.position.set(-1.05,1.2,.1);g.add(h);for(let k=0;k<12;k++)box(h,.3,.05,.42,alu,0,-.72+k*.13,.18);box(h,.34,1.6,.06,alu,0,0,0)}
 const io=[['#1d56b8',.42],['#d6d8db',.5],['#1d56b8',.34],['#d6d8db',.46],['#2f9d6a',.34]];let yy=2.3;for(const[k,h]of io){rbox(g,.72,h-.04,.55,chrome,-1.9,yy-h/2,.32,.02);box(g,.02,h*.6,.3,mat(k,0,.5),-2.27,yy-h/2,.32);yy-=h+.02}
 many(g,new THREE.CylinderGeometry(.062,.062,.2,18),alu,[...Array(9)].map((_,i)=>[-.6+i*.17,2.25,.14,Math.PI/2]).concat([...Array(5)].map((_,i)=>[-.72,.3+i*.17,.14,Math.PI/2]),[[1.95,-.35,.14,Math.PI/2],[.65,-.5,.14,Math.PI/2],[.82,-.5,.14,Math.PI/2],[-1.95,-1.4,.14,Math.PI/2],[-1.95,-1.7,.14,Math.PI/2]]));
 many(g,new THREE.BoxGeometry(.2,.2,.16),mat('#3a3c40',.5,.55),[...Array(6)].map((_,i)=>[-.5+i*.25,2.48,.12]).concat([...Array(5)].map((_,i)=>[-.55,.35+i*.24,.12]).slice(0,0)));
 many(g,new THREE.BoxGeometry(.24,.24,.05),mat('#141517',0,.4),[[-1.9,-1.05,.06],[.45,-1.6,.06],[-.5,-2.4,.06],[.1,-1.45,.06],[1.7,-.62,.06],[-.1,-2.3,.06]]);
 many(g,new THREE.BoxGeometry(.07,.035,.03),mat('#b9a27a',.1,.5),Array.from({length:190},()=>[(rnd()-.5)*4.2,(rnd()-.5)*5.2,.05,0,0,rnd()<.5?Math.PI/2:0]).filter(p=>!(p[0]>-.6&&p[0]<2&&p[1]>-.2&&p[1]<2.3)));
 many(g,new THREE.BoxGeometry(.02,.02,.16),gold,Array.from({length:36},(_,i)=>[-1+(i%18)*.07,-2.62+(i/18|0)*.07,.1]));
 /* processor */
 g=P('cpu',-1.25,2.2,-1.3);rbox(g,.72,.72,.04,mat('#1f6a3c',0,.45),0,0,0,.02,.005);rbox(g,.6,.6,.07,chrome,0,0,.05,.05,.02);
 face(g,.52,.52,paint(256,256,x=>{x.fillStyle='#b9bcc0';x.fillRect(0,0,256,256);for(let i=0;i<256;i++){x.fillStyle=`rgba(${i%3?255:90},${i%3?255:90},${i%3?255:90},.06)`;x.fillRect(0,i,256,1)}x.fillStyle='#4a4d52';x.font='bold 34px Arial';x.fillText('RUBY C5',22,70);x.font='23px Arial';['3.60 GHz  6 CORE','LOT RL2612A','MADE FOR LEARNING'].forEach((t,i)=>x.fillText(t,22,116+i*34,212));x.beginPath();x.moveTo(8,248);x.lineTo(34,248);x.lineTo(8,222);x.fill()}),0,0,.087,{metalness:.85,roughness:.36});
 /* cooler: radial aluminium fins, copper core, fan on top */
 g=P('fan',-1.25,2.2,-1.16);cyl(g,.3,.56,copper,0,0,.3);many(g,new THREE.BoxGeometry(.5,.022,.54),alu,Array.from({length:52},(_,i)=>{const a=i*Math.PI*2/52;return[Math.cos(a)*.54,Math.sin(a)*.54,.31,0,0,a]}));
 {const r=new THREE.Shape();r.absarc(0,0,.9,0,Math.PI*2);hole(r,0,0,.83);slab(g,r,.3,black,0,0,.76,.012)}for(let k=0;k<4;k++){const a=Math.PI/4+k*Math.PI/2,x=Math.cos(a),y=Math.sin(a);const l=box(g,.36,.12,.07,black,x*.98,y*.98,.62);l.rotation.z=a;cyl(g,.09,.62,black,x*1.12,y*1.12,.34,20);cyl(g,.12,.09,plastic,x*1.12,y*1.12,.68,20);const s=box(g,.84,.05,.04,black,x*.42,y*.42,.62);s.rotation.z=a}
 rotor=blades(g,.81,0,0,.77,mat('#2b2c31',0,.36),7,.36,.2);tube(g,[[.6,.62,.66],[.9,.95,.6],[1,1.35,.25],[.7,1.5,-.1]],.03,black,16);
 face(rotor,.42,.42,paint(128,128,x=>{x.fillStyle='#e9e9ea';x.beginPath();x.arc(64,64,62,0,7);x.fill();x.fillStyle='#a3123a';x.font='bold 28px Arial';x.textAlign='center';x.fillText('RUBY',64,60);x.fillStyle='#333';x.font='15px Arial';x.fillText('12 V  0.2 A',64,84)}),0,0,.135,{alphaTest:.5});
 /* dust: matted felt plus loose fibres */
 dust=new THREE.Group();g.add(dust);dust.visible=false;const felt=paint(256,256,(x,w)=>{for(let i=0;i<5200;i++){const a=rnd()*7,r=Math.sqrt(rnd())*122,v=62+rnd()*52|0;x.strokeStyle=`rgba(${v},${v-7},${v-15},${.25+rnd()*.5})`;x.lineWidth=1+rnd()*1.6;const px=128+Math.cos(a)*r,py=128+Math.sin(a)*r;if(rnd()<.3&&Math.sin(a*3+r*.06)>.2)continue;x.beginPath();x.moveTo(px,py);x.quadraticCurveTo(px+(rnd()-.5)*22,py+(rnd()-.5)*22,px+(rnd()-.5)*26,py+(rnd()-.5)*26);x.stroke()}});
 for(let k=0;k<4;k++){const m=face(dust,1.74,1.74,felt,0,0,.885+k*.022,{transparent:true,depthWrite:false,roughness:1,opacity:.92-k*.12});m.rotation.z=k*1.3}
 many(dust,new THREE.CylinderGeometry(.004,.004,.09,4),mat('#6a635a',0,1),Array.from({length:520},()=>{const a=rnd()*7,r=.2+rnd()*.68;return[Math.cos(a)*r,Math.sin(a)*r,.89+rnd()*.07,rnd()*3,rnd()*3,rnd()*3,.5+rnd()]}));
 many(dust,new THREE.IcosahedronGeometry(.05,1),mat('#5d574f',0,1),Array.from({length:150},(_,i)=>{const a=i*.42;return[Math.cos(a)*(.76+rnd()*.06),Math.sin(a)*(.76+rnd()*.06),.08+rnd()*.5,rnd(),rnd(),rnd(),.5+rnd()*.9]}));
 /* memory */
 g=P('ram',.3,2.2,-1.02);const rt=pcb(256,1024,'#12492f','#1f6b47',26),rl=paint(128,384,x=>{x.fillStyle='#f3f3f1';x.fillRect(0,0,128,384);x.save();x.translate(20,364);x.rotate(-Math.PI/2);x.fillStyle='#a3123a';x.font='bold 40px Arial';x.fillText('RUBY 8 GB',0,24);x.fillStyle='#222';x.font='22px Arial';x.fillText('DDR4 3200  1.2 V',0,56);for(let i=0;i<60;i++)x.fillRect(i*5.6,70,1+i%4,20);x.restore()});
 for(const x of[-.2,.2]){const st=new THREE.Group();st.position.x=x;const b=box(st,.035,2.4,.56,mat('#0f3a26',0,.45),0,0,.05);for(const s of[-1,1]){const f=face(st,.56,2.4,rt,s*.019,0,.05,{roughness:.45});f.rotation.y=s*Math.PI/2;for(let k=0;k<8;k++)rbox(st,.05,.23,.3,mat('#15161a',0,.38),s*.04,-1.02+k*.29,.1,.01,.004);many(st,new THREE.BoxGeometry(.008,.03,.07),gold,Array.from({length:52},(_,i)=>[s*.021,-1.1+i*.043,-.19]))}
  const l=face(st,.3,.86,rl,.068,.1,.1);l.rotation.y=Math.PI/2;g.add(st)}
 /* graphics card */
 g=P('gpu',-1.6,-.05,-.35);box(g,4.1,.045,1.9,mat('#0d2b1f',0,.45),0,.3,0);rbox(g,4.05,1.84,.05,mat('#202226',.75,.42),0,.35,0,.08,.012).rotation.x=Math.PI/2;
 many(g,new THREE.BoxGeometry(.018,.42,1.6),alu,Array.from({length:74},(_,i)=>[-1.92+i*.0525,.05,0]));for(const z of[-.35,.2]){const p=add(g,new THREE.CylinderGeometry(.055,.055,3.9,14),copper,0,.13,z);p.rotation.z=Math.PI/2}
 {const s=rr(4.1,1.9,.14);hole(s,-.98,0,.8);hole(s,.98,0,.8);const m=slab(g,s,.3,mat('#1a1b1e',.1,.38),0,-.26,0,.03);m.rotation.x=Math.PI/2}
 for(const x of[-.98,.98]){const f=new THREE.Group();f.position.set(x,-.25,0);f.rotation.x=Math.PI/2;g.add(f);spinners.push(blades(f,.78,0,0,0,mat('#2c2d32',0,.36),11,.32,.18))}
 box(g,3.4,.34,.05,mat('#1a1b1e',.1,.35),.1,-.2,.955);face(g,1.7,.24,paint(512,72,x=>{x.fillStyle='#1a1b1e';x.fillRect(0,0,512,72);x.fillStyle='#e9e9ec';x.font='bold 46px Arial';x.fillText('RUBY GRAPHICS',30,52);x.fillStyle='#d01a4a';x.beginPath();x.moveTo(470,60);x.lineTo(448,30);x.lineTo(458,14);x.lineTo(482,14);x.lineTo(492,30);x.fill()}),-.2,-.2,.985,{roughness:.35});
 rbox(g,.05,.95,2.1,chrome,-2.12,0,0,.02,.01);for(const z of[-.5,.05,.55])box(g,.03,.17,.4,black,-2.14,.05,z);many(g,new THREE.BoxGeometry(.03,.02,.14),gold,Array.from({length:60},(_,i)=>[-1.05+i*.045,.3,-1]));
 /* storage drive */
 g=P('disk',2.75,-2.45,-.5);rbox(g,1.85,2.65,.42,mat('#54575c',.85,.5),0,0,0,.08,.03);rbox(g,1.72,2.5,.06,alu,0,0,.22,.12,.02);
 face(g,1.32,1.5,paint(528,600,x=>{x.fillStyle='#f6f6f4';x.fillRect(0,0,528,600);x.fillStyle='#a3123a';x.fillRect(0,0,528,96);x.fillStyle='#fff';x.font='bold 52px Arial';x.fillText('RUBY STORAGE',26,66);x.fillStyle='#16171a';x.font='bold 92px Arial';x.fillText('1 TB',26,200);x.font='25px Arial';['3.5 inch hard drive   7200 RPM','SATA 6 Gb/s   5 V 0.6 A   12 V 0.5 A','S/N RB01 2612 0077','Do not cover the breather hole'].forEach((t,i)=>x.fillText(t,26,254+i*38,476));for(let i=0;i<92;i++)x.fillRect(26+i*5.1,416,1+(i*7)%4,110);x.font='20px Arial';x.fillText('RB01TB72S6',180,562)}),0,-.18,.256,{roughness:.4});for(const a of[-.77,.77])for(const b of[-1.14,0,1.14])screw(g,a,b,.255,.06);box(g,1.1,.12,.2,black,-.25,-1.34,0);
 /* power supply */
 g=P('psu',-2.5,-3.28,-.15);rbox(g,2.8,1.6,2.6,mat('#2a2c30',.55,.48),0,0,0,.03,.02);
 face(g,2.3,1.15,paint(1024,512,x=>{x.fillStyle='#f1f1ee';x.fillRect(0,0,1024,512);x.fillStyle='#17181b';x.fillRect(0,0,1024,104);x.fillStyle='#fff';x.font='bold 60px Arial';x.fillText('RUBY POWER  550 W',32,74);x.strokeStyle='#17181b';x.lineWidth=3;x.fillStyle='#17181b';x.font='bold 32px Arial';[['DC OUTPUT','+3.3 V','+5 V','+12 V','+5 VSB'],['MAX CURRENT','20 A','20 A','42 A','2.5 A']].forEach((r,j)=>r.forEach((t,i)=>{const a=[32,300,470,640,810][i];x.strokeRect(a,132+j*62,i?170:268,62);x.fillText(t,a+14,174+j*62)}));x.fillStyle='#f4c20d';x.strokeStyle='#17181b';x.beginPath();x.moveTo(100,300);x.lineTo(180,440);x.lineTo(20+12,440);x.closePath();x.fill();x.stroke();x.fillStyle='#17181b';x.font='bold 76px Arial';x.fillText('!',93,420);x.font='bold 42px Arial';x.fillText('DANGER: DO NOT OPEN',220,350);x.font='28px Arial';x.fillText('Stored charge inside, even when unplugged.',220,398);x.fillText('AC INPUT 100-240 V  50/60 Hz',220,440)}),-.05,0,1.302,{roughness:.45});
 {const v=new THREE.Group();v.position.set(0,.81,0);v.rotation.x=-Math.PI/2;g.add(v);cyl(v,1.08,.02,mat('#060607',0,.9),0,0,-.005,48);const wm=chrome;for(let k=1;k<7;k++)add(v,new THREE.TorusGeometry(k*.175,.014,6,48),wm,0,0,.04);for(let k=0;k<2;k++){const b=box(v,2.2,.025,.02,wm,0,0,.025);b.rotation.z=k*Math.PI/2+.78}}
 for(const a of[-1.28,1.28])for(const b of[-.68,.68])screw(g,a,b,1.31,.055);cyl(g,.2,.05,black,1.4,.05,.25).rotation.set(0,0,Math.PI/2);
 /* clock battery */
 g=P('cell',-.45,-1.25,-1.38);cyl(g,.29,.1,plastic,0,0,-.03);cyl(g,.24,.075,chrome,0,0,.055,40);face(g,.44,.44,paint(256,256,x=>{x.fillStyle='#c9ccd0';x.beginPath();x.arc(128,128,126,0,7);x.fill();x.strokeStyle='#8b8f95';x.lineWidth=3;x.beginPath();x.arc(128,128,108,0,7);x.stroke();x.fillStyle='#565a60';x.textAlign='center';x.font='bold 74px Arial';x.fillText('+',128,92);x.font='bold 36px Arial';x.fillText('CR2032',128,140);x.font='30px Arial';x.fillText('3 V',128,180)}),0,0,.095,{alphaTest:.5,metalness:.9,roughness:.3});const clip=box(g,.09,.16,.05,chrome,.24,0,.1);clip.rotation.y=.3;
 /* cable looms */
 const loom=(pts,plug,rot)=>{const h=new THREE.Group();scene.add(h);['#e8c21a','#e8c21a','#c42222','#c42222','#111214','#111214','#111214','#e06a18','#111214','#c42222','#2f8d3f','#e06a18','#111214','#6b3fa0'].forEach((k,i)=>{const a=i*2.4,r=.035*Math.sqrt(i+.5),q=pts.map((p,n)=>{const e=n===pts.length-1?1:0;return e?[p[0]+(i%2?.05:-.05),p[1]+(i/14-.5)*.8,p[2]]:[p[0]+Math.cos(a)*r*(1+n*.25),p[1]+Math.sin(a+n*.5)*r,p[2]+Math.sin(a)*r]});tube(h,q,.032,mat(k,0,.45),44)});const p=new THREE.Group();p.position.set(...plug);p.rotation.set(...rot);h.add(p);rbox(p,.3,1.04,.36,ivory,0,0,0,.03);box(p,.08,.3,.4,ivory,.18,0,.02);return h};
 tubes.psu=loom([[-1.12,-3.25,.1],[-.3,-3.25,.25],[.85,-2.4,.2],[1.5,-.2,.15],[1.45,1.6,-.15],[.76,2.1,-.95]],[.76,2.1,-1.1],[0,0,0]);
 tubes.psuBad=loom([[-1.12,-3.25,.1],[-.3,-3.25,.3],[.7,-2.7,.7],[1.35,-1.4,1.1],[1.4,-.1,1.35],[1.25,.75,1.5]],[1.2,.95,1.62],[.5,-.5,.35]);
 const red=mat('#b3151c',0,.38),sata=(pts,plug,rot)=>{const h=new THREE.Group();scene.add(h);for(let k=0;k<4;k++)tube(h,pts.map(p=>[p[0],p[1],p[2]+k*.05]),.036,red);const e=new THREE.Group();e.position.set(...plug);e.rotation.set(...rot);h.add(e);rbox(e,.42,.16,.26,mat('#111214',0,.4),0,0,0,.02);box(e,.22,.04,.3,chrome,0,.09,.02);return h};
 tubes.disk=sata([[2.3,-3.85,-.55],[1.9,-4,-.4],[1.45,-3.2,-.45],[1.5,-1,-.6],[1.35,.05,-.85],[.85,.05,-1.15]],[.76,.05,-1.15],[0,0,0]);
 tubes.diskBad=sata([[2.3,-3.85,-.55],[1.9,-4,-.3],[1.4,-3.4,.4],[1.1,-2.4,1],[1.05,-1.7,1.25]],[1.05,-1.55,1.3],[.4,.3,1.3]);
 /* each part gets its own copies of materials so it can be highlighted alone */
 for(const k of KEYS){const m=new Map();G[k].traverse(o=>{if(!o.material)return;if(!m.has(o.material))m.set(o.material,o.material.clone());o.material=m.get(o.material)})}
 for(const k of KEYS){G[k].traverse(o=>{o.userData.k=k});pos[k]=home[k].clone();goal[k]=home[k].clone()}
 for(const k of['psu','psuBad','disk','diskBad'])tubes[k].traverse(o=>{o.userData.k=k.slice(0,4).replace('psuB','psu')});

}
setup();ren.toneMappingExposure=.92;
const glow=new THREE.PointLight('#fff',0,9,1.6);glow.position.set(.6,.6,1.6);scene.add(glow);
const st={pull:0,dust:false,on:false,colour:null},cur={pull:.01,az:.42,el:.2,d:21};
const spin=[rotor,...spinners];
function apply(){dust.visible=st.dust;tubes.psuBad.visible=tubes.diskBad.visible=false;tubes.psu.visible=tubes.disk.visible=st.pull<.05;led.material.emissive.set(st.on?'#6fc4ff':'#000');const c=st.colour?col(st.colour):col('#000');glow.color.copy(st.colour?col(st.colour):col('#fff'));glow.intensity=st.on&&st.colour?5:0;for(const s of spin)s.traverse(o=>{if(o.material&&o.material.emissive){o.material.emissive.copy(c);o.material.emissiveIntensity=st.on?.55:0}});ren.shadowMap.needsUpdate=true;loop.poke()}
const loop=run(el,ren,scene,cam,(t,drag)=>{const p0=cur.pull;cur.pull=ease(cur.pull,st.pull,.09);const moving=Math.abs(cur.pull-st.pull)>.003;if(!moving)cur.pull=st.pull;if(p0!==cur.pull){for(const k of KEYS){const o=OUT[k];G[k].position.set(home[k].x+o[0]*cur.pull,home[k].y+o[1]*cur.pull,home[k].z+o[2]*cur.pull)}ren.shadowMap.needsUpdate=true}
 if(st.on&&!calm)for(const s of spin)s.rotation.z-=.36;
 const ta=.42+drag.az+(calm?0:ptr.x*.16),te=.2+(calm?0:ptr.y*.07);cur.az=ease(cur.az,ta,.08);cur.el=ease(cur.el,te,.08);const d=20.5*Math.max(1,1.02/cam.aspect)*(1+cur.pull*.1);
 cam.position.set(Math.sin(cur.az)*Math.cos(cur.el)*d,Math.sin(cur.el)*d-.1,Math.cos(cur.az)*Math.cos(cur.el)*d);cam.lookAt(0,-.2,cur.pull*.8);return moving||st.on&&!calm||Math.abs(cur.az-ta)+Math.abs(cur.el-te)>.002});
let onpick=null;ren.domElement.addEventListener('click',e=>{if(loop.moved()||!onpick)return;const r=ren.domElement.getBoundingClientRect(),c=new THREE.Raycaster();c.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:-(e.clientY-r.top)/r.height*2+1},cam);for(const h of c.intersectObjects(scene.children,true)){let v=true;for(let o=h.object;o;o=o.parent)if(!o.visible)v=false;const k=v&&KEYS.find(k=>{let y=false;G[k].traverse(o=>{if(o===h.object)y=true});return y});if(k){onpick(k);break}}});
apply();return{set(o){Object.assign(st,o);apply()},onPick(f){onpick=f}}}

function robot(el){
const V=(x,y,z)=>new THREE.Vector3(x,y,z);let scene,cam,ren,B3,rob,wheels=[],ring,size,M={},head;
const MAP=['#####','S...G'],map=()=>MAP,find1=c=>{for(let y=0;y<MAP.length;y++){const x=MAP[y].indexOf(c);if(x>=0)return[x,y]}},PX=x=>x-2,PZ=y=>y-.5;
const col=c=>new THREE.Color(c).convertSRGBToLinear();
function mat(c,m=0,r=.6,x){return new THREE.MeshStandardMaterial(Object.assign({color:col(c),metalness:m,roughness:r},x))}
/* textures are painted on canvases, so nothing has to be downloaded */
function paint(w,h,f,colour=true){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(colour)t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t}
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
function add(g,geo,m,x=0,y=0,z=0){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o}
const box=(g,w,h,d,m,x,y,z)=>add(g,new THREE.BoxGeometry(w,h,d),m,x,y,z);
function rr(w,h,r){const s=new THREE.Shape(),a=w/2,b=h/2;s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);return s}
function hole(s,x,y,r){const p=new THREE.Path();p.absarc(x,y,r,0,Math.PI*2,true);s.holes.push(p)}
function slab(g,s,d,m,x,y,z,b=.015){const e=new THREE.ExtrudeGeometry(s,{depth:Math.max(.001,d-2*b),bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelOffset:-b,bevelSegments:2,curveSegments:20});e.translate(0,0,-d/2+b);return add(g,e,m,x,y,z)}
const rbox=(g,w,h,d,m,x,y,z,r=.05,b)=>slab(g,rr(w,h,r),d,m,x,y,z,b);
function cyl(g,r,h,m,x,y,z,n=32,r2=r){const o=add(g,new THREE.CylinderGeometry(r,r2,h,n),m,x,y,z);o.rotation.x=Math.PI/2;return o}
function tube(g,pts,r,m,n=40){return add(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),n,r,7),m)}
function face(g,w,h,t,x,y,z,o){const m=add(g,new THREE.PlaneGeometry(w,h),mat('#fff',0,.5,Object.assign({map:t},o)),x,y,z);m.castShadow=false;return m}
function many(g,geo,m,list){const o=new THREE.InstancedMesh(geo,m,list.length),d=new THREE.Object3D();list.forEach((p,i)=>{d.position.set(p[0],p[1],p[2]);d.rotation.set(p[3]||0,p[4]||0,p[5]||0);d.scale.setScalar(p[6]||1);d.updateMatrix();o.setMatrixAt(i,d.matrix)});o.castShadow=o.receiveShadow=true;g.add(o);return o}

function setup(){
 ren=new THREE.WebGLRenderer({antialias:true,alpha:true});ren.setPixelRatio(Math.min(devicePixelRatio||1,1.5));ren.outputEncoding=THREE.sRGBEncoding;ren.toneMapping=THREE.ACESFilmicToneMapping;ren.toneMappingExposure=.62;ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;
 const cv=ren.domElement;el.prepend(cv);scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(32,1,.1,100);
 {const s=new THREE.Scene(),b=(w,h,d,x,y,z,c,i)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);s.add(m)};b(40,30,40,0,0,0,'#8c8a88',.45);b(14,.2,12,3,13,0,'#fff',8);b(.2,14,8,-17,4,6,'#eaf2ff',5);b(.2,16,5,17,3,8,'#fff3e2',5);const p=new THREE.PMREMGenerator(ren);scene.environment=p.fromScene(s,.03).texture;p.dispose()}
 const k=new THREE.DirectionalLight('#fff6ea',2);k.position.set(5,11,6);k.castShadow=true;k.shadow.mapSize.set(2048,2048);Object.assign(k.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:2,far:26});k.shadow.bias=-.0005;k.shadow.normalBias=.02;k.shadow.radius=3;scene.add(k);
 const grain=(base,dark)=>paint(512,512,(c,w,h)=>{c.fillStyle=base;c.fillRect(0,0,w,h);for(let i=0;i<260;i++){c.strokeStyle=dark;c.globalAlpha=.04+rnd()*.13;c.lineWidth=.6+rnd()*2.4;const y=rnd()*h,a=(rnd()-.5)*26;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(w*.3,y+a,w*.65,y-a,w,y+a*.4);c.stroke()}c.globalAlpha=1});
 M.wood=mat('#fff',0,.62,{map:grain('#e3c79c','#8a5a2a')});M.wall=mat('#fff',0,.5,{map:grain('#b97b45','#4b2509')});M.steel=mat('#c9ccd0',1,.35);M.black=mat('#1a1b1e',.05,.6);M.tyre=mat('#141416',0,.92);M.yellow=mat('#e8b317',0,.42);M.pcb=mat('#0f5a36',0,.42);
 const f=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.ShadowMaterial({opacity:.3}));f.rotation.x=-Math.PI/2;f.position.y=-.26;f.receiveShadow=true;scene.add(f);
 B3=new THREE.Group();scene.add(B3);
 /* the robot: the kind of small two-wheel kit learners can build for real. Front is +x */
 rob=new THREE.Group();scene.add(rob);{const g=rob;const p=rbox(g,.62,.4,.03,mat('#c22a4e',.1,.35),0,.15,0,.06,.008);p.rotation.x=Math.PI/2;
  for(const s of[-1,1]){rbox(g,.3,.1,.09,M.yellow,-.08,.115,s*.13,.02,.008);const w=new THREE.Group();w.position.set(-.1,.13,s*.25);g.add(w);wheels.push(w);cyl(w,.13,.07,M.tyre,0,0,0,36);cyl(w,.088,.075,M.yellow,0,0,0,28);for(let i=0;i<6;i++){const h=cyl(w,.018,.078,M.black,Math.cos(i*Math.PI/3)*.055,Math.sin(i*Math.PI/3)*.055,0,12)}for(let i=0;i<26;i++){const a=i*Math.PI/13,t=box(w,.012,.022,.072,M.tyre,Math.cos(a)*.13,Math.sin(a)*.13,0);t.rotation.z=a}}
  const cb=new THREE.Mesh(new THREE.SphereGeometry(.045,20,14),M.steel);cb.position.set(.23,.045,0);cb.castShadow=true;g.add(cb);
  const bh=rbox(g,.3,.27,.07,M.black,-.13,.2,0,.02,.008);bh.rotation.x=Math.PI/2;for(let i=0;i<4;i++){const b=add(g,new THREE.CylinderGeometry(.03,.03,.24,18),mat(i%2?'#2f7d4f':'#c9ccd0',.4,.35),-.13,.235,-.098+i*.065);b.rotation.z=Math.PI/2}
  for(const x of[-.02+.07,.21])for(const z of[-.13,.13])add(g,new THREE.CylinderGeometry(.012,.012,.13,10),M.steel,x,.225,z);
  const pb=rbox(g,.24,.34,.018,M.pcb,.13,.295,0,.02,.004);pb.rotation.x=Math.PI/2;box(g,.08,.018,.08,M.black,.11,.313,0);box(g,.05,.03,.06,M.steel,.04,.318,.1);many(g,new THREE.BoxGeometry(.012,.01,.008),mat('#d8c9a0',.2,.4),Array.from({length:26},(_,i)=>[.05+rnd()*.17,.31,(rnd()-.5)*.3]));for(const z of[-.15,.15])box(g,.2,.03,.018,M.black,.14,.318,z);
  M.led=mat('#2c5',0,.3,{emissive:col('#19e06a')});box(g,.02,.012,.02,M.led,.2,.312,-.07);
  const s=box(g,.014,.1,.25,mat('#1a4fa3',0,.45),.275,.34,0);for(const z of[-.068,.068]){const e=add(g,new THREE.CylinderGeometry(.045,.045,.07,28),M.steel,.315,.345,z);e.rotation.z=Math.PI/2;const i=add(g,new THREE.CylinderGeometry(.036,.036,.004,24),M.black,.351,.345,z);i.rotation.z=Math.PI/2}
  tube(g,[[-.02,.2,.1],[.02,.3,.17],[.05,.33,.14]],.007,mat('#c42222',0,.5),12);tube(g,[[-.02,.2,-.1],[.02,.3,-.17],[.05,.33,-.14]],.007,M.black,12);tube(g,[[.27,.31,.03],[.22,.37,.02],[.18,.32,.02]],.006,mat('#e8b317',0,.5),10);tube(g,[[.27,.31,-.03],[.22,.37,-.02],[.18,.32,-.03]],.006,mat('#2f8d3f',0,.5),10);rob.scale.setScalar(1.12)}

}
function build(){while(B3.children.length){const o=B3.children[0];B3.remove(o);o.traverse(m=>{if(m.geometry)m.geometry.dispose()})}const m=map(),w=m[0].length,h=m.length;size=Math.max(w,h);
 const b=rbox(B3,w+.34,h+.34,.24,M.wood,0,-.13,0,.09,.02);b.rotation.x=Math.PI/2;
 const line=mat('#7d5a34',0,.8);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(m[y][x]!=='#'){const t=rbox(B3,.93,.93,.012,M.tile||(M.tile=mat('#d9c9ae',0,.75)),PX(x),-.004,PZ(y),.06,.003);t.rotation.x=Math.PI/2}
 else{const q=rbox(B3,.96,.96,.32,M.wall,PX(x),.15,PZ(y),.07,.03);q.rotation.x=Math.PI/2}
 const g=find1('G'),s=find1('S');const p=new THREE.Group();p.position.set(PX(g[0]),0,PZ(g[1]));B3.add(p);add(p,new THREE.CylinderGeometry(.42,.44,.03,48),M.black,0,.012,0);ring=add(p,new THREE.TorusGeometry(.36,.018,10,56),M.glow||(M.glow=mat('#1c9c55',0,.4,{emissive:col('#12b45a')})),0,.03,0);ring.rotation.x=Math.PI/2;
 const bolt=face(p,.42,.42,M.bolt||(M.bolt=paint(128,128,x=>{x.fillStyle='#ffd23f';x.beginPath();x.moveTo(74,8);x.lineTo(30,72);x.lineTo(60,72);x.lineTo(50,120);x.lineTo(98,52);x.lineTo(68,52);x.closePath();x.fill()})),0,.031,0,{alphaTest:.5});bolt.rotation.x=-Math.PI/2;
 const ar=face(B3,.7,.7,M.arr||(M.arr=paint(128,128,x=>{x.strokeStyle='#a3123a';x.lineWidth=9;x.lineCap=x.lineJoin='round';x.beginPath();x.arc(64,64,54,0,7);x.stroke();x.beginPath();x.moveTo(98,64);x.lineTo(114,64);x.moveTo(104,54);x.lineTo(116,64);x.lineTo(104,74);x.stroke()})),PX(s[0]),.006,PZ(s[1]),{transparent:true});ar.rotation.x=-Math.PI/2;}

setup();build();ren.toneMappingExposure=.66;
/* the sensor 'eyes' and their board turn as one head */
head=new THREE.Group();head.position.set(.29,.34,0);for(const o of[...rob.children])if(o.position.x>.27&&o.position.y>.3){o.position.sub(head.position);head.add(o)}rob.add(head);
let x=0,job=null,cur={az:-.34,h:0};rob.position.set(PX(0),0,PZ(1));rob.rotation.y=0;
const loop=run(el,ren,scene,cam,(t,drag)=>{let more=false;if(job){if(!job.t)job.t=t;const k=Math.min(1,(t-job.t)/job.ms);job.f(k);more=true;if(k===1){const e=job.end;job=null;e&&e()}}
 const th=calm?0:Math.max(-.8,Math.min(.8,ptr.x*.9)),ta=-.34+drag.az+(calm?0:ptr.x*.08);cur.h=ease(cur.h,th,.12);head.rotation.y=-cur.h+.25;head.rotation.z=calm?0:-ptr.y*.12;cur.az=ease(cur.az,ta,.08);
 const d=8.3*Math.max(.82,1.33/cam.aspect);cam.position.set(Math.sin(cur.az)*.86*d,.47*d,Math.cos(cur.az)*.86*d);cam.lookAt(0,.02,.1);return more||Math.abs(cur.h-th)+Math.abs(cur.az-ta)>.002});
const go=(ms,f,end)=>{job={ms:calm?1:ms,f,end};loop.poke()},put=v=>{rob.position.x=PX(v);wheels.forEach(w=>w.rotation.z=-v*7);ren.shadowMap.needsUpdate=true};
ren.shadowMap.autoUpdate=true;
return{run(n,done){if(job)return false;const s=x,home=()=>{const m=Math.min(n,4),e=k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;go(430*m,k=>put(m*e(k)),()=>{x=m;if(n>4)go(260,k=>put(4+Math.sin(k*Math.PI)*.16),()=>{M.led.emissive.copy(col('#ff2a2a'));done('bump')});else if(n===4)go(900,k=>{rob.rotation.y=k*Math.PI*2},()=>done('home'));else done('short')})};M.led.emissive.copy(col('#19e06a'));if(s)go(420,k=>put(s*(1-k)),()=>{x=0;home()});else home();return true}}}

function car(el){
const V=(x,y,z)=>new THREE.Vector3(x,y,z);let scene,cam,ren,B3,rob,wheels=[],ring,size,M={};
const col=c=>new THREE.Color(c).convertSRGBToLinear();
function mat(c,m=0,r=.6,x){return new THREE.MeshStandardMaterial(Object.assign({color:col(c),metalness:m,roughness:r},x))}
/* textures are painted on canvases, so nothing has to be downloaded */
function paint(w,h,f,colour=true){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(colour)t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t}
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
function add(g,geo,m,x=0,y=0,z=0){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o}
const box=(g,w,h,d,m,x,y,z)=>add(g,new THREE.BoxGeometry(w,h,d),m,x,y,z);
function rr(w,h,r){const s=new THREE.Shape(),a=w/2,b=h/2;s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);return s}
function hole(s,x,y,r){const p=new THREE.Path();p.absarc(x,y,r,0,Math.PI*2,true);s.holes.push(p)}
function slab(g,s,d,m,x,y,z,b=.015){const e=new THREE.ExtrudeGeometry(s,{depth:Math.max(.001,d-2*b),bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelOffset:-b,bevelSegments:2,curveSegments:20});e.translate(0,0,-d/2+b);return add(g,e,m,x,y,z)}
const rbox=(g,w,h,d,m,x,y,z,r=.05,b)=>slab(g,rr(w,h,r),d,m,x,y,z,b);
function cyl(g,r,h,m,x,y,z,n=32,r2=r){const o=add(g,new THREE.CylinderGeometry(r,r2,h,n),m,x,y,z);o.rotation.x=Math.PI/2;return o}
function tube(g,pts,r,m,n=40){return add(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),n,r,7),m)}
function face(g,w,h,t,x,y,z,o){const m=add(g,new THREE.PlaneGeometry(w,h),mat('#fff',0,.5,Object.assign({map:t},o)),x,y,z);m.castShadow=false;return m}
function many(g,geo,m,list){const o=new THREE.InstancedMesh(geo,m,list.length),d=new THREE.Object3D();list.forEach((p,i)=>{d.position.set(p[0],p[1],p[2]);d.rotation.set(p[3]||0,p[4]||0,p[5]||0);d.scale.setScalar(p[6]||1);d.updateMatrix();o.setMatrixAt(i,d.matrix)});o.castShadow=o.receiveShadow=true;g.add(o);return o}

function setup(){
 ren=new THREE.WebGLRenderer({antialias:true,alpha:true});ren.setPixelRatio(Math.min(devicePixelRatio||1,1.5));ren.outputEncoding=THREE.sRGBEncoding;ren.toneMapping=THREE.ACESFilmicToneMapping;ren.toneMappingExposure=.62;ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;
 const cv=ren.domElement;el.prepend(cv);scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(32,1,.1,100);
 {const s=new THREE.Scene(),b=(w,h,d,x,y,z,c,i)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);s.add(m)};b(40,30,40,0,0,0,'#8c8a88',.45);b(14,.2,12,3,13,0,'#fff',8);b(.2,14,8,-17,4,6,'#eaf2ff',5);b(.2,16,5,17,3,8,'#fff3e2',5);const p=new THREE.PMREMGenerator(ren);scene.environment=p.fromScene(s,.03).texture;p.dispose()}
 const k=new THREE.DirectionalLight('#fff6ea',2);k.position.set(5,11,6);k.castShadow=true;k.shadow.mapSize.set(2048,2048);Object.assign(k.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:2,far:26});k.shadow.bias=-.0005;k.shadow.normalBias=.02;k.shadow.radius=3;scene.add(k);
 const grain=(base,dark)=>paint(512,512,(c,w,h)=>{c.fillStyle=base;c.fillRect(0,0,w,h);for(let i=0;i<260;i++){c.strokeStyle=dark;c.globalAlpha=.04+rnd()*.13;c.lineWidth=.6+rnd()*2.4;const y=rnd()*h,a=(rnd()-.5)*26;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(w*.3,y+a,w*.65,y-a,w,y+a*.4);c.stroke()}c.globalAlpha=1});
 M.wood=mat('#fff',0,.62,{map:grain('#e3c79c','#8a5a2a')});M.wall=mat('#fff',0,.5,{map:grain('#b97b45','#4b2509')});M.steel=mat('#c9ccd0',1,.35);M.black=mat('#1a1b1e',.05,.6);M.tyre=mat('#141416',0,.92);M.yellow=mat('#e8b317',0,.42);M.pcb=mat('#0f5a36',0,.42);
 const f=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.ShadowMaterial({opacity:.3}));f.rotation.x=-Math.PI/2;f.position.y=-.26;f.receiveShadow=true;scene.add(f);
 B3=new THREE.Group();scene.add(B3);
 /* the robot: the kind of small two-wheel kit learners can build for real. Front is +x */
 rob=new THREE.Group();scene.add(rob);{const g=rob;const p=rbox(g,.62,.4,.03,mat('#c22a4e',.1,.35),0,.15,0,.06,.008);p.rotation.x=Math.PI/2;
  for(const s of[-1,1]){rbox(g,.3,.1,.09,M.yellow,-.08,.115,s*.13,.02,.008);const w=new THREE.Group();w.position.set(-.1,.13,s*.25);g.add(w);wheels.push(w);cyl(w,.13,.07,M.tyre,0,0,0,36);cyl(w,.088,.075,M.yellow,0,0,0,28);for(let i=0;i<6;i++){const h=cyl(w,.018,.078,M.black,Math.cos(i*Math.PI/3)*.055,Math.sin(i*Math.PI/3)*.055,0,12)}for(let i=0;i<26;i++){const a=i*Math.PI/13,t=box(w,.012,.022,.072,M.tyre,Math.cos(a)*.13,Math.sin(a)*.13,0);t.rotation.z=a}}
  const cb=new THREE.Mesh(new THREE.SphereGeometry(.045,20,14),M.steel);cb.position.set(.23,.045,0);cb.castShadow=true;g.add(cb);
  const bh=rbox(g,.3,.27,.07,M.black,-.13,.2,0,.02,.008);bh.rotation.x=Math.PI/2;for(let i=0;i<4;i++){const b=add(g,new THREE.CylinderGeometry(.03,.03,.24,18),mat(i%2?'#2f7d4f':'#c9ccd0',.4,.35),-.13,.235,-.098+i*.065);b.rotation.z=Math.PI/2}
  for(const x of[-.02+.07,.21])for(const z of[-.13,.13])add(g,new THREE.CylinderGeometry(.012,.012,.13,10),M.steel,x,.225,z);
  const pb=rbox(g,.24,.34,.018,M.pcb,.13,.295,0,.02,.004);pb.rotation.x=Math.PI/2;box(g,.08,.018,.08,M.black,.11,.313,0);box(g,.05,.03,.06,M.steel,.04,.318,.1);many(g,new THREE.BoxGeometry(.012,.01,.008),mat('#d8c9a0',.2,.4),Array.from({length:26},(_,i)=>[.05+rnd()*.17,.31,(rnd()-.5)*.3]));for(const z of[-.15,.15])box(g,.2,.03,.018,M.black,.14,.318,z);
  M.led=mat('#2c5',0,.3,{emissive:col('#19e06a')});box(g,.02,.012,.02,M.led,.2,.312,-.07);
  const s=box(g,.014,.1,.25,mat('#1a4fa3',0,.45),.275,.34,0);for(const z of[-.068,.068]){const e=add(g,new THREE.CylinderGeometry(.045,.045,.07,28),M.steel,.315,.345,z);e.rotation.z=Math.PI/2;const i=add(g,new THREE.CylinderGeometry(.036,.036,.004,24),M.black,.351,.345,z);i.rotation.z=Math.PI/2}
  tube(g,[[-.02,.2,.1],[.02,.3,.17],[.05,.33,.14]],.007,mat('#c42222',0,.5),12);tube(g,[[-.02,.2,-.1],[.02,.3,-.17],[.05,.33,-.14]],.007,M.black,12);tube(g,[[.27,.31,.03],[.22,.37,.02],[.18,.32,.02]],.006,mat('#e8b317',0,.5),10);tube(g,[[.27,.31,-.03],[.22,.37,-.02],[.18,.32,-.03]],.006,mat('#2f8d3f',0,.5),10);rob.scale.setScalar(1.12)}

}
setup();scene.remove(rob);ren.toneMappingExposure=.72;wheels=[];
const c=new THREE.Group();scene.add(c);
const kraft=paint(512,512,(x,w,h)=>{x.fillStyle='#b98a58';x.fillRect(0,0,w,h);for(let i=0;i<w;i+=9){x.fillStyle='rgba(90,55,20,.10)';x.fillRect(i,0,3,h)}for(let i=0;i<2600;i++){x.fillStyle=rnd()<.5?'rgba(70,40,15,.16)':'rgba(255,230,190,.16)';x.fillRect(rnd()*w,rnd()*h,1+rnd()*7,1)}}),edge=paint(512,32,(x,w,h)=>{x.fillStyle='#8a5f35';x.fillRect(0,0,w,h);x.strokeStyle='#d9b184';x.lineWidth=5;x.beginPath();for(let i=0;i<=w;i+=2)x.lineTo(i,h/2+Math.sin(i*.21)*9);x.stroke();x.fillStyle='#d9b184';x.fillRect(0,0,w,5);x.fillRect(0,h-5,w,5)});edge.wrapS=THREE.RepeatWrapping;
const km=mat('#fff',0,.95,{map:kraft}),em=mat('#fff',0,.95,{map:edge});
const card=(w,h,d,x,y,z)=>{const o=add(c,new THREE.BoxGeometry(w,h,d),[em,em,km,km,em,em],x,y,z);return o};
card(3,.13,1.5,0,.5,0);
const wood=mat('#d8b47c',0,.7),rub=mat('#17181a',0,.9),cap=mat('#1f5fd0',0,.35),red=mat('#c41f1f',0,.42),blk=mat('#141416',0,.5),steel=mat('#cfd2d6',1,.26);
for(const x of[-.98,1.02]){const a=add(c,new THREE.CylinderGeometry(.045,.045,2.35,14),wood,x,.4,0);a.rotation.x=Math.PI/2;for(const s of[-1,1]){const w=new THREE.Group();w.position.set(x,.4,s*.98);c.add(w);wheels.push(w);cyl(w,.4,.16,cap,0,0,0,48);const t=add(w,new THREE.TorusGeometry(.39,.055,12,48),rub);for(let i=0;i<48;i++){const g=i*Math.PI/24,r=box(w,.02,.035,.15,cap,Math.cos(g)*.4,Math.sin(g)*.4,0);r.rotation.z=g}cyl(w,.31,.02,mat('#2a6fe6',0,.3),0,0,s*.085,40);cyl(w,.07,.06,wood,0,0,s*.1,16);box(w,.34,.035,.012,mat('#fff',0,.4),0,0,s*.1)}}
/* battery holder with two AA cells */
const bh=new THREE.Group();bh.position.set(-.62,.6,.02);c.add(bh);rbox(bh,1.18,.62,.13,M.black,0,.05,0,.04,.012).rotation.x=Math.PI/2;for(const z of[-.15,.15]){const b=add(bh,new THREE.CylinderGeometry(.135,.135,.96,32),mat('#1b1c1f',.35,.35),0,.2,z);b.rotation.z=Math.PI/2;const g=add(bh,new THREE.CylinderGeometry(.137,.137,.3,32),mat('#c98a2b',.75,.3),z>0?.33:-.33,.2,z);g.rotation.z=Math.PI/2;const n=add(bh,new THREE.CylinderGeometry(.045,.045,.06,16),steel,z>0?.51:-.51,.2,z);n.rotation.z=Math.PI/2}
const lb=face(bh,.5,.14,paint(256,72,x=>{x.fillStyle='#1b1c1f';x.fillRect(0,0,256,72);x.fillStyle='#fff';x.font='bold 40px Arial';x.fillText('AA  1.5 V',34,50)}),-.12,.25,.277,{roughness:.4});lb.rotation.x=-.4;
/* motor */
const mo=new THREE.Group();mo.position.set(.98,.78,.12);c.add(mo);const can=add(mo,new THREE.CylinderGeometry(.2,.2,.52,36),steel,0,0,0);can.rotation.x=Math.PI/2;const ec=add(mo,new THREE.CylinderGeometry(.19,.19,.06,36),mat('#f2f0ea',0,.5),0,0,-.28);ec.rotation.x=Math.PI/2;const shaft=new THREE.Group();shaft.position.z=.36;mo.add(shaft);cyl(shaft,.03,.3,steel,0,0,0,12);cyl(shaft,.09,.09,mat('#f2f0ea',0,.4),0,0,.07,18);box(shaft,.03,.18,.1,mat('#c9c4b8',0,.5),0,0,.07);box(c,.14,.3,.6,wood,.72,.68,.12);
const belt=add(c,new THREE.TorusGeometry(.2,.014,8,40),mat('#c41f1f',0,.7),1,.6,.56);belt.scale.set(.6,1.35,1);
/* rocker switch */
const sw=new THREE.Group();sw.position.set(.32,.57,-.42);c.add(sw);rbox(sw,.42,.3,.13,M.black,0,.06,0,.03,.01).rotation.x=Math.PI/2;const rock=new THREE.Group();rock.position.y=.13;sw.add(rock);box(rock,.32,.07,.2,red,0,0,0);const on=face(rock,.09,.09,paint(64,64,x=>{x.fillStyle='#c41f1f';x.fillRect(0,0,64,64);x.fillStyle='#fff';x.fillRect(27,10,10,44)}),.1,.037,0);on.rotation.x=-Math.PI/2;
tube(c,[[-1.12,.8,-.12],[-1.05,1.05,-.4],[-.4,.72,-.62],[.12,.66,-.45]],.026,red,40);tube(c,[[.52,.66,-.42],[.8,.78,-.62],[1.02,.92,-.42],[1.04,.88,-.18]],.026,red,36);
const good=tube(c,[[-.1,.8,.18],[.15,1.05,.42],[.6,.98,.2],[.92,.86,-.2]],.026,blk,40),bad=tube(c,[[-.1,.8,.18],[.12,1.08,.5],[.45,1.2,.72],[.62,1.02,.98]],.026,blk,40),clip=new THREE.Group();clip.position.set(.66,.96,1.03);clip.rotation.set(.5,.6,-.7);c.add(clip);box(clip,.2,.05,.06,mat('#c98a2b',.9,.3),.08,0,0);box(clip,.12,.075,.09,blk,-.04,0,0);
/* desk mat that rolls past when the car drives */
const lane=paint(1024,512,(x,w,h)=>{x.fillStyle='#2b5f58';x.fillRect(0,0,w,h);x.strokeStyle='rgba(235,250,240,.28)';x.lineWidth=2;for(let i=0;i<=w;i+=64){x.beginPath();x.moveTo(i,0);x.lineTo(i,h);x.stroke()}for(let i=0;i<=h;i+=64){x.beginPath();x.moveTo(0,i);x.lineTo(w,i);x.stroke()}x.strokeStyle='rgba(235,250,240,.1)';x.lineWidth=1;for(let i=0;i<=w;i+=16){x.beginPath();x.moveTo(i,0);x.lineTo(i,h);x.stroke()}});lane.wrapS=THREE.RepeatWrapping;const mt=rbox(scene,5.4,3.5,.08,mat('#24504a',0,.85),0,-.05,0,.16,.02);mt.rotation.x=Math.PI/2;const top=face(scene,5.2,3.3,lane,0,-.003,0,{roughness:.8});top.rotation.x=-Math.PI/2;
const st={wire:false,sw:false},cur={az:.5,v:0,r:.16};const show=()=>{good.visible=st.wire;bad.visible=clip.visible=!st.wire;loop.poke()};
const loop=run(el,ren,scene,cam,(t,drag)=>{const go=st.wire&&st.sw;cur.v=ease(cur.v,go?1:0,.04);cur.r=ease(cur.r,st.sw?-.16:.16,.25);rock.rotation.z=cur.r;if(!calm){wheels.forEach(w=>w.rotation.z-=.2*cur.v);shaft.rotation.z-=.7*cur.v;lane.offset.x+=.0095*cur.v;c.position.y=cur.v>.05?Math.sin(t*.045)*.008*cur.v:0}
 const ta=.5+drag.az+(calm?0:ptr.x*.14);cur.az=ease(cur.az,ta,.08);const d=9.7*Math.max(1,1.2/cam.aspect);cam.position.set(Math.sin(cur.az)*.87*d,.5*d,Math.cos(cur.az)*.87*d);cam.lookAt(0,.4,0);return cur.v>.01||Math.abs(cur.r-(st.sw?-.16:.16))>.004||Math.abs(cur.az-ta)>.002});
show();return{set(o){Object.assign(st,o);show()},state:st}}
return{computer,robot,car}})();
