'use strict';
/* ---------- 2i4. the doors of a town (Dec 2026) ----------
   Doorways are tiles D in a wall (structDoors in js/content/maps/_structures.js → m.struct.doors): a sliding door between hab panels, a roller
   shutter between concrete. They need current: every door, street lamp (furniture 'streetlamp') and window belongs to the nearest generator, and when
   that starts, the current runs through the streets from there (G.townOn: since when each generator runs).
   Without current a door stands ajar: everyone gets through, bullets and sight too, and whoever passes shoves it open.
   With current it is shut: it stops bullets and sight like a wall. It opens for everyone but the Brood, and falls shut behind them. The Brood stays out,
   but whatever is inside always gets out (it opens from the inside), and a Brute rams it down in DOORS.rams blows: then it stays open for good.
   A few sliding doors are jammed (q.jam, DOOR_JAM): never shut. G.doors = the state per door (saved): open 0–1, pow, shut, hits, hitAt, broken, brokeAt,
   from (the side the blow came from). DRT = what is worked out from the map: which door a tile belongs to, which room a tile lies in (rooms = what
   the doors shut off from the rest of the map), which generator feeds what. 2D here, 3D in 33m-view3d-doors.js.
   MOVER: whose way is being looked for (path) or who takes a step; findPath and moveBy fill it for the Brood, so a shut door stops only them. */
const DOORS = {
  reach:1.9, beside:1.15,                       /* a door opens for someone whose way leads through it within reach tiles, or who moves within beside tiles of it */
  open:1.7, close:1.4, hold:0.6,                /* how fast it opens and shuts (whole doors a second), how long it waits before it shuts */
  ajar:0.3,                                     /* without current: how far it stands open, about */
  rams:3, ramEvery:1.15, detour:9,              /* a Brute: blows to break it, seconds between two, how many tiles it would rather walk round */
  spread:0.09, flicker:0.9,                     /* the current: seconds per tile from the generator, how long a lamp flickers before it burns */
  lampR:3.4, lampGlow:0.3, windowGlow:0.4 };    /* 2D: how far a street lamp shines (tiles), how bright, how bright the windows */
