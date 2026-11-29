'use strict';
const T=THREE,$=id=>document.getElementById(id);
/* ======================= GRID ======================= */
const W=40,H=24,N=W*H,FLOOR=0,WALL=1,EXIT=2,FURN=3,ROOF=3.2;
const grid=new Uint8Array(N),idx=(x,y)=>y*W+x,cx=i=>i%W,cy=i=>(i/W)|0;
const gx=x=>x-W/2+.5,gz=y=>y-H/2+.5;
function rect(x0,y0,x1,y1,v){for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)grid[idx(x,y)]=v}
rect(0,0,39,0,WALL);rect(0,23,39,23,WALL);rect(0,0,0,23,WALL);rect(39,0,39,23,WALL);
rect(1,10,38,10,WALL);rect(1,13,38,13,WALL);
for(const x of [12,16,19,30])rect(x,1,x,9,WALL);
for(const x of [18,28])rect(x,14,x,22,WALL);
const DOORS_T=[[9,10],[13,14],[17,18],[23,24],[33,34]],DOORS_B=[[2,3],[15,16],[19,20],[32,33]];
DOORS_T.forEach(d=>d.forEach(x=>grid[idx(x,10)]=FLOOR));DOORS_B.forEach(d=>d.forEach(x=>grid[idx(x,13)]=FLOOR));
const EXITS=[{id:'A',name:'West stairs',cells:[[0,11],[0,12]]},{id:'B',name:'East stairs',cells:[[39,11],[39,12]]},{id:'C',name:'North stairs',cells:[[17,0],[18,0]]}];
const exitOf=new Array(N).fill(null);EXITS.forEach(e=>{e.idx=e.cells.map(([x,y])=>idx(x,y));e.idx.forEach(i=>{grid[i]=EXIT;exitOf[i]=e.id})});
const ECOL={A:'#38BDF8',B:'#A3E635',C:'#2DD4BF'};
const furn=[];// {x0,y0,x1,y1,kind,room}
function F(x0,y0,x1,y1,kind,cls){furn.push({x0,y0,x1,y1,kind,cls});rect(x0,y0,x1,y1,FURN)}
// classroom E-510 desks (students face +x, board on wall x=18)
const DESKX=[4,7,10,13],DROWS=[[15,16],[18,19],[21,22]];
DESKX.forEach(dx=>DROWS.forEach(([a,b])=>F(dx,a,dx,b,'cdesk',1)));
F(16,16,16,17,'tdesk',1);
// other rooms
[3,6,9].forEach(x=>[[2,3],[5,6],[8,9]].forEach(([a,b])=>F(x,a,x,b,'cdesk')));
[[13,15,3,3],[13,15,6,6]].forEach(([a,b,c,d])=>F(a,c,b,d,'bench'));
[22,25,28].forEach(x=>[[2,3],[5,6],[8,9]].forEach(([a,b])=>F(x,a,x,b,'cdesk')));
[33,36].forEach(x=>[[4,5]].forEach(([a,b])=>F(x,a,x,b,'cdesk')));
[[21,22,16,17],[25,26,16,17],[21,22,20,21],[25,26,20,21]].forEach(([a,b,c,d])=>F(a,c,b,d,'rtable'));
[31,34,37].forEach(x=>[[15,16],[18,19],[21,22]].forEach(([a,b])=>F(x,a,x,b,'cdesk')));
const ROOMDEF=[{id:'E-501',x0:1,x1:11,y0:1,y1:9,door:[[9,10],[10,10]],teacher:[11,5,'Prof. Verma',1]},{id:'E-502',x0:13,x1:15,y0:1,y1:9,door:[[13,10],[14,10]]},
 {id:'E-503',x0:20,x1:29,y0:1,y1:9,door:[[23,10],[24,10]],teacher:[29,4,'Dr. Iyer',0]},{id:'E-504',x0:31,x1:38,y0:1,y1:9,door:[[33,10],[34,10]]},
 {id:'E-510',x0:1,x1:17,y0:14,y1:22,door:[[15,13],[16,13],[2,13],[3,13]],teacher:[17,19,'Dr. Sharma',0]},{id:'E-511',x0:19,x1:27,y0:14,y1:22,door:[[19,13],[20,13]]},
 {id:'E-512',x0:29,x1:38,y0:14,y1:22,door:[[32,13],[33,13]],teacher:[38,17,'Ms. Kapoor',1]}];
const roomAt=new Array(N).fill(null);ROOMDEF.forEach(r=>{for(let y=r.y0;y<=r.y1;y++)for(let x=r.x0;x<=r.x1;x++)roomAt[idx(x,y)]=r.id;r.doorSet=new Set(r.door.map(([x,y])=>idx(x,y)))});
const NB=[];for(let i=0;i<N;i++){const x=cx(i),y=cy(i),n=[];if(x>0)n.push(i-1);if(x<W-1)n.push(i+1);if(y>0)n.push(i-W);if(y<H-1)n.push(i+W);NB.push(n)}
const ROOMS=[{n:'E-501',t:'Classroom',x:6,y:5},{n:'E-502',t:'Lab',x:14,y:5},{n:'E-503',t:'Lab',x:25,y:5},{n:'E-504',t:'Faculty',x:34.5,y:5},
 {n:'E-510',t:'Your class',x:9,y:18,me:1},{n:'E-511',t:'Robotics Lab',x:23,y:18},{n:'E-512',t:'Seminar',x:33.5,y:18},{n:'Corridor',t:'',x:28,y:11.5}];

/* ======================= RENDERER ======================= */
const cv=$('c'),renderer=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;let shadowUntil=performance.now()+2500;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const scene=new T.Scene();scene.background=new T.Color('#0a0f17');
const camera=new T.PerspectiveCamera(58,innerWidth/innerHeight,.05,200);
const controls=new T.OrbitControls(camera,cv);controls.enabled=false;controls.enableDamping=true;controls.maxPolarAngle=1.25;controls.minDistance=8;controls.maxDistance=130;
const hemi=new T.HemisphereLight('#e6eefa','#4a4036',.62);scene.add(hemi);
const sun=new T.DirectionalLight('#fff1dc',1.7);sun.position.set(-9,15,24);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);
Object.assign(sun.shadow.camera,{left:-25,right:25,top:18,bottom:-18,near:1,far:80});sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;scene.add(sun);
const roomL1=new T.PointLight('#fff4e2',.55,15,1.6);roomL1.position.set(gx(6),2.9,gz(18));scene.add(roomL1);
roomL1.position.x=gx(9.5);roomL1.intensity=.8;roomL1.distance=20;const roomL2={intensity:0};

const matC={};function M(c,o){const k=c+JSON.stringify(o||{});return matC[k]||(matC[k]=new T.MeshStandardMaterial(Object.assign({color:c,roughness:.8,metalness:0},o||{})))}
function box(w,h,d,m,x,y,z,par){const b=new T.Mesh(new T.BoxGeometry(w,h,d),typeof m==='string'?M(m):m);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;(par||scene).add(b);return b}
function cyl(rt,rb,h,m,x,y,z,par,seg){const b=new T.Mesh(new T.CylinderGeometry(rt,rb,h,seg||14),typeof m==='string'?M(m):m);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;(par||scene).add(b);return b}
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;t.userData={c,g};return t}
const FONT='Inter,system-ui,sans-serif';

/* ---------- floor ---------- */
const PX=32;
const floorTex=canvasTex(W*PX,H*PX,(g)=>{
  const rnd=mulberry(3);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    let c='#a9a398';
    if(x>=1&&x<=17&&y>=14&&y<=22)c='#b8b0a2';else if(x>=19&&x<=27&&y>=14&&y<=22)c='#8e959c';else if((y===11||y===12)||(x>=17&&x<=18&&y<=10))c='#9d9a93';
    if(grid[idx(x,y)]===EXIT)c='#2f6b46';
    g.fillStyle=c;g.fillRect(x*PX,y*PX,PX,PX);
    const v=(rnd()-.5)*14;g.fillStyle=`rgba(${v>0?255:0},${v>0?255:0},${v>0?255:0},${Math.abs(v)/255})`;g.fillRect(x*PX,y*PX,PX,PX);
  }
  for(let i=0;i<5000;i++){g.fillStyle=`rgba(0,0,0,${rnd()*.05})`;g.fillRect(rnd()*W*PX,rnd()*H*PX,2,2)}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(grid[idx(x,y)]===WALL)continue;const X=x*PX,Y=y*PX,d=PX*.5;
    [[-1,0],[1,0],[0,-1],[0,1]].forEach(([dx,dy])=>{const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=W||yy>=H||grid[idx(xx,yy)]!==WALL)return;
      const gr=dx?g.createLinearGradient(dx<0?X:X+PX,0,dx<0?X+d:X+PX-d,0):g.createLinearGradient(0,dy<0?Y:Y+PX,0,dy<0?Y+d:Y+PX-d);gr.addColorStop(0,'rgba(20,16,10,.32)');gr.addColorStop(1,'rgba(20,16,10,0)');g.fillStyle=gr;g.fillRect(X,Y,PX,PX)})}
  g.strokeStyle='rgba(60,52,44,.35)';g.lineWidth=1.2;
  for(let x=0;x<=W;x++){g.beginPath();g.moveTo(x*PX,0);g.lineTo(x*PX,H*PX);g.stroke()}
  for(let y=0;y<=H;y++){g.beginPath();g.moveTo(0,y*PX);g.lineTo(W*PX,y*PX);g.stroke()}
});
const floor=new T.Mesh(new T.PlaneGeometry(W,H),new T.MeshStandardMaterial({map:floorTex,roughness:.55,metalness:0}));
floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
const ground=new T.Mesh(new T.PlaneGeometry(220,220),new T.MeshBasicMaterial({color:'#0b1017'}));ground.rotation.x=-Math.PI/2;ground.position.y=-.3;ground.receiveShadow=true;scene.add(ground);
function scorch(i){const g=floorTex.userData.g,x=cx(i)*PX+PX/2,y=cy(i)*PX+PX/2,gr=g.createRadialGradient(x,y,2,x,y,PX*.9);gr.addColorStop(0,'rgba(12,8,6,.85)');gr.addColorStop(1,'rgba(12,8,6,0)');g.fillStyle=gr;g.fillRect(x-PX,y-PX,PX*2,PX*2);floorDirty=true}
let floorDirty=false;

/* ---------- walls (group scales down in floor-plan view) ---------- */
const walls=new T.Group();scene.add(walls);
const WIN=new Set();[[2,5],[7,10],[12,15]].forEach(([a,b])=>{for(let x=a;x<=b;x++)WIN.add(x)});
const WIN2=(x,y)=>(y===23&&x>=19&&x<=38&&x!==28&&x%4!==0)||(y===0&&x>=1&&x<=38&&![12,16,17,18,19,30].includes(x)&&x%4!==1);
const pieces=[],parts2=[];
for(let i=0;i<N;i++)if(grid[i]===WALL){const x=cx(i),y=cy(i);
  if((y===23&&WIN.has(x))||WIN2(x,y)){parts2.push([x,y,0,.9]);parts2.push([x,y,2.5,ROOF])}else pieces.push([x,y,0,ROOF])}
const wallGeo=new T.BoxGeometry(1,1,1);{const p=wallGeo.attributes.position,n=wallGeo.attributes.normal,col=new Float32Array(p.count*3),c=new T.Color();
  for(let i=0;i<p.count;i++){const y=p.getY(i);c.set(n.getY(i)>.5?'#6f7b8a':y<-.19?'#c4b9a6':y<-.175?'#8c8476':'#ece6da');col.set([c.r,c.g,c.b],i*3)}wallGeo.setAttribute('color',new T.BufferAttribute(col,3))}
const wallMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.9});
const wallIM=new T.InstancedMesh(wallGeo,wallMat,pieces.length);wallIM.castShadow=wallIM.receiveShadow=true;
const wallIM2=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:'#d8cfbf',roughness:.9}),parts2.length);wallIM2.castShadow=wallIM2.receiveShadow=true;
{const m=new T.Matrix4(),q=new T.Quaternion(),s=new T.Vector3(),p=new T.Vector3();pieces.forEach(([x,y,a,b],k)=>{p.set(gx(x),(a+b)/2,gz(y));s.set(1,b-a,1);m.compose(p,q,s);wallIM.setMatrixAt(k,m)});
 parts2.forEach(([x,y,a,b],k)=>{p.set(gx(x),(a+b)/2,gz(y));s.set(1,b-a,1);m.compose(p,q,s);wallIM2.setMatrixAt(k,m)})}
walls.add(wallIM);walls.add(wallIM2);
// glass + frames for the other classrooms' windows
{const gm=new T.MeshStandardMaterial({color:'#bcd7ea',transparent:true,opacity:.22,roughness:.05,metalness:.3,depthWrite:false});
 for(let i=0;i<N;i++){const x=cx(i),y=cy(i);if(grid[i]!==WALL||!WIN2(x,y))continue;const gl=new T.Mesh(new T.PlaneGeometry(1,1.6),gm);gl.position.set(gx(x),1.7,gz(y));walls.add(gl);
   box(1,.06,.18,'#3c4249',gx(x),.93,gz(y),walls);box(1,.06,.18,'#3c4249',gx(x),2.47,gz(y),walls);box(.05,1.6,.14,'#3c4249',gx(x)-.48,1.7,gz(y),walls)}}
// skirting strip inside classroom
box(17,.12,.04,'#6d6458',gx(9),.06,gz(13)+.52,walls);box(17,.12,.04,'#6d6458',gx(9),.06,gz(23)-.52,walls);
// windows: glass + frames
[[2,5],[7,10],[12,15]].forEach(([a,b])=>{const w=b-a+1,x=(gx(a)+gx(b))/2,z=gz(23);
  const gl=new T.Mesh(new T.PlaneGeometry(w,1.6),new T.MeshStandardMaterial({color:'#cfe6f5',transparent:true,opacity:.14,roughness:.05,metalness:.2,depthWrite:false}));
  gl.position.set(x,1.7,z);gl.rotation.y=Math.PI;walls.add(gl);
  const fm='#3c4249';box(w,.07,.16,fm,x,.93,z,walls);box(w,.07,.16,fm,x,2.47,z,walls);box(w,.05,.12,fm,x,1.95,z,walls);
  for(let k=0;k<=4;k++)box(.06,1.6,.14,fm,gx(a)-.5+k*w/4,1.7,z,walls);
  box(w,.04,.28,'#cfc8bb',x,.92,z-.2,walls);});
// door leaves (opened)
function doorLeaf(x,y,dir,col){const g=new T.Group();g.position.set(gx(x)-.5*dir,0,gz(y)+.5);walls.add(g);
  const d=box(.96,2.15,.05,col||'#7a5236',.48*dir,1.075,0,g);g.rotation.y=dir*-1.75;box(.05,.05,.12,'#c9b37a',.85*dir,1.05,.05,g);return g}
DOORS_B.forEach(([a,b])=>{doorLeaf(a,13,1);doorLeaf(b+1,13,-1)});DOORS_T.forEach(([a,b])=>{if(a!==17){const g1=doorLeaf(a,10,1);g1.position.z=gz(10)-.5;g1.rotation.y=1.75;const g2=doorLeaf(b+1,10,-1);g2.position.z=gz(10)-.5;g2.rotation.y=-1.75}});
// door frames
DOORS_B.forEach(([a,b])=>box(2.1,.18,1.04,'#5b4330',(gx(a)+gx(b))/2,2.3,gz(13),walls));

/* ---------- decor visible only inside the classroom ---------- */
const decor=new T.Group();scene.add(decor);
const ceil=new T.Mesh(new T.PlaneGeometry(W,H),new T.MeshStandardMaterial({color:'#f1eee8',emissive:'#4a4740',roughness:.95,side:T.DoubleSide}));
ceil.rotation.x=Math.PI/2;ceil.position.y=ROOF;ceil.castShadow=true;decor.add(ceil);
[[4,16],[9,16],[14,16],[4,20],[9,20],[14,20]].forEach(([x,y])=>{const p=box(1.2,.04,.6,new T.MeshStandardMaterial({color:'#fff',emissive:'#fff3df',emissiveIntensity:1.1}),gx(x),ROOF-.03,gz(y),decor);p.castShadow=false});
// ceiling fans
const fans=[];[[6.5,18],[12.5,18]].forEach(([x,y])=>{const f=new T.Group();f.position.set(gx(x),ROOF-.45,gz(y));decor.add(f);cyl(.02,.02,.4,'#e9e6df',0,.22,0,f);cyl(.12,.1,.12,'#d8d3c9',0,0,0,f);
  for(let k=0;k<3;k++){const b=box(1.05,.015,.16,'#d8d3c9',0,0,0,f);b.geometry.translate(.55,0,0);b.position.set(0,0,0);b.rotation.y=k*Math.PI*2/3;b.rotation.x=.08}fans.push(f)});
// blackboard
const boardTex=canvasTex(1280,300,(g,w,h)=>{g.fillStyle='#1f3a2f';g.fillRect(0,0,w,h);const r=mulberry(9);for(let i=0;i<2600;i++){g.fillStyle=`rgba(255,255,255,${r()*.05})`;g.fillRect(r()*w,r()*h,2,2)}
  g.fillStyle='rgba(246,244,236,.92)';g.font=`600 34px ${FONT}`;g.fillText('Unit 3 · Search Algorithms',44,58);
  g.font=`400 27px ${FONT}`;g.fillStyle='rgba(240,238,228,.85)';g.fillText('BFS  →  explores level by level (fewest steps)',44,118);
  g.fillText('A*   →  f(n) = g(n) + h(n)',44,168);g.fillStyle='rgba(255,226,140,.85)';g.fillText('h(n) must never overestimate!',44,220);
  g.strokeStyle='rgba(240,238,228,.8)';g.lineWidth=3;const P=[[900,70],[1020,60],[960,160],[1110,150],[1180,240],[1030,250]];
  [[0,1],[0,2],[1,3],[2,3],[3,4],[2,5],[5,4]].forEach(([a,b])=>{g.beginPath();g.moveTo(...P[a]);g.lineTo(...P[b]);g.stroke()});
  P.forEach(([x,y],k)=>{g.fillStyle='#1f3a2f';g.beginPath();g.arc(x,y,18,0,7);g.fill();g.stroke();g.fillStyle='rgba(240,238,228,.9)';g.font=`600 18px ${FONT}`;g.fillText('SABCDG'[k],x-6,y+6)});
  g.fillStyle='rgba(255,255,255,.06)';g.fillRect(560,0,240,h)});
