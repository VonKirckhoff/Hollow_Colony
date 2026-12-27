'use strict';
/* ---------- 2r. hive life: the creep around a hive, and the Husk ----------
   CREEP: a living carpet grows out from every hive, from `start` tiles to `max` tiles over `grow` seconds; nests that stand there when a
          mission begins start fully grown (G.creepReady), only nests that come later grow
          (per hive or per mission: creep:<tiles>, creep:0 for none). Swarm units standing on it heal `heal` HP/s.
          When the hive dies, the creep withers away. Every Brood shaft has a small patch of its own, `shaft` tiles (Dec 2026; creep:<tiles> on the shaft entry, 0 for none).
   HUSK:  tears out of the mound a body became (see 'turning a body' below) (see the stages below). The Brood's own Husks hatch full grown (skipShambler);
          a Shambler withdraws from the battle (keeps `hide` tiles from your troops), and the finished Husk is a warrior that hunts. Only the creature you steer in The Graft
          can take root (`root` seconds) and become a young hive with `hiveHp` of a normal hive's health and `guardMax` guards. */
const CREEP = { start:2, max:8, shaft:3, grow:150, rise:0.5, fade:0.07, heal:4, at:0.3, every:0.5 };
/* how the mycel looks (Nov 2026): a network of veins from every nest with green pulses running out through them, tracks where something
   walked over it, and thin threads that creep to the feet of a creature healing on it */
const MYCEL = { veins:true, branches:7, pulseSpeed:0.45, tracks:true, trackLife:6, healThreads:true };
const HUSK  = { hiveHp:0.55, guardMax:2, hide:11, skipShambler:true };   /* hide: The Graft, your Shambler counts as hidden with no soldier this many tiles close · skipShambler: a Husk of the Mycelium crawls out of its cocoon full grown (the creature you steer in The Graft is a Shambler first) */

/* ---- creep ---- */
function creepNoise(x,y){ const n=Math.sin(x*127.1+y*311.7)*43758.5453; return n-Math.floor(n); }
function updateCreep(dt){
  const m=G.map, W=m.w, H=m.h;   /* creep grows round every nest: hives and shafts with creep (nests()) */
  if(!G.creep){ G.creep=new Float32Array(W*H); G.creepTgt=new Float32Array(W*H); G.creepT=0; }
  if(!G.creepCv){ G.creepCv=document.createElement('canvas'); G.creepCv.width=W; G.creepCv.height=H; }   /* (also after loading a saved game: canvases are not saved) */
  const hs=nests(), first=!G.creepReady;   /* the first update of a mission: every nest already there starts with its mycel fully grown (Nov 2026) */
  for(const h of hs){ const max=hiveOpt(h,'creep',CREEP.max); if(h.creepR==null) h.creepR=first?max:Math.min(max,CREEP.start); if(h.creepR<max) h.creepR=Math.min(max,h.creepR+dt*Math.max(0.5,max-CREEP.start)/CREEP.grow); }
  G.creepT-=dt; if(first) G.creepT=0;
  if(G.creepT<=0){ const step=CREEP.every-G.creepT; G.creepT=CREEP.every;
    const C=G.creep, T=G.creepTgt; T.fill(0);
    for(const h of hs){ const R=h.creepR; if(!(R>0)) continue; const cx=h.x/TILE, cy=h.y/TILE;
      for(let y=Math.max(0,Math.floor(cy-R-2));y<=Math.min(H-1,Math.ceil(cy+R+2));y++) for(let x=Math.max(0,Math.floor(cx-R-2));x<=Math.min(W-1,Math.ceil(cx+R+2));x++){
        const k=y*W+x; if(!m.walk[k]||(m.relief&&m.relief.tiles[k])) continue;   /* not over slab rock or a pool */
        const r=R*(0.78+0.4*creepNoise(x,y)), d=Math.hypot(x+.5-cx,y+.5-cy), v=d<r-1?1:d<r?r-d:0; if(v>T[k]) T[k]=v; } }
    let any=false; const cv=G.creepCv, c2=cv.getContext('2d'), img=c2.createImageData(W,H), px=img.data;
    for(let k=0;k<W*H;k++){ const t=T[k]; let c=C[k];
      if(first) c=t; else if(c<t) c=Math.min(t,c+CREEP.rise*step); else if(c>t){ const w=G.withers&&G.withers.length?witherAt(k%W,(k/W)|0):null; if(w==null) c=Math.max(t,c-CREEP.fade*step); else if(w>0) c=Math.max(t,c-WITHER.fade*step); }   /* round a dead hive it withers in a wave from the edge in (WITHER, 25c-animations4.js) */
      C[k]=c; if(c<=0.01||!G.seen[k]) continue; any=true; const o=k*4;
      if(c>t+0.01){ px[o]=92; px[o+1]=74; px[o+2]=54; }   /* dying creep withers brown (Dec 2026; was grey) */ else { px[o]=96; px[o+1]=40+Math.round(26*c); px[o+2]=112; }   /* dying creep turns grey */
      px[o+3]=Math.round(150*Math.min(1,c*1.4)); }
    c2.putImageData(img,0,0); G.creepAny=any; G.creepReady=true; }
  /* the Mycelium heals on it */
  for(const u of G.ents){ if(u.dead||u.kind!=='unit'||u.faction!=='swarm'||u.def.boss||u.hp>=u.maxHp) continue;
    const c=G.creep[Math.floor(u.y/TILE)*W+Math.floor(u.x/TILE)]; if(!(c>CREEP.at)) continue;
    u.hp=Math.min(u.maxHp,u.hp+CREEP.heal*c*dt);
    if(Math.random()<dt*1.5&&isVisible(u)) G.fx.push({k:'text',x:u.x+rand(-6,6),y:u.y-24,t:0.7,max:0.7,txt:'+',col:'#c38bff'});
    if(MYCEL.healThreads&&Math.random()<dt*4&&isVisible(u)){ const a=rand(0,Math.PI*2), r=rand(14,26); G.fx.push({k:'tendril',x:u.x+Math.cos(a)*r,y:u.y+Math.sin(a)*r*0.7+4,tx:u.x,ty:u.y+4,seed:Math.random()*9,t:0.7,max:0.7}); } }
  /* tracks: whatever walks over the mycel presses a dark print into it that slowly fills in again */
  if(MYCEL.tracks&&G.creepAny){ const tr=G.mtracks||(G.mtracks=[]);
    for(const u of G.ents){ if(u.dead||u.kind!=='unit'||!u.moving||u.hidden) continue; u.trkT=(u.trkT||0)-dt; if(u.trkT>0) continue; u.trkT=0.28;
      const k=Math.floor(u.y/TILE)*W+Math.floor(u.x/TILE); if(!(G.creep[k]>CREEP.at)||!G.seen[k]) continue; tr.push({x:u.x+rand(-2,2),y:u.y+u.r*0.4,r:Math.max(3,u.r*0.45),t:MYCEL.trackLife}); }
    for(const t of tr) t.t-=dt; if(tr.length&&tr[0].t<=0) G.mtracks=tr.filter(t=>t.t>0); if(G.mtracks.length>400) G.mtracks.splice(0,G.mtracks.length-400); }
}
function creepAt(x,y){ return G.creep?G.creep[Math.floor(y/TILE)*G.map.w+Math.floor(x/TILE)]||0:0; }
/* the vein network of a nest: branches that wander out from it, grown once (seeded by the nest) and kept on it */
const VEIN_CACHE=new WeakMap();   /* not on the nest itself: the save game stays small */
function mycelVeins(h){ const R=Math.max(3,hiveOpt(h,'creep',CREEP.max))*TILE, c=VEIN_CACHE.get(h); if(c&&c.R===R) return c.out;
  const out=[], rnd=(i)=>{ const x=Math.sin((h.id*97+i)*12.9898)*43758.5453; return x-Math.floor(x); }; let n=0;
  const grow=(x,y,a,len,w,depth)=>{ const pts=[]; for(let s=0;s<len;s++){ a+=(rnd(n++)-0.5)*0.55; x+=Math.cos(a)*5; y+=Math.sin(a)*5*0.85; if(Math.hypot(x-h.x,y-h.y)>R) break; pts.push(x,y);
      if(depth<3&&rnd(n++)<0.07) grow(x,y,a+(rnd(n++)<0.5?0.75:-0.75),(len*0.55)|0,Math.max(1,w-1),depth+1); } if(pts.length>4) out.push({pts,w,ph:rnd(n++)}); };
  for(let i=0;i<MYCEL.branches;i++) grow(h.x,h.y,i/MYCEL.branches*Math.PI*2+rnd(i)*0.6,Math.ceil(R/5),3,0);
  VEIN_CACHE.set(h,{out,R}); return out; }