const MOVER={ u:null, path:false };
let DRT=null;
const isRammer=u=>!!(u.def&&(u.def.heavyTurn||u.def.boss));
const doorAjar=q=>DOORS.ajar*(0.5+structHash(q.x,q.y,92));
function doorsInit(){ const L=G.map.struct, qs=L&&L.doors||[]; DRT=null; G.townOn={}; G.doors=qs.length?qs.map(q=>({ open:doorAjar(q), pow:false, shut:false, hits:0, broken:false })):null; G.map._sight=null; }
/* after loading: a save from before the doors keeps the fresh ones */
function doorsSync(){ const n=((G.map.struct||{}).doors||[]).length; DRT=null; G.map._sight=null; if(!G.townOn||(G.doors?G.doors.length:0)!==n) doorsInit(); }
function doorRT(){ if(!G||!G.doors) return null; if(DRT&&DRT.src===G.doors) return DRT; const m=G.map, W=m.w, N=W*m.h, qs=m.struct.doors, at=new Int16Array(N).fill(-1), room=new Int16Array(N).fill(-1), sizes=[], rooms=[];
  qs.forEach((q,i)=>{ for(let j=0;j<q.n;j++) at[(q.y+(q.ax?0:j))*W+q.x+(q.ax?j:0)]=i; });
  for(let s=0;s<N;s++){ if(room[s]>=0||!m.walk[s]||at[s]>=0) continue; const id=sizes.length, st=[s]; let n=0; room[s]=id; while(st.length){ const k=st.pop(); n++; for(const d of [1,-1,W,-W]){ const j=k+d; if(j<0||j>=N||room[j]>=0||!m.walk[j]||at[j]>=0||(d===1&&j%W===0)||(d===-1&&k%W===0)) continue; room[j]=id; st.push(j); } } sizes.push(n); }
  const out=sizes.indexOf(Math.max(...sizes)), map=sizes.map(()=>0);   /* 0 = out of doors; a pocket without a door counts as that too */
  qs.forEach((q,i)=>{ for(const sd of [-1,1]) for(let j=0;j<q.n;j++){ const X=q.x+(q.ax?j:sd), Y=q.y+(q.ax?sd:j), r=X<0||Y<0||X>=W||Y>=m.h?-1:room[Y*W+X]; if(r<0||r===out) continue; if(!map[r]){ map[r]=rooms.length+1; rooms.push([]); } const L=rooms[map[r]-1]; if(!L.includes(i)) L.push(i); } });
  for(let k=0;k<N;k++) room[k]=room[k]<0?0:map[room[k]];
  for(const f of m.furn||[]) for(const [x,y] of f.tiles) for(const [X,Y] of f.tiles.flatMap(([a,b])=>[[a,b+1],[a,b-1],[a+1,b],[a-1,b]])) if(!room[y*W+x]&&m.walk[Y*W+X]) room[y*W+x]=room[Y*W+X];   /* what stands in a piece of furniture (the egg in the shrine) is in that room too */
  const things=[...qs.map(q=>({x:q.cx,z:q.cz,s:q.x*7+q.y})), ...(m.furn||[]).filter(f=>f.k==='streetlamp').map(f=>{ const [x,z]=furnAt(f,STREETLAMP.x,STREETLAMP.z); return {x,z,s:f.x*5+f.y*3+1,lamp:f}; }), ...m.struct.walls.filter(w=>w.win).map(w=>({x:w.x+0.5,z:w.y+0.5,s:w.x*3+w.y*11,win:w}))];
  return DRT={ src:G.doors, qs, at, room, rooms, W, things, doors:things.slice(0,qs.length), lamps:things.filter(o=>o.lamp), wins:things.filter(o=>o.win), gens:'', byId:null }; }
/* ---- who may pass ---- */
const doorShutAt=k=>{ const R=doorRT(); if(!R) return false; const i=R.at[k]; return i>=0&&G.doors[i].shut; };
function doorBars(k){ const R=doorRT(); if(!R) return false; const i=R.at[k]; if(i<0||!G.doors[i].shut) return false; const u=MOVER.u; if(MOVER.path&&isRammer(u)) return false; const r=doorRoom(u.x,u.y); return !(r>0&&R.rooms[r-1].includes(i)); }
function doorCost(k){ if(!isRammer(MOVER.u)) return 0; const R=doorRT(); if(!R) return 0; const i=R.at[k]; return i>=0&&G.doors[i].shut?DOORS.detour:0; }
function pathFor(u,x,y,raw){ if(!G.doors||u.faction!=='swarm') return findPath(u.x,u.y,x,y,raw); MOVER.u=u; MOVER.path=true; try{ return findPath(u.x,u.y,x,y,raw); } finally{ MOVER.u=null; } }
function doorRoom(x,y){ const R=doorRT(); if(!R) return 0; const tx=Math.floor(x/TILE), ty=Math.floor(y/TILE); return tx<0||ty<0||tx>=R.W||ty>=G.map.h?0:R.room[ty*R.W+tx]; }
function roomLocked(e){ const r=doorRoom(e.x,e.y); return r>0&&doorRT().rooms[r-1].every(i=>G.doors[i].shut); }
/* is e safe from u: in a room with every door shut, and u neither in there nor a Brute? */
const lockedAway=(u,e)=>!!G.doors&&u.faction==='swarm'&&!isRammer(u)&&roomLocked(e)&&doorRoom(u.x,u.y)!==doorRoom(e.x,e.y);
/* ---- the current ---- */
function townGen(o){ const R=doorRT(); return R&&R.byId&&o.g!=null?R.byId.get(o.g):null; }
function townTick(R){ const gens=G.ents.filter(e=>!e.dead&&e.def&&e.def.generator), key=gens.map(e=>e.id).join(); G.townOn=G.townOn||{};
  if(R.gens!==key||!R.byId){ R.gens=key; R.byId=new Map(gens.map(e=>[e.id,e])); for(const o of R.things){ let b=null, bd=1e9; for(const e of gens){ const d=Math.hypot(e.x/TILE-o.x,e.y/TILE-o.z); if(d<bd){ bd=d; b=e; } } o.g=b?b.id:null; o.wait=bd*DOORS.spread+hash2(o.s,1,8)*0.25; } }
  for(const e of gens){ if(e.powered&&G.townOn[e.id]==null){ G.townOn[e.id]=G.time; if(G.time>1) SFX.play('townHum',e.x,e.y); } else if(!e.powered&&G.townOn[e.id]!=null) delete G.townOn[e.id]; } }