const board=new T.Mesh(new T.PlaneGeometry(5.4,1.27),new T.MeshStandardMaterial({map:boardTex,roughness:.9}));board.position.set(gx(17.5)-.075,1.62,gz(18));board.rotation.y=-Math.PI/2;decor.add(board);
box(.06,1.4,5.55,'#7b5a3c',gx(17.5)-.03,1.62,gz(18),decor);box(.14,.04,5.4,'#7b5a3c',gx(17.5)-.08,.98,gz(18),decor);
// clock above board
const clockTex=canvasTex(256,256,(g)=>{g.fillStyle='#f4f1ea';g.beginPath();g.arc(128,128,124,0,7);g.fill();g.lineWidth=10;g.strokeStyle='#2a2a2a';g.stroke();
  g.fillStyle='#222';for(let k=0;k<12;k++){const a=k/12*Math.PI*2;g.fillRect(128+Math.sin(a)*100-3,128-Math.cos(a)*100-8,6,16)}
  const hand=(a,l,w)=>{g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(128,128);g.lineTo(128+Math.sin(a)*l,128-Math.cos(a)*l);g.stroke()};hand((10+42/60)/12*Math.PI*2,58,9);hand(42/60*Math.PI*2,88,6)});
const clock=new T.Mesh(new T.CircleGeometry(.26,32),new T.MeshStandardMaterial({map:clockTex,roughness:.6}));clock.position.set(gx(17.5)-.05,2.7,gz(18));clock.rotation.y=-Math.PI/2;decor.add(clock);
// wall screen + fire alarm (north wall, left of the students)
function screenDraw(g,w,h,alarm,on){if(!alarm){const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#0f2238');gr.addColorStop(1,'#0a1422');g.fillStyle=gr;g.fillRect(0,0,w,h);
   g.fillStyle='#2EE071';g.font=`700 26px ${FONT}`;g.fillText('KIET · BLOCK E',36,56);g.fillStyle='#e9f0f8';g.font=`700 46px ${FONT}`;g.fillText('E-510 · CA205B',36,128);
   g.font=`400 30px ${FONT}`;g.fillStyle='#a9b6c6';g.fillText('AI and Its Applications',36,176);g.fillText('Lecture 14 · Informed search',36,222);g.font=`600 64px ${FONT}`;g.fillStyle='#e9f0f8';g.fillText('10:42',w-230,h-40);return}
  g.fillStyle=on?'#b30f0f':'#5c0606';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font=`800 54px ${FONT}`;g.fillText('⚠  FIRE ALERT',36,82);
  g.font=`700 40px ${FONT}`;g.fillText(SC.name,36,160);g.font=`500 30px ${FONT}`;g.fillStyle='#ffd9d9';g.fillText(SC.room==='E-510'?'Fire in THIS room. Get out now!':'Fire detected '+SC.short+'.',36,214);
  g.fillText('Leave now. Do not use the lifts.',36,256);g.fillStyle='rgba(255,255,255,.95)';g.font=`700 28px ${FONT}`;g.fillText('USE THE NEAREST SAFE EXIT · SEE EVACUATION PLAN',36,h-28)}
const scrTex=canvasTex(720,405,(g,w,h)=>screenDraw(g,w,h,false));
box(1.86,1.08,.06,'#111317',gx(9),1.85,gz(13)+.53,decor);
const scr=new T.Mesh(new T.PlaneGeometry(1.76,.99),new T.MeshBasicMaterial({map:scrTex,toneMapped:false}));scr.position.set(gx(9),1.85,gz(13)+.565);decor.add(scr);
const alarmBox=box(.42,.42,.12,'#c81d1d',gx(9),2.75,gz(13)+.56,decor);
const bell=cyl(.15,.15,.08,M('#d9d9d9',{metalness:.6,roughness:.3}),gx(9),2.75,gz(13)+.66,decor);bell.rotation.x=Math.PI/2;
const strobeM=new T.MeshStandardMaterial({color:'#ff3b3b',emissive:'#ff1a1a',emissiveIntensity:0});const strobe=box(.18,.1,.1,strobeM,gx(9),3.03,gz(13)+.58,decor);
const strobeL=new T.PointLight('#ff2a2a',0,18,1.4);strobeL.position.set(gx(9),2.7,gz(13)+1.4);scene.add(strobeL);
// exit signs above classroom doors
const exitSignTex=canvasTex(256,96,(g,w,h)=>{g.fillStyle='#0f8a3c';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font=`800 52px ${FONT}`;g.fillText('EXIT',66,68);g.beginPath();g.moveTo(20,48);g.lineTo(48,28);g.lineTo(48,68);g.fill()});
const exitBox=new T.Mesh(new T.BoxGeometry(.62,.24,.08),[M('#ddd'),M('#ddd'),M('#ddd'),M('#ddd'),new T.MeshBasicMaterial({map:exitSignTex,toneMapped:false}),M('#ddd')]);exitBox.position.set(gx(15.5),2.72,gz(13)+.56);decor.add(exitBox);const exitBox2=exitBox.clone();exitBox2.position.x=gx(2.5);decor.add(exitBox2);
// evacuation plan ("You are here" map) — every classroom has one; this is what students plan from
// ---------- evacuation plans (one in every classroom) + corridor exit signs ----------
const isWalk=i=>grid[i]!==WALL&&grid[i]!==FURN;
let ROUTES={};const POSTER_TEX=[];
function drawPlan(g,w,h,roomId,big){const R=ROOMDEF.find(r=>r.id===roomId);g.fillStyle='#f7f5f0';g.fillRect(0,0,w,h);
  const hd=big?90:70;g.fillStyle='#0f8a3c';g.fillRect(0,0,w,hd);g.fillStyle='#fff';g.font=`800 ${big?44:34}px ${FONT}`;g.fillText('EVACUATION PLAN',24,hd*.62);
  g.font=`600 ${big?24:19}px ${FONT}`;g.textAlign='right';g.fillText(`Block E · Floor 5 · Room ${roomId}`,w-24,hd*.6);g.textAlign='left';
  const leg=big?360:0,S=Math.min((w-60-leg)/W,(h-hd-(big?40:110))/H),ox=30,oy=hd+20;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=idx(x,y);g.fillStyle=grid[i]===WALL?'#2b2f36':grid[i]===EXIT?'#18a34a':roomAt[i]===roomId?'#fff3c4':grid[i]===FURN?'#e4dfd4':'#ffffff';g.fillRect(ox+x*S,oy+y*S,S+.5,S+.5)}
  g.fillStyle='#55606e';g.font=`600 ${Math.round(S*.75)}px ${FONT}`;ROOMDEF.forEach(r=>{if(r.id==='E-502')return;g.fillText(r.id,ox+(r.x0+.3)*S,oy+(r.y0+1.1)*S)});
  const rt=(ROUTES[roomId]||[]).map(r=>({e:EXITS.find(e=>e.id===r.exit),path:r.path}));const C=i=>[ox+(cx(i)+.5)*S,oy+(cy(i)+.5)*S];
  const line=(p,col,dash)=>{g.save();g.strokeStyle=col;g.lineWidth=S*.55;g.lineJoin=g.lineCap='round';if(dash)g.setLineDash([S*.9,S*.7]);g.beginPath();p.forEach((c,k)=>{const [x,y]=C(c);k?g.lineTo(x,y):g.moveTo(x,y)});g.stroke();g.restore();
    const [x2,y2]=C(p[p.length-1]),[x1,y1]=C(p[Math.max(0,p.length-3)]),a=Math.atan2(y2-y1,x2-x1),L=S*1.4;g.fillStyle=col;g.beginPath();g.moveTo(x2+Math.cos(a)*L*.4,y2+Math.sin(a)*L*.4);g.lineTo(x2-Math.cos(a-.6)*L,y2-Math.sin(a-.6)*L);g.lineTo(x2-Math.cos(a+.6)*L,y2-Math.sin(a+.6)*L);g.fill()};
  if(rt[1])line(rt[1].path,'#2563eb',true);if(rt[0])line(rt[0].path,'#16a34a',false);
  EXITS.forEach(e=>{const [x,y]=e.cells[0],[px,py]=[ox+(x+.5)*S,oy+(y+.5)*S];g.fillStyle='#0f8a3c';g.beginPath();g.arc(px+(x===0?-S*.6:x===39?S*.6:S*.5),py+(y===0?-S*.6:S*.5),S*1.15,0,7);g.fill();
    g.fillStyle='#fff';g.font=`800 ${Math.round(S*1.3)}px ${FONT}`;g.textAlign='center';g.fillText(e.id,px+(x===0?-S*.6:x===39?S*.6:S*.5),py+(y===0?-S*.6:S*.5)+S*.45);g.textAlign='left'});
  const rc=[ox+((R.x0+R.x1)/2+.5)*S,oy+((R.y0+R.y1)/2+.5)*S];g.fillStyle='#dc2626';g.beginPath();g.arc(rc[0],rc[1],S*.75,0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=3;g.stroke();
  g.font=`800 ${Math.round(S*.95)}px ${FONT}`;g.fillStyle='#dc2626';g.textAlign='center';g.fillText('YOU ARE HERE',rc[0],rc[1]+S*1.9);g.textAlign='left';
  if(!rt.length)return;
  const lx=big?ox+W*S+56:24,ly=big?oy+10:oy+H*S+30,fs=big?19:17;g.font=`600 ${fs}px ${FONT}`;
  const item=(k,col,dash,txt)=>{const yy=ly+k*(big?44:28);g.strokeStyle=col;g.lineWidth=8;if(dash)g.setLineDash([10,7]);g.beginPath();g.moveTo(lx,yy);g.lineTo(lx+40,yy);g.stroke();g.setLineDash([]);g.fillStyle='#222';g.fillText(txt,lx+52,yy+6)};
  if(big){item(0,'#16a34a',0,`Main route → Exit ${rt[0].e.id}`);if(rt[1])item(1,'#2563eb',1,`Alternative → Exit ${rt[1].e.id}`);g.fillStyle='#dc2626';g.beginPath();g.arc(lx+20,ly+88,9,0,7);g.fill();g.fillStyle='#222';g.fillText('You are here',lx+52,ly+94);
    g.fillStyle='#18a34a';g.fillRect(lx+8,ly+124,24,16);g.fillStyle='#222';g.fillText('Exit / stairs',lx+52,ly+138);
    g.font=`700 ${fs}px ${FONT}`;['In a fire:','• Stay calm, follow your teacher','• Walk, do not run','• Stay low in smoke','• Never use the lifts','• Meet at the main ground'].forEach((t,k)=>{g.font=`${k?500:700} ${fs}px ${FONT}`;g.fillText(t,lx,ly+200+k*30)})}
  else{item(0,'#16a34a',0,`Main route: Exit ${rt[0].e.id}`);if(rt[1]){const yy=ly;g.strokeStyle='#2563eb';g.lineWidth=8;g.setLineDash([10,7]);g.beginPath();g.moveTo(lx+300,yy);g.lineTo(lx+340,yy);g.stroke();g.setLineDash([]);g.fillStyle='#222';g.fillText(`Alternative: Exit ${rt[1].e.id}`,lx+352,yy+6)}
    g.font=`500 15px ${FONT}`;g.fillStyle='#444';g.fillText('Stay calm · follow your teacher · walk, do not run · never use lifts',lx,ly+34)}}
// posters: one by the door in every classroom
const POSTERS=[['E-510',12.45,13,1],['E-501',6.5,10,-1],['E-503',26.5,10,-1],['E-512',36,13,1],['E-504',31.8,10,-1]];
POSTERS.forEach(([room,x,y,f])=>{const t=canvasTex(1200,880,(g,w,h)=>drawPlan(g,w,h,room,false));POSTER_TEX.push([t,room]);const m=new T.Mesh(new T.PlaneGeometry(1.32,.97),new T.MeshStandardMaterial({map:t,roughness:.7}));
  const z=gz(y)+.535*f;m.position.set(gx(x),1.72,z);if(f<0)m.rotation.y=Math.PI;decor.add(m);box(1.4,1.05,.02,'#2b2f36',gx(x),1.72,gz(y)+.52*f,decor)});
// corridor EXIT signs (static, like real buildings: they point to the nearest stairs)
function signTex(arrow,label){return canvasTex(512,180,(g,w,h)=>{g.fillStyle='#0d8a3a';g.fillRect(0,0,w,h);g.strokeStyle='#e9fff0';g.lineWidth=6;g.strokeRect(8,8,w-16,h-16);
  g.fillStyle='#fff';g.strokeStyle='#fff';g.lineCap='round';g.lineWidth=11;const mx=arrow==='→'?w-150:118;g.beginPath();g.arc(mx,46,15,0,7);g.fill();
  g.beginPath();g.moveTo(mx-6,64);g.lineTo(mx-18,112);g.moveTo(mx-6,64);g.lineTo(mx+22,82);g.moveTo(mx-6,64);g.lineTo(mx-38,80);g.moveTo(mx-18,112);g.lineTo(mx+8,148);g.moveTo(mx-18,112);g.lineTo(mx-50,140);g.stroke();
  g.font=`800 64px ${FONT}`;g.textAlign='center';g.fillText(label,w/2+(arrow==='→'?-40:40),78);g.font=`800 70px ${FONT}`;g.fillText(arrow,w/2+(arrow==='→'?-40:40),152)})}
const signPlanG=new T.Group();signPlanG.visible=false;scene.add(signPlanG);
function nearestDir(c){const prev=new Int32Array(N).fill(-1),seen=new Uint8Array(N),q=[c];seen[c]=1;let hit=-1;for(let h=0;h<q.length;h++){const u=q[h];if(exitOf[u]){hit=u;break}for(const j of NB[u])if(!seen[j]&&isWalk(j)){seen[j]=1;prev[j]=u;q.push(j)}}
  if(hit<0)return null;let k=hit,first=hit;while(prev[k]!==c&&prev[k]>=0){k=prev[k]}first=k;return{ex:exitOf[hit],dx:cx(first)-cx(c),dy:cy(first)-cy(c)}}
[[5,10],[12,10],[21,10],[28,10],[36,10],[8,13],[24,13],[30,13]].forEach(([x,y])=>{const north=y===10,c=idx(x,north?11:12),d=nearestDir(c);if(!d)return;
  // viewer faces the wall: on the north wall their left is west; on the south wall their left is east
  let arrow=d.dy<0?'↑':(d.dx<0)===north?'←':'→';if(d.dy!==0&&d.dx===0)arrow=north?'↑':'↓';
  const t=signTex(arrow==='↓'?'←':arrow,'EXIT '+d.ex);const m=new T.Mesh(new T.PlaneGeometry(.8,.28),new T.MeshBasicMaterial({map:t,toneMapped:false}));
  m.position.set(gx(x),2.55,gz(y)+(north?.53:-.53));if(!north)m.rotation.y=Math.PI;decor.add(m);box(.84,.32,.05,'#d9d9d9',gx(x),2.55,gz(y)+(north?.51:-.51),decor);
  const st=canvasTex(220,90,(g,w,h)=>{g.fillStyle='#0d8a3a';g.beginPath();g.roundRect?g.roundRect(2,2,w-4,h-4,18):g.rect(2,2,w-4,h-4);g.fill();g.fillStyle='#fff';g.font=`800 40px ${FONT}`;g.textAlign='center';
    const wa=d.dy<0?'↑':d.dx<0?'←':d.dx>0?'→':'↓';g.fillText(`EXIT ${d.ex} ${wa}`,w/2,60)});
  const sp=new T.Sprite(new T.SpriteMaterial({map:st,depthTest:false,toneMapped:false}));sp.scale.set(1.5,.62,1);sp.position.set(gx(x),1.75,gz(y)+(north?.9:-.9));signPlanG.add(sp)});

// hanging double-sided EXIT signs across the corridor (seen when walking along it)
function exitHeading(c){const prev=new Int32Array(N).fill(-1),seen=new Uint8Array(N),q=[c];seen[c]=1;let hit=-1;for(let h=0;h<q.length;h++){const u=q[h];if(exitOf[u]){hit=u;break}for(const j of NB[u])if(!seen[j]&&isWalk(j)){seen[j]=1;prev[j]=u;q.push(j)}}
  if(hit<0)return null;const path=[];let k=hit;while(k>=0&&k!==c){path.push(k);k=prev[k]}path.reverse();
  let run=0;for(const u of path){if(cy(u)<11){return{ex:exitOf[hit],dir:run<=3?'N':(cx(path[0])<cx(c)?'W':'E')}}if(exitOf[u])break;run++}
  return{ex:exitOf[hit],dir:cx(path[0])<cx(c)?'W':'E'}}
function hangTex(arrow,label,sub){return canvasTex(512,200,(g,w,h)=>{g.fillStyle='#0d8a3a';g.fillRect(0,0,w,h);g.strokeStyle='#e9fff0';g.lineWidth=6;g.strokeRect(8,8,w-16,h-16);g.fillStyle='#fff';g.textAlign='center';
  g.font=`800 92px ${FONT}`;g.fillText(arrow,90,128);g.font=`800 66px ${FONT}`;g.fillText(label,310,104);if(sub){g.font=`600 30px ${FONT}`;g.fillText(sub,310,156)}})}
[7,15,24,32].forEach(x=>{const c=idx(x,11),d=exitHeading(c);if(!d)return;
  // face A looks west (seen by people walking east), face B looks east (seen by people walking west)
  const faces=[{ry:-Math.PI/2,walk:'E'},{ry:Math.PI/2,walk:'W'}];
  faces.forEach(f=>{let a,sub='';if(d.dir===f.walk){a='↑';sub='straight ahead'}else if(d.dir==='N'){a=f.walk==='E'?'←':'→';sub='turn here'}else{a='↓';sub='behind you'}
    const m=new T.Mesh(new T.PlaneGeometry(.95,.37),new T.MeshBasicMaterial({map:hangTex(a,'EXIT '+d.ex,sub),toneMapped:false}));m.position.set(gx(x)+(f.walk==='E'?-.026:.026),2.62,gz(11.5));m.rotation.y=f.ry;decor.add(m)});
  box(.04,.4,1.0,'#d9d9d9',gx(x),2.62,gz(11.5),decor);[-.35,.35].forEach(o=>cyl(.008,.008,.4,'#9aa0a6',gx(x),3.0,gz(11.5)+o,decor,6))});
// signs above the stairs exits
EXITS.forEach(e=>{const [x,y]=e.cells[0],x2=(e.cells[0][0]+e.cells[1][0])/2,y2=(e.cells[0][1]+e.cells[1][1])/2,t=signTex('→','EXIT '+e.id);
  const m=new T.Mesh(new T.PlaneGeometry(.9,.32),new T.MeshBasicMaterial({map:t,toneMapped:false,side:T.DoubleSide}));
  if(y===0){m.position.set(gx(x2),2.7,gz(.5)+.05)}else{m.position.set(gx(x===0?.5:38.5),2.7,gz(y2));m.rotation.y=Math.PI/2}decor.add(m)});