function drawMycel(now,vx0,vy0,vx1,vy1){ if(!G.creep||!G.creepAny) return; const m=G.map, W=m.w;
  const live=(x,y)=>{ const tx=Math.floor(x/TILE), ty=Math.floor(y/TILE); if(tx<0||ty<0||tx>=W||ty>=m.h) return 0; const k=ty*W+tx; return G.seen[k]?G.creep[k]:0; };
  if(MYCEL.tracks) for(const t of G.mtracks||[]){ if(t.x<vx0||t.x>vx1||t.y<vy0||t.y>vy1) continue; const c=live(t.x,t.y); if(c<0.2) continue;
    ctx.fillStyle=`rgba(24,8,32,${0.55*Math.min(1,t.t/MYCEL.trackLife*1.6)*c})`; ctx.beginPath(); ctx.ellipse(t.x,t.y,t.r,t.r*0.6,0,0,Math.PI*2); ctx.fill(); }
  if(!MYCEL.veins) return;
  for(const h of nests()){ if(h.x<vx0-400||h.x>vx1+400||h.y<vy0-400||h.y>vy1+400) continue;
    for(const v of mycelVeins(h)){ const P=v.pts, n=P.length/2, ph=((now/1000*MYCEL.pulseSpeed+v.ph)%1)*n|0;
      for(let i=0;i<n;i++){ const x=P[i*2], y=P[i*2+1]; if(x<vx0||x>vx1||y<vy0||y>vy1) continue; const c=live(x,y); if(c<0.3) continue;
        ctx.fillStyle=`rgba(42,15,54,${0.85*c})`; ctx.fillRect(Math.round(x)-1,Math.round(y)-1,v.w+1,v.w+1); ctx.fillStyle=`rgba(138,90,166,${0.8*c})`; ctx.fillRect(Math.round(x),Math.round(y),1,1);
        const d=ph-i; if(d>=0&&d<3){ ctx.fillStyle=`rgba(166,255,74,${(0.9-d*0.3)*c})`; ctx.fillRect(Math.round(x)-1,Math.round(y)-1,3,3); } } } } }
function drawCreep(now,vx0,vy0,vx1,vy1){
  if(!G.creep||!G.creepAny||!G.creepCv) return; const m=G.map, W=m.w;   /* (just after loading a saved game the canvas is not made again yet) */
  ctx.imageSmoothingEnabled=true; ctx.drawImage(G.creepCv,0,0,W*TILE,m.h*TILE); ctx.imageSmoothingEnabled=false;
  drawMycel(now,vx0,vy0,vx1,vy1);
  /* veins and pustules on the thicker parts */
  const x0=Math.max(0,Math.floor(vx0/TILE)), y0=Math.max(0,Math.floor(vy0/TILE)), x1=Math.min(W-1,Math.ceil(vx1/TILE)), y1=Math.min(m.h-1,Math.ceil(vy1/TILE));
  for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++){ const k=y*W+x, c=G.creep[k]; if(c<0.35||!G.seen[k]) continue;
    const n=creepNoise(x,y), n2=creepNoise(y+7,x+3), bx=x*TILE, by=y*TILE;
    ctx.fillStyle=`rgba(150,90,170,${0.35*c})`; ctx.fillRect(bx+Math.floor(n2*TILE*0.9),by+Math.floor(n*TILE*0.9),3,2);
    if(n>0.55){ const p=0.5+0.5*Math.sin(now/500+n*20); ctx.fillStyle=`rgba(166,255,74,${(0.25+0.45*p)*c})`; ctx.fillRect(bx+Math.floor(n2*TILE*0.8),by+Math.floor(n*TILE*0.7),3,3);
      ctx.fillStyle=`rgba(120,60,150,${0.7*c})`; ctx.fillRect(bx+Math.floor(n2*TILE*0.8)-1,by+Math.floor(n*TILE*0.7)+3,5,2); } }
}

/* the hypha on the walls beside it (Dec 2026, 2D; in 3D V3_WALL_GLSL and k3Threads do it): up the face, over the top. Painted into a canvas at 16 px a tile,
   again only when the hypha beside a wall changed; glowing dots on top move every frame. Look only. MAPS.<map>.wallHypha:false keeps a map's walls clean. */
