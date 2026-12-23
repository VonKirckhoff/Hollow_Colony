'use strict';
/* ---------- 21f. Intel, tab Terrain (Dec 2026): slab rock and pools ----------
   Each entry shows a small piece of map with one real rock or pool on it (made by reliefMake from the characters of maps/_relief.js, painted by
   reliefPaint in 2D and built by v3ReliefBuild in 3D), so a change to their look shows here too. A Trooper walks over or through it at the speed the
   game gives him there (TERRAIN_FX), up on the rock and down in the water; a Scuttler heals in the sap; on the rock island a Trooper holds off a
   Scuttler that has to wade. 2D and 3D follow the same clock (terrWalk, terrFoe). */
const TERR_PIC = {
  slabrock:   { put:[[0,0,'T']], z:0.1 },          /* put: characters round the middle of the piece; z: where the Trooper walks (tiles from the middle) */
  mirrorpool: { put:[[0,0,'[']], z:0.15 },
  sappool:    { put:[[0,0,']']], z:0.75, heal:[-0.25,-0.5] },   /* heal: where the Scuttler stands */
  rockisland: { put:[[0,0,'t'],[1,0,'{']], hold:[0,0.05] }      /* hold: where the Trooper stands on the rock */
};
const TERR_C=32, TERR_DONE={};   /* the middle of the piece in its own little map of 64×64 (tiles) */
function terrPiece(key){ if(TERR_DONE[key]) return TERR_DONE[key]; const at={}; for(const [x,y,ch] of TERR_PIC[key].put) at[(TERR_C-1+x)+','+(TERR_C-1+y)]=ch; const L=reliefMake((x,y)=>at[x+','+y]||'.',()=>'.',64,64), q=L[0], B=Math.ceil(q.half), n=B*2*16, c=document.createElement('canvas'); c.width=c.height=n; const x=c.getContext('2d',CPU2D), im=x.createImageData(n,n), d=im.data;
  for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const k=(j*n+i)*4, s=(hash2(i,j,3)-0.5)*14+(hash2(i>>2,j>>2,4)-0.5)*10; d[k]=70+s; d[k+1]=72+s; d[k+2]=82+s; d[k+3]=255; }   /* bare regolith */
  const plain=new Uint8ClampedArray(d), off={ ...q, x:B, y:B }; delete off.shore; const L2=[off]; reliefPaint(d,n,n,16,()=>'.',L2,true);
  for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const r=Math.hypot(i-n/2,j-n/2)/(q.half*16); d[(j*n+i)*4+3]=255*(1-rfS(0.86,1,r)); }   /* the piece fades out into the card */
  x.putImageData(im,0,0); return TERR_DONE[key]={ L, q, B, n, cv:c, plain, R:q.half-0.45 }; }
const terrAt=(q,x,z)=>{ const X=q.x+x, Y=q.y+z, h=reliefGrid(q,q.S,X,Y), k=reliefGrid(q,q.K,X,Y)>0.5?'rock':q.liquid&&h<-RELIEF.level+0.01?q.liquid:null; return { h, k }; };
const terrSlow=(k,brood)=>k==='mirror'?TERRAIN_FX.mirror.slow:k==='sap'?(brood?TERRAIN_FX.sap.brood:TERRAIN_FX.sap.slow):1;
/* the Trooper's walk from one side to the other and back; t in seconds */
function terrWalk(key,t){ const P=terrPiece(key), q=P.q, z=TERR_PIC[key].z, id=[TERRAIN_FX.mirror.slow,TERRAIN_FX.sap.slow].join(); if(!P.path||P.pathId!==id){ P.pathId=id; P.path=[0]; const st=0.05; for(let x=-P.R;x<P.R;x+=st) P.path.push(P.path[P.path.length-1]+st/(1.25*terrSlow(terrAt(q,x,z).k))); }
  const T=P.path[P.path.length-1], half=T+0.7, u=((t%(half*2))+half*2)%(half*2), dir=u<half?1:-1, s=Math.min(T,u%half); let i=0; while(i<P.path.length-2&&P.path[i+1]<s) i++;
  const f=(s-P.path[i])/Math.max(1e-6,P.path[i+1]-P.path[i]), x=(-P.R+(i+Math.min(1,f))*0.05)*dir; return { x, z, dir, moving:u%half<T, ...terrAt(q,x,z) }; }