// fire extinguisher + notice board + posters
cyl(.1,.1,.5,'#c41f1f',gx(14),.45,gz(13)+.65,decor);cyl(.04,.04,.1,'#222',gx(14),.75,gz(13)+.65,decor);
const posterTex=(title,sub,col)=>canvasTex(300,420,(g,w,h)=>{g.fillStyle=col;g.fillRect(0,0,w,h);g.fillStyle='rgba(255,255,255,.95)';g.font=`800 34px ${FONT}`;title.split('|').forEach((l,k)=>g.fillText(l,22,70+k*40));g.font=`500 20px ${FONT}`;g.fillStyle='rgba(255,255,255,.8)';sub.split('|').forEach((l,k)=>g.fillText(l,22,260+k*28))});
[['Know your|exits','In a fire, walk.|Do not run back.|Stay low in smoke.','#1d6b45',9],['Dept. of|CSE','AI & ML Club|Hackathon · Dec 12','#22406e',13],['Think in|graphs','Every map is a|search problem.','#5a2d6e',5]].forEach(([a,b,c,y])=>{
  const p=new T.Mesh(new T.PlaneGeometry(.75,1.05),new T.MeshStandardMaterial({map:posterTex(a,b,c),roughness:.85}));p.position.set(gx(0)+.52,1.75,gz(y+5));p.rotation.y=Math.PI/2;decor.add(p)});
// sky + campus backdrop seen through windows
const skyTex=canvasTex(1024,320,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#7fb3e6');gr.addColorStop(.7,'#cfe3f2');gr.addColorStop(1,'#e8eef0');g.fillStyle=gr;g.fillRect(0,0,w,h);
  const r=mulberry(5);g.fillStyle='#b8c4cc';for(let i=0;i<7;i++){const x=r()*w,bw=80+r()*140,bh=60+r()*90;g.fillRect(x,h-110-bh,bw,bh+40);g.fillStyle='rgba(120,140,160,.5)';for(let k=0;k<12;k++)g.fillRect(x+8+(k%4)*bw/4,h-100-bh+((k/4)|0)*24,bw/6,12);g.fillStyle='#b8c4cc'}
  for(let i=0;i<40;i++){const x=r()*w,s=30+r()*45;g.fillStyle=`hsl(${95+r()*30},${30+r()*20}%,${26+r()*12}%)`;g.beginPath();g.arc(x,h-70-r()*20,s,0,7);g.fill()}
  g.fillStyle='#6f8f5a';g.fillRect(0,h-60,w,60)});
const sky=new T.Mesh(new T.PlaneGeometry(36,11),new T.MeshBasicMaterial({map:skyTex,toneMapped:false}));sky.position.set(gx(9),3.6,gz(23)+6);sky.rotation.y=Math.PI;decor.add(sky);

/* ---------- furniture ---------- */
const furnG=new T.Group();scene.add(furnG);
const wood=M('#8b6a4b',{roughness:.6}),metal=M('#5c6168',{metalness:.5,roughness:.45});
function chair(x,z,ry,col){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=ry;furnG.add(g);box(.44,.05,.42,col||'#3d4a5c',0,.46,0,g);box(.44,.42,.04,col||'#3d4a5c',0,.7,-.21,g);
  [[-.19,-.18],[.19,-.18],[-.19,.18],[.19,.18]].forEach(([a,b])=>box(.03,.46,.03,metal,a,.23,b,g));return g}
const SEATS=[],LAPS=[];
furn.forEach(f=>{const x=(gx(f.x0)+gx(f.x1))/2,z=(gz(f.y0)+gz(f.y1))/2,w=f.x1-f.x0+1,d=f.y1-f.y0+1;
  if(f.kind==='cdesk'){box(.62,.04,1.9,wood,x-.12,.75,z,furnG);box(.04,.5,1.84,'#6d5139',x+.17,.48,z,furnG);[-.88,.88].forEach(o=>{box(.5,.04,.04,metal,x-.12,.3,z+o,furnG);box(.04,.73,.04,metal,x-.35,.37,z+o,furnG);box(.04,.73,.04,metal,x+.12,.37,z+o,furnG)});
    [f.y0,f.y1].forEach((yy,k)=>{const sx=gx(f.x0-1)+.12,sz=gz(yy);const ch=chair(sx-.1,sz,Math.PI/2);SEATS.push({chair:ch,chx:sx-.1,cell:idx(f.x0-1,yy),x:sx,z:sz,room:roomAt[idx(f.x0-1,yy)]});
      if((f.x0+yy)%3===0){box(.24,.015,.33,'#f3f0e8',x-.18,.775,sz,furnG)}else{LAPS.push([x-.21,sz,(f.x0*7+yy*3)%4]);SEATS[SEATS.length-1].laptop=1}
      if((f.x0*3+yy)%4===0)box(.22,.3,.14,['#2c4a6b','#6b2c2c','#2c5a3e','#4a4a4a'][yy%4],sx-.45,.15,sz+.25,furnG)})}
  else if(f.kind==='tdesk'){box(.8,.06,1.7,'#6e4f35',x,.78,z,furnG);box(.76,.72,1.6,'#5f432c',x,.38,z,furnG);box(.3,.015,.4,'#2b2e33',x,.82,z-.3,furnG);chair(x+.75,z,-Math.PI/2,'#2a2f36')}
  else if(f.kind==='rtable'){box(w-.1,.05,d-.1,'#d8dde2',x,.8,z,furnG);box(w-.3,.76,d-.3,'#4b5560',x,.39,z,furnG);box(.3,.25,.3,'#e0a83a',x-.3,.95,z-.2,furnG);const arm=box(.08,.45,.08,'#d0d4d8',x+.3,1.05,z+.2,furnG);arm.rotation.z=.4;box(.36,.3,.36,'#30363d',x+.1,.98,z+.35,furnG)}
  else if(f.kind==='bench'){box(w-.1,.05,.8,'#d8dde2',x,.85,z,furnG);box(w-.2,.8,.7,'#4b5560',x,.42,z,furnG)}
  else{box(.62,.04,d-.1,wood,x,.74,z,furnG);box(.55,.7,.06,'#6d5139',x,.37,z,furnG)}});

/* ---------- exit markers + room labels (floor-plan view) ---------- */
const planG=new T.Group();planG.visible=false;scene.add(planG);
function labelPlane(txt,sub,w,col){const t=canvasTex(512,160,(g,cw,ch)=>{g.fillStyle='rgba(10,15,22,.72)';g.beginPath();g.roundRect?g.roundRect(0,0,cw,ch,34):g.rect(0,0,cw,ch);g.fill();g.fillStyle=col||'rgba(255,255,255,.95)';g.font=`750 60px ${FONT}`;g.fillText(txt,30,72);if(sub){g.font=`500 42px ${FONT}`;g.fillStyle='rgba(255,255,255,.75)';g.fillText(sub,30,130)}});
  const m=new T.Mesh(new T.PlaneGeometry(w,w*160/512),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false}));m.rotation.x=-Math.PI/2;return m}
function buildLabels(){planG.clear();ROOMS.forEach(r=>{const p=labelPlane(r.n,r.fire?'On fire':r.t,3.6,r.me?'#2EE071':r.fire?'#FF9F2E':null);p.position.set(gx(r.x),.9,gz(r.y)-(r.n==='Corridor'?0:3));if(r.n==='Corridor')p.position.y=.05;planG.add(p)})}
const exitSprites=[];
EXITS.forEach(e=>{const [x,y]=[(e.cells[0][0]+e.cells[1][0])/2,(e.cells[0][1]+e.cells[1][1])/2];
  const t=canvasTex(256,110,(g,w,h)=>{g.fillStyle=ECOL[e.id];g.beginPath();g.roundRect?g.roundRect(4,4,w-8,h-8,26):g.rect(4,4,w-8,h-8);g.fill();g.fillStyle='#04120a';g.font=`800 52px ${FONT}`;g.fillText('EXIT '+e.id,30,74)});
  const s=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false,toneMapped:false}));s.scale.set(2.6,1.12,1);s.position.set(gx(x),3.2,gz(y));s.visible=false;scene.add(s);exitSprites.push(s);
  const gl=new T.Mesh(new T.PlaneGeometry(2.2,2.2),new T.MeshBasicMaterial({map:radTex(ECOL[e.id]),transparent:true,depthWrite:false,blending:T.AdditiveBlending}));gl.rotation.x=-Math.PI/2;gl.position.set(gx(x),.04,gz(y));scene.add(gl)});
function radTex(col){return canvasTex(128,128,(g)=>{const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,col);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,128,128)})}

/* ======================= PEOPLE ======================= */
/* ---------- stylised 3D people, modelled on the reference images ---------- */
const SKIN=['#c68a63','#b97c55','#d19a72','#a86f4b','#8e5a3b','#dcae8a','#c48f6a','#9b6646','#e2b796','#b5794f'];
const HAIRC=['#16100d','#1f1612','#2a1d15','#36261b','#120d0b','#4a3324','#5e4029','#251a14'];
const MAIN_M=new T.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:0});
const SKIRT_M=new T.MeshStandardMaterial({vertexColors:true,roughness:.74,side:T.DoubleSide});
const GLOSS_M=new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.02});
const _m4=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler(),_v=new T.Vector3(),_s=new T.Vector3(),_c=new T.Color(),_c2=new T.Color();
function part(list,geo,col,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){_e.set(rx,ry,rz);_q.setFromEuler(_e);_m4.compose(_v.set(x,y,z),_q,_s.set(sx,sy,sz));geo.applyMatrix4(_m4);list.push([geo,col]);return geo}
function merge(list,noise=.025){let nv=0,ni=0;for(const [g] of list){nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count}
  const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),col=new Float32Array(nv*3),ind=new Uint32Array(ni);let vo=0,io=0;
  for(const [g,c] of list){const p=g.attributes.position,n=g.attributes.normal,fn=typeof c==='function';if(!fn)_c.set(c);
    for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=(vo+i)*3;pos[k]=x;pos[k+1]=y;pos[k+2]=z;nor[k]=n.getX(i);nor[k+1]=n.getY(i);nor[k+2]=n.getZ(i);
      if(fn)_c.set(c(x,y,z));const h=1+noise*(Math.sin(x*91.7+y*57.3+z*33.1)*.5+Math.sin(x*13.1-z*27.7)*.5);col[k]=_c.r*h;col[k+1]=_c.g*h;col[k+2]=_c.b*h}
    if(g.index){for(let i=0;i<g.index.count;i++)ind[io+i]=g.index.getX(i)+vo;io+=g.index.count}else{for(let i=0;i<p.count;i++)ind[io+i]=vo+i;io+=p.count}vo+=p.count;g.dispose()}
  const out=new T.BufferGeometry();out.setAttribute('position',new T.BufferAttribute(pos,3));out.setAttribute('normal',new T.BufferAttribute(nor,3));out.setAttribute('color',new T.BufferAttribute(col,3));out.setIndex(new T.BufferAttribute(ind,1));return out}
function seg(parent,L,keepGloss){if(!keepGloss&&L.g.length){L.m.push(...L.g);L.g=[]}for(const [k,m] of [['m',MAIN_M],['g',GLOSS_M]])if(L[k].length){const me=new T.Mesh(merge(L[k],k==='g'?.01:.025),m);parent.add(me)}}
const S=(r,w=14,h=10,a=0,b=Math.PI*2,c=0,d=Math.PI)=>new T.SphereGeometry(r,w,h,a,b,c,d),Cy=(a,b,h,s=12,open=false)=>new T.CylinderGeometry(a,b,h,s,1,open),Bx=(w,h,d)=>new T.BoxGeometry(w,h,d),
  Cap=(r,l,s=8)=>new T.CapsuleGeometry(r,l,4,s),Tor=(r,t,a=Math.PI*2,s=18)=>new T.TorusGeometry(r,t,6,s,a);