/* how much light a thing of the town gives now: 0–1 */
function townLit(o){ const e=townGen(o); if(!e) return 0; const on=G.townOn[e.id]; if(on==null) return e.flickT>0&&hash2(Math.floor(G.time*15),o.s,5)>0.55?0.8:0; const a=G.time-on-o.wait; if(a<0) return 0; return a<DOORS.flicker?(hash2(Math.floor(a*16),o.s,4)>0.45?0.9:0.08):1; }
/* ---- every step ---- */
/* the door someone's way leads through within reach tiles, or -1 */
function doorAhead(R,u,reach){ if(!u.path||u.pi>=u.path.length) return -1; let x=u.x, y=u.y, left=reach*TILE, k=u.pi; while(left>0&&k<u.path.length){ const w=u.path[k], dx=w.x-x, dy=w.y-y, d=Math.hypot(dx,dy), n=Math.ceil(Math.min(d,left)/8);
    for(let i=1;i<=n;i++){ const q=Math.min(1,i*8/(d||1)), X=Math.floor((x+dx*q)/TILE), Y=Math.floor((y+dy*q)/TILE), a=X<0||Y<0||X>=R.W||Y>=G.map.h?-1:R.at[Y*R.W+X]; if(a>=0) return a; } left-=d; x=w.x; y=w.y; k++; } return -1; }
function doorsTick(dt){ const R=doorRT(); if(!R) return; townTick(R); const S=G.doors, want=new Uint8Array(S.length), W=R.W;
  for(const u of G.ents){ if(u.kind!=='unit'||u.dead||u.hidden) continue; const tx=Math.floor(u.x/TILE), ty=Math.floor(u.y/TILE); if(tx<0||ty<0||tx>=W||ty>=G.map.h) continue; const here=R.at[ty*W+tx]; if(here>=0) want[here]=1; if(u.downed) continue;
    const r=R.room[ty*W+tx], may=i=>u.faction!=='swarm'||!S[i].shut||r>0&&R.rooms[r-1].includes(i), a=doorAhead(R,u,DOORS.reach); if(a>=0&&may(a)) want[a]=1;
    if(u.moving&&u.faction!=='swarm'&&!u.path) for(let i=0;i<S.length;i++){ const q=R.qs[i]; if(Math.abs(u.x/TILE-q.cx)<(q.ax?q.n/2:DOORS.beside)&&Math.abs(u.y/TILE-q.cz)<(q.ax?DOORS.beside:q.n/2)) want[i]=1; } }   /* marching in a formation: no path of his own */
  let turned=false;
  S.forEach((D,i)=>{ const q=R.qs[i], was=D.shut, o0=D.open; D.pow=townLit(R.doors[i])>=1; if(D.broken){ D.open=1; D.shut=false; }
    else if(!D.pow){ D.hold=0; D.open=want[i]?Math.min(0.92,D.open+dt*DOORS.open*0.7):Math.max(D.open,Math.min(doorAjar(q),D.open+dt*0.5)); D.shut=false; }   /* shoved open by hand, and it stays like that */
    else if(q.jam){ D.open=want[i]?Math.min(1,D.open+dt*DOORS.open):D.open+(doorAjar(q)-D.open)*Math.min(1,dt*2); D.shut=false; }
    else { if(want[i]) D.hold=DOORS.hold; else D.hold=Math.max(0,(D.hold||0)-dt); D.open=clamp(D.open+dt*(D.hold>0?DOORS.open:-DOORS.close),0,1); D.shut=D.open<0.45;
      const dir=Math.sign(D.open-o0); if(dir&&dir!==D.dir&&G.time>1&&G.vis[q.y*W+q.x]) SFX.play(q.k==='V'?'doorSlide':'doorRoll',q.cx*TILE,q.cz*TILE); D.dir=dir; }
    if(was!==D.shut) turned=true; });
  if(turned){ G.map._sight=null; G.fogT=0; } }