const WALL_MYC={ g:null, cv:null, key:'', glow:[] };
function wallMycLevel(x,y,dx,dy){ const m=G.map, X=x+dx, Y=y+dy; if(X<0||Y<0||X>=m.w||Y>=m.h) return 0; const k=Y*m.w+X; return G.seen[k]?G.creep[k]:0; }
function drawWallMycel(now,vx0,vy0,vx1,vy1){ const m=G.map, L=m.struct; if(!L||!L.walls.length&&!(L.furn||[]).length||!G.creep||!G.creepAny||(MAPS[m.id]||{}).wallHypha===false) return; const C=WALL_MYC;
  if(C.g!==G||C.t!==G.creepT&&(C.wait=(C.wait||0)-1)<=0){ C.t=G.creepT; C.wait=20; const lv=[]; let key='';
    for(const w of L.walls){ const q=[[0,1],[0,-1],[1,0],[-1,0]].map(d=>wallMycLevel(w.x,w.y,...d)), c=Math.max(...q,0.8*Math.max(wallMycLevel(w.x,w.y,1,1),wallMycLevel(w.x,w.y,-1,1))); if(c>0.05) lv.push([w,Math.max(q[0],0.7*c),c]); key+=Math.round(Math.max(q[0],0.7*c)*8)+''+Math.round(c*8); }
    const fl=[]; for(const f of L.furn||[]){ if(f.gone){ key+='g'; continue; } let c=0; for(let y=f.y-1;y<=f.y+f.h;y++) for(let q=f.x-1;q<=f.x+f.w;q++) c=Math.max(c,wallMycLevel(q,y,0,0)); if(c>0.05) fl.push([f,c]); key+='f'+Math.round(c*8); }
    if(C.g!==G||key!==C.key){ C.g=G; C.key=key; if(!C.cv) C.cv=document.createElement('canvas'); if(C.cv.width!==m.w*16||C.cv.height!==m.h*16){ C.cv.width=m.w*16; C.cv.height=m.h*16; } const x=C.cv.getContext('2d'); x.clearRect(0,0,C.cv.width,C.cv.height); C.glow=[]; lv.sort((a,b)=>a[0].y-b[0].y); for(const [w,s,t] of lv) paintWallMycel(x,w,s,t,C.glow); for(const [f,c] of fl) paintFurnMycel(x,f,c,C.glow); } }
  if(!C.cv) return; const S=TILE/16, x0=Math.max(0,Math.floor(vx0/S)), y0=Math.max(0,Math.floor(vy0/S)), x1=Math.min(C.cv.width,Math.ceil(vx1/S)), y1=Math.min(C.cv.height,Math.ceil(vy1/S)); if(x1<=x0||y1<=y0) return;
  ctx.drawImage(C.cv,x0,y0,x1-x0,y1-y0,x0*S,y0*S,(x1-x0)*S,(y1-y0)*S);
  for(const g of C.glow){ const X=g[0]*S, Y=g[1]*S; if(X<vx0||X>vx1||Y<vy0||Y>vy1) continue; const p=0.5+0.5*Math.sin(now/520+g[2]*20); ctx.fillStyle=`rgba(166,255,74,${0.2+0.6*p})`; ctx.fillRect(X,Y,3,3); } }
/* over a piece of furniture (_furniture.js), c: the most hypha beside it: it climbs from the foot up and leaves much of the piece in sight */
function paintFurnMycel(x,f,c,glow){ const S=furnSprite(f.k,f.r), W=S.cv.width, X0=Math.round(f.cx*16+S.px), Y0=Math.round(f.cz*16+S.py), foot=Math.round((f.y+f.h)*16), N=structNoise, H=structHash;
  for(let i=0;i<S.A.length;i++){ if(!S.A[i]) continue; const X=X0+i%W, Y=Y0+Math.floor(i/W), e=c*(0.35+1.5*N(X*0.13,Y*0.13,141))-0.62-0.012*Math.max(0,foot-Y)+(H(X,Y,142)-0.5)*0.25, st=Math.abs(N(X*0.19+0.4*N(X*0.3,Y*0.3,143),Y*0.19,144)-0.5)<0.055; if(e<(st?-0.35:0.02)) continue; const n=H(X,Y,145);
    x.fillStyle=st?(n<0.3?'#8a5aa6':'#a878c2'):n<0.2?'#2a1832':n>0.85?'#5e3d70':'#442a52'; x.globalAlpha=st?0.9:Math.min(0.8,0.5+e); x.fillRect(X,Y,1,1); if(!st&&n>0.985) glow.push([X,Y,H(X,Y,146)]); }
  x.globalAlpha=1; }
/* s: the hypha before the face you see, t: the most of it on any side */
function paintWallMycel(x,w,s,t,glow){ const T=16, LF=STRUCT.lift, N=structNoise, H=structHash;
  for(const pc of [...w.pieces].sort((a,b)=>a.z1-b.z1)){ const X0=Math.round(pc.x0*T), X1=Math.round(pc.x1*T), Z1=Math.round(pc.z1*T), ZT=Math.round(pc.z1*T-pc.h*LF), Z0=Math.round(pc.z0*T-pc.h*LF);
    for(let Y=Z0;Y<Z1;Y++) for(let X=X0;X<X1;X++){ const top=Y<ZT, y=top?pc.h:(Z1-Y-0.5)/LF, wa=X/T+(pc.ax?0:Y/T), e=(top?t:s)*(0.55+1.9*N(wa*1.5,w.x+w.y,131))-y*0.85+(H(X,Y,132)-0.5)*0.3; 
      const st=Math.abs(N(X/T*3.1+0.6*N(wa*2,y*2,133),(top?Y/T*3:0),134)-0.5)<0.07; if(e<(st?-0.25:0.02)) continue; const n=H(X,Y,135);
      x.fillStyle=st?(n<0.3?'#8a5aa6':'#a878c2'):n<0.2?'#2a1832':n>0.85?'#5e3d70':'#442a52'; x.globalAlpha=st?0.95:Math.min(0.9,0.55+e); x.fillRect(X,Y,1,1); if(!st&&n>0.988) glow.push([X,Y,H(X,Y,136)]); } }
  x.globalAlpha=1; }

/* ---- the Husk: the turning of a fallen soldier ----
   The hive spits spores on the body, the hypha pulls it half under and it becomes a mound (the Cocoon) that beats like a heart,
   faster and faster until it cracks. What crawls out of it is a Husk, full grown (the Twitcher stage was cut in Nov 2026).
   Only with HUSK.skipShambler off, and always for the creature you steer in The Graft, it is a Shambler first and molts once
   (its skin splits; it takes 50% more damage while it does).
     Shambler: upright, half armour, half flesh · Husk: the final form.
   hp/speed/dmg are shares of the Husk's own numbers. */
const HUSK_STAGES = [
  { name:'Shambler', sprite:'husk2', hp:0.7,  speed:0.9, dmg:0.75, time:8 },
  { name:'Husk',     sprite:'husk',  hp:1,    speed:1,   dmg:1 }
];
const MOLT = { time:1.6, vuln:1.5 };
/* the stage a molt leads to: the Mycelium's own Husks skip the Shambler (HUSK.skipShambler); the creature you steer does not */
function nextStage(u){ return Math.min(HUSK_STAGES.length-1,u.stage+1); }
/* the stage a fresh Husk crawls out of its cocoon in: full grown, or a Shambler (The Graft's creature, or with HUSK.skipShambler off) */
function firstStage(avatar){ return (HUSK.skipShambler&&!avatar)?HUSK_STAGES.length-1:0; }
function huskStage(u,i){ const st=HUSK_STAGES[i], f=u.maxHp?u.hp/u.maxHp:1, base=toughHp(u.type)*G.diff.hp;
  u.stage=i; u.sprite=st.sprite; u.stageName=i<HUSK_STAGES.length-1?st.name:null; u.speedMul=st.speed; u.dmgMul=(G.diff.dmg||1)*st.dmg;
  u.maxHp=base*st.hp; u.hp=Math.min(u.maxHp,Math.max(u.maxHp*f,u.maxHp*0.5)); u.stageT=st.time||0; }