function shade(hex,k){_c.set(hex);_c.multiplyScalar(k);return '#'+_c.getHexString()}
function mix(a,b,t){_c.set(a);_c2.set(b);_c.lerp(_c2,t);return '#'+_c.getHexString()}
const L2=()=>({m:[],g:[]});
function human(o){const fem=o.female,w=o.w||1,sk=o.skin,ha=o.hair,top=o.top,pa=o.pants;
  const g=new T.Group(),hip=new T.Group(),upper=new T.Group(),head=new T.Group();hip.position.y=.95;g.add(hip);hip.add(upper);head.position.y=.6;head.scale.setScalar(.85);upper.add(head);
  const skirt=o.lower==='pleated'||o.lower==='pencil',coat=o.coat,sleeve=o.sleeve||'long',sleeveCol=coat||top;
  // ---------------- hips, skirt, belt
  const Hh=L2();part(Hh.m,S(.142,16,10),skirt?o.skirt:(o.style==='kurta'?top:pa),0,-.005,0,0,0,0,w*(fem?1.05:1),.5,.68);
  if(o.belt){part(Hh.m,Cy(.153*w*(fem?1.05:1),.152*w*(fem?1.05:1),.04,18),o.belt,0,.07,0,0,0,0,1,1,.72);part(Hh.g,Bx(.045,.035,.01),'#c9c3b4',0,.07,.112)}
  if(o.lower==='pleated'){const c0=o.skirt;part(Hh.m,Cy(.16*w,.16*w,.04,24),shade(c0,.85),0,.06,0,0,0,0,1,1,.74)}
  if(o.lower==='pencil'){part(Hh.m,Cy(.16*w,.16*w,.045,24),shade(o.skirt,.8),0,.06,0,0,0,0,1,1,.74)}
  seg(hip,Hh);
  // ---------------- torso
  const prof=fem?[[.15,0],[.152,.05],[.124,.17],[.138,.27],[.153,.36],[.148,.44],[.132,.5],[.1,.54],[.05,.565]]:[[.148,0],[.152,.06],[.142,.16],[.156,.28],[.176,.4],[.178,.46],[.16,.51],[.12,.545],[.055,.57]];
  const sw=fem?.88:1;const U=L2();const lat=(k=1,add=0,a=0,b=Math.PI*2)=>new T.LatheGeometry(prof.map(([r,y])=>new T.Vector2(r*w*k+add,y+.025)),26,a,b);
  const topFn=o.pattern==='check'?(x,y,z)=>((Math.floor(x*34)+Math.floor(y*34))%2?top:shade(top,.82)):o.pattern==='stripe'?(x,y,z)=>(Math.floor(y*40)%2?top:shade(top,.86)):top;
  part(U.m,lat(),topFn,0,0,0,0,0,0,1,1,.68);
  [1,-1].forEach(sd=>part(U.m,S(.066,12,10),sleeveCol,sd*.19*w*sw,.52,0,0,0,0,1,.85,.95));
  part(U.m,Cy(.046,.05,.1,14),sk,0,.6,.004);
  if(o.collar){const cc=o.collar===true?top:o.collar;[1,-1].forEach(sd=>part(U.m,Bx(.042,.008,.03),cc,sd*.026,.572,.058,1.0,sd*-.5,sd*.35));part(U.m,Cy(.052,.058,.026,16,true),cc,0,.583,.004,0,0,0,1,1,.95);
    if(o.buttons)for(let k=0;k<4;k++)part(U.g,S(.0055,6,4),'#efece4',0,.47-k*.1,.118-(k>2?.006:0))}
  if(o.hood){const hc=o.hood;part(U.m,Tor(.062,.022,Math.PI*2,20),hc,0,.57,-.006,Math.PI/2,0,0,1,1.05,1);part(U.m,S(.085,14,10),hc,0,.5,-.105,0,0,0,1.25,.65,.55);
    [1,-1].forEach(sd=>part(U.m,Cy(.004,.004,.13,5),o.strings||'#e9e9e9',sd*.025,.49,.121))}
  if(o.pocket)part(U.m,Bx(.2,.1,.02),shade(top,.9),0,.16,.106);
  if(o.print)part(U.m,Bx(.1,.026,.004),o.print,.0,.39,.123);
  if(coat){const gap=o.coatGap||1.0,cfn=coat;part(U.m,lat(1.07,.007,gap/2,Math.PI*2-gap),cfn,0,-.03,0,0,0,0,1,1,.71);
    [1,-1].forEach(sd=>part(U.m,Bx(.042,.17,.008),shade(coat,.8),sd*(gap>1.1?.075:.06),.45,.133,.1,0,sd*.28));
    if(o.pin)part(U.g,S(.012,8,6),'#d8b04a',.1,.42,.13)}
  if(o.tie){part(U.m,Bx(.034,.24,.008),(x,y,z)=>Math.floor((y-x)*45)%2?o.tie:shade(o.tie,.7),0,.42,.122);part(U.m,Bx(.03,.03,.014),o.tie,0,.545,.112)}
  if(o.bow){[1,-1].forEach(sd=>{part(U.m,S(.03,10,8),o.bow,sd*.03,.55,.11,0,0,sd*.4,1.2,.75,.6);part(U.m,Bx(.022,.11,.01),o.bow,sd*.016,.48,.118,0,0,sd*.2)});part(U.m,S(.014,8,6),shade(o.bow,.85),0,.55,.118)}
  if(o.dupatta)part(U.m,Bx(.08,.62,.012),o.dupatta,.03,.32,.11,0,0,.62);
  if(o.idcard){part(U.m,Bx(.05,.07,.004),'#f4f4f2',fem?.0:-.04,.33,.126);part(U.m,Bx(.03,.012,.005),o.lanyard,fem?0:-.04,.36,.128);part(U.m,Bx(.005,.2,.003),o.lanyard,(fem?0:-.04)-.03,.44,.122,0,0,.18);part(U.m,Bx(.005,.2,.003),o.lanyard,(fem?0:-.04)+.03,.44,.122,0,0,-.18)}
  seg(upper,U);
  let bag=null;if(o.bag){bag=new T.Group();upper.add(bag);const B=L2(),bc=o.bag;part(B.m,Cap(.12,.16,12),bc,0,.31,-.16,0,0,0,1.05,1,.55);part(B.m,Bx(.19,.13,.05),shade(bc,.82),0,.21,-.225);
    part(B.g,Bx(.05,.035,.006),o.patch||'#e7c14d',.05,.33,-.232);part(B.g,Bx(.035,.035,.006),'#d5d9de',-.04,.36,-.232);
    [1,-1].forEach(sd=>{part(B.m,Bx(.028,.26,.01),shade(bc,.55),sd*.088,.4,.122,-.08,0,0);part(B.m,Bx(.035,.14,.03),shade(bc,.55),sd*.1,.52,-.02,-1.2,0,0)});seg(bag,B)}
  // ---------------- head & face
  const F=L2(),Hr=L2(),hy=.15,beard=o.beard,mz=beard?.128:.118;
  part(F.m,S(.122,28,22),sk,0,hy,0,0,0,0,.93,1,.97);part(F.m,S(.104,24,16),sk,0,hy-.065,.02,0,0,0,fem?.86:.92,.82,.93);part(F.m,S(.04,12,10),sk,0,hy-.105,.07,0,0,0,1.1,.8,.8);
  [1,-1].forEach(sd=>{part(F.m,S(.032,10,8),shade(sk,.95),sd*.112,hy-.02,-.005,0,0,0,.42,1,.72);part(F.m,S(.014,8,6),shade(sk,.85),sd*.114,hy-.02,.0,0,0,0,.3,.6,.5);
    const ex=sd*.044,ey=hy-.008,ez=.098;
    part(F.g,S(.019,16,12),'#efe9e1',ex,ey,ez+.004,0,0,0,1.15,.85,.5);part(F.g,S(.0115,14,10),o.eye,ex,ey-.001,ez+.0115,0,0,0,1,1,.45);part(F.g,S(.0058,10,8),'#070707',ex,ey-.001,ez+.0142,0,0,0,1,1,.4);
    part(F.g,S(.0025,6,4),'#ffffff',ex-.004,ey+.004,ez+.0165);
    part(F.m,S(.022,16,10,0,Math.PI*2,0,Math.PI*.45),shade(sk,.9),ex,ey+.002,ez+.003,-.2,0,0,1.22,1.0,.62);
    if(fem)part(F.g,Bx(.05,.005,.012),'#141010',ex+sd*.004,ey+.022,ez+.012,.3,0,sd*-.18);
    part(F.m,Bx(fem?.046:.05,fem?.007:.011,.014),shade(ha,1.15),sd*.047,hy+.032,.112,.25,sd*-.12,sd*(fem?-.2:-.1));
    if(fem||o.blush)part(F.m,S(.022,10,8),mix(sk,'#e07a7a',.22),sd*.062,hy-.05,.09,0,0,0,1.2,.75,.45);
    if(o.earring)part(F.g,S(.008,6,4),'#d4a94a',sd*.114,hy-.05,0)});
  part(F.m,S(.02,12,10),shade(sk,.97),0,hy-.035,.118,0,0,0,.85,1.15,.9);part(F.m,S(.017,12,10),shade(sk,.95),0,hy-.05,.126,0,0,0,1.1,.85,.85);
  [1,-1].forEach(sd=>part(F.m,S(.008,6,4),shade(sk,.7),sd*.011,hy-.058,.122,0,0,0,1,.6,.6));
  const lip=mix(shade(sk,.8),'#b24a4a',fem?.4:.2);part(F.m,Tor(.022,.0055,Math.PI*.72,14),lip,0,hy-.075,mz-.004,0,0,Math.PI*1.14,1,1,.7);part(F.m,S(.014,10,8),shade(lip,.95),0,hy-.088,mz-.008,0,0,0,1.3,.45,.6);
  if(beard){part(Hr.m,S(.114,24,16,Math.PI/2-1.9,3.8,Math.PI*.5,Math.PI*.42),ha,0,hy-.03,.012,0,0,0,.98,1.12,1.07);part(Hr.m,Bx(.055,.014,.02),ha,0,hy-.064,mz+.002,0,0,0)}
  else if(o.stubble)part(F.m,S(.1055,22,14,Math.PI/2-1.9,3.8,Math.PI*.55,Math.PI*.4),mix(sk,ha,.32),0,hy-.062,.022,0,0,0,.93,.83,.94);
  if(o.glasses){const gc=o.glasses;[1,-1].forEach(sd=>{part(F.g,Tor(.027,.0038,Math.PI*2,20),gc,sd*.044,hy-.008,.124);part(F.g,Bx(.004,.004,.11),gc,sd*.098,hy-.004,.07)});part(F.g,Bx(.024,.004,.004),gc,0,hy-.002,.126)}
  // hair (styles from the references)
  const cap=()=>{part(Hr.g,S(.128,24,16,0,Math.PI*2,0,Math.PI*.5),ha,0,hy+.004,-.008,-.38,0,0,.96,1.05,1.0);part(Hr.g,S(.127,20,14,Math.PI/2+.95,Math.PI*2-1.9,Math.PI*.28,Math.PI*.36),ha,0,hy,-.005,0,0,0,.96,1,.99);
    [1,-1].forEach(sd=>part(Hr.g,Bx(.012,.045,.03),ha,sd*.109,hy-.01,.035))};
  switch(o.hs){
    case 'quiff':cap();part(Hr.g,S(.07,14,10),ha,0,hy+.108,.05,-.5,0,0,1.25,.72,1.1);part(Hr.g,S(.055,12,8),ha,.04,hy+.09,.08,-.6,0,-.2,1.1,.6,.8);part(Hr.g,S(.05,12,8),ha,-.04,hy+.095,.07,-.5,0,.2,1.1,.6,.8);break;
    case 'curly':{cap();const r=mulberry(o.seed||3);for(let k=0;k<34;k++){const th=r()*1.25,ph=r()*Math.PI*2,R=.128;const x=Math.sin(th)*Math.cos(ph)*R*.96,y=hy+.004+Math.cos(th)*R*1.04,z=Math.sin(th)*Math.sin(ph)*R-.008;if(z>.06&&y<hy+.07)continue;part(Hr.g,S(.03+r()*.014,8,6),ha,x,y+.008,z)}
      for(let k=0;k<4;k++)part(Hr.g,S(.026,8,6),ha,-.045+k*.03,hy+.085,.095);break}
    case 'slick':cap();part(Hr.g,S(.08,14,10),ha,0,hy+.095,.03,-.2,0,0,1.3,.55,1.35);break;
    case 'side':cap();part(Hr.g,S(.068,14,10),ha,.03,hy+.1,.05,-.3,0,-.15,1.5,.58,1.2);break;
    case 'buzz':part(Hr.g,S(.125,22,14,0,Math.PI*2,0,Math.PI*.55),ha,0,hy+.002,-.006,-.35,0,0,.95,1.03,.99);break;
    case 'pixie':cap();part(Hr.g,S(.064,14,10),ha,.03,hy+.07,.088,-.2,0,-.35,1.7,.56,.8);part(Hr.g,S(.085,14,10),ha,0,hy-.06,-.07,0,0,0,1.2,.9,.8);break;
    case 'bob':part(Hr.g,S(.137,26,18,Math.PI/2+.72,Math.PI*2-1.44,0,Math.PI*.64),ha,0,hy+.004,0,0,0,0,.98,1.05,1.0);part(Hr.g,S(.13,22,10,Math.PI/2-.85,1.7,Math.PI*.14,Math.PI*.2),ha,0,hy+.006,.006,0,0,0,.95,1,1.02);break;
    case 'wavybob':part(Hr.g,S(.137,26,18,Math.PI/2+.8,Math.PI*2-1.6,0,Math.PI*.58),ha,0,hy+.004,0,0,0,0,1.0,1.05,1.0);part(Hr.g,S(.07,14,10),ha,-.03,hy+.105,.05,-.3,0,.3,1.6,.6,1);[1,-1].forEach(sd=>part(Hr.g,S(.045,10,8),ha,sd*.1,hy-.07,.02,0,0,0,.8,1,1));break;
    case 'long':cap();part(Hr.g,Cap(.09,.25,12),ha,0,hy-.16,-.06,0,0,0,1.22,1,.52);[1,-1].forEach(sd=>part(Hr.g,Cap(.035,.2,8),ha,sd*.1,hy-.1,.01,0,0,sd*.06,1,1,.8));part(Hr.g,S(.13,22,10,Math.PI/2-.8,1.6,Math.PI*.14,Math.PI*.14),ha,0,hy+.006,.004,0,0,0,.95,1,1.02);break;
    case 'pony':cap();part(Hr.g,S(.026,8,6),shade(ha,.55),0,hy+.03,-.12);part(Hr.g,Cap(.034,.2,8),ha,0,hy-.1,-.15,.3,0,0);part(Hr.g,S(.13,22,10,Math.PI/2-.8,1.6,Math.PI*.14,Math.PI*.12),ha,0,hy+.006,.004,0,0,0,.95,1,1.02);break;
    case 'braid':cap();for(let k=0;k<8;k++)part(Hr.g,S(.034-k*.002,8,6),ha,0,hy-.02-k*.048,-.125-(k<2?k*.01:.02));break;
    case 'bun':cap();part(Hr.g,S(.052,12,10),ha,0,hy+.08,-.09);break;
    case 'hijab':part(Hr.m,S(.142,26,18,Math.PI/2+.82,Math.PI*2-1.64,0,Math.PI*.82),o.scarf,0,hy-.01,-.004,0,0,0,.95,1.08,1.02);part(Hr.m,Cy(.11,.19,.2,18),o.scarf,0,hy-.19,-.01,0,0,0,1,1,.85);part(Hr.m,S(.13,22,8,Math.PI/2-.82,1.64,Math.PI*.04,Math.PI*.1),o.scarf,0,hy-.005,.002);break;
  }
  seg(head,F,1);seg(head,Hr,1);
  // ---------------- arms
  const arms=[1,-1].map(sd=>{const s=new T.Group();s.position.set(sd*.2*w*sw,.5,0);upper.add(s);const A=L2();
    if(sleeve==='short'){part(A.m,Cy(.06,.056,.11,12),sleeveCol,0,-.05,0);part(A.m,Cy(.046,.04,.2,12),sk,0,-.17,0)}else{part(A.m,Cy(.056,.048,.28,12),sleeveCol,0,-.14,0)}
    part(A.m,S(.046,10,8),sleeve==='short'?sk:sleeveCol,0,-.28,0);seg(s,A);
    const e=new T.Group();e.position.y=-.28;s.add(e);const E=L2();
    if(sleeve==='long'){part(E.m,Cy(.047,.039,.22,12),sleeveCol,0,-.11,0);part(E.m,Cy(.04,.04,.025,12),shade(coat?o.top:sleeveCol,coat?1:.85),0,-.215,0)}
    else if(sleeve==='rolled'){part(E.m,Cy(.052,.05,.06,12),shade(sleeveCol,.9),0,-.02,0);part(E.m,Cy(.042,.035,.18,12),sk,0,-.13,0)}
    else part(E.m,Cy(.042,.035,.22,12),sk,0,-.11,0);
    part(E.m,S(.041,12,10),sk,0,-.265,.006,0,0,0,.72,1.15,.44);part(E.m,Cap(.013,.035,6),sk,sd*-.03,-.25,.024,.3,0,sd*.6);
    if(o.watch&&sd===1){part(E.g,Cy(.042,.042,.022,12),'#1c1d20',0,-.205,0);part(E.g,Cy(.018,.018,.006,12),'#c9ccd1',0,-.205,.04,Math.PI/2,0,0)}
    const prop=sd===1?o.propL:o.propR;
    if(prop==='book'){part(E.m,Bx(.03,.22,.16),'#1d1f24',.02*sd,-.3,.05);part(E.m,Bx(.026,.21,.15),'#f2efe6',.024*sd,-.3,.05)}
    if(prop==='notebook'){part(E.m,Bx(.022,.2,.15),'#f4f4f2',.02*sd,-.3,.05);for(let k=0;k<6;k++)part(E.g,Tor(.008,.002,Math.PI*2,8),'#777',.02*sd,-.215-k*.028,-.02,0,Math.PI/2,0)}
    if(prop==='tablet'){part(E.g,Bx(.015,.24,.17),'#3a3d44',.02*sd,-.3,.05);part(E.g,Bx(.004,.21,.145),'#9fc7e8',.028*sd,-.3,.05)}
    if(prop==='pointer')part(E.g,Cy(.004,.004,.4,6),'#d9d4c4',0,-.3,.17,Math.PI/2,0,0);
    seg(e,E);return{s,e,sd}});
  // ---------------- legs
  const legC=skirt?(o.tights||sk):pa,low=o.lower;
  const legs=[1,-1].map(sd=>{const h=new T.Group();h.position.set(sd*.088*w*(fem?1.05:1),0,0);hip.add(h);const Lg=L2();
    const tc=o.style==='kurta'&&low==='salwar'?pa:legC;part(Lg.m,Cy(.078*w,.058,.42,14),low==='salwar'?pa:tc,0,-.21,0);part(Lg.m,S(.078*w,12,8),tc,0,-.01,0);seg(h,Lg);
    const k=new T.Group();k.position.y=-.44;h.add(k);const K=L2();const sc=o.socks;
    const shinFn=sc?(x,y,z)=>y<-.07?sc:legC:legC,wide=low==='salwar'?1.25:1;
    part(K.m,S(.058*wide,12,8),legC,0,0,0);part(K.m,Cy(.056*wide,.043*wide,.4,14),shinFn,0,-.2,0);part(K.m,S(.05,10,8),shinFn,0,-.14,-.012,0,0,0,1,1.7,1);
    if(o.cuff)part(K.m,Cy(.05,.05,.03,14),shade(pa,1.2),0,-.39,0);
    const sh=o.shoe;
    if(sh==='sneaker'){part(K.g,S(.058,14,10),o.shoeCol,0,-.425,.045,0,0,0,.9,.62,1.75);part(K.m,Bx(.094,.026,.235),'#f4f4f2',0,-.455,.047);part(K.m,Bx(.096,.008,.237),shade(o.shoeCol,.7),0,-.44,.047)}
    else if(sh==='heel'){part(K.g,S(.048,12,8),o.shoeCol,0,-.43,.05,0,0,0,.8,.5,1.7);part(K.g,Cy(.012,.008,.06,8),o.shoeCol,0,-.43,-.03);part(K.g,Bx(.07,.012,.16),'#111',0,-.455,.065,.12,0,0)}
    else{part(K.g,S(.055,14,10),o.shoeCol,0,-.428,.045,0,0,0,.85,.56,1.8);part(K.g,Bx(.088,.016,.225),shade(o.shoeCol,.6),0,-.455,.047)}
    seg(k,K);return{h,k,sd}});
  {const hw=w*(fem?1.05:1);let sp=null;if(o.lower==='pleated'){const c0=o.skirt;sp={rt:.158*w,rb:.24,h:.36,y:-.12,col:(x,y,z)=>Math.sin(Math.atan2(x,z)*24)>0?c0:shade(c0,.8)}}
    else if(o.lower==='pencil')sp={rt:.158*w,rb:.165*w,h:.48,y:-.18,col:o.skirt};else if(o.style==='kurta'){const kc=top,bd=o.trim;sp={rt:.165*w,rb:.22*w,h:.38,y:-.14,col:(x,y,z)=>y<-.27?bd:kc}}
    if(sp)legs.forEach(L=>{const sd=L.sd,list=[];const geo=new T.CylinderGeometry(sp.rt,sp.rb,sp.h,24,1,true,sd>0?0:Math.PI,Math.PI);geo.translate(0,sp.y,0);list.push([geo,sp.col]);
      const m=new T.Mesh(merge(list,.02),SKIRT_M);m.position.x=-sd*.088*hw;m.scale.z=.86;L.h.add(m);L.sk=m})}
  g.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});
  const ring=new T.Mesh(new T.RingGeometry(.34,.42,40),new T.MeshBasicMaterial({color:'#2EE071',transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.03;g.add(ring);
  const hit=new T.Mesh(new T.CylinderGeometry(.38,.38,1.8,8),new T.MeshBasicMaterial({visible:false}));hit.position.y=.9;g.add(hit);
  g.scale.setScalar(o.scale||.95);scene.add(g);return{g,hip,upper,head,arms,legs,ring,hit,bag}}
/* ---------- wardrobe: students (varied) and teachers (one distinct look per class) ---------- */
const pick=(r,a)=>a[(r()*a.length)|0];
function outfit(r,fem,staff){
  const o={female:fem,skin:pick(r,SKIN),hair:pick(r,HAIRC),eye:pick(r,['#4a2c17','#3a2212','#5a3a1e','#2a1a0e','#6b4a2a']),seed:(r()*1e9)|0,
    w:fem?.92+r()*.1:.96+r()*.14,scale:fem?.9+r()*.06:.94+r()*.08,glasses:r()<.2?pick(r,['#1a1a1a','#4a3a2a','#8a8f96']):null,watch:r()<.4,idcard:!staff,lanyard:pick(r,['#1d4ed8','#b91c1c','#0f766e'])};
  if(staff)return teacherLook(r,fem,o,pick(r,fem?['suitF','shirtF']:['blazerM','shirtM']));
  if(!fem){const st=pick(r,['blazerHoodie','hoodie','hoodie','tee','check','polo']);o.style=st;o.lower='jeans';o.pants=pick(r,['#3e5677','#34496a','#2c3a52','#4a628a','#262b33']);o.cuff=r()<.4;
    o.shoe='sneaker';o.shoeCol=pick(r,['#f2f2f2','#f2f2f2','#2a2b2e','#8a4a3a','#3c4a66']);o.hs=pick(r,['quiff','curly','side','buzz','quiff','curly']);o.beard=r()<.22;o.stubble=!o.beard&&r()<.3;
    if(st==='blazerHoodie'){o.top='#c3c4c6';o.hood='#b9babd';o.coat=pick(r,['#2c3a5e','#34405f','#3a3a3e','#4a3f35']);o.coatGap=1.2;o.pin=true}
    if(st==='hoodie'){o.top=pick(r,['#2e3b55','#3a3f47','#5a2e35','#2f4a3e','#6b6f78','#8a5a2e']);o.hood=shade(o.top,.92);o.pocket=true;o.print=r()<.6?'#eeeeee':null}
    if(st==='tee'){o.top=pick(r,['#2f4c7a','#7a2f35','#2f5e4c','#c9c2b2','#1f2328','#d9a440']);o.sleeve='short';o.print=r()<.4?pick(r,['#e8e2d0','#d14a3a','#f2c14e']):null}
    if(st==='check'){o.top=pick(r,['#8a2f2f','#2f4f7a','#3e6b4f','#5a4a7a']);o.pattern='check';o.collar=true;o.buttons=true;o.sleeve=r()<.5?'rolled':'long'}
    if(st==='polo'){o.top=pick(r,['#4d6b8a','#8a7a5a','#e8e6df','#2f3a4a']);o.collar=true;o.sleeve='short'}
    o.bag=r()<.65?pick(r,['#3a3d44','#1f2a3a','#3a2a24','#2b3b2b','#6b1f2a']):null;o.patch=pick(r,['#e7c14d','#d9534f','#5bc0de']);
    o.propL=r()<.25?pick(r,['notebook','tablet']):null;return o}
  const st=pick(r,['uniform','uniform','kurta','kurta','hoodieF','teeF']);o.style=st;o.earring=r()<.55;o.hs=pick(r,['bob','long','pony','braid','bun','long','bob','hijab']);o.scarf=pick(r,['#2b2f3a','#6b3b4a','#d8cfc2','#3f5a6b']);
  o.hair=r()<.8?pick(r,HAIRC.slice(0,5)):pick(r,HAIRC);o.shoe='flat';o.shoeCol=pick(r,['#1b1b1d','#2a2b2e','#6b4a32']);
  if(st==='uniform'){o.top='#f3f2ee';o.collar=true;o.buttons=true;o.tie=pick(r,['#2a2f45','#3a2430','#24323a']);o.lower='pleated';o.skirt=pick(r,['#24262c','#2b3346','#3a2f3a']);o.socks='#1c1d22';
    o.coat=r()<.6?pick(r,['#b8b6c6','#c9cdd6','#2c3a5e']):null;o.coatGap=1.4;o.shoe='flat'}
  if(st==='kurta'){o.top=pick(r,['#b0415a','#3f6f8f','#e2b33c','#6f4d8f','#d9886b','#2f7a6b','#c25d3a']);o.trim=pick(r,['#e9d9a6','#f2f2f2','#2a2a2a']);o.sleeve=r()<.5?'long':'rolled';o.lower=r()<.5?'salwar':'leggings';
    o.pants=o.lower==='salwar'?pick(r,['#efe5cf','#e7dfe8','#2f3a5a']):pick(r,['#ece6da','#2a2a2d','#d9c7a6']);o.dupatta=r()<.4?pick(r,['#e9d9a6','#f0c6d0','#c9e0f0']):null}
  if(st==='hoodieF'){o.top=pick(r,['#b9a6d6','#e8b4c0','#9fbfa8','#3a3f47','#e8e2d0']);o.hood=shade(o.top,.92);o.pocket=true;o.lower='jeans';o.pants=pick(r,['#3e5677','#4a628a','#262b33']);o.shoe='sneaker';o.shoeCol='#f2f2f2'}
  if(st==='teeF'){o.top=pick(r,['#d8c3d6','#2f4c7a','#f2eee6','#c45a6a','#5b8a8a']);o.sleeve='short';o.print=r()<.5?'#f5f5f5':null;o.lower='jeans';o.pants=pick(r,['#3e5677','#4a628a','#262b33']);o.shoe='sneaker';o.shoeCol='#f2f2f2'}
  o.bag=r()<.55?pick(r,['#3a3d44','#6b3b4a','#2b3346','#8a6a4a']):null;o.propL=r()<.3?'notebook':null;return o}
function teacherLook(r,fem,o,look){o.idcard=false;o.bag=null;o.watch=true;o.scale=fem?.93:.99;o.w=fem?.95:1.04;
  if(look==='blazerM'){Object.assign(o,{style:look,top:'#a9c4e0',collar:true,buttons:true,coat:'#33363c',coatGap:.75,belt:'#5a3a22',lower:'chinos',pants:'#cdbb98',shoe:'formal',shoeCol:'#4a2e1c',hs:'side',beard:true,glasses:'#151515',propL:'book',propR:'pointer'})}
  if(look==='shirtM'){Object.assign(o,{style:look,top:'#25304a',collar:true,buttons:true,sleeve:'rolled',belt:'#151515',lower:'trousers',pants:'#55585e',shoe:'formal',shoeCol:'#141414',hs:'slick',stubble:false,beard:true,glasses:'#151515',propL:null})}
  if(look==='suitF'){Object.assign(o,{style:look,top:'#b8443e',bow:'#c95a52',coat:'#4a4550',coatGap:.9,lower:'pencil',skirt:'#3f3a44',tights:null,shoe:'heel',shoeCol:'#1a1a1c',hs:'wavybob',hair:'#8a5a34',glasses:'#c9a46a',propL:'book'})}
  if(look==='shirtF'){Object.assign(o,{style:look,top:'#f4f3ef',collar:true,buttons:true,sleeve:'short',lower:'pencil',skirt:'#2a2a2e',shoe:'flat',shoeCol:'#18181a',hs:'pixie',hair:'#1a1210',glasses:null,propL:'tablet'})}
  return o}
const TEACHER_LOOK={'Dr. Sharma':'blazerM','Prof. Verma':'suitF','Dr. Iyer':'shirtM','Ms. Kapoor':'shirtF'};

function P0(){return{hy:.95,lean:0,hx:0,hyaw:0,th:[0,0],kn:[0,0],sx:[0,0],sz:[.08,.08],ex:[-.15,-.15]}}
function mixP(a,b,w){const o={};for(const k in a)o[k]=Array.isArray(a[k])?a[k].map((v,i)=>v+(b[k][i]-v)*w):a[k]+(b[k]-a[k])*w;return o}
function sitPose(t,p){const o=P0();o.hy=.535;o.lean=.1;o.th=[-1.57,-1.57];o.kn=[1.5,1.5];o.sx=[-.62,-.62];o.ex=[-1.0,-1.0];o.sz=[.12,.12];
  if(p.writer){o.ex[1]=-1.05+.1*Math.sin(t*8+p.ph);o.sx[1]=-.6+.04*Math.sin(t*5+p.ph)}o.hx=p.writer?.32:.02+.04*Math.sin(t*.7+p.ph);
  if(p.typing){o.sx=[-.95,-.95];o.sz=[.2,.2];o.ex=[-.62+.06*Math.sin(t*17+p.ph),-.62+.06*Math.sin(t*15+p.ph+1.3)];o.hx=.26}o.hyaw=p.look*(.5+.5*Math.sin(t*.4+p.ph))*.6;return o}
function panicPose(t,p){const o=P0(),s=Math.sin(t*6+p.ph);o.hy=.95+.015*s;o.lean=.06;o.th=[.06*s,-.06*s];o.kn=[.12,.12];o.hyaw=.9*Math.sin(t*2.2+p.ph);o.hx=-.05;
  if(p.pt===0){o.sx=[-2.5,-2.5];o.sz=[.55,.55];o.ex=[-1.9,-1.9]}else if(p.pt===1){o.sx=[-.4+.35*s,-.4-.35*s];o.sz=[.38,.38];o.ex=[-.9,-.9]}else{o.sx=[-1.6,-.1];o.sz=[.25,.1];o.ex=[-2.3,-.3]}return o}
function runPose(ph){const o=P0(),s=Math.sin(ph);o.hy=.95+.05*Math.abs(s);o.lean=.2;o.hx=.08;o.th=[-.8*s,.8*s];o.kn=[s<0?-1.1*s+.1:.12,s>0?1.1*s+.1:.12];o.sx=[.75*s,-.75*s];o.sz=[.1,.1];o.ex=[-1.35,-1.35];return o}
function guidePose(t){const o=P0();o.sx=[-2.3+.35*Math.sin(t*5),-1.45];o.sz=[.35,.12];o.ex=[-.6,-.08];o.hyaw=.35*Math.sin(t*1.3);return o}
function calmPose(t){const o=P0();o.sx=[-.3,-.3];o.sz=[.15,.15];o.ex=[-.5,-.5];o.hyaw=.3*Math.sin(t*1.1);return o}
function teachPose(t){const o=P0();o.sx=[-.35-.5*Math.max(0,Math.sin(t*1.2)),-.25];o.sz=[.18,.15];o.ex=[-1.25,-.5];o.hyaw=.45*Math.sin(t*.45);o.hy=.95;return o}
function applyPose(a,P){a.hip.position.y=P.hy;for(const l of a.legs)if(l.sk){const k=Math.abs(Math.sin(P.th[l.sd>0?0:1]));l.sk.scale.z=.86-.5*k;l.sk.position.z=.045*k}a.upper.rotation.x=P.lean;a.head.rotation.set(P.hx,P.hyaw,0);
  a.legs.forEach((l,i)=>{l.h.rotation.x=P.th[i];l.k.rotation.x=P.kn[i]});a.arms.forEach((r,i)=>{r.s.rotation.x=P.sx[i];r.s.rotation.z=P.sz[i]*r.sd;r.e.rotation.x=P.ex[i]})}

const people=[];
const MN=['Aarav','Rohan','Karan','Vikram','Arjun','Kabir','Rahul','Aditya','Sahil','Yash','Dev','Nikhil','Aman','Harsh','Ishaan','Manav','Pranav','Raghav','Shaurya','Tanmay','Uday','Varun','Yuvraj','Zaid','Ayaan','Dhruv','Gaurav','Jatin','Kunal','Lakshay','Mohit','Naman','Om','Parth','Ritik','Siddharth','Tushar','Vivek','Abhay','Chirag','Deepak','Hitesh'];
const FN=['Priya','Ananya','Isha','Sneha','Diya','Meera','Pooja','Neha','Kavya','Riya','Tanvi','Simran','Aditi','Bhavya','Charu','Divya','Esha','Gauri','Hina','Ira','Jiya','Khushi','Lavanya','Mansi','Nidhi','Palak','Radhika','Sakshi','Tanya','Urvi','Vanshika','Yamini','Zoya','Aarohi','Bhumi','Garima','Juhi','Komal','Muskan','Nandini','Payal','Shruti'];
function makePeople(){const r=mulberry(11);let mi=0,fi=0;const order=[...SEATS].sort((a,b)=>(a.room==='E-510'?0:1)-(b.room==='E-510'?0:1));
  order.forEach(s=>{const fem=r()<.5?1:0,name=fem?FN[fi++%FN.length]:MN[mi++%MN.length],staff=s.room==='E-504';const o=outfit(r,fem,staff);
    const av=human(o);av.g.position.set(s.x,0,s.z);av.g.rotation.y=Math.PI/2;if(s.room!=='E-510')av.g.traverse(m=>{if(m.isMesh)m.castShadow=false});
    people.push({n:people.length+1,name:staff?(fem?'Dr. ':'Prof. ')+name:name,fem,staff,room:s.room,av,seat:s,home:s.cell,cell:s.cell,prev:s.cell,path:[],exit:null,state:'in',ph:r()*6.28,pt:(r()*3)|0,writer:r()<.45,look:r()<.25?(r()<.5?-1:1):0,sitW:1,runW:0,yaw:Math.PI/2,off:[(r()-.5)*.14,(r()-.5)*.14],run:0})});
  ROOMDEF.filter(d=>d.teacher).forEach(d=>{const [x,y,name,fem]=d.teacher,o=teacherLook(r,fem,{female:fem,skin:pick(r,SKIN),hair:pick(r,HAIRC),eye:'#3a2212',seed:7},TEACHER_LOOK[name]);const tav=human(o);
    const tc=idx(x,y);tav.g.position.set(gx(x),0,gz(y));tav.g.rotation.y=-Math.PI/2;if(d.id!=='E-510')tav.g.traverse(m=>{if(m.isMesh)m.castShadow=false});
    people.push({n:people.length+1,name,teacher:1,fem,room:d.id,av:tav,seat:{x:gx(x),z:gz(y)},home:tc,cell:tc,prev:tc,path:[],exit:null,state:'in',ph:r()*6,pt:1,writer:0,look:0,sitW:0,runW:0,yaw:-Math.PI/2,off:[0,0],run:0})})}
makePeople();people.forEach(p=>{p.av.g.traverse(m=>{if(m.isMesh)m.castShadow=false});if(p.room!=='E-510')p.av.g.visible=false});people.forEach(p=>{if(p.seat&&p.seat.laptop)p.typing=1});

/* ======================= BUILDING & CLASSROOM DETAIL ======================= */
{const DET_M=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.04}),LIT_M=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 const ST=[],DC=[],LT=[];// static (always), decor (inside view only), lights
 const P=(L,g,c,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>part(L,g,c,x,y,z,rx,ry,rz,sx,sy,sz);
 const blockF=(x,y)=>{grid[idx(x,y)]=FURN};
 // --- classroom fit-out (rooms where students face +x; front wall is on the east side)
 const CLASSES=[{id:'E-501',front:11.5,cz:5,y0:1,y1:9,x0:1,back:.5,north:.5,south:9.5,corners:[[1,1],[1,9]]},
   {id:'E-503',front:29.5,cz:5,y0:1,y1:9,x0:20,back:19.5,north:.5,south:9.5,corners:[[20,1],[20,9]]},
   {id:'E-512',front:38.5,cz:18,y0:14,y1:22,x0:29,back:28.5,north:13.5,south:22.5,corners:[[29,14],[29,22]]},
   {id:'E-510',front:17.5,cz:18,y0:14,y1:22,x0:1,back:.5,north:13.5,south:22.5,corners:[[17,22]],noBoard:1}];
 const wbTex=(lines)=>canvasTex(900,300,(g,w,h)=>{g.fillStyle='#f7f8fa';g.fillRect(0,0,w,h);g.strokeStyle='rgba(0,0,0,.05)';for(let i=0;i<40;i++){g.beginPath();g.moveTo(Math.random()*w,0);g.lineTo(Math.random()*w,h);g.stroke()}
   lines.forEach(([t,c,sz],k)=>{g.fillStyle=c;g.font=`600 ${sz}px ${FONT}`;g.fillText(t,40,70+k*62)})});
 const BOARDS={'E-501':[['DBMS · Normal forms','#1d4ed8',40],['1NF → 2NF → 3NF → BCNF','#111',30],['Quiz on Friday!','#dc2626',30]],'E-503':[['Physics Lab','#15803d',40],['V = I × R','#111',34],['Record the readings','#1d4ed8',28]],
   'E-512':[['Seminar: Smart Cities','#7c3aed',40],['IoT · Sensors · Data','#111',30],['Q&A at 11:30','#dc2626',28]]};
 CLASSES.forEach(C=>{const zc=gz(C.cz),fx=gx(C.front-.0);
   if(!C.noBoard){const t=wbTex(BOARDS[C.id]);const b=new T.Mesh(new T.PlaneGeometry(3.6,1.2),new T.MeshStandardMaterial({map:t,roughness:.35}));b.position.set(fx-.062,1.6,zc);b.rotation.y=-Math.PI/2;decor.add(b);
     P(DC,Bx(.05,1.3,3.72),'#b7bcc4',fx-.025,1.6,zc);P(DC,Bx(.1,.035,3.6),'#9aa0a8',fx-.08,.98,zc)}
   P(DC,Bx(.12,.12,3.4),'#e8e8e8',fx-.1,2.92,zc);// roll-up screen housing
   const pcx=gx((C.x0+C.front)/2+1);P(DC,Bx(.34,.11,.3),'#e9eaec',pcx,2.9,zc);P(DC,Cy(.04,.04,.03,12),'#222',pcx+.17,2.9,zc,0,0,Math.PI/2);P(DC,Cy(.012,.012,.2,6),'#888',pcx,3.08,zc);
   [-2.6,2.6].forEach(o=>P(DC,Cy(.06,.06,.025,14),'#f4f4f4',gx((C.x0+C.front)/2+o),3.18,zc+o*.4));// smoke detectors
   [[.3,-2.8],[.3,2.8]].forEach(([dx,dz])=>P(DC,Bx(.16,.24,.14),'#1f2226',fx-.12,2.6,zc+dz));// speakers
   if(C.id!=='E-510')for(const dz of [-2.4,0,2.4])for(const xx of [C.x0+2.5,C.x0+6])P(LT,Bx(1.1,.04,.14),'#fffaf0',gx(xx),ROOF-.03,zc+dz);
   const nz=gz(C.north)+.06;P(DC,Bx(1.05,.3,.22),'#f4f5f6',gx(C.x0+3),2.7,nz+.11);P(DC,Bx(.9,.02,.02),'#c9cdd2',gx(C.x0+3),2.6,nz+.23);// split AC
   const bx=gx(C.back)+.03;P(DC,Bx(.03,.9,1.6),'#6b4a2e',bx,1.6,zc);P(DC,Bx(.02,.82,1.5),'#b58b5a',bx+.02,1.6,zc);
   [['#fef3c7',-.4,.15],['#dbeafe',.1,-.1],['#fde2e2',.45,.2],['#dcfce7',-.05,.25]].forEach(([c,dz,dy])=>P(DC,Bx(.01,.24,.2),c,bx+.035,1.6+dy,zc+dz,0,0,(dz)*.2));
   C.corners.forEach(([x,y])=>{blockF(x,y);const X=gx(x),Z=gz(y);P(ST,Bx(.85,1.9,.5),'#7d858f',X,.95,Z);P(ST,Bx(.01,1.8,.48),'#5f666f',X,.95,Z+.0);P(ST,Bx(.02,.12,.02),'#d9dde2',X+.05,1.0,Z+.26);
     P(ST,Cy(.13,.11,.38,14),'#2b6cb0',X+.55*(x<20?1:-1)*0,.19,Z+(y<12?.6:-.6)*0)});
 });
 // E-510 extras (decor): CCTV + second fan already; add AC and notice board via loop above
 // --- lab E-511: monitors + perimeter shelves
 [[21.5,16.5],[25.5,16.5],[21.5,20.5],[25.5,20.5]].forEach(([x,y])=>{P(ST,Bx(.4,.26,.03),'#15181c',gx(x)-.2,1.08,gz(y)-.35);P(ST,Bx(.36,.22,.005),'#3b82f6',gx(x)-.2,1.08,gz(y)-.333);P(ST,Bx(.05,.12,.05),'#333',gx(x)-.2,.88,gz(y)-.37)});
 for(let x=19;x<=27;x++){if(x===19||x===20)continue;blockF(x,22);P(ST,Bx(.95,1.6,.42),'#9aa3ad',gx(x),.8,gz(22)+.25);for(let k=0;k<3;k++)P(ST,Bx(.25,.2,.3),['#e0a83a','#3b82f6','#6b7280','#16a34a'][(x+k)%4],gx(x)-.25+k*.25,.4+((x+k)%3)*.5,gz(22)+.22)}
 for(let y=15;y<=21;y++){blockF(27,y);P(ST,Bx(.42,1.4,.95),'#a7adb5',gx(27)+.25,.7,gz(y))}
 // --- faculty room E-504: cupboards, water cooler, plant
 for(let x=31;x<=38;x++){blockF(x,1);P(ST,Bx(.95,1.9,.45),x%2?'#8b6b4a':'#7a5d40',gx(x),.95,gz(1)-.25);P(ST,Bx(.02,.1,.02),'#d4c29a',gx(x)+.1,1.0,gz(1)-.02)}
 blockF(38,9);P(ST,Cy(.18,.14,.35,14),'#7c4a2a',gx(38),.18,gz(9));for(let k=0;k<7;k++)P(ST,S(.16,8,6),k%2?'#3f7d3a':'#2f6b2f',gx(38)+Math.cos(k)*.12,.55+k*.06,gz(9)+Math.sin(k*1.7)*.12);
 blockF(31,9);P(ST,Bx(.4,1.1,.4),'#dfe3e8',gx(31),.55,gz(9));P(ST,Cy(.14,.14,.4,14),'#93c5fd',gx(31),1.3,gz(9));
 // --- corridor: extinguisher cabinets, call points, CCTV, notice board (on walls/ceiling → inside view)
 [[10,10,1],[26,10,1],[6,13,-1],[35,13,-1]].forEach(([x,y,f])=>{const z=gz(y)+.53*f;P(DC,Bx(.4,.6,.14),'#b91c1c',gx(x),1.1,z+.02*f);P(DC,Bx(.3,.45,.01),'#fca5a5',gx(x),1.1,z+.1*f);P(DC,Cy(.07,.07,.36,10),'#dc2626',gx(x),1.05,z+.1*f)});
 [[1.5,10,1],[37.5,10,1],[16.5,10,1]].forEach(([x,y,f])=>{const z=gz(y)+.53*f;P(DC,Bx(.12,.12,.05),'#dc2626',gx(x),1.4,z);P(DC,Bx(.07,.07,.01),'#fff',gx(x),1.4,z+.03)});
 [8,22,34].forEach(x=>{P(DC,S(.08,12,8,0,Math.PI*2,0,Math.PI/2),'#1f2937',gx(x),ROOF-.01,gz(11.5),Math.PI,0,0);P(DC,Cy(.09,.09,.02,12),'#e5e7eb',gx(x),ROOF-.01,gz(11.5))});
 for(const x of [3,9,14,23,29,33])P(LT,Bx(1.1,.04,.16),'#fffaf0',gx(x),ROOF-.03,gz(11.5));
 P(DC,Bx(1.4,.9,.03),'#6b4a2e',gx(22),1.6,gz(13)-.53);P(DC,Bx(1.3,.8,.01),'#2f5d50',gx(22),1.6,gz(13)-.555);
 // door number plates for every room
 ROOMDEF.forEach(r=>{if(!r.door)return;const [x,y]=r.door[0];const top=y===10,z=gz(y)+(top?.53:-.53);P(DC,Bx(.34,.14,.02),'#1f2937',gx(x)-1,2.3,z)});
 // --- outside the building: plinth, lawn, paths, stair landings, trees, assembly point
 P(ST,Bx(W+3,.12,H+3),'#a39d92',0,-.07,0);
 const lawnT=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#3a5a28';g.fillRect(0,0,w,h);for(let i=0;i<9000;i++){g.fillStyle=`hsla(${85+Math.random()*30},40%,${18+Math.random()*16}%,.5)`;g.fillRect(Math.random()*w,Math.random()*h,2,3)}});lawnT.wrapS=lawnT.wrapT=T.RepeatWrapping;lawnT.repeat.set(10,8);
 const lawn=new T.Mesh(new T.PlaneGeometry(W+40,H+34),new T.MeshStandardMaterial({map:lawnT,roughness:1}));lawn.rotation.x=-Math.PI/2;lawn.position.y=-.13;lawn.receiveShadow=true;scene.add(lawn);
 P(ST,Bx(9,.03,2.4),'#b9b2a5',gx(0)-6,-.11,gz(11.5));P(ST,Bx(2.4,.03,8),'#b9b2a5',gx(17.5),-.11,gz(0)-5.2);P(ST,Bx(8,.03,2.4),'#b9b2a5',gx(39)+5,-.11,gz(11.5));
 for(let k=0;k<3;k++){P(ST,Bx(.6,.12-k*.04,2.2),'#c9c3b6',gx(0)-.8-k*.5,-.06-k*.04,gz(11.5));P(ST,Bx(.6,.12-k*.04,2.2),'#c9c3b6',gx(39)+.8+k*.5,-.06-k*.04,gz(11.5));P(ST,Bx(2.2,.12-k*.04,.6),'#c9c3b6',gx(17.5),-.06-k*.04,gz(0)-.8-k*.5)}
 const ap=canvasTex(512,512,(g,w,h)=>{g.strokeStyle='#16a34a';g.lineWidth=26;g.beginPath();g.arc(256,256,220,0,7);g.stroke();g.fillStyle='#16a34a';g.font=`800 64px ${FONT}`;g.textAlign='center';g.fillText('ASSEMBLY',256,240);g.fillText('POINT',256,310)});
 const apm=new T.Mesh(new T.PlaneGeometry(5,5),new T.MeshBasicMaterial({map:ap,transparent:true,depthWrite:false}));apm.rotation.x=-Math.PI/2;apm.position.set(gx(0)-12,-.09,gz(11.5));scene.add(apm);
 P(ST,Cy(.04,.04,2.2,8),'#555',gx(0)-9.4,1,gz(11.5)-2);const aps=canvasTex(256,160,(g,w,h)=>{g.fillStyle='#16a34a';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font=`800 40px ${FONT}`;g.textAlign='center';g.fillText('ASSEMBLY',128,70);g.fillText('POINT',128,120)});
 const apSign=new T.Mesh(new T.PlaneGeometry(1.1,.7),new T.MeshBasicMaterial({map:aps,toneMapped:false,side:T.DoubleSide}));apSign.position.set(gx(0)-9.4,2.2,gz(11.5)-2);apSign.rotation.y=Math.PI/2;scene.add(apSign);
 // ---- realistic trees, hedges, flowers
 const tr=mulberry(77);const hash=(x,y,z)=>{const v=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return v-Math.floor(v)};
 const clump=(r,x,y,z,c1,c2,sy=1)=>{const g=S(r,14,11),p=g.attributes.position;for(let i=0;i<p.count;i++){const vx=p.getX(i),vy=p.getY(i),vz=p.getZ(i),n=1+(hash(vx*9,vy*9,vz*9)-.5)*.42;p.setXYZ(i,vx*n,vy*n*sy,vz*n)}g.computeVertexNormals();
   part(ST,g,(X,Y,Z)=>mix(c1,c2,Math.min(1,Math.max(0,(Y-y+r)/(2*r))*.9+hash(X*3,Y*3,Z*3)*.25)),x,y,z)};
 const broad=(x,z,s)=>{part(ST,Cy(.11*s,.2*s,2.3*s,9),'#4a3526',x,1.1*s,z);for(let k=0;k<4;k++){const a=k*1.7+tr();part(ST,Cy(.04*s,.08*s,1.2*s,7),'#5b4231',x+Math.cos(a)*.35*s,2.15*s,z+Math.sin(a)*.35*s,Math.sin(a)*.7,0,-Math.cos(a)*.7)}
   const G=[['#0b1f0e','#2a4d1c'],['#0e2410','#2f5520'],['#0a1c0c','#26461a']][(tr()*3)|0];for(let k=0;k<11;k++){const a=tr()*6.28,rr=(k<3?.2:.9+tr()*.5)*s;clump((.65+tr()*.35)*s,x+Math.cos(a)*rr,(2.7+tr()*1.1)*s,z+Math.sin(a)*rr,G[0],G[1],.85)}};
 const ashoka=(x,z,s)=>{part(ST,Cy(.06*s,.11*s,4.6*s,8),'#5b4231',x,2.2*s,z);for(let k=0;k<9;k++){const h=(1.2+k*.42)*s,r=(.62-k*.055)*s;clump(r,x+(tr()-.5)*.15,h,z+(tr()-.5)*.15,'#0a1f0e','#234a1a',1.25)}};
 const palm=(x,z,s)=>{let px=x,pz=z,py=0;const lean=tr()*6.28;for(let k=0;k<9;k++){part(ST,Cy(.11*s,.13*s,.5*s,8),k%2?'#7a6248':'#6d573f',px,py+.25*s,pz);py+=.46*s;px+=Math.cos(lean)*.05*s;pz+=Math.sin(lean)*.05*s}
   for(let k=0;k<11;k++){const a=k/11*6.28+tr()*.3,L=1.7*s;const g=Bx(L,.02,.28*s);const p=g.attributes.position;for(let i=0;i<p.count;i++){const vx=p.getX(i);p.setY(i,p.getY(i)-((vx+L/2)/L)**2*.55*s)}g.computeVertexNormals();
     part(ST,g,(X,Y,Z)=>mix('#2f6b2a','#7fae4a',hash(X,Y,Z)*.5+.25),px+Math.cos(a)*L*.45,py+.05,pz+Math.sin(a)*L*.45,0,-a,.15)}clump(.18*s,px,py,pz,'#5a4a2a','#7a6236')};
 const spots=[];for(let k=0;k<40;k++){const side=k%4,t=tr();let x,z;if(side===0){x=-W/2-6+t*(W+12);z=-H/2-4.5-tr()*6}else if(side===1){x=-W/2-6+t*(W+12);z=H/2+4.5+tr()*6}else if(side===2){x=-W/2-4.5-tr()*6;z=-H/2+t*H}else{x=W/2+4.5+tr()*6;z=-H/2+t*H}
   if(Math.abs(z-gz(11.5))<6&&Math.abs(x)>W/2)continue;if(Math.abs(x-gx(17.5))<7&&z<-H/2)continue;if(spots.some(([a,b])=>Math.hypot(a-x,b-z)<3.2))continue;spots.push([x,z]);const ty=tr();ty<.5?broad(x,z,.85+tr()*.35):ty<.78?ashoka(x,z,.85+tr()*.3):palm(x,z,.9+tr()*.25)}
 // hedge + flowers along the building
 const hedgeRun=(x0,z0,x1,z1)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.floor(L/.55);for(let k=0;k<=n;k++){const t=k/n,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t;clump(.36,x,.3,z,'#0d2410','#25481c',.8);if(tr()<.35)part(ST,S(.07,6,5),['#e11d48','#f59e0b','#f472b6','#fde047'][(tr()*4)|0],x+(tr()-.5)*.3,.62,z+(tr()-.5)*.3)}};
 const ex=W/2+2.1,ez=H/2+2.1;hedgeRun(-ex,-ez,gx(17.5)-2,-ez);hedgeRun(gx(17.5)+2,-ez,ex,-ez);hedgeRun(-ex,ez,ex,ez);hedgeRun(-ex,-ez,-ex,gz(11.5)-2);hedgeRun(-ex,gz(11.5)+2,-ex,ez);hedgeRun(ex,-ez,ex,gz(11.5)-2);hedgeRun(ex,gz(11.5)+2,ex,ez);
 // roads for the fire brigade + extra assembly points
 [[gx(0)-16,gz(11.5)+3.6,26,3.4],[gx(39)+16,gz(11.5)+3.6,26,3.4]].forEach(([x,z,l,w])=>{P(ST,Bx(l,.02,w),'#3b3e44',x,-.115,z);for(let k=0;k<8;k++)P(ST,Bx(1.2,.022,.12),'#e5e7eb',x-l/2+1.5+k*3.2,-.105,z)});
 P(ST,Bx(3.4,.02,26),'#3b3e44',gx(17.5)+3.8,-.115,gz(0)-14);for(let k=0;k<8;k++)P(ST,Bx(.12,.022,1.2),'#e5e7eb',gx(17.5)+3.8,-.105,gz(0)-2.5-k*3.2);
 [[gx(39)+11,gz(11.5)-3.5],[gx(17.5)-5.5,gz(0)-9.5]].forEach(([x,z])=>{const m=new T.Mesh(new T.PlaneGeometry(5,5),new T.MeshBasicMaterial({map:ap,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(x,-.09,z);scene.add(m)});
 // 3D grass tufts across the lawn
 {const pos=[],col=[],c1=new T.Color('#11240c'),c2=new T.Color('#335a1c');for(let b=0;b<4;b++){const a=b*.8,h=.11+b*.03,w=.035,ox=Math.cos(a)*.03,oz=Math.sin(a)*.03,lx=Math.cos(a+1.57)*w,lz=Math.sin(a+1.57)*w,tx=Math.cos(a)*.08;
   pos.push(ox-lx,0,oz-lz, ox+lx,0,oz+lz, ox+tx,h,oz+Math.sin(a)*.08);col.push(c1.r,c1.g,c1.b,c1.r,c1.g,c1.b,c2.r,c2.g,c2.b)}
  const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(pos,3));gg.setAttribute('color',new T.Float32BufferAttribute(col,3));gg.computeVertexNormals();
  const NG=9000,GI=new T.InstancedMesh(gg,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.9}),NG);let k=0;const m=new T.Matrix4(),q=new T.Quaternion(),sv=new T.Vector3(),pv=new T.Vector3(),e=new T.Euler();
  const onRoad=(x,z)=>(Math.abs(z-(gz(11.5)+3.6))<2&&Math.abs(x)>W/2+1)||(Math.abs(x-(gx(17.5)+3.8))<2&&z<-H/2)||(Math.abs(z-gz(11.5))<1.4&&Math.abs(x)>W/2)||(Math.abs(x-gx(17.5))<1.4&&z<-H/2);
  for(let t=0;t<NG*3&&k<NG;t++){const x=(tr()-.5)*(W+38),z=(tr()-.5)*(H+32);if(Math.abs(x)<W/2+1.7&&Math.abs(z)<H/2+1.7)continue;if(onRoad(x,z))continue;
    const s=.7+tr()*.8;e.set(0,tr()*6.28,0);q.setFromEuler(e);m.compose(pv.set(x,-.13,z),q,sv.set(s,s*(.8+tr()*.6),s));GI.setMatrixAt(k++,m)}GI.count=k;GI.receiveShadow=true;scene.add(GI)}
 const mk=(L,mat,par,shadow)=>{if(!L.length)return;const m=new T.Mesh(merge(L,.02),mat);m.castShadow=shadow;m.receiveShadow=true;par.add(m)};
 mk(ST,DET_M,scene,true);mk(DC,DET_M,decor,false);mk(LT,LIT_M,decor,false);
}
// ---- real-looking laptops (instanced): aluminium body, keyboard, trackpad, hinged lid with a live screen
{const kb=canvasTex(256,384,(g,w,h)=>{g.fillStyle='#b9bec5';g.fillRect(0,0,w,h);g.fillStyle='#1c1e22';g.fillRect(96,18,148,348);g.fillStyle='#2c2f35';
   for(let r=0;r<6;r++)for(let c=0;c<14;c++){g.fillStyle=r===5&&c>3&&c<10?'#2c2f35':'#33363d';g.fillRect(100+r*24,22+c*24.5,20,21)}g.fillStyle='#3a3e45';g.fillRect(220,110,20,150);
   g.fillStyle='#a7adb5';g.fillRect(14,120,66,150);g.strokeStyle='#8f959d';g.strokeRect(14,120,66,150)});
 const SCR=[(g,w,h)=>{g.fillStyle='#1e1e1e';g.fillRect(0,0,w,h);g.fillStyle='#252526';g.fillRect(0,0,46,h);g.fillStyle='#333';g.fillRect(0,0,w,14);const cols=['#569cd6','#c586c0','#9cdcfe','#ce9178','#6a9955','#dcdcaa'];
     for(let i=0;i<11;i++){g.fillStyle='#858585';g.fillRect(52,22+i*12,8,5);let x=66+(i%3)*10;for(let k=0;k<3;k++){const l=12+((i*7+k*13)%40);g.fillStyle=cols[(i+k)%6];g.fillRect(x,22+i*12,l,5);x+=l+5}}},
   (g,w,h)=>{g.fillStyle='#f8fafc';g.fillRect(0,0,w,h);g.fillStyle='#1d4ed8';g.fillRect(0,0,w,26);g.fillStyle='#fff';g.font=`700 13px ${FONT}`;g.fillText('A* vs BFS',10,18);g.fillStyle='#334155';g.font=`500 10px ${FONT}`;g.fillText('• f(n) = g(n) + h(n)',12,48);g.fillText('• admissible heuristic',12,64);
     [30,52,24,60].forEach((v,i)=>{g.fillStyle=['#22c55e','#f97316','#22c55e','#f97316'][i];g.fillRect(150+i*22,140-v,16,v)})},
   (g,w,h)=>{g.fillStyle='#f1f5f9';g.fillRect(0,0,w,h);g.fillStyle='#0f766e';g.fillRect(0,0,w,22);g.fillStyle='#fff';g.font=`700 11px ${FONT}`;g.fillText('College ERP · Attendance',8,15);
     for(let r=0;r<7;r++){g.fillStyle=r%2?'#e2e8f0':'#fff';g.fillRect(8,30+r*16,w-16,16);g.fillStyle='#475569';g.fillRect(14,36+r*16,60,4);g.fillStyle=r%3?'#16a34a':'#dc2626';g.fillRect(w-40,35+r*16,20,6)}},
   (g,w,h)=>{g.fillStyle='#0b0f14';g.fillRect(0,0,w,h);g.font=`500 10px ui-monospace,monospace`;['$ python safeexit.py','Loading building E ...','Running A* for 86 agents','nodes/search: 150','safe: 86/86 ✓','$ _'].forEach((t,i)=>{g.fillStyle=i===4?'#22c55e':'#9be59b';g.fillText(t,8,18+i*16)})}];
 const scrT=SCR.map(f=>canvasTex(256,160,f));
 const alu=new T.MeshStandardMaterial({color:'#c3c8cf',metalness:.55,roughness:.35}),aluDark=new T.MeshStandardMaterial({color:'#5d636b',metalness:.5,roughness:.4});
 const kbM=new T.MeshStandardMaterial({map:kb,metalness:.3,roughness:.5});
 const n=LAPS.length,base=new T.InstancedMesh(new T.BoxGeometry(.23,.016,.33),[alu,alu,kbM,alu,alu,alu],n),lid=new T.InstancedMesh(new T.BoxGeometry(.008,.215,.33),[alu,alu,alu,alu,alu,alu],n);
 base.castShadow=lid.castShadow=true;base.receiveShadow=true;const screens=scrT.map(t=>{const m=new T.InstancedMesh(new T.PlaneGeometry(.3,.19),new T.MeshBasicMaterial({map:t,toneMapped:false}),n);m.count=0;return m});
 const bez=new T.InstancedMesh(new T.PlaneGeometry(.322,.205),new T.MeshBasicMaterial({color:'#0c0d10'}),n);
 const d=new T.Object3D();LAPS.forEach(([x,z,v],i)=>{d.position.set(x,.783,z);d.rotation.set(0,0,0);d.updateMatrix();base.setMatrixAt(i,d.matrix);
   const a=.32,hx=x+.115;d.position.set(hx+Math.sin(a)*.1075,.791+Math.cos(a)*.1075,z);d.rotation.set(0,0,-a);d.updateMatrix();lid.setMatrixAt(i,d.matrix);
   d.translateX(-.0045);d.rotateY(-Math.PI/2);d.updateMatrix();bez.setMatrixAt(i,d.matrix);d.translateZ(.0006);d.updateMatrix();const s=screens[v];s.setMatrixAt(s.count++,d.matrix)});
 [base,lid,bez,...screens].forEach(m=>{m.instanceMatrix.needsUpdate=true;furnG.add(m)})}