/* ---- the Brute ---- */
/* its way leads through a shut door right in front of it: it throws itself against it. true = it is busy with that */
function doorRam(u,dt){ if(!G.doors||!isRammer(u)) return false; const R=doorRT();
  if(!u.ram){ const i=doorAhead(R,u,u.r/TILE+0.75); if(i<0||!G.doors[i].shut) return false; const r=doorRoom(u.x,u.y); if(r>0&&R.rooms[r-1].includes(i)) return false; u.ram={ i, t:DOORS.ramEvery*0.45 }; }
  const D=G.doors[u.ram.i], q=R.qs[u.ram.i], X=q.cx*TILE, Y=q.cz*TILE; if(!D||!D.shut||Math.hypot(u.x-X,u.y-Y)>3*TILE||doorAhead(R,u,u.r/TILE+1.6)!==u.ram.i){ u.ram=null; return false; }
  u.ram.t+=dt; u.stuckT=0; if(Math.abs(X-u.x)>2) u.face=X>u.x?1:-1; if(u.def.heavyTurn) heavyTurn(u,q.ax?(Y>u.y?0:Math.PI):(X>u.x?Math.PI/2:-Math.PI/2),dt);
  if(u.ram.t>=DOORS.ramEvery){ u.ram.t=0; u.lunge=0.22; D.hits=(D.hits||0)+1; D.hitAt=G.time; D.from=q.ax?(u.y>Y?1:-1):(u.x>X?1:-1); const seen=G.vis[q.y*R.W+q.x], last=D.hits>=DOORS.rams;
    if(last){ D.broken=true; D.brokeAt=G.time; D.shut=false; D.open=1; u.ram=null; G.map._sight=null; G.fogT=0; }
    SFX.play(last?'doorBreak':'doorRam',X,Y); if(seen){ G.shake=Math.max(G.shake||0,last?0.35:0.18); debrisBurst(X,Y,last?16:6,['#8d979f','#6b7580','#7a4a2c','#c07a2c'],last?130:80); if(!last) G.fx.push({k:'spark',x:X,y:Y-14,vx:rand(-60,60),vy:rand(-80,0),t:0.35,max:0.35,col:'#ffe2a8'}); } }
  return true; }