function huskHatched(u,avatar){ u.role='hunt'; const s0=firstStage(avatar); huskStage(u,s0); u.foundT=0; const full=s0===HUSK_STAGES.length-1;
  const vis=isVisible(u); G.fx.push({k:'boom',x:u.x,y:u.y,t:0.6,max:0.6,r:34,col:'#c38bff'}); addDecal(u.x,u.y,18,'rgba(70,30,90,.6)');
  for(let i=0;i<26;i++) G.fx.push({k:'ember',x:u.x+rand(-6,6),y:u.y-6+rand(-6,6),vx:rand(-120,120),vy:rand(-170,-20),t:rand(.5,1.1),max:1.1,col:pick(['#a6ff4a','#c38bff','#7a5a8e','#d23a3a','#eef2f5'])});
  if(vis){ SFX.play('huskborn',u.x,u.y); G.shake=Math.max(G.shake||0,0.3); G.fx.push({k:'text',x:u.x,y:u.y-30,t:1.6,max:1.6,txt:'IT LIVES',col:'#c38bff'}); }
  if(vis&&!G.saidHusk){ G.saidHusk=true; say('Dr. Maas',full?'That thing was one of ours. A Husk: it leaves the hypha now, and it is coming for us.':'That thing was one of ours. It is still changing, safe on the hypha: once it is a full Husk it comes for us. Kill it while it is weak!','alert'); if(full) G.saidHuskFull=true; } }
/* growing up: returns true while it is molting (it stands still and cannot attack) */
function huskGrow(u,dt){
  if(u.molt>0){ u.molt-=dt; u.order={type:'hold'}; u.path=null; u.target=null; u.cd=Math.max(u.cd,0.3);
    if(Math.random()<dt*14) G.fx.push({k:'ember',x:u.x+rand(-8,8),y:u.y-rand(2,20),vx:rand(-40,40),vy:rand(-70,-20),t:0.6,max:0.6,col:pick(['#a6ff4a','#c38bff','#d23a3a'])});
    if(u.molt<=0){ huskStage(u,nextStage(u)); u.order=null; const vis=isVisible(u);
      G.fx.push({k:'boom',x:u.x,y:u.y-6,t:0.45,max:0.45,r:26,col:'#c38bff'}); addDecal(u.x,u.y,12,'rgba(90,40,110,.55)');
      for(let i=0;i<14;i++) G.fx.push({k:'spark',x:u.x,y:u.y-10,vx:rand(-90,90),vy:rand(-120,0),t:0.5,max:0.5,col:pick(['#7a5a8e','#a6ff4a','#5d6f83'])});   /* shed armour and skin */
      const final=u.stage===HUSK_STAGES.length-1;
      if(vis){ SFX.play(final?'huskroar':'crack',u.x,u.y); G.fx.push({k:'text',x:u.x,y:u.y-32,t:1.4,max:1.4,txt:final?'HUSK':HUSK_STAGES[u.stage].name.toUpperCase(),col:final?'#ff5a4f':'#c38bff'}); if(final) G.shake=Math.max(G.shake||0,0.25); }
      if(final){ u.foundT=0; u.hide=null; if(!u.avatar&&G.side!=='swarm'){ u.role='hunt'; u.guardAt=null; u.order=null; }   /* full grown: it leaves the creep and hunts */
        if(vis&&!G.saidHuskFull){ G.saidHuskFull=true; say('Dr. Maas','It has finished turning. A Husk: it leaves the hypha now, and it is coming for us.','alert'); } } }
    return true; }
  if(u.stage<HUSK_STAGES.length-1){ const ready=u.avatar?avatarReady(u,dt):(u.stageT-=dt)<=0;   /* the creature you steer grows by feeding and hiding, not by the clock */
    if(ready){ u.molt=MOLT.time; if(isVisible(u)) SFX.play('molt',u.x,u.y); return true; } }
  return false; }
/* drawn on top of the Husk while it molts: it shakes, its skin glows and the next form pushes through */
function drawMolt(u,x,y,w,h,now){
  const p=1-u.molt/MOLT.time, nx=SPR[HUSK_STAGES[nextStage(u)].sprite], s=u.def.scale||2, nw=nx.w*s, nh=nx.h*s;
  ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=0.25+0.35*Math.abs(Math.sin(now/60));
  ctx.drawImage(u.face>0?SPR[u.sprite].flash:SPR[u.sprite].flashFlip,x,y,w,h); ctx.globalCompositeOperation='source-over';
  ctx.globalAlpha=p*0.85; ctx.drawImage(u.face>0?nx.img:nx.flip,Math.round(u.x-nw/2+rand(-2,2)),Math.round(u.y-nh+4),nw,nh); ctx.globalAlpha=1;
  ctx.strokeStyle=`rgba(195,139,255,${0.5*(1-p)})`; ctx.lineWidth=2; ctx.beginPath(); ctx.ellipse(u.x,u.y+2,10+p*14,(10+p*14)*0.5,0,0,Math.PI*2); ctx.stroke(); }
/* the cocoon a Husk grows in: a heartbeat that speeds up, veins reaching out, then cracks */
function huskCocoonThink(c,dt){ const p=1-c.hatchT/c.hatchMax, period=1.1-0.8*p;
  c.beatT=(c.beatT||0)-dt; if(c.beatT<=0){ c.beatT=period; c.beat=1; if(isVisible(c)){ SFX.play('heartbeat',c.x,c.y); if(p>0.6) SFX.play('crack',c.x,c.y); } }
  c.beat=Math.max(0,(c.beat||0)-dt*4);
  if(p>0.3&&Math.random()<dt*(2+p*10)) G.fx.push({k:'ember',x:c.x+rand(-8,8),y:c.y-rand(4,18),vx:rand(-20,20),vy:rand(-50,-15),t:0.9,max:0.9,col:pick(['#a6ff4a','#c38bff'])}); }
function drawHuskCocoon(c,now){ const p=1-c.hatchT/c.hatchMax, b=c.beat||0;
  const g=ctx.createRadialGradient(c.x,c.y-6,2,c.x,c.y-6,26+p*14); g.addColorStop(0,`rgba(195,139,255,${0.18+0.3*b+0.2*p})`); g.addColorStop(1,'rgba(195,139,255,0)');
  ctx.globalCompositeOperation='lighter'; ctx.fillStyle=g; ctx.fillRect(c.x-42,c.y-48,84,84); ctx.globalCompositeOperation='source-over';
  ctx.strokeStyle=`rgba(80,30,100,${0.7})`; ctx.lineWidth=2;
  for(let i=0;i<6;i++){ const a=i/6*Math.PI*2+c.id, r=(8+p*20)*(0.7+0.3*creepNoise(i,c.id)); ctx.beginPath(); ctx.moveTo(c.x,c.y+4); ctx.quadraticCurveTo(c.x+Math.cos(a+0.5)*r*0.6,c.y+4+Math.sin(a+0.5)*r*0.3,c.x+Math.cos(a)*r,c.y+4+Math.sin(a)*r*0.5); ctx.stroke(); } }