// soft contact shadows under every person (cheap, and they work in every view)
const blobTex=canvasTex(64,64,(g)=>{const gr=g.createRadialGradient(32,32,2,32,32,32);gr.addColorStop(0,'rgba(0,0,0,.55)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,64,64)});
const BLOB=new T.InstancedMesh(new T.PlaneGeometry(.9,.9).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false}),people.length);BLOB.renderOrder=1;scene.add(BLOB);
function updBlobs(){const m=new T.Matrix4();let k=0;for(const p of people){if(!p.av.g.visible)continue;const q=p.av.g.position;m.makeTranslation(q.x,.015,q.z);BLOB.setMatrixAt(k++,m)}BLOB.count=k;BLOB.instanceMatrix.needsUpdate=true}

/* ======================= FIRE / SMOKE FIELDS ======================= */
const SCN={west:{room:'West corridor',name:'West corridor · by the West stairs',short:'in the west corridor, near the West stairs',zone:j=>cy(j)===11&&cx(j)>=3&&cx(j)<=7,start:[[4,11],[5,11]],grow:2,extra:[],rate:.05},
  lab:{room:'E-511',name:'E-511 · Robotics Lab',short:'in the lab next door',start:[[24,18],[24,17],[23,18]],grow:7,extra:[[20,15],[20,14],[19,14],[19,13],[20,13],[19,12],[18,12]],rate:.06},
  class:{room:'E-510',name:'E-510 · this classroom',short:'in this classroom',start:[[17,15],[17,16],[16,15]],grow:1,extra:[],rate:.045},
  across:{room:'E-503',name:'E-503 · Lab across the corridor',short:'in the lab across the corridor',start:[[29,2],[29,3],[28,1]],grow:3,extra:[],rate:.035}};
let SC=SCN[(new URLSearchParams(location.search).get('fire'))]||SCN.lab;
// The fire, smoke and distance fields are computed in Python and mirrored here for drawing.
let fire=new Uint8Array(N),smoke=new Float32Array(N),dist=new Int16Array(N).fill(99);
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}// visual randomness only (outfits, textures)