/* the rock island: a Scuttler wades in and is shot in the moat. fire: the Trooper is shooting; fall 0..1 */
function terrFoe(t){ const P=terrPiece('rockisland'), q=P.q, cy=iaCyc(t,6), s=cy.s, z=0.25; if(!P.foe){ P.foe=[]; let x=P.R; for(let k=0;k<=60;k++){ P.foe.push(x); x-=0.1*0.95*terrSlow(terrAt(q,x,z).k,true); } let k=0; while(k<59&&!(P.foe[k]<1.4*q.rock.ext&&reliefGrid(q,q.K,q.x+P.foe[k]-0.45,q.y+z)>0.1)) k++; P.hit=Math.min(3.6,k/10); }   /* shot in the water, half a tile from the rock */
  const hit=P.hit, m=Math.min(s,hit)*10, i=Math.min(59,Math.floor(m)), x=P.foe[i]+(P.foe[i+1]-P.foe[i])*(m-i); return { x, z, dir:-1, moving:s<hit, fall:Math.max(0,Math.min(1,(s-hit)/0.5)), alpha:s<0.4?s/0.4:s>4.6?Math.max(0,1-(s-4.6)/0.6):1, fire:s>hit-1.3&&s<hit+0.1, shot:(s*6)%1<0.45, n:Math.floor(s*6), ...terrAt(q,x,z) }; }
/* the rings the walker left in the water: [x, z, age] */
function terrWakes(at,t){ const out=[]; for(let j=0;j<6;j++){ const t0=Math.floor(t/0.3)*0.3-j*0.3, w=at(t0); if(w.moving&&(w.k==='mirror'||w.k==='sap')&&(w.alpha==null||w.alpha>0.5)) out.push([w.x,w.z,t-t0]); } return out; }
const terrMover=key=>key==='rockisland'?terrFoe:t=>terrWalk(key,t);