/* the mound (a body pulled under): it swells with each beat, its veins light up, it shakes before it bursts (Dec 2026) */
function drawMound(c,now){ const p=1-c.hatchT/c.hatchMax, b=c.beat||0, a=ARTC.mound, s=1+0.04*b+0.06*p, jx=c.hatchT<1.5?rand(-2,2):0, w=a.width*2*s, h=a.height*2*s;
  drawHuskCocoon(c,now);   /* the glow and the roots reaching out into the hypha */
  ctx.drawImage(a,Math.round(c.x-w/2+jx),Math.round(c.y-h+8),Math.round(w),Math.round(h));
  ctx.strokeStyle=`rgba(166,255,74,${0.25+0.6*b})`; ctx.lineWidth=1;   /* the veins flare on the beat */
  for(let i=0;i<5;i++){ const q=creepNoise(i,c.id), x0=c.x-16+i*8+jx, y0=c.y-2; ctx.beginPath(); ctx.moveTo(x0,y0); ctx.quadraticCurveTo(x0+4,y0-6-q*4,x0+8*q,y0-10-q*3); ctx.stroke(); }
  drawHuskCracks(c); }
/* a body being turned (2D): spores on it, threads crawling over it out of the hypha, then it sinks under a mound that grows */
function drawBodyTurn(b,w,h,now){ const c=b.claim||0, cr=Math.min(1,c/SPIT.crawl), sk=Math.max(0,(c-SPIT.crawl)/(1-SPIT.crawl));
  if(b.spored){ ctx.fillStyle='rgba(166,255,74,.8)'; for(let i=0;i<6;i++){ const q=creepNoise(i,b.id), r=creepNoise(i+9,b.id); ctx.fillRect(Math.round(b.x-w*0.35+q*w*0.7),Math.round(b.y-4+r*5),2,2); } }
  if(sk>0){ ctx.fillStyle=`rgba(46,31,56,${0.55+0.4*sk})`; ctx.beginPath(); ctx.ellipse(b.x,b.y+1,w*0.5,2+sk*7,0,Math.PI,0); ctx.fill(); }
  if(cr>0){ ctx.strokeStyle='rgba(214,203,226,.9)'; ctx.lineWidth=1; const n=Math.ceil(cr*9);
    for(let i=0;i<n;i++){ const q=creepNoise(i,b.id), sd=i%2?1:-1, x0=b.x+sd*(w*0.55+q*6), y0=b.y+3+q*3, k=Math.min(1,cr*9-i), xe=b.x+(q-0.5)*w*0.8, ye=b.y-3-q*3;
      ctx.beginPath(); ctx.moveTo(x0,y0); ctx.quadraticCurveTo((x0+xe)/2,ye-4,x0+(xe-x0)*k,y0+(ye-y0)*k); ctx.stroke(); }
    ctx.fillStyle=`rgba(166,255,74,${0.4+0.4*Math.sin(now/200)})`; for(let i=0;i<n;i+=2){ const q=creepNoise(i,b.id); ctx.fillRect(Math.round(b.x+(q-0.5)*w*0.8),Math.round(b.y-4-q*3),2,1); } } }
function drawHuskCracks(c){ const p=1-c.hatchT/c.hatchMax; if(p<0.55) return; const n=Math.floor((p-0.55)/0.45*6)+1;
  ctx.strokeStyle='#d8ff9a'; ctx.lineWidth=1.5; ctx.globalAlpha=0.6+0.4*(c.beat||0);
  for(let i=0;i<n;i++){ const a=creepNoise(i,c.id)*Math.PI*2, x0=c.x+Math.cos(a)*3, y0=c.y-10+Math.sin(a)*5; ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x0+Math.cos(a)*5+2,y0+Math.sin(a)*4-2); ctx.lineTo(x0+Math.cos(a)*9,y0+Math.sin(a)*7+1); ctx.stroke(); }
  ctx.globalAlpha=1; }
/* the most hives there may be at once on a map: the mission's own hives plus one (at least 3); a mission can set swarm.maxHives */
function hiveMax(){ const c=G.swarm.cfg.maxHives; return c!=null?c:Math.max(3,(G.mission.start.hives||[]).length+1); }
function rooting(){ return G.ents.filter(e=>!e.dead&&e.rootT!=null).length; }
/* The Husk is a warrior. While it is still turning (a Shambler) it stays on the creep of its hive and only fights what comes there;
   full grown, it leaves the creep and hunts (role 'hunt', see swarmThink). Only the creature you steer yourself in The Graft takes root (F).
   When a Husk kills a soldier it screams: the soldiers close by flinch (suppressed). Returns true while it is busy (molting). */
const HUSK_WARRIOR = { stay:true, screamR:3.5, mendAt:0.65, mendDone:0.95, escort:3, escortR:14, escortEvery:12 };   /* mendAt: a Husk that brings a soldier down while below this share of its health goes back to the creep to heal; mendDone: it hunts again from this share.
   escort: a full-grown Husk goes to war with this many Swarm creatures round it (gathered within escortR tiles, the rest hatched from the nest it stands at;
   topped up every escortEvery seconds). */
function founderThink(u,dt){
  if(huskGrow(u,dt)) return true;
  if(u.avatar||G.side==='swarm') return false;   /* yours: you decide */
  if(u.stage!=null&&u.stage<HUSK_STAGES.length-1&&HUSK_WARRIOR.stay) return stayOnCreep(u);
  if(!u.mend&&u.type==='husk'&&u.stage===HUSK_STAGES.length-1&&!u.target&&u.hp<u.maxHp*HUSK_WARRIOR.mendAt&&nests().some(h=>(h.creepR||0)>=1)) u.mend=true;   /* hurt and nothing to fight: back to the creep first */
  if(u.mend) return mendThink(u);
  if(u.type==='husk'&&u.stage===HUSK_STAGES.length-1) huskEscort(u,dt);
  return false; }
/* the thick part of a nest's creep that is closest to u (where a Husk heals best) */
function creepSpot(h,u){ const R=Math.ceil(h.creepR||2), cx=Math.floor(h.x/TILE), cy=Math.floor(h.y/TILE); let best=null, bd=Infinity;
  for(let y=cy-R;y<=cy+R;y++) for(let x=cx-R;x<=cx+R;x++){ if(!walkableT(x,y)||G.block[y*G.map.w+x]) continue; const px=(x+.5)*TILE, py=(y+.5)*TILE;
    if(creepAt(px,py)<0.7) continue; const d=Math.hypot(px-u.x,py-u.y); if(d<bd){ bd=d; best={x:px,y:py}; } }
  return best||spawnSpotToward(h,u); }
/* ---- the Husk's war party ---- */
function escortsOf(u){ return G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.role==='escort'&&e.leader===u); }
function escortFree(e){ return e.kind==='unit'&&!e.dead&&e.faction==='swarm'&&!e.def.founder&&!e.def.boss&&!e.claim&&!e.haul&&!e.tunnel&&!e.avatar
  &&(e.role==='guard'||e.role==='hunt'||e.role==='wave'||!e.role||(e.role==='escort'&&(!e.leader||e.leader.dead))); }