/* ======================= THE AI LIVES IN PYTHON ======================= */
// safeexit_ai/ (Python) runs the fire model, A* and BFS, every person's perception and decisions,
// teachers, marshals and crowding. This page only sends requests and draws the replies.
const SID=Math.random().toString(36).slice(2)+Date.now().toString(36);const VIS=6;let busy=false;
async function api(path,body){const r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({sid:SID},body||{}))});
  if(!r.ok)throw new Error('SafeExit Python server error '+r.status);return r.json()}
function offline(e){console.error(e);const o=$('offline');if(o)o.classList.remove('hide')}
const b64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
function applyFire(d){const nf=new Uint8Array(N);for(const i of d.fire){nf[i]=1;if(!fire[i])scorch(i)}fire=nf;const sm=b64(d.smoke),ds=b64(d.dist);for(let i=0;i<N;i++){smoke[i]=sm[i]/255;dist[i]=ds[i]}}
function applyPeople(d){d.people.forEach((q,i)=>{const p=people[i];const wasIn=p.state==='in';p.cell=q[0];p.prev=q[1];p.state=q[2]?'out':'in';if(wasIn&&q[2])p.outT=performance.now();
    p.exit=q[3];p.frozen=q[4];p.guided=q[5];p.guiding=q[6];p.pointYaw=q[7];p.say=q[8];p.why=q[9];p.type=q[10];p.near=q[11];p.leader=q[12]});
  if(watch)watch.path=d.path||[];Object.assign(st,d.st);tick=d.tick}