/* ---- 2D ---- */
function iaTerrain(c,t,key){ const P=terrPiece(key), D=TERR_PIC[key], q=P.q, cw=c.canvas.width, ch=c.canvas.height, icon=cw<=ch, H=IA_BOX/(c.canvas._zoom||1), W=H*cw/ch, tile=16, k=Math.min(W*0.98/(q.half*2*tile),H*(icon?1.05:0.98)/(q.half*2*tile*(icon?1:0.86)));
  c.save(); c.translate(24,28); c.scale(k,k); c.drawImage(P.cv,-P.n/2,-P.n/2);
  const spots=q.liquid?Math.round(q.r*q.r*3.2)+3:0; for(let i=0;i<spots;i++){ const a=hash2(i,q.seed,71)*Math.PI*2, r=q.r*Math.sqrt(hash2(i,q.seed,72)), x=Math.cos(a)*r, z=Math.sin(a)*r; if(reliefGrid(q,q.H,q.x+x,q.y+z)>-RELIEF.level-0.02||reliefGrid(q,q.K,q.x+x,q.y+z)>0.05) continue;
    const w=Math.pow(Math.max(0,Math.sin(t*(0.5+hash2(i,q.seed,73))+i*2.4)),3); if(w<0.05) continue; c.globalAlpha=w*0.8; iaDot(c,x*tile,z*tile,q.liquid==='sap'?'#c8ff7a':i%4?'#a9b8dc':'#6fa0ff'); } c.globalAlpha=1;
  if(!icon||!q.liquid){   /* in the small list picture a pool only shimmers; a dry rock keeps its walker */
    for(const [x,z,a] of terrWakes(terrMover(key),t)){ const f=a/1.5; if(f>=1) continue; c.globalAlpha=(1-f)*0.6; c.strokeStyle=q.liquid==='sap'?'#c8f080':'#8f9cc2'; c.lineWidth=0.8; c.beginPath(); c.ellipse(x*tile,z*tile+4,2+f*8.5,1+f*4.2,0,0,Math.PI*2); c.stroke(); } c.globalAlpha=1;
    const man=(spr,w,o={})=>{ const sp=SPR[spr]; if(!sp) return; const wet=w.k==='mirror'||w.k==='sap', x=w.x*tile, y=w.z*tile+6-w.h*tile*(w.h>0?TERRAIN_FX.lift2d:TERRAIN_FX.sink2d), bob=w.moving?Math.abs(Math.sin(t*9)):0; c.save(); if(!wet) iaShadow(c,x,y,5);
      if(wet){ c.beginPath(); c.rect(x-40,y-80,80,78); c.clip(); } c.globalAlpha=w.alpha==null?1:w.alpha; c.translate(x,y-bob); if(w.fall) c.rotate(w.fall*1.2); c.drawImage(w.dir>0?sp.img:sp.flip,-sp.w/2,-sp.h,sp.w,sp.h); c.restore(); if(o.after) o.after(x,y,sp); };
    const draw=[];
    if(D.z!=null) draw.push([D.z,()=>man('trooper',terrWalk(key,t))]);
    if(D.heal){ const w={ x:D.heal[0], z:D.heal[1], dir:Math.sin(t*0.7)>0?1:-1, moving:false, ...terrAt(q,...D.heal) }; draw.push([w.z,()=>man(UNITS.drone.sprite,w,{ after:(x,y,sp)=>{ c.fillStyle='#a6ff4a'; c.font='7px monospace'; for(let i=0;i<3;i++){ const f=(t*0.7+i/3)%1; c.globalAlpha=1-f; c.fillText('+',x-6+i*5,y-sp.h*0.6-f*12); } c.globalAlpha=1; } })]); }
    if(D.hold){ const f=terrFoe(t), w={ x:D.hold[0], z:D.hold[1], dir:1, moving:false, ...terrAt(q,...D.hold) }; draw.push([f.z,()=>man(UNITS.drone.sprite,f)]); draw.push([w.z,()=>man('trooper',w,{ after:(x,y,sp)=>{ if(!f.fire||!f.shot) return; const mx=x+sp.w*0.48, my=y-sp.h*0.5; iaGlow(c,mx+1,my,5,'rgba(255,220,120,.8)'); c.strokeStyle='rgba(255,230,150,.75)'; c.lineWidth=0.8; c.beginPath(); c.moveTo(mx+2,my); c.lineTo(f.x*tile,f.z*tile-2+(iaHash(f.n,3)-0.5)*4); c.stroke(); } })]); }
    draw.sort((a,b)=>a[0]-b[0]).forEach(d=>d[1]()); }
  c.restore(); }
for(const k of Object.keys(TERR_PIC)){ INTEL_SCENES[k]=(c,t)=>iaTerrain(c,t,k); IA_CARD.big.push(k); IA_CARD.bigZoom[k]=1; }

/* ---- 3D: the piece as a block of ground on Intel's floor (21c) ---- */
function terrGround(P){ const c=document.createElement('canvas'); c.width=c.height=1024; const x=c.getContext('2d',CPU2D), im=x.createImageData(P.n,P.n); im.data.set(P.plain); reliefPaint(im.data,P.n,P.n,16,()=>'.',[{ ...P.q, x:P.B, y:P.B, shore:undefined }],false); x.fillStyle='#464852'; x.fillRect(0,0,1024,1024); x.putImageData(im,(TERR_C-P.B)*16,(TERR_C-P.B)*16); return c; }
function ia3Terrain(M,key){ const P=terrPiece(key), q=P.q, map0=G.map, keep={ terrain:V3.terrain, fxg:V3.fxg, pools:V3.pools, haze:V3.hazeGeo }, g=new THREE.Group(), up=RELIEF.depth+0.1;
  const ground=terrGround(P), tex=new THREE.CanvasTexture(ground); tex.magFilter=THREE.NearestFilter; tex.anisotropy=4;
  try{ G.map={ w:64, h:64, id:'intelterrain', tiles:new Array(64*64).fill('.'), ground, relief:P.L }; V3.terrain=new THREE.Mesh(new THREE.PlaneGeometry(1,1),v3Fogify(new THREE.MeshLambertMaterial({ map:tex }))); V3.fxg=g; v3ReliefBuild(); M.pools=V3.pools; }
  finally{ G.map=map0; V3.terrain=keep.terrain; V3.fxg=keep.fxg; V3.pools=keep.pools; V3.hazeGeo=keep.haze; }
  const side=mat('#2f3038'), w=q.half*2; for(const [dx,dz,sx,sz] of [[0,1,w,0.03],[0,-1,w,0.03],[1,0,0.03,w],[-1,0,0.03,w]]) g.add(part(GEO.box,side,sx,up,sz,q.x+dx*q.half,-up/2-0.015,q.y+dz*q.half));   /* its cut sides */
  g.position.set(IA3_X-q.x,up,IA3_Z-q.y); M.root.add(g); M.g=g; M.up=up;
  M.V=q.half*1.62; M.pitch=0.66; M.cy=up+0.12; M.cx=0; M.cz=0; M.k=M.V/38;
  const man=ty=>{ const e=ia3Unit(ty), o={ e }; o.g=ia3Add(M,e); return o; }, D=TERR_PIC[key]; M.man=man('trooper'); if(D.heal||D.hold) M.foe=man('drone'); }