function huskEscort(u,dt){ u.escortT=(u.escortT||0)-dt; if(u.escortT>0) return; u.escortT=HUSK_WARRIOR.escortEvery;
  let need=HUSK_WARRIOR.escort-escortsOf(u).length; if(need<=0) return;
  const free=G.ents.filter(e=>escortFree(e)&&dist(e,u)<HUSK_WARRIOR.escortR*TILE).sort((a,b)=>dist(a,u)-dist(b,u));
  for(const e of free.slice(0,need)){ joinEscort(e,u); need--; }
  /* not enough round it: the nest it stands at hatches the rest */
  const h=nearestOf(u,isNest); if(need>0&&h&&dist(u,h)<((h.creepR||2)+4)*TILE){
    for(let i=0;i<need;i++){ const e=spawnNearBuilding(i%2?'crawler':'drone','swarm',h,u); if(e){ joinEscort(e,u); if(isVisible(e)) G.fx.push({k:'boom',x:e.x,y:e.y,t:0.3,max:0.3,r:14,col:'#a6ff4a'}); } } }
  if(escortsOf(u).length&&isVisible(u)&&!G.saidEscort&&G.side==='corps'){ G.saidEscort=true; say('Dr. Maas','The Husk is not alone: the brood gathers round it like an honour guard. It leads them now.','alert'); } }
function joinEscort(e,u){ e.role='escort'; e.leader=u; e.guardAt=null; e.order=null; e.target=null; e.path=null; e.slot=(escortsOf(u).length*2.1)%(Math.PI*2); }
/* an escort stays round its Husk: it fights what comes close and walks with the Husk otherwise */
function huskEscortThink(e){ const L=e.leader;
  if(!L||L.dead){ e.role='hunt'; e.leader=null; e.order=null; return; }
  if(e.target) return;
  const d=dist(e,L); if(d<2.6*TILE&&!(e.order&&e.order.type==='amove')) return;
  const x=L.x+Math.cos(e.slot||0)*1.5*TILE, y=L.y+Math.sin(e.slot||0)*1.5*TILE, ok=walkableP(x,y), tx=ok?x:L.x, ty=ok?y:L.y;
  if(d>=2.6*TILE&&(!e.order||e.order.type!=='amove'||Math.hypot(e.order.x-tx,e.order.y-ty)>TILE)){ e.order={type:'amove',x:tx,y:ty}; setPath(e,tx,ty); } }
/* a full-grown Husk that is free to hunt (leads a war party) */
function huskHunter(e){ return e.type==='husk'&&!e.dead&&!e.avatar&&!e.mend&&!(e.molt>0)&&e.stage===HUSK_STAGES.length-1; }
/* a wounded Husk that just made a kill goes back to the creep of the nearest hive, heals there (it only fights what comes right up to it)
   and goes hunting again once it is whole. Returns true while it is mending. */
function mendThink(u){
  if(u.hp>=u.maxHp*HUSK_WARRIOR.mendDone){ u.mend=null; u.order=null; u.target=null; u.role='hunt'; u.escortT=0;   /* healed: top up its war party here at the nest */
    if(isVisible(u)) G.fx.push({k:'text',x:u.x,y:u.y-34,t:1.2,max:1.2,txt:'HUNTING',col:'#ff5a4f'}); return false; }
  const h=nearestOf(u,e=>isNest(e)&&(e.creepR||0)>=1);
  if(!h){ u.mend=null; return false; }   /* no creep left anywhere: it fights on */
  if(creepAt(u.x,u.y)>0.5 && dist(u,h)<((h.creepR||2)+0.5)*TILE){   /* on the creep: it stays and heals */
    if(!u.order||u.order.type!=='hold'){ u.order={type:'hold'}; u.path=null; u.target=null; }
    return true; }
  if(!u.order||u.order.type!=='move'){ const s=creepSpot(h,u); u.target=null; u.order={type:'move',x:s.x,y:s.y}; setPath(u,s.x,s.y);
    if(!u.path){ u.mend=null; u.order=null; return false; } }   /* no way back to the creep: it fights on */
  return true; }
/* still turning: it guards the creep of the nearest hive (fights what comes close, but does not chase you off the creep) */
function stayOnCreep(u){ const h=nearestOf(u,isNest); if(!h){ u.role='hunt'; return false; }
  if(u.role!=='guard'||!u.guardAt||Math.hypot(u.guardAt.x-h.x,u.guardAt.y-h.y)>TILE){ u.role='guard'; u.homeHive=u.homeHive||h.id; u.guardAt={x:h.x,y:h.y}; u.order={type:'guard',x:h.x,y:h.y,wait:0}; u.target=null; setPath(u,h.x,h.y); }
  /* off the creep with nothing to fight: back onto it */
  if(creepAt(u.x,u.y)<CREEP.at && !u.target && (!u.order||u.order.type!=='move')){ const a=Math.atan2(u.y-h.y,u.x-h.x), r=Math.min(dist(u,h),3*TILE), x=h.x+Math.cos(a)*r, y=h.y+Math.sin(a)*r;
    u.order={type:'move',x,y}; setPath(u,x,y); }
  if(u.target && creepAt(u.target.x,u.target.y)<CREEP.at && dist(u.target,h)>(CREEP.max*0.8)*TILE){ u.target=null; u.order={type:'guard',x:h.x,y:h.y,wait:0}; setPath(u,h.x,h.y); }   /* it will not follow you out */
  return false; }
function huskScream(u){ if(!u||u.dead) return; const vis=isVisible(u); u.screamAt=G.time;   /* the 3D model acts it out (v3PoseHusk) */
  G.fx.push({k:'boom',x:u.x,y:u.y-14,t:0.5,max:0.5,r:HUSK_WARRIOR.screamR*TILE,col:'#ff5a4f'});
  if(vis){ SFX.play('huskroar',u.x,u.y); G.fx.push({k:'text',x:u.x,y:u.y-34,t:1.2,max:1.2,txt:'SCREAM',col:'#ff5a4f'}); G.shake=Math.max(G.shake||0,0.2); }
  for(const e of G.ents) if(!e.dead&&e.kind==='unit'&&e.faction==='corps'&&!e.downed&&dist(e,u)<HUSK_WARRIOR.screamR*TILE) e.suppressT=Math.max(e.suppressT||0,SQUAD.suppress.time);
  /* wounded after its kill: back to the creep to heal first */
  if(u.type==='husk'&&!u.avatar&&G.side!=='swarm'&&u.stage===HUSK_STAGES.length-1&&!u.mend&&u.hp<u.maxHp*HUSK_WARRIOR.mendAt&&nests().some(h=>(h.creepR||0)>=1)){
    u.mend=true; u.target=null; u.order=null;
    if(vis){ G.fx.push({k:'text',x:u.x,y:u.y-48,t:1.4,max:1.4,txt:'FALLS BACK',col:'#c38bff'});
      if(!G.saidMend){ G.saidMend=true; say('Dr. Maas','It is going back to the hypha to heal. It will come out again for the next one of us. Do not let it get there!','alert'); } } } }