/* ---------- the 2D picture ---------- */
/* how the leaves of a jammed door stand at time t: [left, right] open 0–1, and how long ago they last banged (s) */
function doorJam(q,t){ const k=(t+q.x*0.7)%2.65, l=k<0.9?0.22+0.5*k/0.9:k<1.5?0.72:k<1.75?0.72-0.5*Math.pow((k-1.5)/0.25,2):0.22+0.06*Math.abs(Math.sin((k-1.75)*16))*Math.exp(-(k-1.75)*5); return { l, r:0.12, bang:k>1.75?k-1.75:9 }; }
/* one door, T pixels a tile, from above and a little from the front like the walls: q its place, D its state, lit 0–1, t seconds */
function drawDoor2D(c,q,D,T,t,lit){ const u=T/16, LF=STRUCT.lift*u, slide=q.k==='V', X=(q.ax?q.x:q.x+0.5)*T, Z=(q.ax?q.y+0.5:q.y)*T, len=q.n*T, H=1.45*LF, R=(a,b,w,h,col)=>{ c.fillStyle=col; c.fillRect(Math.round(a),Math.round(b),Math.max(1,Math.round(w)),Math.max(1,Math.round(h))); };
  const jm=q.jam&&D.pow&&!D.broken&&D.open<0.6?doorJam(q,t):null, ol=jm?jm.l:D.open, or=jm?jm.r:D.open, dent=D.broken?0:Math.min(2,D.hits||0), kick=D.hitAt!=null&&t-D.hitAt<0.25?Math.sin((t-D.hitAt)*50)*1.2*u:0, lamp=D.broken||lit<0.5?'#5a2018':D.pow&&!q.jam?(D.open>0.05?'#7dffb0':'#ffb050'):Math.floor(t*4)%2?'#ff4a36':'#5a2018';
  const face=slide?'#7f8a93':'#77746c', hi=slide?'#a3adb5':'#97948a', dk='#14171b', half=len/2;
  if(D.broken&&D.from){ const s=-D.from, k=Math.min(1,(t-(D.brokeAt||0))/0.5); for(const a of [-1,1]){ const L=half*0.82, w=0.95*T*k; c.save(); c.translate(q.cx*T+(q.ax?a*half*0.48:s*w*0.62),q.cz*T+(q.ax?s*w*0.62:a*half*0.48)); c.rotate((q.ax?0:Math.PI/2)+a*0.12); R(-L/2-u,-w/2-u,L+2*u,w+2*u,dk); if(slide){ R(-L/2,-w/2,L,w,'#6d767e'); R(-L/2,-w*0.08,L,2*u,'#a8662c'); R(-L/2,-w/2,L,u,hi); } else for(let i=0;i<w/(2*u);i++) R(-L/2+hash2(i,q.x,3)*2*u,-w/2+i*2*u,L,1.2*u,i%2?'#6d6a62':'#8d8a80'); c.restore(); } }
  if(q.ax){ const F=Z+2.4*u, top=F-H;
    if(!D.broken){ if(slide) for(const [a,o] of [[-1,ol],[1,or]]){ const w=half*(1-0.9*o)-u; if(w<1) continue; const x0=a<0?X+u:X+len-u-w; R(x0,top+kick*(a>0?1:0.4),w,H,dk); R(x0,top+u,w,H-2*u,face); R(x0,top+H*0.42,w,1.5*u,'#c07a2c'); const e=a<0?x0+w-1.5*u:x0; R(e,top+u,1.5*u,H-2*u,'#c9a23a'); if(w>5*u){ R(a<0?x0+w-6*u:x0+3*u,top+2.5*u,3*u,2*u,lit>0.5?'#ffe2a8':'#1a2024'); if(dent) R(x0+w*0.4,top+H*0.6,3*u*dent,2*u,'#4c545b'); } }
      else { const h=H*(1-0.92*D.open); R(X+u,top+kick,len-2*u,h,dk); for(let y=0;y<h-u;y+=2*u) R(X+u,top+y+kick,len-2*u,1.2*u,y%(4*u)?face:hi); R(X+u,top+h-1.5*u+kick,len-2*u,1.5*u,'#c9a23a'); if(dent) R(X+len*0.35,top+h*0.5,4*u*dent,2*u,'#4a4841'); } }
    for(const x of [X-1.5*u,X+len-1.5*u]){ R(x-u,top-2*u,5*u,H+3*u,dk); R(x,top-u,3*u,H+u,'#59636d'); R(x,F-3*u,3*u,2*u,'#c9a23a'); }
    R(X-2.5*u,top-6*u,len+5*u,5.5*u,dk); R(X-1.5*u,top-5*u,len+3*u,2.6*u,slide?'#8b959d':'#8a877e'); R(X-1.5*u,top-2.4*u,len+3*u,1.2*u,'#454d55'); R(X+half-1.5*u,top-2.6*u,3*u,1.6*u,lamp); }
  else { const y0=Z-H, w=slide?2.4*u:3*u;   /* a wall running away from you: the leaves seen from above, up at their own height */
    if(!D.broken){ if(slide) for(const [a,o] of [[-1,ol],[1,or]]){ const h=half*(1-0.9*o)-u; if(h<1) continue; const b=a<0?y0+u:y0+len-u-h; R(X-w/2-u,b+kick*0.6,w+2*u,h,dk); R(X-w/2,b,w,h,face); const e=a<0?b+h-1.5*u:b; R(X-w/2,e,w,1.5*u,'#c9a23a'); }
      else if(D.open<0.9){ R(X-w/2-u,y0,w+2*u,len,dk); for(let y=0;y<len-u;y+=2*u) R(X-w/2,y0+y,w,1.2*u,D.open>0.4?'#5b5952':y%(4*u)?face:hi); } }
    for(const y of [y0-1.5*u,y0+len-2*u]){ R(X-4*u,y-u,8*u,5*u,dk); R(X-3*u,y,6*u,3*u,'#7b868f'); } R(X-4*u,y0+len+2*u,8*u,H-1*u,dk); R(X-3*u,y0+len+2*u,6*u,H-2*u,'#59636d'); R(X-1.5*u,y0+len+3*u,3*u,1.6*u,lamp); }
  if(jm&&jm.bang<0.35) for(let i=0;i<5;i++){ const a=hash2(i,q.x,7)*6.28, k=jm.bang*(14+20*hash2(i,q.y,8))*u; R(q.cx*T+Math.cos(a)*k,q.cz*T-(q.ax?H*0.8:H)+Math.sin(a)*k*0.6+jm.bang*jm.bang*60*u,1.3*u,1.3*u,i%2?'#ffd48a':'#ffffff'); } }