function applyState(d){applyFire(d);applyPeople(d);(d.events||[]).forEach(([k,h])=>ev(k,h));tickAt=performance.now();drawRoutes();hud();updYou();if(d.done)finish()}
function stepRemote(){if(busy)return;busy=true;api('tick',{watch:watch?watch.n:null}).then(d=>{busy=false;applyState(d)}).catch(e=>{busy=false;offline(e)})}
const TYPE={guided:{l:'Following the teacher',c:'#38BDF8'},marshal:{l:'Staff marshal, directing people',c:'#FDE047'},plan:{l:'Plans from the evacuation map',c:'#2EE071'},herd:{l:'Follows the crowd',c:'#A78BFA'},habit:{l:'Takes their usual stairs',c:'#FF9F2E'},freeze:{l:'Freezes in panic',c:'#9AA3AD'},teacher:{l:'Teacher',c:'#FFFFFF'}};
/* ======================= RUN LOOP ======================= */
let algo='astar',phase='intro',tick=0,TICK=300,speed=1,tickAt=0,st={},leader=null,watch=null,results={};
const warned=new Set();
function ev(k,html){const d=document.createElement('div');d.className='ev '+k;d.innerHTML=`<small>${(tick*.3).toFixed(1)}s</small>${html}`;const box=$('evs');box.prepend(d);while(box.children.length>7)box.lastChild.remove()}
function hud(){const out=people.filter(p=>p.state==='out').length;$('hT').textContent=(tick*.3).toFixed(1)+'s';$('hO').textContent=`${out}/${people.length}`;$('hS').textContent=st.smoke;$('hC').textContent=people.filter(p=>p.near).length;$('hF').textContent=st.queue||0;$('hR').textContent=st.rer}
// the watched person's plan, i.e. the route in their head (white dots)
const DOTS=new T.InstancedMesh(new T.CircleGeometry(.11,10).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.95,depthWrite:false,toneMapped:false}),90);DOTS.count=0;DOTS.renderOrder=4;scene.add(DOTS);
function drawRoutes(){const m=new T.Matrix4();let k=0;const p=watch;if(p&&p.state==='in')for(const b of p.path.slice(0,90)){m.makeTranslation(gx(cx(b)),.1,gz(cy(b)));DOTS.setMatrixAt(k++,m)}DOTS.count=k;DOTS.instanceMatrix.needsUpdate=true}

/* ======================= PARTICLES ======================= */
function pool(n,blend){const g=new T.BufferGeometry(),pos=new Float32Array(n*3),col=new Float32Array(n*4),size=new Float32Array(n);
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('col',new T.BufferAttribute(col,4));g.setAttribute('size',new T.BufferAttribute(size,1));
  const m=new T.ShaderMaterial({uniforms:{scale:{value:500}},transparent:true,depthWrite:false,blending:blend,
    vertexShader:'attribute float size;attribute vec4 col;varying vec4 vC;uniform float scale;void main(){vC=col;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*scale/-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader:'varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,d);a*=a;if(a*vC.a<.003)discard;gl_FragColor=vec4(vC.rgb,vC.a*a);}'});
  const pts=new T.Points(g,m);pts.frustumCulled=false;scene.add(pts);return{n,g,pos,col,size,m,pts,P:[],i:0}}
const FP=pool(1400,T.AdditiveBlending),SP=pool(1500,T.NormalBlending);FP.pts.renderOrder=6;SP.pts.renderOrder=5;
function emit(pl,o){if(pl.P.length<pl.n)pl.P.push(o);else{pl.P[pl.i]=o;pl.i=(pl.i+1)%pl.n}}
let ceilY=ROOF-.1;
function updParticles(dt,t){
  const fc=[];for(let i=0;i<N;i++)if(fire[i])fc.push(i);
  for(const i of fc){const x=gx(cx(i)),z=gz(cy(i));const k=dt*28;for(let q=0;q<k;q++)if(Math.random()<.9)emit(FP,{x:x+(Math.random()-.5)*.55,y:.05,z:z+(Math.random()-.5)*.55,vx:(Math.random()-.5)*.25,vy:1+Math.random()*1.4,vz:(Math.random()-.5)*.25,l:0,m:.45+Math.random()*.6,s:.55+Math.random()*.7});
    if(Math.random()<dt*5)emit(SP,{x,y:1.2,z,vx:(Math.random()-.5)*.3,vy:.5+Math.random()*.4,vz:(Math.random()-.5)*.3,l:0,m:3+Math.random()*2,s:1.6+Math.random()*1.4,d:.6})}
  for(let i=0;i<N;i++)if(!fire[i]&&smoke[i]>.18&&Math.random()<dt*smoke[i]*1.4)emit(SP,{x:gx(cx(i))+(Math.random()-.5),y:1+Math.random()*1.6,z:gz(cy(i))+(Math.random()-.5),vx:(Math.random()-.5)*.15,vy:.08,vz:(Math.random()-.5)*.15,l:0,m:3.5,s:2+Math.random()*1.5,d:Math.min(.75,smoke[i])});
  [FP,SP].forEach((pl,kind)=>{const P=pl.P;for(let k=0;k<pl.n;k++){const o=P[k];if(!o||o.l>=o.m){pl.col[k*4+3]=0;pl.size[k]=0;continue}
    o.l+=dt;const a=o.l/o.m;o.x+=o.vx*dt;o.z+=o.vz*dt;o.y=Math.min(o.y+o.vy*dt,kind?ceilY:9);if(kind===0){o.vx+=Math.sin(t*.003+k)*dt*.6}
    pl.pos[k*3]=o.x;pl.pos[k*3+1]=o.y;pl.pos[k*3+2]=o.z;
    if(kind===0){const r=1,g=a<.3?.85-a:.6-a*.55,b=a<.2?.45:.1;pl.col.set([r,Math.max(.1,g),b,(1-a)*.85],k*4);pl.size[k]=o.s*(1-a*.5)}
    else{const v=.17+a*.05;pl.col.set([v,v,v*1.05,Math.sin(a*Math.PI)*.32*o.d],k*4);pl.size[k]=o.s*(.6+a*.9)}}
    pl.g.attributes.position.needsUpdate=pl.g.attributes.col.needsUpdate=pl.g.attributes.size.needsUpdate=true})}
const fireL=new T.PointLight('#ff7a2a',0,14,1.5);scene.add(fireL);
const glowIM=new T.InstancedMesh(new T.PlaneGeometry(1.3,1.3),new T.MeshBasicMaterial({map:radTex('#ff6a1a'),transparent:true,depthWrite:false,blending:T.AdditiveBlending}),220);glowIM.count=0;scene.add(glowIM);
function updGlow(t){const m=new T.Matrix4(),q=new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,0,0));let k=0,sx=0,sz=0;
  for(let i=0;i<N&&k<220;i++)if(fire[i]){const s=1+.12*Math.sin(t*.01+i);m.compose(new T.Vector3(gx(cx(i)),.05,gz(cy(i))),q,new T.Vector3(s,s,s));glowIM.setMatrixAt(k++,m);sx+=gx(cx(i));sz+=gz(cy(i))}
  glowIM.count=k;glowIM.instanceMatrix.needsUpdate=true;if(k){fireL.position.set(sx/k,1.3,sz/k);fireL.intensity=(phase==='intro'?0:2.4)+.6*Math.sin(t*.017)+.4*Math.sin(t*.041)}}

/* ======================= FIRE BRIGADE + ASSEMBLY POINTS ======================= */
const ASM_DEF={A:{land:[gx(0)-2.6,gz(11.5)],mid:null,c:[gx(0)-12,gz(11.5)],dir:[1,0]},B:{land:[gx(39)+2.6,gz(11.5)],mid:[gx(39)+6,gz(11.5)-3.5],c:[gx(39)+11,gz(11.5)-3.5],dir:[-1,0]},
  C:{land:[gx(17.5),gz(0)-2.6],mid:[gx(17.5),gz(0)-6],c:[gx(17.5)-5.5,gz(0)-9.5],dir:[0,1]}};
let ASM={A:0,B:0,C:0};
function outPts(e,k,teacher){const D=ASM_DEF[e],[dx,dz]=D.dir,px=-dz,pz=dx;const pts=[D.land];if(D.mid)pts.push(D.mid);
  if(teacher){pts.push([D.c[0]+dx*3.3,D.c[1]+dz*3.3]);return pts}const row=Math.floor(k/7),col=(k%7)-3;pts.push([D.c[0]+dx*1.6-dx*row*.8+px*col*.72,D.c[1]+dz*1.6-dz*row*.8+pz*col*.72]);return pts}

/* ======================= CAMERA ======================= */
const camCur={p:new T.Vector3(gx(1.15),2.25,gz(19.9)),t:new T.Vector3(gx(17.5),1.2,gz(17.6))};let tw=null,drift=true;
function tweenCam(p,t,dur,done){tw={p0:camCur.p.clone(),t0:camCur.t.clone(),p1:p,t1:t,s:performance.now(),d:dur,done}}
const ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
function planCam(){const a=innerWidth/innerHeight,tf=Math.tan(camera.fov*Math.PI/360),d=Math.max(21/(tf*a),13/tf)*1.02;return a<1?{p:new T.Vector3(-1,d*.97,d*.25+1.5),t:new T.Vector3(-1,0,1)}:{p:new T.Vector3(-2,d*.9,d*.5+3),t:new T.Vector3(-2,0,1.5)}}

/* ======================= STORY ======================= */
let audio=null,muted=false;
function siren(on){if(!audio){try{const C=new (window.AudioContext||window.webkitAudioContext)(),o=C.createOscillator(),l=C.createOscillator(),lg=C.createGain(),g=C.createGain();
  o.type='sawtooth';o.frequency.value=850;l.frequency.value=1.6;lg.gain.value=230;l.connect(lg);lg.connect(o.frequency);const f=C.createBiquadFilter();f.type='lowpass';f.frequency.value=2200;o.connect(f);f.connect(g);g.connect(C.destination);g.gain.value=0;o.start();l.start();audio={C,g}}catch(e){return}}
  audio.g.gain.setTargetAtTime(on&&!muted?(phase==='run'?.025:.07):0,audio.C.currentTime,.15)}
let alarmOn=false,alarmT=0,timers=[];
const later=(ms,f)=>timers.push(setTimeout(f,ms));
function cap(html,small){const c=$('cap');c.innerHTML=(small?`<small>${small}</small>`:'')+html;c.classList.remove('hide')}
let fk=Object.keys(SCN).find(k=>SCN[k]===SC);document.querySelectorAll('#fireChips button').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.f===fk);b.onclick=()=>{SC=SCN[b.dataset.f];fk=b.dataset.f;document.querySelectorAll('#fireChips button').forEach(x=>x.setAttribute('aria-pressed',x===b))}});
$('startBtn').onclick=()=>{ROOMS.forEach(r=>r.fire=r.n===SC.room);buildLabels();$('intro').classList.add('hide');setTimeout(()=>$('intro').style.display='none',500);$('snd').classList.remove('hide');phase='class';siren(false);
  cap('Room E-510 · CA205B, AI and Its Applications','10:42 AM');$('skip').classList.remove('hide');
  later(2600,()=>cap('“BFS explores level by level, so it always finds the path with the <b>fewest steps</b>…”','Dr. Sharma'));
  later(6400,()=>cap('“…but A* adds a cost and a heuristic, f(n) = g(n) + h(n), so it can weigh <b>danger</b> too.”','Dr. Sharma'));
  later(10200,startAlarm)};
$('skip').onclick=()=>{timers.forEach(clearTimeout);startAlarm()};
function openPlan(){const room=(watch&&watch.room&&ROOMDEF.find(r=>r.id===watch.room&&r.teacher))?watch.room:'E-510';const cvp=$('planCv');drawPlan(cvp.getContext('2d'),cvp.width,cvp.height,room,true);
  $('planNote').textContent=`This is the plan posted by the door of ${room}. Green is the posted main route and dashed blue is the alternative. During a fire, your teacher may lead you another way.`;$('planOv').classList.remove('hide')}
$('planBtn').onclick=openPlan;$('planX').onclick=()=>$('planOv').classList.add('hide');$('planOv').addEventListener('click',e=>{if(e.target.id==='planOv')$('planOv').classList.add('hide')});
$('asmBtn').onclick=()=>$('asm').classList.remove('hide');$('asmX').onclick=()=>$('asm').classList.add('hide');
$('snd').onclick=()=>{muted=!muted;$('snd').textContent=muted?'🔇':'🔊';siren(alarmOn)};
function startAlarm(){if(alarmOn)return;shadowUntil=performance.now()+4500;timers.forEach(clearTimeout);alarmOn=true;alarmT=performance.now();phase='alarm';$('skip').classList.add('hide');api('alarm',{scenario:fk}).then(applyFire).catch(offline);siren(true);
  $('bnT').textContent='FIRE ALARM · '+SC.name;$('bnS').textContent=SC.room==='E-510'?'Fire in this classroom! Get out now.':'Fire detected '+SC.short+'. Evacuate the building now.';$('banner').classList.remove('hide');cap(SC.room==='E-510'?'Sparks from the projector socket by the board, and the front of the room catches fire!':SC.room==='E-511'?'The fire alarm goes off. The screen says the fire is in <b>E-511 Robotics Lab</b>, right behind the board.':'The fire alarm goes off. The fire is in <b>E-503</b>, the lab across the corridor.','Alarm');
  $('planBtn').classList.remove('hide');
  people.forEach(p=>{p.standAt=alarmT+300+Math.random()*1400;p.say=p.teacher?'Stay calm! Don\'t panic. Leave your bags and wait for me.':p.staff?'Everyone stay calm!':''});
  later(1400,()=>cap('Dr. Sharma: “Stay calm! Don\'t panic. Leave your bags, I will lead you out.”','Teacher'));
  later(3200,()=>{cap('Students are scared, but the teachers are taking charge in every classroom.','Panic');tweenCam(new T.Vector3(gx(16.6),2.85,gz(22.4)),new T.Vector3(gx(7),.9,gz(17.5)),1800)});
  later(4600,()=>{phase='pick';$('pick').classList.remove('hide');cap('Pick a student. You will choose the route the teachers lead everyone on.','Your move')})}
function screenAlarm(on){const g=scrTex.userData.g;screenDraw(g,720,405,true,on);scrTex.needsUpdate=true}

/* pick + choose */
const ray=new T.Raycaster(),ndc=new T.Vector2();let hover=null;
function hitPerson(e){const r=cv.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(ndc,camera);
  const hs=ray.intersectObjects(people.filter(p=>p.av.g.visible).map(p=>p.av.hit),false);if(!hs.length)return null;return people.find(p=>p.av.hit===hs[0].object)}
cv.addEventListener('pointermove',e=>{if(phase==='pick'){const p=hitPerson(e);hover=p&&!p.teacher&&p.room==='E-510'?p:null;cv.style.cursor=hover?'pointer':'';const t=$('tag');
    if(hover){t.innerHTML=`${hover.name}<small>Tap to take control</small>`;t.style.left=e.clientX+'px';t.style.top=e.clientY-14+'px';t.classList.remove('hide')}else t.classList.add('hide')}
  else if(phase==='run'||phase==='trans'||phase==='done'){const p=hitPerson(e);showTip(p,e)}});
cv.addEventListener('pointerleave',()=>{$('tip').classList.add('hide');$('tag').classList.add('hide');hover=null});
cv.addEventListener('click',e=>{if(phase==='pick'){const p=hitPerson(e);if(p&&!p.teacher&&p.room==='E-510')choose(p)}else if(phase==='run'||phase==='trans'||phase==='done'){const p=hitPerson(e);if(p){watch=p;updYou();drawRoutes()}showTip(p,e)}});
function choose(p){leader=p;watch=p;phase='choose';$('pick').classList.add('hide');$('tag').classList.add('hide');$('cap').classList.add('hide');
  const a=p.av.g.position;tweenCam(new T.Vector3(a.x+1.9,1.9,a.z+(a.z>gz(18)?-1.2:1.2)),new T.Vector3(a.x,1.25,a.z),1300);
  $('chAv').textContent=p.name.slice(0,2).toUpperCase();$('chT').textContent=`You are ${p.name}. Nobody in this room knows the safe way out.`;$('choice').classList.remove('hide');if(innerWidth<640)$('banner').classList.add('hide')}