function rootHive(u){
  const s=u.site; u.dead=true; if(G.sel.includes(u)){ G.sel=G.sel.filter(x=>x!==u); G.selDirty=true; }
  const h=makeBuilding('hive','swarm',s.x-1,s.y-1,true);
  h.maxHp=BUILDINGS.hive.hp*HUSK.hiveHp*(G.diff.hiveHp||1); h.hp=h.maxHp*0.6; h.spawnT=5; h.cfg={ guardMax:HUSK.guardMax, offshoot:true }; h.offshoot=true; h.creepR=1;
  G.swarm.founded=(G.swarm.founded||0)+1; if(u.avatar){ h.avatar=true; G.avatar=h; }
  /* nobody may stand inside the new hive */
  for(const e of G.ents){ if(e.dead||e.kind!=='unit') continue; const tx=Math.floor(e.x/TILE), ty=Math.floor(e.y/TILE);
    if(tx>=h.tx&&tx<h.tx+3&&ty>=h.ty&&ty<h.ty+3){ const f=nearestWalkable(tx,ty); if(f){ e.x=(f.x+.5)*TILE; e.y=(f.y+.5)*TILE; e.path=null; } } }
  G.fx.push({k:'boom',x:h.x,y:h.y,t:0.6,max:0.6,r:40,col:'#c38bff'}); addDecal(h.x,h.y,30,'rgba(70,30,90,.5)');
  G.pings.push({x:h.x,y:h.y,t:0,col:'#a6ff4a'}); SFX.play('horn');
  if(G.side!=='swarm') say('Alert','A new hive has grown where the Husk took root.','alert'); G.objDirty=true;   /* playing the Mycelium, the Brood says it itself */
  return h; }
function drawRooting(u,now){
  const p=1-u.rootT/u.rootMax, R=10+p*22;
  ctx.strokeStyle=`rgba(195,139,255,${0.35+0.25*Math.sin(now/180)})`; ctx.lineWidth=2;
  for(let i=0;i<7;i++){ const a=i/7*Math.PI*2+u.id, r=R*(0.7+0.3*creepNoise(i,u.id)); ctx.beginPath(); ctx.moveTo(u.x,u.y+2); ctx.quadraticCurveTo(u.x+Math.cos(a+0.6)*r*0.6,u.y+2+Math.sin(a+0.6)*r*0.35,u.x+Math.cos(a)*r,u.y+2+Math.sin(a)*r*0.55); ctx.stroke(); }
  const y=Math.round(u.y-40), x=Math.round(u.x);
  ctx.fillStyle='#000'; ctx.fillRect(x-15,y-1,30,5); ctx.fillStyle='#c38bff'; ctx.fillRect(x-14,y,Math.round(28*p),3);
  ctx.font='9px Silkscreen, monospace'; ctx.textAlign='center'; ctx.fillStyle='#000'; ctx.fillText('ROOTING',x+1,y-3); ctx.fillStyle='#c38bff'; ctx.fillText('ROOTING',x,y-4); }

/* ---- turning a body (Dec 2026): no eggs and no Grafter any more ----
   A body lies in the hypha of its hive (b.home): the hive spits a glob of spores onto it (a 'sporelob' shot, hiveSpit). Where it
   lands (b.spored), pale threads crawl out of the hypha over the body (b.claim 0 → SPIT.crawl) and pull it half into the ground
   (→ 1, SQUAD.body.infect seconds in all); a soldier standing next to it stops that, and it slowly comes undone. Then the body is a
   Cocoon: a mound of woven threads whose veins beat ever faster (c.mound, bodyTurned), and out of it tears a Husk (a grazer's
   carcass gives a Sporebag). Burn the body, or the mound, before that.
   SPIT: every = seconds between two spits of one hive · fly = seconds the glob flies · crawl = share of the turning the threads
         spend crawling over the body (the rest it sinks) · sink = how deep the body sinks (tiles, 3D) · rise = seconds what tears
         out of a mound takes to rise out of the ground (3D) · riseDepth = how deep it starts (tiles) */
const SPIT = { every:2, fly:0.6, crawl:0.6, sink:0.22, rise:0.9, riseDepth:0.75 };
function hiveSpit(b){ const h=b.home; if(!h||h.dead||b.spitting||G.time<(h.spitAt||0)) return; h.spitAt=G.time+SPIT.every; b.spitting=true; b.spitT=G.time;
  G.shots.push({k:'sporelob',sx:h.x,sy:h.y-18,tx:b.x,ty:b.y-2,t:0,dur:SPIT.fly,faction:'none',splash:0,dmg:0,hive:h.id,body:b});
  if(isVisible(h)) SFX.play('spit',h.x,h.y); }
/* the glob lands on the body: a green splash, and the threads can start */
function sporeLanded(s){ const b=s.body; if(!b) return; b.spitting=false; if(b.dead||!b.home) return; b.spored=true;
  addDecal(b.x,b.y,11,'rgba(110,200,40,.35)');
  for(let i=0;i<14;i++) G.fx.push({k:'spark',x:b.x+rand(-6,6),y:b.y-4,vx:rand(-50,50),vy:rand(-60,-5),t:0.7,max:0.7,col:pick(['#a6ff4a','#cfe8a8','#c38bff'])});
  if(isVisible(b)){ SFX.play('splat',b.x,b.y);
    if(G.side==='corps'&&!G.saidSpit){ G.saidSpit=true; say('Dr. Maas',(b.home.type==='shaft'?'The shaft':'The hive')+' just spat on that body. The hypha is going to pull it under. Burn it, now!','alert'); } } }
/* the body has gone under: a Cocoon, the mound, takes its place (a grazer's carcass gives a Sporebag) */
function bodyTurned(b){ const B=SQUAD.body; b.dead=true;
  for(const e of G.ents) if(e.claim===b){ e.claim=null; e.claimMode=null; e.order=null; }
  const c=makeBuilding('cocoon','swarm',Math.floor(b.x/TILE),Math.floor(b.y/TILE),true); c.x=b.x; c.y=b.y; c.r=10; c.mound=true; c.fauna=b.fauna||undefined; c.face=b.face;
  if(b.fauna){ c.hatchT=c.hatchMax=BUILDINGS.cocoon.hatch; c.hatchType='bloater'; }   /* a grazer becomes a Sporebag */
  else { c.hatchT=c.hatchMax=BUILDINGS.cocoon.hatch*B.huskHatch; c.hatchType='husk'; c.husk=true; }
  if(b.avatar) setAvatar(c);   /* The Graft: your creature grows in the mound */
  if(isVisible(c)){ SFX.play('squelch',c.x,c.y); G.fx.push({k:'boom',x:c.x,y:c.y,t:0.35,max:0.35,r:18,col:'#c38bff'}); } G.stats.cocoons++;
  if(b.fauna&&isVisible(c)&&!G.saidBloat&&G.side==='corps'){ G.saidBloat=true; say('Dr. Maas','They are turning a grazer. What tears out of that mound will be swollen with acid. Kill it at range.','alert'); }
  else if(!b.fauna&&isVisible(c)&&!G.saidInfect&&G.side==='corps'){ G.saidInfect=true; say('Dr. Maas','The hypha has pulled the body under. Whatever tears out of that mound will not be one of the usual ones. Burn it!','alert'); }
  return c; }
/* what tears out of a mound: the mound bursts, torn threads and earth fly, it rises out of the ground (3D, u.emergeAt) */
function moundBurst(c,u){ u.emergeAt=G.time; addDecal(c.x,c.y,17,'rgba(70,40,90,.6)');
  for(let i=0;i<16;i++) G.fx.push({k:'ember',x:c.x+rand(-10,10),y:c.y-rand(0,8),vx:rand(-90,90),vy:rand(-110,-20),t:rand(.5,.9),max:0.9,col:pick(['#5c3e6e','#7d6290','#d6cbe2','#8a7d68'])});
  for(let i=0;i<5;i++) G.fx.push({k:'dust',x:c.x+rand(-10,10),y:c.y+rand(-4,4),t:1.2,max:1.2,r0:4,r1:14,col:'#6e6152'}); }