function ia3TerrainPose(M,t){ const key=M.key, D=TERR_PIC[key], P=terrPiece(key), q=P.q, still=(xz,dir)=>({ x:xz[0], z:xz[1], dir, moving:false, ...terrAt(q,...xz) });
  const pose=(o,w,tgt)=>{ const e=o.e, U=o.g.userData; e.moving=w.moving; e.x=(IA3_X+w.x)*TILE; e.y=(IA3_Z+w.z)*TILE; e.target=tgt||null; e.cd=1; U.px=e.x-(w.moving?w.dir:0); U.py=e.y; if(!w.moving&&!tgt) U.want=U.yaw=w.dir*Math.PI/2; v3Pose(e,o.g,t); o.g.rotation.x=0; o.g.position.y+=M.up+w.h; o.g.visible=w.alpha==null||w.alpha>0.05; if(w.fall){ o.g.rotation.z=w.fall*1.1; o.g.position.y-=w.fall*0.12+(1-w.alpha)*0.4; } else o.g.rotation.z=0; o.g.updateMatrixWorld(true); };
  if(D.z!=null) pose(M.man,terrWalk(key,t));
  if(D.heal){ const w=still(D.heal,1), g=M.foe.g; pose(M.foe,w); for(let i=0;i<4;i++){ const f=(t*0.7+i/4)%1; ia3Glow(g.position.x+(i-1.5)*0.16,M.up+w.h+0.45+f*0.6,g.position.z+0.05,0.16,'#a6ff4a',1-f); } }
  if(D.hold){ const f=terrFoe(t); pose(M.foe,f); const tgt=M.tgt||(M.tgt={ dead:false }); tgt.x=M.foe.e.x; tgt.y=M.foe.e.y; pose(M.man,still(D.hold,1),f.fire?tgt:null);
    const gun=M.man.g.userData.gun; if(f.fire&&f.shot&&gun){ const mz=gun.localToWorld(ia3V(0,0,0.45)), p=M.foe.g.position; ia3Glow(mz.x,mz.y,mz.z,0.32,'#ffdc78',0.9*INTEL3D.flash); ia3Line(mz,ia3V(p.x,p.y+0.35+(iaHash(f.n,3)-0.5)*0.15,p.z),'#ffe696',0.75); IA3.flashL.position.copy(mz); IA3.flashL.intensity=1.4*INTEL3D.flash; IA3.flashL.color.set(0xffc070); } }
  /* the water: the game's own frame, with this piece's pools, Intel's camera and the walker's rings */
  if(M.pools.length){ const k={ pools:V3.pools, cam:V3.cam, look:V3.look, wakes:WAKES, shot:SKY.shot }; try{ V3.pools=M.pools; V3.cam=IA3.cam; V3.look={ x:IA3_X, z:IA3_Z }; SKY.shot=null; WAKES=terrWakes(terrMover(key),t).map(([x,z,a])=>({ g:G, x:(IA3_X+x)*TILE, y:(IA3_Z+z)*TILE, t:G.time-a, k:1 })); v3ReliefTick(t*1000); for(const p of M.pools) p.o.visible=true; }
    finally{ V3.pools=k.pools; V3.cam=k.cam; V3.look=k.look; WAKES=k.wakes; SKY.shot=k.shot; } } }
for(const k of Object.keys(TERR_PIC)) IA3_HOOKS[k]={ make:M=>ia3Terrain(M,k), pose:ia3TerrainPose };