$('chAlt').onclick=()=>{$('choice').classList.add('hide');leader=null;phase='pick';$('pick').classList.remove('hide');tweenCam(new T.Vector3(gx(16.6),2.85,gz(22.4)),new T.Vector3(gx(7),.9,gz(17.5)),1000)};
document.querySelectorAll('.q').forEach(b=>b.onclick=e=>{e.stopPropagation();const o=$(b.dataset.t);const was=o.classList.contains('open');document.querySelectorAll('.opt').forEach(x=>x.classList.remove('open'));if(!was)o.classList.add('open')});
document.querySelectorAll('.go').forEach(b=>b.onclick=()=>startRun(b.dataset.alg,true));

let wallsH=1,wallsTarget=1;
function startRun(a,story){algo=a;$('choice').classList.add('hide');$('res').classList.add('hide');results[a]=null;timers.forEach(clearTimeout);
  tick=0;st={smoke:0,close:0,rer:0,nodes:0,srch:0,tLeft:0};warned.clear();$('evs').innerHTML='';
  if(!story){people.forEach(p=>{p.state='in';p.cell=p.prev=p.home;p.exit=null;p.helped=0;p.oz=null;p.arrived=0;p.av.g.visible=true;p.av.g.position.set(p.seat.x-.25,0,p.seat.z);p.sitW=0;p.runW=0})}
  else people.forEach(p=>{p.cell=p.prev=p.home});
  busy=true;api('start',{algo:a,keepFire:!!story,scenario:fk,watch:watch?watch.n:null}).then(d=>{busy=false;applyFire(d);applyPeople(d);(d.events||[]).forEach(([k,h])=>ev(k,h));hud();updYou();tickAt=performance.now()+(story?600:300)}).catch(e=>{busy=false;offline(e)});
  ASM={A:0,B:0,C:0};people.forEach(p=>{p.oz=null;p.arrived=0});
  const nm=a==='astar'?'A*':'BFS';$('hAl').textContent=nm;$('hAl').style.background=a==='astar'?'var(--green)':'var(--orange)';$('hAl').style.color=a==='astar'?'#03210f':'#2a1500';
  $('fWhy').innerHTML=`Each teacher plans the class route with <b>${nm}</b>, goes out first and points the way. Staff marshals at the junctions do the same. Students follow their directions. They know only the announcement (fire in ${SC.room}) and what they see within ${VIS} steps. New fire or smoke in view, so they re-plan.`;
  ev(a==='astar'?'r':'w',`PA announcement: “Fire in ${SC.room}.” Teachers plan the route with ${nm} and lead their classes out. Staff go to the corridor junctions.`);hud();updYou();
  $('banner').classList.add('hide');phase='trans';drift=false;tickAt=performance.now()+(story?600:300);siren(true);
  ['hud','feed','you','asmBtn'].forEach(id=>$(id).classList.remove('hide'));
  const toPlan=()=>{decorFade(true);const c=planCam();tweenCam(c.p,c.t,2400,()=>{controls.target.copy(c.t);controls.enabled=true;phase='run';$('cap').classList.add('hide')})};
  if(story){cap(`${leader.name} looks at the evacuation map by the door and plans a way out with <b>${nm}</b>. So does everyone else.`,'Planning');
    tweenCam(new T.Vector3(gx(11.2),2.5,gz(19.8)),new T.Vector3(gx(12.8),1.6,gz(13)),1400);later(3800,()=>{cap('Teachers lead their classes out. Students follow, but each one still reacts to what they see. Switching to the floor-plan view…','Evacuation');toPlan()})}
  else toPlan()}
function decorFade(on){if(on)people.forEach(p=>{if(!(p.state==='out'&&p.oz===undefined))p.av.g.visible=true});wallsTarget=on?.38:1;decor.visible=!on;planG.visible=on;signPlanG.visible=on;exitSprites.forEach(s=>s.visible=on);ceilY=on?4.2:ROOF-.1;hemi.intensity=on?.58:.62;sun.intensity=on?1.35:1.7;$('banner').classList.toggle('hide',on);roomL1.intensity=on?0:.8}
document.querySelectorAll('#hud .ctl button').forEach(b=>b.onclick=()=>{speed=+b.dataset.sp;document.querySelectorAll('#hud .ctl button').forEach(x=>x.setAttribute('aria-pressed',x===b))});
function status(p){if(p.state==='out')return `Out safely through Exit ${p.exit}.`;return `Fire ${dist[p.cell]>=99?'far away':dist[p.cell]+(dist[p.cell]===1?' cell':' cells')+' away'} · smoke here ${Math.round(smoke[p.cell]*100)}%${p.leader?` · following ${people[p.leader-1].name}`:''}`}
function tyOf(p){return p.frozen>0?'freeze':p.type==='marshal'?'marshal':p.teacher?'teacher':p.guided?'guided':p.type==='freeze'?'plan':p.type}
function updYou(){const p=watch;if(!p)return;const ty=TYPE[tyOf(p)];$('yAv').textContent=p.name.slice(0,2).toUpperCase();$('yAv').style.background=ty.c;$('yN').textContent=p.name+(p===leader?' (you)':'');
  $('yT').textContent=p.teacher?'Teacher · makes sure everyone is out':ty.l;$('yT').style.color=ty.c;$('yW').textContent=p.state==='out'?'Made it out. 🎉':(p.why||'Getting up…');$('yS').textContent=status(p)}
function showTip(p,e){const tp=$('tip');if(!p){tp.classList.add('hide');return}const ty=TYPE[tyOf(p)];
  tp.innerHTML=`<h6>${p.name}</h6><div class="s" style="color:${ty.c};font-weight:600">${p.teacher?'Teacher':ty.l}</div><div style="font-size:13px;line-height:1.45">${p.state==='out'?'Out safely.':(p.why||'')}</div><div class="n">${status(p)}</div>`;
  const x=Math.min(e.clientX+16,innerWidth-286),y=Math.min(e.clientY+16,innerHeight-tp.offsetHeight-10);tp.style.left=x+'px';tp.style.top=y+'px';tp.classList.remove('hide')}

function finish(){if(phase==='done')return;phase='done';siren(false);const out=people.filter(p=>p.state==='out').length,nm=algo==='astar'?'A*':'BFS',other=algo==='astar'?'bfs':'astar';
  const pl=people.filter(p=>p.guided&&!p.teacher&&!p.staff),others=people.filter(p=>!p.guided&&!p.teacher&&!p.staff);
  results[algo]={all:people.filter(p=>p.near).length,t:(tick*.3).toFixed(1),out,smoke:st.smoke,cs:pl.filter(p=>p.near).length,co:others.filter(p=>p.near).length,rer:st.rer};
  const r=results[algo],both=results.astar&&results.bfs;
  let cmp='';if(both){const A=results.astar,B=results.bfs,w=(a,b)=>a<b?'w':'';
    cmp=`<table class="cmp"><tr><th></th><th>A*</th><th>BFS</th></tr>
    <tr><td>Time to clear the floor</td><td class="${w(+A.t,+B.t)}">${A.t}s</td><td class="${w(+B.t,+A.t)}">${B.t}s</td></tr>
    <tr><td>Steps through smoke</td><td class="${w(A.smoke,B.smoke)}">${A.smoke}</td><td class="${w(B.smoke,A.smoke)}">${B.smoke}</td></tr>
    <tr><td>Students following teachers who passed the fire</td><td class="${w(A.cs,B.cs)}">${A.cs} of ${pl.length}</td><td class="${w(B.cs,A.cs)}">${B.cs} of ${pl.length}</td></tr>
    <tr><td>People who ignored directions and passed the fire</td><td>${A.co} of ${others.length}</td><td>${B.co} of ${others.length}</td></tr>
    <tr><td>Re-plans</td><td>${A.rer}</td><td>${B.rer}</td></tr></table>`}
  $('resC').innerHTML=`<p class="eyebrow">${nm} · Evacuation complete</p><h2>${out===people.length?'Everyone got out':out+' of '+people.length+' got out'} in ${r.t}s</h2>
   <p>${algo==='astar'?(r.cs?`Teachers and staff planned with A*, which weighs danger. Only <b>${r.cs} of ${pl.length}</b> students who followed them went near the fire, where no safer way existed.`:`Teachers and staff planned with A*, so they kept everyone away from the fire. <b>0 of ${pl.length}</b> students who followed them went near it.`):(r.cs?`Teachers and staff planned with BFS, which only counts steps. They led <b>${r.cs} of ${pl.length}</b> students right past the fire, because the shortest way ran beside it.`:`Teachers and staff planned with BFS, which only counts steps. This time the shortest way did not run beside the fire, so <b>0 of ${pl.length}</b> students who followed them went near it.`)}</p>
   <div class="kp"><div><b>${r.t}s</b><span>time</span></div><div><b style="color:var(--orange)">${r.smoke}</b><span>steps in smoke</span></div><div><b style="color:var(--red)">${r.all}</b><span>people near fire</span></div><div><b>${r.rer}</b><span>re-plans</span></div></div>${cmp}
   <div class="rb"><button class="btn" id="rOther">${both?'Watch '+(other==='astar'?'A*':'BFS')+' again':'Now try '+(other==='astar'?'A*':'BFS')}</button><button class="btn ghost" id="rSame">Replay ${nm}</button><button class="btn ghost" id="rStory">Restart story</button><button class="btn ghost" id="rFire">Fire somewhere else</button></div>`;
  later(900,()=>$('res').classList.remove('hide'));
  $('rOther').onclick=()=>startRun(other,false);$('rSame').onclick=()=>startRun(algo,false);$('rStory').onclick=()=>location.reload();$('rFire').onclick=()=>{const ks=Object.keys(SCN),k=ks[(ks.indexOf(fk)+1)%ks.length];location.search='?fire='+k}}

/* ======================= FRAME ======================= */
let last=performance.now();
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;const t=now/1000;
  // camera
  if(tw){const k=Math.min(1,(now-tw.s)/tw.d),e=ease(k);camCur.p.lerpVectors(tw.p0,tw.p1,e);camCur.t.lerpVectors(tw.t0,tw.t1,e);if(k>=1){const d=tw.done;tw=null;d&&d()}}
  if(controls.enabled){controls.update()}else{camera.position.copy(camCur.p);if(drift&&!tw){camera.position.x+=Math.sin(t*.25)*.12;camera.position.y+=Math.sin(t*.4)*.03}camera.lookAt(camCur.t)}
  // walls
  wallsH+=(wallsTarget-wallsH)*Math.min(1,dt*2.2);walls.scale.y=wallsH;if(Math.abs(wallsTarget-wallsH)>.002||now<shadowUntil)renderer.shadowMap.needsUpdate=true;
  fans.forEach(f=>f.rotation.y+=dt*(alarmOn?2:7));
  // alarm effects
  if(alarmOn&&phase!=='done'){const on=Math.floor((now-alarmT)/350)%2===0;strobeM.emissiveIntensity=on?4:0;strobeL.intensity=decor.visible?(on?1.3:0):0;$('vig').style.opacity=phase==='run'||phase==='trans'?0:(on?.55:.18);if(on!==screenAlarm.last){screenAlarm.last=on;screenAlarm(on)}}
  else{strobeL.intensity=0;$('vig').style.opacity=0}
  // sim ticks
  if(phase==='run'||phase==='trans'){if(now-tickAt>=TICK/speed)stepRemote()}
  const al=Math.min(1,Math.max(0,(now-tickAt)/(TICK/speed)));
  // people
  for(const p of people){const a=p.av;if(a.bag)a.bag.visible=p.sitW<.5&&p.state==='in';
    if(p.lineup){const q=P0();q.sx=[-.15,-.15];q.ex=[-.35,-.35];applyPose(a,q);continue}
    if(phase==='intro'||phase==='class'){applyPose(a,p.teacher?teachPose(t+p.ph):sitPose(t,p));continue}
    if(!p.teacher&&p.sitW>0&&now>p.standAt)p.sitW=Math.max(0,p.sitW-dt*2.4);
    if(phase==='alarm'||phase==='pick'||phase==='choose'){
      if(!p.teacher&&p.seat.chair){p.seat.chair.position.x=p.seat.chx-.45*(1-p.sitW);a.g.position.x+=(p.seat.x+.02-a.g.position.x)*dt*3}
      const base=panicPose(t,p);applyPose(a,p.sitW>0?mixP(base,sitPose(t,p),p.sitW):base);
      a.ring.material.opacity=phase==='pick'&&hover===p?.95:p===leader?.95:0;if(p===leader)a.ring.material.color.set('#2EE071');continue}
    {const ty=TYPE[tyOf(p)];a.ring.material.color.set(ty.c);const w=p===watch;a.ring.material.opacity=p.state==='in'?(w?.95:.6):0;a.ring.scale.setScalar(w?1.3+.12*Math.sin(t*8):1)}
    if(p.state==='out'){if(!p.oz){const e=p.exit||'A';p.oz={pts:outPts(e,ASM[e]++,p.teacher),i:0,e};a.g.position.set(gx(cx(p.cell)),0,gz(cy(p.cell)))}
      const o=p.oz,[tx,tz]=o.pts[o.i],dx=tx-a.g.position.x,dz=tz-a.g.position.z,d=Math.hypot(dx,dz);let mv=false;
      if(d>.06){const m=Math.min(d,2.5*dt*speed);a.g.position.x+=dx/d*m;a.g.position.z+=dz/d*m;p.yaw=lerpAng(p.yaw,Math.atan2(dx,dz),Math.min(1,dt*8));mv=true}else if(o.i<o.pts.length-1)o.i++;
      else{p.arrived=1;const D=ASM_DEF[o.e],fy=Math.atan2(D.dir[0],D.dir[1]);p.yaw=lerpAng(p.yaw,p.teacher?fy+Math.PI:fy+.3*Math.sin(p.ph),Math.min(1,dt*3));if(p.teacher)p.say=`Roll call: ${ASM[o.e]} people at assembly point ${o.e}. Everyone stay here.`}
      a.g.rotation.y=p.yaw;p.runW+=((mv?1:0)-p.runW)*Math.min(1,dt*6);p.run+=dt*11*speed;a.ring.material.opacity=0;applyPose(a,mixP(calmPose(t+p.ph),runPose(p.run),p.runW));continue}
    const A=p.prev,B=p.cell,ax=gx(cx(A))+p.off[0],az=gz(cy(A))+p.off[1],bx=gx(cx(B))+p.off[0],bz=gz(cy(B))+p.off[1];
    let x,z;if(A===p.home&&B===p.home&&phase!=='run'){x=a.g.position.x;z=a.g.position.z}else{x=ax+(bx-ax)*al;z=az+(bz-az)*al}
    const dx=x-a.g.position.x,dz=z-a.g.position.z,sp=Math.hypot(dx,dz)/Math.max(dt,1e-3);
    if(A!==B||sp>.4){p.yaw=lerpAng(p.yaw,Math.atan2(bx-ax||dx,bz-az||dz),Math.min(1,dt*10))}
    {const cB=B,cxB=cx(cB),cyB=cy(cB),ox=gx(cxB),oz=gz(cyB),lim=.18;if(grid[idx(cxB-1,cyB)]===WALL)x=Math.max(x,ox-lim);if(grid[idx(cxB+1,cyB)]===WALL)x=Math.min(x,ox+lim);if(grid[idx(cxB,cyB-1)]===WALL)z=Math.max(z,oz-lim);if(grid[idx(cxB,cyB+1)]===WALL)z=Math.min(z,oz+lim)}
    a.g.position.set(x,0,z);a.g.rotation.y=p.guiding?lerpAng(p.yaw,p.pointYaw,Math.min(1,dt*6)):p.yaw;if(p.guiding)p.yaw=a.g.rotation.y;
    const moving=A!==B&&!(p.frozen>0);p.runW+=((moving?1:0)-p.runW)*Math.min(1,dt*6);p.run+=dt*12*speed;p.sitW=0;
    applyPose(a,p.guiding?guidePose(t+p.ph):mixP(p.teacher||p.staff?calmPose(t+p.ph):panicPose(t,p),runPose(p.run),p.runW))}
  {const box=$('bubbles');const show=phase!=='intro'&&phase!=='class';const sp=show?people.filter(p=>(p.teacher||p.staff)&&p.say&&(p.state==='in'||(p.arrived&&p.teacher))&&p.av.g.visible):[];
    while(box.children.length<sp.length){const d=document.createElement('div');d.className='bub';box.appendChild(d)}
    [...box.children].forEach((d,i)=>{const p=sp[i];if(!p||(decor.visible&&p.room!=='E-510')){d.style.display='none';return}const v=new T.Vector3().copy(p.av.g.position);v.y=2.05;v.project(camera);
      if(v.z>1||Math.abs(v.x)>1.1||Math.abs(v.y)>1.1){d.style.display='none';return}d.style.display='block';d.className='bub'+(p.staff?' t':'');d.textContent=p.say;d.style.left=((v.x+1)/2*innerWidth)+'px';d.style.top=((1-v.y)/2*innerHeight)+'px'})}
  updBlobs();updParticles(dt,now);updGlow(now);
  if(floorDirty&&Math.floor(now/250)!==frame.fl){frame.fl=Math.floor(now/250);floorTex.needsUpdate=true;floorDirty=false}
  renderer.render(scene,camera)}
function lerpAng(a,b,k){let d=((b-a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;return a+d*k}
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();const s=innerHeight*renderer.getPixelRatio()/(2*Math.tan(camera.fov*Math.PI/360));FP.m.uniforms.scale.value=SP.m.uniforms.scale.value=s}
addEventListener('resize',resize);resize();requestAnimationFrame(frame);
api('init',{roster:people.map(p=>({name:p.name,fem:p.fem,home:p.home}))}).then(d=>{d.types.forEach((t,i)=>{people[i].type=t;if(t==='freeze')people[i].pt=0});ROUTES=d.routes;POSTER_TEX.forEach(([t,room])=>{drawPlan(t.userData.g,1200,880,room,false);t.needsUpdate=true})}).catch(offline);
window.__cam=(x,y,z,tx,ty,tz)=>{tw=null;drift=false;controls.enabled=false;camCur.p.set(x,y,z);camCur.t.set(tx,ty,tz)};window.__gx=gx;window.__gz=gz;window.__dbg={get tick(){return tick},get busy(){return busy},get fire(){return fire},get dist(){return dist},people,startAlarm,choose,startRun,get phase(){return phase},finish};