/* ---------- a hive's death: the last scream ----------
   A burnt hive does not just blow up. For HIVE_DEATH.scream seconds it shakes harder and harder, its heart races,
   it shrieks (green rings) and the last of its brood scuttles away from it (only a picture: they are not units).
   Then it caves in (HIVE_DEATH.fall seconds): it flattens and darkens, dirt flies, and smoke plumes keep rising until
   the end. A picture in G.fx (k:'hivedeath'), drawn by drawHiveDeath (in 3D by v3HiveDeaths); the hive itself is already gone. */
const HIVE_DEATH = { scream:2.6, beat:0.8, fall:0.8, time:4.4, rings:3, brood:7, smoke:12 };   /* beat: the last seconds of the scream are one slow, heavy heartbeat (Dec 2026) */
function hiveDeath(h){ const D=HIVE_DEATH;
  G.fx.push({k:'hivedeath',x:h.x,y:h.y,t:D.time,max:D.time,seed:h.id*7.3,ph:h.id*0.37,id:h.id}); hiveWither(h);   /* its veins go dark, its hypha withers (25c-animations4.js) */
  SFX.play('hivescream',h.x,h.y); }   /* its own sound (02-sound.js), heard farther than others */
function hiveDeathTick(f){ const tt=f.max-f.t;   /* the sound of the cave-in, once */
  if(!f.beatHeard&&HIVE_DEATH.beat>0&&tt>=HIVE_DEATH.scream-HIVE_DEATH.beat){ f.beatHeard=true; SFX.play('heartbeat',f.x,f.y); }   /* its last heartbeat */
  if(!f.fell&&tt>=HIVE_DEATH.scream){ f.fell=true; SFX.play('squelch',f.x,f.y); SFX.play('boom',f.x,f.y); SFX.play('crumble',f.x,f.y);
    for(let i=0;i<14;i++) G.fx.push({k:'ember',x:f.x+rand(-30,30),y:f.y+rand(-10,14),vx:rand(-70,70),vy:rand(-110,-30),t:rand(.5,1),max:1,col:pick(['#5a4632','#d3c3a6','#24182c','#4fae22'])}); } }
const hdRnd=s=>{ s=Math.sin(s*127.1)*43758.5453; return s-Math.floor(s); };
let hdCan=null, hdCtx=null;
function drawHiveDeath(f){ const D=HIVE_DEATH, tt=f.max-f.t, P=PALETTE, S=2;
  if(!G.seen[Math.floor(f.y/TILE)*G.map.w+Math.floor(f.x/TILE)]) return;
  const px=(x,y,col,n=1)=>{ ctx.fillStyle=col; ctx.fillRect(Math.round(x),Math.round(y),S*n,S*n); };
  /* the hive itself: shaking while it screams, then flattening and darkening */
  const fall=Math.min(1,Math.max(0,(tt-D.scream)/D.fall));
  if(fall<1||tt<D.scream+D.fall+0.2){
    if(!hdCan){ hdCan=document.createElement('canvas'); hdCan.width=hdCan.height=48; hdCtx=hdCan.getContext('2d'); }
    const b0=D.scream-(D.beat||0), beat=D.beat>0&&tt>=b0&&tt<D.scream?Math.sin(Math.PI*(tt-b0)/D.beat):0, inBeat=D.beat>0&&tt>=b0&&tt<D.scream;   /* the last, heavy heartbeat */
    hdCtx.globalCompositeOperation='source-over'; hdCtx.clearRect(0,0,48,48); hdCtx.drawImage(hiveFrame(f.ph+(inBeat?b0*3:tt*(tt<D.scream?3:0.5))),0,0);   /* the heart races, then stops for its last beat */
    const dark=Math.min(0.75,tt/D.scream*0.25+fall*0.55); if(dark>0){ hdCtx.globalCompositeOperation='source-atop'; hdCtx.fillStyle=`rgba(10,11,16,${dark})`; hdCtx.fillRect(0,0,48,48); }
    if(beat>0){ hdCtx.globalCompositeOperation='source-atop'; hdCtx.fillStyle=`rgba(180,255,120,${0.35*beat})`; hdCtx.fillRect(0,0,48,48); }
    const sh=tt<b0?Math.min(5,tt*2.8):0, k=Math.floor(tt*30), jx=(hdRnd(f.seed+k)-0.5)*sh, jy=(hdRnd(f.seed+k+50)-0.5)*sh*0.5;
    const sx=(1+0.2*fall)*(tt<b0?1+0.04*Math.sin(tt*30):1+0.14*beat), sy=(1-0.8*fall)*(tt<b0?1+0.06*Math.sin(tt*30):1+0.18*beat), W=48*S;
    ctx.save(); ctx.translate(Math.round(f.x+jx),Math.round(f.y-W/2-4+38*S+jy)); ctx.scale(sx,sy); ctx.drawImage(hdCan,-W/2,-38*S,W,W); ctx.restore(); }   /* it caves in onto the foot of the bulb (row 38) */
  else { ctx.fillStyle='rgba(10,11,16,.7)'; ctx.beginPath(); ctx.ellipse(f.x,f.y+20,30,8,0,0,Math.PI*2); ctx.fill(); }
  /* the shriek: green rings */
  for(let w=0;w<D.rings;w++){ const t=tt-w*0.5; if(t<0||t>0.8||tt>D.scream) continue; const r=16+t*130, a=1-t/0.8;
    ctx.strokeStyle=`rgba(166,255,74,${a})`; ctx.lineWidth=2; ctx.setLineDash([6,6]); ctx.lineDashOffset=w*4; ctx.beginPath(); ctx.ellipse(f.x,f.y-6,r,r*0.7,0,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]); }
  /* the last brood flees */
  for(let n=0;n<D.brood;n++){ const t=tt-0.3-n*0.18; if(t<0||t>2.6) continue; const a=hdRnd(f.seed+n+20)*Math.PI*2, d=24+t*95,
      X=f.x+Math.cos(a)*d, Y=f.y+16+Math.sin(a)*d*0.6, leg=Math.floor(tt*12+n)%2;
    ctx.globalAlpha=Math.min(1,(2.6-t)*2); px(X-2,Y-2,P.k,2); px(X-4,Y+leg*2,P.k); px(X+2,Y+(1-leg)*2,P.k); px(X,Y-4,P.p); ctx.globalAlpha=1; }
  /* smoke plumes rise from the start to the end */
  for(let n=0;n<D.smoke;n++){ const t=tt-0.3-n*0.22; if(t<0||t>2.2) continue; const X=f.x+(hdRnd(f.seed+n)-0.5)*56+Math.sin(t*3+n)*5, Y=f.y+6-t*46, r=4+t*9;
    ctx.fillStyle=`rgba(140,140,150,${Math.max(0,0.55-t*0.25)})`; ctx.beginPath(); ctx.arc(X,Y,r,0,Math.PI*2); ctx.fill(); }
}