function drawDoors(now,vx0,vy0,vx1,vy1){ const R=doorRT(); if(!R) return; R.qs.forEach((q,i)=>{ const x=q.cx*TILE, y=q.cz*TILE; if(x>vx0&&x<vx1&&y>vy0&&y<vy1) drawDoor2D(ctx,q,G.doors[i],TILE,G.time,townLit(R.doors[i])); }); }
function townGlow(c,x,y,r,col,a){ const g=c.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,`rgba(${col},${a})`); g.addColorStop(0.5,`rgba(${col},${a*0.35})`); g.addColorStop(1,`rgba(${col},0)`); c.fillStyle=g; c.fillRect(x-r,y-r,r*2,r*2); }
/* one burning street lamp: the bulb and the pool of light under it ('lighter' is on) */
function drawLampLight2D(c,x,z,T,a){ const LF=STRUCT.lift*T/16; townGlow(c,x*T,z*T,DOORS.lampR*T,'255,210,138',DOORS.lampGlow*a); townGlow(c,x*T,(z*T)-STREETLAMP.y*LF,0.55*T,'255,240,205',0.9*a); }
function drawWindowLight2D(c,w,T,a){ const u=T/16, LF=STRUCT.lift*u, ax=!!w.runs[0].v[0], x=(w.x+0.5)*T, y=(w.y+0.5)*T-0.93*LF+(ax?2.4*u:0); if(ax){ c.fillStyle=`rgba(255,205,130,${0.75*a})`; c.fillRect(x-4*u,y-2.2*u,3.4*u,4.4*u); c.fillRect(x+0.6*u,y-2.2*u,3.4*u,4.4*u); } townGlow(c,x,y+(ax?3*u:0),0.95*T,'255,200,125',DOORS.windowGlow*a); }
function drawTownLights(now,vx0,vy0,vx1,vy1){ const R=doorRT(); if(!R) return; const pad=DOORS.lampR*TILE; for(const o of R.things){ const x=o.x*TILE, y=o.z*TILE; if(x<vx0-pad||x>vx1+pad||y<vy0-pad||y>vy1+pad) continue; const a=townLit(o); if(a<0.05) continue; if(o.lamp) drawLampLight2D(ctx,o.x,o.z,TILE,a); else if(o.win) drawWindowLight2D(ctx,o.win,TILE,a); } }
