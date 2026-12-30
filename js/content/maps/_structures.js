'use strict';
/* Structures (Dec 2026), shared by the game and the Map Editor: what is left of the people who built Kappa Station.
   Drawn into a map like any tile; each piece looks at its neighbours and takes its own shape.
     L  low pipe run: three lines on concrete saddles, knee-high. Blocks the way, gives cover, bullets and sight pass over it.
     H  high pipe run: the same on steel trestles. Soldiers and the Mycelium's Brood walk under it; no cover.
     X  a broken stretch of pipe run: torn-off ends, a piece lying in the dust, a leak. Takes the height of its neighbours
        (high only when every pipe next to it is high): low blocks, high does not.
     M  Pressure Manifold, 2×2 (draw all four tiles). A run that ends against it gets a flanged coupling at its own height.
     Z  Ruptured Main, 3×1 lying or 1×3 standing (draw all three tiles). Blocks, gives cover.
     G  Twin Bullet Tanks, gas storage (2×2, draw all four tiles), U the same torn open: one tank split and rolled off its saddles,
        the walkway sagging, the other frosted and leaking. A run that ends against it gets a FILL LINE coupling with a valve.
        Taller than a soldier: blocks the way, bullets and sight, and gives cover, like a wall.
     V  hab wall panel (a double steel pressure hull)    K  reinforced concrete wall. Walls join each other (V to K too) into straight
        stretches, corners and T's; a loose end is broken off. Walls block the way, bullets and sight, and give cover.
        A wall that ends against rock (# ^ * %) or a crater rim ()) is built onto it: it runs on into the rock, with boulders packed round
        the joint, so the rock is part of the wall. Rock right beside a wall gets a bank of stones against it (Dec 2026).
     v  a hab wall panel that fell over    x  a concrete wall that fell over (Dec 2026). Everyone walks over them; no cover, nothing is blocked.
        They lie in the line of the wall they stood in and fall away from a crater close by. One character per tile of wall, like V and K.
     D  a doorway in a wall (Dec 2026): one to three tiles in the line of the wall, a wall at both ends. Between hab panels it holds a sliding door,
        between concrete a roller shutter; a few sliding doors are jammed (DOOR_JAM). The walls run on into it, so they do not break off there.
        Who may pass, power and the Brute's ram: js/engine/10d-doors.js. L.doors lists them: x,y the first tile, n tiles, ax lying (true) or standing,
        k the kind of wall, cx,cz the middle, jam. The windows (w.win) light up with the doors when a generator runs.
   Low and high runs join where one of them runs in line with the joint (a ramp climbs inside the low tile); two runs side by
   side at different heights stay apart. Two runs of the same height side by side become one: leave a tile between them.
   A run that ends against rock goes into the rock; a loose low end dives into the ground, a loose high end gets blind flanges.
   Nothing here can be destroyed and the Brood never attacks it: it is part of the map, like rock.
   The layout (structLayout) is pure numbers: the 2D picture (structPaint, here) and the 3D models (33g-view3d-structures-kit.js)
   are both made from it, so they always match. Changes show on the next map load. */
const STRUCT = {
  low:0.34, high:1.62,   /* pipe heights in tiles (a soldier is about 1.17 tiles tall) */
  lift:7,                /* 2D: pixels a thing is drawn higher per tile of height (16 px a tile) */
  walls:{ panel:1.6, concrete:1.05 },   /* wall heights (tiles); the concrete top wanders round its height */
  grit:{ every:9, life:2.6, grains:26, size:0.062 },   /* grit trickling from broken tops: seconds between two falls at one spot, how long one lasts, grains in it, their size (tiles) */
  sparks:{ every:4.5, n:10 },                          /* torn cables: about every so many seconds a crackle, sparks per flash */
  lampGap:7,                                           /* emergency lamps on hab walls stand at least this far apart (tiles); 0 = none */
  vapour2d:{ puffs:5, every:2.6, size:9 }   /* 2D: the vapour over leaks (structFx2D): puffs per leak at a time, seconds a puff lives, its size in px (×2.5 over torn gas tanks) */
};
const STRUCT_CH = { L:1, H:1, X:1, M:1, Z:1, V:1, K:1, G:1, U:1, v:1, x:1, D:1 };
const STRUCT_FALLEN = { v:'V', x:'K' };   /* fallen walls: walkable, nothing is built on them */
/* the lines keep their side through every bend, as real pipework does: a line you follow never changes colour at a joint.
   Where a run starts (at a junction box, a loose end, or the first tile of a closed loop) the rusty main lies north or west,
   so the lines going straight through a junction box line up on both sides of it (Dec 2026). */
const STRUCT_LANES = [ {o:-0.2, r:0.14, dy:0, k:'rust'}, {o:0.19, r:0.12, dy:0, k:'jacket'}, {o:0, r:0.05, dy:-0.19, k:'gas'} ];
const STRUCT_DV = { E:[1,0], W:[-1,0], S:[0,1], N:[0,-1] }, STRUCT_OPP = { E:'W', W:'E', N:'S', S:'N' }, STRUCT_DIRS = ['N','E','S','W'];
const structPipe=c=>c==='L'||c==='H'||c==='X', structWallCh=c=>c==='V'||c==='K', structRock=c=>c==='#'||c==='^'||c==='*'||c==='%';
function structHash(x,y,k){ let h=(x*374761393+y*668265263+(k|0)*982451653)|0; h=Math.imul(h^(h>>>13),1274126177); return ((h^(h>>>16))>>>0)/4294967296; }
const DOOR_JAM=0.09;   /* the share of sliding doors that is broken: keeps trying to shut and never does */
function structDoors(at,w,h){ const out=[], done=new Set(), W=structWallCh; for(let y=0;y<h;y++) for(let x=0;x<w;x++){ if(at(x,y)!=='D'||done.has(x+','+y)) continue;
    const len=(dx,dy)=>{ let n=1; while(at(x+dx*n,y+dy*n)==='D') n++; return n; }, a=len(1,0), b=len(0,1), ax=a>1||b===1&&(W(at(x-1,y))||W(at(x+1,y))), n=ax?a:b;
    for(let i=0;i<n;i++) done.add(ax?(x+i)+','+y:x+','+(y+i)); const k=[at(ax?x-1:x,ax?y:y-1),at(ax?x+n:x,ax?y:y+n)].find(W)||'V';
    out.push({x,y,n,ax,k,cx:x+(ax?n/2:0.5),cz:y+(ax?0.5:n/2),jam:k==='V'&&structHash(x,y,91)<DOOR_JAM}); } return out; }
/* is this structure tile walkable? get(x,y) gives the raw character */
function structWalk(get,x,y){ const c=get(x,y); if(c==='H') return 1; if(c!=='X') return 0;
  const ns=STRUCT_DIRS.map(d=>get(x+STRUCT_DV[d][0],y+STRUCT_DV[d][1])).filter(c=>c==='H'||c==='L'); return ns.length&&ns.every(c=>c==='H')?1:0; }

/* smooth noise, 0–1 */
function structNoise(x,y,s){ const i=Math.floor(x), j=Math.floor(y), f=x-i, g=y-j, a=f*f*(3-2*f), b=g*g*(3-2*g), H=structHash; return (H(i,j,s)*(1-a)+H(i+1,j,s)*a)*(1-b)+(H(i,j+1,s)*(1-a)+H(i+1,j+1,s)*a)*b; }
/* how high a wall stands at s tiles from the middle of its tile, along the stretch r (W.runs); k: the layer of a hab wall (its two skins and the foam tear differently) */
const structConcTop=(X,Z)=>Math.min(STRUCT.walls.concrete+0.45, STRUCT.walls.concrete-0.33+0.75*structNoise(X*0.9+3,Z*0.9+7,1)+0.26*structNoise(X*3.1,Z*3.1,2)+0.05*structNoise(X*11,Z*11,3));
function structWallTop(w,r,s,k=1){ const X=w.x+0.5+r.v[0]*s, Z=w.y+0.5+r.v[1]*s, wa=r.v[0]?X:Z; let h;
  if(w.kind==='V'){ h=STRUCT.walls.panel; if(r.free){ const q=Math.max(0,s/0.46); return Math.max(0.12,h*(1-Math.pow(q,1.5)*0.85)-0.34*structHash(Math.floor(wa*13),k,w.x+w.y)*q); }
    if(w.bite){ const d=Math.abs(s-(structHash(w.x,w.y,3)-0.5)*0.4)/0.3; if(d<1) h-=(1-d*d)*(0.4+0.22*structNoise(wa*9,k,3))+0.09*structHash(Math.floor(wa*17),k,4); } }
  else { h=structConcTop(X,Z); if(!w.n) return Math.max(0.1,h*(0.3+0.95*structNoise(wa*4.3,w.x*3+w.y,15))*(1-0.55*Math.pow(Math.max(0,s)/0.46,3)-0.18*structNoise(wa*17,w.y,16)));   /* a lone stump */
    if(r.free){ const q=Math.max(0,s/0.46); h=h*(1-0.75*Math.pow(q,2.6)-0.25*structNoise(wa*9,w.x,12)*q); } }
  const e=r.rimB&&s>0.1?s:r.rimA&&s<-0.1?-s:0; if(e) h*=1-0.62*Math.min(1,(e-0.1)/0.7)-0.12*structNoise(wa*10,k,14);   /* it breaks down towards the crater rim it ends in */
  return h; }
/* a fallen wall: how high its top lies above the ground at s along the wall and d in the direction it fell (tiles from the tile's middle); 0 = no slab there. It lies in shards. */
function structFallTop(F,s,d){ const wa=(F.ax?F.x:F.y)+0.5+s, b=(F.ax?F.y:F.x), L=F.len; if(d<-0.12||d>L-0.22*structNoise(wa*5,b,31)) return 0;
  const c1=0.42*L+0.3*(structNoise(wa*1.7,b,32)-0.5), c2=(structHash(F.x,F.y,33)-0.5)*0.5+0.35*(structNoise(d*2.3,b+F.x,34)-0.5), side=d<c1?0:1, half=s<c2?0:1;
  if(Math.abs(d-c1)<0.04||(F.kind==='K'||side)&&Math.abs(s-c2)<0.036) return 0;
  const id=side*2+half, t=structHash(F.x*4+id,F.y,35)-0.5, q=d/L; return (F.kind==='V'?0.17:0.19)-0.07*q+t*0.05+(side?(d-c1)*t*0.12:0)+(F.kind==='V'?0.012*Math.sin(wa*9+d*4):0.012*structNoise(wa*8,d*8,36)); }
/* what feet and rings on the ground feel of it: the same without the cracks, with a slope along the edges */
function structLift(L,x,z){ if(!L||!L.fallen||!L.fallen.length) return 0; const A=L.fallAt.get(Math.floor(x)+','+Math.floor(z)); if(!A) return 0; let h=0;
  for(const F of A){ const px=x-F.x-0.5, pz=z-F.y-0.5, s=px*F.u[0]+pz*F.u[1], d=px*F.dir[0]+pz*F.dir[1], e=Math.min(1,(d+0.25)/0.15,(F.len-d)/0.18); if(Math.abs(s)>0.5||e<=0) continue; h=Math.max(h,e*(0.18-0.07*Math.max(0,d)/F.len)); } return h; }
/* what moves on the walls (only to look at): emergency lamps on whole hab panels, crackling cables where a hull is torn, grit from broken tops */
function structWallFxPlan(L){ const X=L.wfx={ lamps:[], sparks:[], grit:[] }, far=(A,x,z,d)=>A.every(q=>Math.hypot(q.x-x,q.z-z)>=d);
  const order=L.walls.map(w=>[structHash(w.x,w.y,51),w]).sort((a,b)=>a[0]-b[0]);
  for(const [,w] of order){ const r=w.runs[0], q=r.v[0]?[0,1]:[1,0], cx=w.x+0.5, cz=w.y+0.5, at=(s,l)=>({x:cx+r.v[0]*s+q[0]*l,z:cz+r.v[1]*s+q[1]*l});
    if(w.kind==='V'&&w.straight&&!w.win&&!w.bite&&!w.join.length&&STRUCT.lampGap>0){ const p=at(0,-r.out*0.2); if(far(X.lamps,p.x,p.z,STRUCT.lampGap)) X.lamps.push({...p,h:1.36,nx:-r.out*q[0],nz:-r.out*q[1],seed:w.x*3+w.y}); }
    if(w.kind==='V'&&(w.bite||w.free)){ const R=w.runs[w.runs.length-1], s=w.bite?(structHash(w.x,w.y,3)-0.5)*0.4:0.3; if(far(X.sparks,cx,cz,5)) X.sparks.push({x:cx+R.v[0]*s,z:cz+R.v[1]*s,h:Math.max(0.35,structWallTop(w,R,s,5)-0.05),seed:w.x*5+w.y*3}); }
    if(w.kind==='K'||w.bite||w.free){ const s=w.straight?(structHash(w.x,w.y,52)-0.5)*0.7:0.12, sd=structHash(w.x,w.y,53)<0.5?1:-1, R=w.runs[0]; X.grit.push({...at(R.v===r.v?s:0,sd*0.17),h:structWallTop(w,R,s,1),nx:sd*q[0],nz:sd*q[1],seed:w.x*7+w.y*11}); } } }
/* the clocks, the same for 2D, 3D and Intel: t in seconds */
const structLampOn=(q,t)=>Math.sin((t+q.seed)*2.1)>-0.25&&structHash(Math.floor((t+q.seed)*14),q.seed,3)>0.2;
/* grit: a list of [dx along the wall, drop from the top (tiles), out from the wall, size 0–1, alpha] while a fall is on; phase 0–1 through ph */
function structGrit(q,t){ const G0=STRUCT.grit, P=G0.every*(0.7+0.6*structHash(q.seed,1,61)), T=(t+structHash(q.seed,2,61)*P)/P, n=Math.floor(T), a=(T-n)*P; if(!(G0.every>0)||a>G0.life) return null;
  const out=[]; for(let i=0;i<G0.grains;i++){ const b=a-structHash(i,n+q.seed,62)*G0.life*0.5; if(b<0) continue; const fall=0.5*1.7*b*b, land=Math.min(fall,q.h), rest=fall>q.h?Math.min(1,(b-Math.sqrt(2*q.h/1.7))/0.7):0; if(rest>=1) continue;
    out.push([(structHash(i,n,63)-0.5)*0.34*(1+b*0.3),land,0.03+0.12*structHash(i,n,64)*b+rest*0.12,0.45+0.55*structHash(i,q.seed,65),1-rest]); } return { k:a/G0.life, a, grains:out }; }
/* sparks: a crackle now and then, 1–4 flashes; [x,z,height,alpha] offsets from the cable end; f = the flash of light (0–1) */
function structSparks(q,t){ const S=STRUCT.sparks, P=S.every*(0.6+0.8*structHash(q.seed,1,71)), T=(t+structHash(q.seed,2,71)*P)/P, c=Math.floor(T), a=(T-c)*P; if(!(S.every>0)) return null; const N=1+Math.floor(structHash(c,q.seed,72)*4), out=[]; let f=0;
  for(let j=0;j<N;j++){ const b=a-j*(0.09+0.16*structHash(c,j,73)); if(b<0||b>0.9) continue; f=Math.max(f,Math.exp(-b*16)); for(let i=0;i<S.n;i++){ const an=structHash(i,c*4+j,74)*6.283, v=0.3+structHash(i,c*4+j,75)*1.1, life=0.35+0.55*structHash(i,c*4+j,76); if(b>life) continue;
      const y=(0.3+structHash(i,c*4+j,77)*1.2)*b-0.9*b*b; if(y<-q.h) continue; out.push([Math.cos(an)*v*b,Math.sin(an)*v*b,y,1-b/life]); } }
  return out.length||f>0.01?{ f, list:out }:null; }
function structLayout(get,w,h){
  const at=(x,y)=>(x<0||y<0||x>=w||y>=h)?'#':get(x,y), DV=STRUCT_DV, OPP=STRUCT_OPP, DIRS=STRUCT_DIRS;
  const L={ pipes:[], jboxes:[], ports:[], manifolds:[], mains:[], walls:[], leaks:[] };
  const nb=(x,y,d)=>at(x+DV[d][0],y+DV[d][1]);
  const sameT=(a,b)=>a===b||a==='X'||b==='X';
  const axOf=(x,y)=>{ const ax=new Set(DIRS.filter(d=>structPipe(nb(x,y,d))&&sameT(at(x,y),nb(x,y,d))).map(d=>DV[d][0]?'h':'v')); return ax.size===1?[...ax][0]:null; };
  const joins=(x,y,d)=>{ const n=nb(x,y,d); if(n==='M'||n==='G'||n==='U') return true; if(!structPipe(n)) return false; if(sameT(at(x,y),n)) return true;
    const a=DV[d][0]?'h':'v', a1=axOf(x,y), a2=axOf(x+DV[d][0],y+DV[d][1]); return a1===null||a1===a||a2===null||a2===a; };
  const conn=(x,y)=>DIRS.filter(d=>joins(x,y,d));
  const tH=(x,y)=>structWalk(at,x,y)&&structPipe(at(x,y))?STRUCT.high:STRUCT.low;
  const eH=(x,y,d)=>structPipe(nb(x,y,d))&&joins(x,y,d)?Math.max(tH(x,y),tH(x+DV[d][0],y+DV[d][1])):tH(x,y);
  const done=new Set(), edges=new Set(), ek=(x,y,d)=>{ const a=[x,y], b=[x+DV[d][0],y+DV[d][1]]; return (a[0]<b[0]||a[0]===b[0]&&a[1]<b[1])?a+'|'+b:b+'|'+a; };
  const endKind=(x,y,d)=>structRock(nb(x,y,d))?'rock':tH(x,y)>0.6?'cap':'dive';
  /* one tile of pipe run: in through edge a, out through edge b; ends: join, port (manifold), rock, cap, dive */
  const signOf=t=>(t[0]>0||t[1]<0)?-1:1;   /* the side that puts the main north or west for a run that starts heading along t */
  function visit(x,y,a,b,endA,endB,sg){ done.add(x+','+y);
    const cx=x+0.5, cz=y+0.5, va=DV[a], vb=DV[b], Ea=[cx+va[0]*0.5,cz+va[1]*0.5], Eb=[cx+vb[0]*0.5,cz+vb[1]*0.5];
    const tin=[-va[0],-va[1]], tout=[vb[0],vb[1]], left=t=>[t[1]*sg,-t[0]*sg], straight=va[0]===-vb[0]&&va[1]===-vb[1];
    const hA=endA==='join'?eH(x,y,a):tH(x,y), hB=endB==='join'?eH(x,y,b):tH(x,y), broken=at(x,y)==='X';
    const sm=s=>s*s*(3-2*s), Y=s=>hA+(hB-hA)*sm(s);
    const plan=(s,o)=>{ if(straight){ const l=left(tin); return [Ea[0]+(Eb[0]-Ea[0])*s+l[0]*o, Ea[1]+(Eb[1]-Ea[1])*s+l[1]*o]; }
      const K=[cx+va[0]*0.5+vb[0]*0.5, cz+va[1]*0.5+vb[1]*0.5], l1=left(tin), l2=left(tout), p0=[Ea[0]+l1[0]*o-K[0],Ea[1]+l1[1]*o-K[1]], p1=[Eb[0]+l2[0]*o-K[0],Eb[1]+l2[1]*o-K[1]];
      const r=Math.hypot(p0[0],p0[1]), a0=Math.atan2(p0[1],p0[0]); let da=Math.atan2(p1[1],p1[0])-a0; while(da>Math.PI) da-=2*Math.PI; while(da<-Math.PI) da+=2*Math.PI;
      return [K[0]+Math.cos(a0+da*s)*r, K[1]+Math.sin(a0+da*s)*r]; };
    const P3=(s,ln)=>{ const p=plan(s,ln.o); return [p[0],Y(s)+ln.dy,p[1]]; };
    const T={ x,y, straight, broken, h:Y(0.5), lanes:[], flanges:[], caps:[], sup:[], tray:null, rock:null, leak:null, fallen:null, mound:null };
    const tied=e=>e==='join'||e==='port';   /* a broken stretch at the end of a run keeps only the stub on the run's side */
    const spans=broken?[[0,0.3],[0.7,1]].filter(([q])=>q===0?tied(endA):tied(endB)):[[endA==='cap'?0.3:0,endB==='cap'?0.7:1]];
    for(const ln of STRUCT_LANES){ for(const [s0,s1] of spans){ const pts=[], dA=s0===0&&endA==='dive', dB=s1===1&&endB==='dive', sa=dA?0.36:s0, sb=dB?0.64:s1;
        if(dA){ const p=plan(0.16,ln.o), q=plan(0.26,ln.o); pts.push([p[0],-0.25,p[1]],[q[0],Y(0.3)+ln.dy-0.12,q[1]]); }
        for(let s=sa;s<sb-1e-6;s+=0.1) pts.push(P3(s,ln)); pts.push(P3(sb,ln));
        if(dB){ const q=plan(0.74,ln.o), p=plan(0.84,ln.o); pts.push([q[0],Y(0.7)+ln.dy-0.12,q[1]],[p[0],-0.25,p[1]]); }
        if(ln.dy<0) for(const p of pts) if(p[1]>-0.2) p[1]=Math.max(p[1],0.07);   /* the thin line under a low run stays out of the dust */
        T.lanes.push({k:ln.k, r:ln.r, pts});
        const dir=(u0,u1)=>{ const A=P3(u0,ln), B=P3(u1,ln), d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]], n=Math.hypot(...d)||1; return d.map(v=>v/n); };
        if(endA==='cap'&&s0===0.3&&!broken) T.caps.push({pt:P3(0.3,ln),dir:dir(0.3,0.32),r:ln.r});
        if(endB==='cap'&&s1===0.7&&!broken) T.caps.push({pt:P3(0.7,ln),dir:dir(0.68,0.7),r:ln.r});
        if(broken&&s1===0.3) T.caps.push({pt:P3(0.3,ln),dir:dir(0.28,0.3),r:ln.r,torn:true});
        if(broken&&s0===0.7) T.caps.push({pt:P3(0.7,ln),dir:dir(0.72,0.7),r:ln.r,torn:true});
        if(ln.r>0.1){ const into=e=>e==='port'||e==='rock';
          if(s0===0&&(into(endA)||endA==='join'&&(Math.floor(Ea[0]*2)+Math.floor(Ea[1]*2))%4===0)) T.flanges.push({pt:P3(0.001,ln),dir:dir(0,0.02),r:ln.r});
          if(s1===1&&into(endB)) T.flanges.push({pt:P3(0.999,ln),dir:dir(0.98,1),r:ln.r}); } } }
    if(endA==='rock'||endB==='rock'){ const s=endB==='rock'?1:0, p=plan(s,0); T.rock={x:p[0],z:p[1],h:Y(s),ax:(endB==='rock'?vb:va)[0]!==0}; }
    /* supports: a concrete saddle under every low tile, a trestle under every other high tile and on every bend, ramp and break */
    const sMid=broken?0.15:0.5, hm=Y(sMid), pm=plan(sMid,0), pm2=plan(Math.min(1,sMid+0.05),0), ang=Math.atan2(pm2[1]-pm[1],pm2[0]-pm[0]);
    if(hm<0.6) T.sup.push({x:pm[0],z:pm[1],h:hm,kind:'saddle',ang});
    else if(!straight||Math.abs(hA-hB)>0.1||broken||(x+y)%2===0) T.sup.push({x:pm[0],z:pm[1],h:hm,kind:'trestle',ang});
    if(hm>0.6&&straight&&!broken&&Math.abs(hA-hB)<0.1) T.tray={x:cx,z:cz,y:hm-0.47,ax:va[0]!==0};
    if(endA==='dive'||endB==='dive'){ const p=plan(endA==='dive'?0.18:0.82,0); T.mound={x:p[0],z:p[1]}; }
    if(broken){ const p=plan(0.5,0.1), A=tied(endA), e=P3(A?0.3:0.7,STRUCT_LANES[1]); T.fallen={x:p[0],z:p[1],ang:ang+0.5}; T.leak={x:e[0],y:e[1],z:e[2],dx:A?tout[0]:va[0],dz:A?tout[1]:va[1]}; }
    L.pipes.push(T); }
  const portCh=c=>c==='M'||c==='G'||c==='U';
  function walk(x,y,d,sg){ if(edges.has(ek(x,y,d))) return; edges.add(ek(x,y,d)); let cx=x+DV[d][0], cy=y+DV[d][1], from=OPP[d];
    for(let guard=0;guard<4000;guard++){ if(!structPipe(at(cx,cy))) return; const c=conn(cx,cy);
      if(c.length>=3) return;
      if(c.length===1){ visit(cx,cy,from,OPP[from],'join',endKind(cx,cy,OPP[from]),sg); return; }
      const out=c.find(e=>e!==from); if(out===undefined) return; const port=portCh(nb(cx,cy,out)); visit(cx,cy,from,out,'join',port?'port':'join',sg);
      if(port){ L.ports.push({x:cx+DV[out][0],y:cy+DV[out][1],side:OPP[out],h:tH(cx,cy),px:cx,py:cy}); edges.add(ek(cx,cy,out)); return; }
      if(edges.has(ek(cx,cy,out))) return; edges.add(ek(cx,cy,out)); from=OPP[out]; cx+=DV[out][0]; cy+=DV[out][1]; } }
  /* junction boxes first, so every run leaving one starts with the main north or west; then loose ends; then closed loops */
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){ if(!structPipe(at(x,y))) continue; const c=conn(x,y); if(c.length<3) continue;
    const hh=tH(x,y), J={x,y,h:hh,stubs:[]}; done.add(x+','+y);
    for(const d of c){ const t=[DV[d][0],DV[d][1]], sg=signOf(t), l=[t[1]*sg,-t[0]*sg], hE=eH(x,y,d);
      for(const ln of STRUCT_LANES) J.stubs.push({k:ln.k,r:ln.r,pts:[[x+0.5+t[0]*0.3+l[0]*ln.o,hh+ln.dy,y+0.5+t[1]*0.3+l[1]*ln.o],[x+0.5+t[0]*0.5+l[0]*ln.o,hE+ln.dy,y+0.5+t[1]*0.5+l[1]*ln.o]]});
      if(portCh(nb(x,y,d))) L.ports.push({x:x+DV[d][0],y:y+DV[d][1],side:OPP[d],h:hh,px:x,py:y}); else walk(x,y,d,sg); }
    L.jboxes.push(J); }
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){ if(!structPipe(at(x,y))||done.has(x+','+y)) continue; const c=conn(x,y);
    if(c.length===0){ visit(x,y,'W','E',endKind(x,y,'W'),endKind(x,y,'E'),signOf([1,0])); continue; }
    if(c.length===1){ const d=c[0], port=portCh(nb(x,y,d)), sg=signOf(DV[d]); visit(x,y,OPP[d],d,endKind(x,y,OPP[d]),port?'port':'join',sg);
      if(port){ L.ports.push({x:x+DV[d][0],y:y+DV[d][1],side:OPP[d],h:tH(x,y),px:x,py:y}); edges.add(ek(x,y,d)); } else walk(x,y,d,sg); } }
  /* a run with an apparatus at both ends (manifold to tanks, tank to tank): it starts at one of them, so both get their coupling (Dec 2026) */
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){ if(!structPipe(at(x,y))||done.has(x+','+y)) continue; const c=conn(x,y), d=c.length===2&&c.find(e=>portCh(nb(x,y,e))); if(!d) continue;
    const out=c.find(e=>e!==d), far=portCh(nb(x,y,out)), sg=signOf([-DV[d][0],-DV[d][1]]), port=e=>{ L.ports.push({x:x+DV[e][0],y:y+DV[e][1],side:OPP[e],h:tH(x,y),px:x,py:y}); edges.add(ek(x,y,e)); };
    visit(x,y,d,out,'port',far?'port':'join',sg); port(d); if(far) port(out); else walk(x,y,out,sg); }
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) if(structPipe(at(x,y))&&!done.has(x+','+y)){ const c=conn(x,y); if(c.length!==2) continue; const sg=signOf([-DV[c[0]][0],-DV[c[0]][1]]); visit(x,y,c[0],c[1],'join','join',sg); edges.add(ek(x,y,c[0])); walk(x,y,c[1],sg); }   /* closed loops */
  /* manifolds (2×2: the top-left of each block of M) and their couplings */
  const seenM=new Set();
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) if(at(x,y)==='M'&&!seenM.has(x+','+y)){ for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]]) seenM.add((x+a)+','+(y+b));
    const M={x,y,ports:[]}; for(const p of L.ports) if(p.x>=x&&p.x<=x+1&&p.y>=y&&p.y<=y+1){ const v=DV[p.side];   /* v points from the manifold to the run */
      M.ports.push({x:p.px+0.5-v[0]*0.5, z:p.py+0.5-v[1]*0.5, vx:v[0], vz:v[1], h:p.h}); }
    L.manifolds.push(M); }
  /* gas storage (G intact, U damaged; 2×2, the top-left of each block): the Twin Bullet Tanks, fed like the manifold */
  const seenG=new Set(); L.silos=[];
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const c=at(x,y); if((c==='G'||c==='U')&&!seenG.has(x+','+y)){ for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]]) seenG.add((x+a)+','+(y+b));
    const S={x,y,dmg:c==='U',ports:[]}; for(const p of L.ports) if(p.x>=x&&p.x<=x+1&&p.y>=y&&p.y<=y+1){ const v=DV[p.side]; S.ports.push({x:p.px+0.5-v[0]*0.5, z:p.py+0.5-v[1]*0.5, vx:v[0], vz:v[1], h:p.h}); }
    L.silos.push(S); if(S.dmg) L.leaks.push({x:x+1.35,z:y+1.45,h:1.1,big:true},{x:x+1.1,z:y+0.7,h:0.65,big:true}); } }
  /* ruptured mains */
  const seenZ=new Set();
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) if(at(x,y)==='Z'&&!seenZ.has(x+','+y)){ const vert=at(x,y+1)==='Z'&&at(x+1,y)!=='Z';
    for(let i=0;i<3;i++) seenZ.add(vert?x+','+(y+i):(x+i)+','+y); L.mains.push({x,y,vert}); L.leaks.push(vert?{x:x+0.5,z:y+1.3,h:0.5}:{x:x+1.7,z:y+0.5,h:0.5}); }
  /* walls: per tile the stretches it is made of (runs, for the 3D models) and slices of them (pieces, boxes in plan with a height: the 2D picture and bullet hits) */
  const joinCh=c=>structRock(c)||c===')', wconn=(x,y)=>DIRS.filter(d=>structWallCh(nb(x,y,d))||nb(x,y,d)==='D'); L.doors=structDoors(at,w,h);   /* a wall runs on into a doorway */
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const c=at(x,y); if(!structWallCh(c)) continue;
    const con=wconn(x,y), rocks=DIRS.filter(d=>joinCh(nb(x,y,d))), hs=k=>structHash(x,y,k);
    let join=[]; if(con.length===1){ const o=OPP[con[0]]; join=rocks.includes(o)?[o]:rocks.filter(d=>structRock(nb(x,y,d))).slice(0,1); }
    else if(con.length===0&&rocks.length){ const pair=rocks.find(d=>rocks.includes(OPP[d])); join=pair?[pair,OPP[pair]]:[rocks[0]]; }
    const all=con.concat(join), n=all.length, straight=n===2&&all[0]===OPP[all[1]];
    const W={kind:c,x,y,con,join,n,straight,pieces:[],runs:[]};
    W.bank=rocks.filter(d=>structRock(nb(x,y,d))&&!join.includes(d));   /* rock along its side */
    W.bite=c==='V'&&straight&&!join.length&&hs(2)<0.22; W.win=c==='V'&&straight&&!join.length&&!W.bite&&hs(1)<0.34; W.spall=c==='K'&&straight&&hs(5)<0.5;
    const end=d=>join.includes(d)?0.88:0.5, rim=d=>join.includes(d)&&nb(x,y,d)===')';
    const run=(v,a,b,o)=>{ const q=v[0]?[0,1]:[1,0], inn=[1,-1].find(k=>at(x+q[0]*k,y+q[1]*k)==='='); W.runs.push({v,a,b,out:inn?-inn:hs(7)<0.5?1:-1,...o}); };
    if(straight){ const e=all.includes('E')?['W','E']:['N','S']; run(DV[e[1]],-end(e[0]),end(e[1]),{rimA:rim(e[0]),rimB:rim(e[1])}); }
    else { for(const d of all) run(DV[d],0,end(d),{rimB:rim(d)}); if(n<=1){ const free=n===1?[OPP[all[0]]]:['W','E']; W.free=free[free.length-1]; for(const d of free) run(DV[d],0,0.46,{free:true}); } }
    const T=c==='V'?0.3:0.24;
    for(const r of W.runs){ const N=Math.round((r.b-r.a)*8), st=(r.b-r.a)/N; for(let i=0;i<N;i++){ const s0=r.a+i*st, s1=s0+st, sm=s0+st/2, px=[x+0.5+r.v[0]*s0,x+0.5+r.v[0]*s1], pz=[y+0.5+r.v[1]*s0,y+0.5+r.v[1]*s1], ax=!!r.v[0];
      W.pieces.push({x0:Math.min(...px)-(ax?0:T/2),x1:Math.max(...px)+(ax?0:T/2),z0:Math.min(...pz)-(ax?T/2:0),z1:Math.max(...pz)+(ax?T/2:0),h:structWallTop(W,r,sm,1),ax,s:sm,run:r,edge:r.free&&i===N-1,role:'slice'}); } }
    if(!straight&&n>=2){ W.post=true; const k=c==='V'?0.18:0.15, H=c==='V'?STRUCT.walls.panel+0.08:structConcTop(x+0.5,y+0.5); W.pieces.push({x0:x+0.5-k,z0:y+0.5-k,x1:x+0.5+k,z1:y+0.5+k,h:H,ax:true,s:0,role:'post'}); } else if(n<=1) W.post=true;
    L.walls.push(W); }
  /* fallen walls: which way they fell (dir, away from a crater close by) and how far they reach (len) */
  L.fallen=[]; L.fallAt=new Map();
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const c=STRUCT_FALLEN[at(x,y)]; if(!c) continue; const line=d=>{ const q=nb(x,y,d); return structWallCh(q)||STRUCT_FALLEN[q]?2:q===')'||structRock(q)?1:0; };
    const ax=line('E')+line('W')>=line('N')+line('S'), u=ax?[1,0]:[0,1], q=ax?[0,1]:[1,0]; let pull=0;
    for(let j=-5;j<=5;j++) for(let i=-5;i<=5;i++) if(at(x+i,y+j)===')') pull+=(i*q[0]+j*q[1])/(1+i*i+j*j);
    const open=k=>{ const t=at(x+q[0]*k,y+q[1]*k); return t==='='||t==='.'||t===','||t==='o'||t==='~'||!!STRUCT_FALLEN[t]; };
    let k=pull>0.01?-1:pull<-0.01?1:structHash(ax?y:x,7,3)<0.5?1:-1; if(!open(k)&&open(-k)) k=-k;
    const F={x,y,kind:c,ax,u,dir:[q[0]*k,q[1]*k],len:open(k)?(c==='V'?1.42:1.05):0.45}; L.fallen.push(F);
    for(const t of [0,1]){ const key=(x+F.dir[0]*t)+','+(y+F.dir[1]*t); if(!L.fallAt.has(key)) L.fallAt.set(key,[]); L.fallAt.get(key).push(F); } }
  structWallFxPlan(L);
  return L; }

/* ---------- the 2D picture: from above at 16 px a tile, lifted by height; painted once into the map's ground ---------- */
const STRUCT_COL = { rust:['#8b6a45','#a8865c'], jacket:['#b9bdb0','#eef2f5'], gas:['#b89a3a','#d8bf5a'] };
function structPaint(x,L,T=16){ const LF=STRUCT.lift, P=(px,pz,h)=>[px*T,pz*T-h*LF];
  const items=[]; for(const p of L.pipes) items.push({z:p.y+0.5,p}); for(const j of L.jboxes) items.push({z:j.y+0.5,j});
  for(const m of L.manifolds) items.push({z:m.y+2,m}); for(const g of (L.silos||[])) items.push({z:g.y+2,g}); for(const m of L.mains) items.push({z:m.y+(m.vert?3:1),z2:1,mn:m});
  for(const w of L.walls){ for(const pc of w.pieces) items.push({z:pc.z1,w,pc}); if(w.join.length||w.bank.length) items.push({z:w.y+1.02,rk:w}); }
  for(const f of (L.furn||[])) if(!(L.live&&FURNITURE[f.k].boom)) items.push({z:f.y+f.h-0.02,fu:f});   /* the furniture (_furniture.js) */
  items.sort((a,b)=>a.z-b.z);
  for(const f of (L.fallen||[])) structPaintFallen(x,f,T);
  /* shadows */
  for(const it of items){ if(it.p) for(const l of it.p.lanes){ x.strokeStyle='rgba(0,0,0,.25)'; x.lineWidth=l.r*2*T; x.beginPath(); l.pts.forEach((q,i)=>{ const sx=q[0]*T+Math.max(0,q[1])*3, sy=q[2]*T+Math.max(0,q[1])*1.5; i?x.lineTo(sx,sy):x.moveTo(sx,sy); }); x.stroke(); }
    if(it.pc){ if(!it.pc.ax&&it.pc.role==='slice'&&it.pc.h<0.2) continue; x.fillStyle='rgba(0,0,0,.1)'; x.fillRect(it.pc.x0*T+2,it.pc.z0*T+2,(it.pc.x1-it.pc.x0)*T+it.pc.h*4,(it.pc.z1-it.pc.z0)*T+1); } }
  const lane=l=>{ const pts=l.pts.map(q=>P(q[0],q[2],q[1])), w=Math.max(1.6,l.r*2*T), [c,hi]=STRUCT_COL[l.k];
    x.lineCap='butt'; x.lineJoin='round'; x.strokeStyle='#0a0b10'; x.lineWidth=w+1.6; x.beginPath(); pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])); x.stroke();
    x.strokeStyle=c; x.lineWidth=w; x.stroke(); x.strokeStyle=hi; x.lineWidth=Math.max(0.8,w*0.3); x.beginPath(); pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]-w*0.25):x.moveTo(p[0],p[1]-w*0.25)); x.stroke(); };
  for(let ii=0;ii<items.length;ii++){ const it=items[ii]; if(it.pc&&(ii===0||items[ii-1].z!==it.z)) for(let j=ii;j<items.length&&items[j].z===it.z;j++) if(items[j].pc) structWallEdge(x,items[j],T);   /* the dark edge of a whole row first */
    if(it.p){ const p=it.p;
      for(const s of p.sup){ const px=s.x*T, py=s.z*T; if(s.kind==='trestle'){ x.fillStyle='#14161b'; x.fillRect(px-1,py-s.h*LF,3,s.h*LF); x.fillStyle='#3a4150'; x.fillRect(px,py-s.h*LF,1,s.h*LF); x.fillStyle='#f2c230'; x.fillRect(px-2,py-1,5,2); }
        else { x.fillStyle='#4e4942'; x.fillRect(px-3,py-3,6,4); } }
      if(p.mound){ x.fillStyle='#625d53'; x.beginPath(); x.ellipse(p.mound.x*T,p.mound.z*T,6,4,0,0,7); x.fill(); }
      if(p.fallen){ x.save(); x.translate(p.fallen.x*T,p.fallen.z*T); x.rotate(p.fallen.ang); x.fillStyle='#0a0b10'; x.fillRect(-5,-3,10,5); x.fillStyle='#8b6a45'; x.fillRect(-4,-2,8,3); x.restore(); }
      if(p.rock){ const [px,py]=P(p.rock.x,p.rock.z,p.rock.h); x.fillStyle='#3a3630'; x.fillRect(px-5,py-4,10,9); }
      for(const l of p.lanes) lane(l);
      for(const f of p.flanges){ const [px,py]=P(f.pt[0],f.pt[2],f.pt[1]); x.fillStyle='#0a0b10'; x.fillRect(px-1.5,py-f.r*T-1,3,f.r*2*T+2); x.fillStyle='#8e969e'; x.fillRect(px-0.5,py-f.r*T,1.5,f.r*2*T); }
      for(const c of p.caps){ const [px,py]=P(c.pt[0],c.pt[2],c.pt[1]); x.fillStyle=c.torn?'#1a120c':'#8e969e'; x.beginPath(); x.arc(px,py,c.r*T*1.1,0,7); x.fill(); if(c.torn&&c.r>0.13){ x.fillStyle='#cfefff'; x.fillRect(px-1,py-2,2,1); } } }
    else if(it.j){ const j=it.j; for(const l of j.stubs) lane(l); const [px,py]=P(j.x+0.5,j.y+0.5,j.h); x.fillStyle='#0a0b10'; x.fillRect(px-6,py-6,12,12); x.fillStyle='#55626e'; x.fillRect(px-5,py-5,10,10); x.fillStyle='#e2463a'; x.fillRect(px-2,py-8,4,2); }
    else if(it.m){ const m=it.m; for(const pt of m.ports){ const [px,py]=P(pt.x-pt.vx*0.15,pt.z-pt.vz*0.15,pt.h+0.26), side=pt.vx!==0; x.fillStyle='#0a0b10'; x.fillRect(px-(side?3:7),py-(side?7:3),side?6:14,side?14:6); x.fillStyle='#55626e'; x.fillRect(px-(side?2:6),py-(side?6:2),side?4:12,side?12:4); }
      x.drawImage(structSprite('manifold'),m.x*T,m.y*T); if(L.ok){ x.fillStyle='#5fe38a'; x.fillRect(m.x*T+27,m.y*T+22,3,2); } }   /* every break mended: the lamp is green */
    else if(it.g){ const g=it.g; for(const pt of g.ports){ const [px,py]=P(pt.x-pt.vx*0.12,pt.z-pt.vz*0.12,pt.h+0.25), side=pt.vx!==0; x.fillStyle='#0a0b10'; x.fillRect(px-(side?3:6),py-(side?6:3),side?6:12,side?12:6); x.fillStyle='#55626e'; x.fillRect(px-(side?2:5),py-(side?5:2),side?4:10,side?10:4); x.fillStyle='#a8322b'; x.fillRect(px-1,py-(side?8:5),2,2); }
      x.drawImage(structSprite(g.dmg?'tanksU':'tanks'),g.x*T,g.y*T); }
    else if(it.mn){ const m=it.mn, s=structSprite('main'); if(m.vert){ x.save(); x.translate((m.x+0.5)*T,(m.y+1.5)*T); x.rotate(Math.PI/2); x.drawImage(s,-24,-16); x.restore(); } else x.drawImage(s,m.x*T,(m.y+1)*T-s.height); }
    else if(it.fu) furnDraw(x,it.fu,T);
    else if(it.rk) structPaintJoint(x,it.rk,T); else if(it.pc) structPaintWall(x,it.w,it.pc,T); } }
/* the walls in 2D, slice by slice (2 px wide): the top from above, below it the face towards you, up to its height */
function structWallEdge(x,it,T){ const pc=it.pc, l=pc.h*STRUCT.lift, X0=Math.round(pc.x0*T), X1=Math.round(pc.x1*T), Z0=Math.round(pc.z0*T-l), Z1=Math.round(pc.z1*T); x.fillStyle='#0a0b10';
  if(pc.ax) x.fillRect(X0-(pc.role==='post'||pc.edge?1:0),Z0-1,X1-X0+(pc.role==='post'||pc.edge?2:0),Z1-Z0+2); else x.fillRect(X0-1,Z0,X1-X0+2,Z1-Z0+(pc.edge?1:0)); }
function structPaintWall(x,w,pc,T){ const V=w.kind==='V', LF=STRUCT.lift, l=pc.h*LF, X0=Math.round(pc.x0*T), X1=Math.round(pc.x1*T), Z1=Math.round(pc.z1*T), ZT=Math.round(pc.z1*T-l), Z0=Math.round(pc.z0*T-l), whole=V&&pc.h>STRUCT.walls.panel-0.03, sm=Math.abs(pc.s), post=pc.role==='post', hs=(X,Y,k)=>structHash(X,Y,k);
  const dot=(X,Y,c)=>{ x.fillStyle=c; x.fillRect(X,Y,1,1); };
  for(let Y=ZT;Y<Z1;Y++) for(let X=X0;X<X1;X++){ const y=(Z1-Y-0.5)/LF, n=hs(X,Y,81); let c;   /* the face */
    if(V){ c=n<0.12?'#7f8990':n>0.9?'#9da6ad':'#8d979f'; if(y>0.68&&y<0.86) c=n<0.28?'#7a828a':n<0.5?'#a8662c':'#c07a2c'; else if(y<0.14) c='#3c434b'; else if(n<0.035||hs(X,w.y,82)<0.08&&y<1.3&&n<0.5) c='#7a4a2c';
      if(post||pc.ax&&sm>0.43) c=n<0.2?'#3f464e':'#555e68';
      if(w.win&&pc.ax&&sm<0.32&&y>0.55&&y<1.3) c=sm>0.25||y<0.66||y>1.2?'#4b535c':sm<0.05?'#4b535c':n<0.2?'#4a6574':'#10151b'; }
    else { c=n<0.14?'#75726b':n>0.9?'#99968e':'#87847d'; if(Y===Z1-1-Math.round(0.53*LF)) c='#5f5c56'; if(pc.ax&&sm>0.45&&!post) c='#65625c'; if(hs(X>>1,Y>>1,83)<0.05) c='#57544e'; if(y<0.16) c='#6b665e';
      if(w.spall&&pc.ax&&sm<0.2&&y>0.3&&y<0.78) c=(X&1)===0||Y%3===0?'#8a4a24':'#1a1714'; }
    dot(X,Y,c); }
  for(let Y=Z0;Y<ZT;Y++) for(let X=X0;X<X1;X++){ const across=pc.ax?(Y-Z0)/(ZT-Z0-1||1):(X-X0)/(X1-X0-1||1), n=hs(X,Y,84), rim=across<0.01||across>0.99; let c;   /* the top */
    if(V) c=post?(rim?'#6b7580':'#a3adb5'):whole?(rim?'#646e78':across>0.3&&across<0.7?'#c3cbd1':'#939da5'):(rim?'#a9b2b9':n<0.3?'#7f6c40':'#9c8653');
    else c=n<0.18?'#8f8c84':n>0.85?'#b9b5ab':'#a4a098';
    dot(X,Y,c); }
  if(!V&&!post){ const i=Math.round(pc.s*8); for(const q of [0,1]) if(hs(w.x*9+i,w.y,85+q)<0.24){ const n=2+Math.floor(hs(w.x*9+i,w.y,87+q)*3), X=X0+q, Y=Math.round((Z0+ZT)/2); x.fillStyle='#7d4322'; x.fillRect(X,Y-n,1,n+1); if(n>3) x.fillRect(X+(q?1:-1),Y-n,1,1); dot(X,Y-n,'#b5683a'); } } }
/* a wall built onto rock: boulders packed round the joint, and a bank of stones between a wall and the rock along its side */
function structPaintJoint(x,w,T){ const stone=(px,pz,r,k)=>{ const X=px*T, Y=pz*T; x.fillStyle='#15161b'; x.beginPath(); x.ellipse(X,Y,r+1,r*0.8+1,0,0,7); x.fill(); x.fillStyle=['#4a4b54','#565760','#5f5d5c'][k%3]; x.beginPath(); x.ellipse(X,Y,r,r*0.8,0,0,7); x.fill(); x.fillStyle='rgba(255,255,255,.16)'; x.fillRect(Math.round(X-r*0.5),Math.round(Y-r*0.6),Math.max(1,Math.round(r)),1); }, H=structHash;
  for(const [ds,k0] of [[w.bank,0],[w.join,1]]) for(const d of ds){ const v=STRUCT_DV[d], q=v[0]?[0,1]:[1,0], n=k0?9:6, L=[]; for(let i=0;i<n;i++){ const f=k0?0.52+0.42*H(w.x*3+i,w.y,91):0.34+0.2*H(w.x*3+i,w.y,91), o=k0?(H(w.x,w.y*3+i,92)-0.5)*0.75:(i+0.5)/n-0.5+(H(i,w.x,92)-0.5)*0.1; L.push([w.x+0.5+v[0]*f+q[0]*o,w.y+0.5+v[1]*f+q[1]*o,1.2+2.1*H(i,w.x+w.y,93)*(k0?1:0.8),i]); }
    L.sort((a,b)=>a[1]-b[1]); for(const s of L) stone(...s); } }
/* a fallen wall, seen from above */
function structPaintFallen(x,F,T){ const V=F.kind==='V', H=structHash, cx=F.x+0.5, cz=F.y+0.5, R=Math.ceil(1.5*T), X0=Math.round(cx*T), Z0=Math.round(cz*T);
  const top=(X,Y)=>{ const px=(X+0.5)/T-cx, pz=(Y+0.5)/T-cz, s=px*F.u[0]+pz*F.u[1], d=px*F.dir[0]+pz*F.dir[1]; return Math.abs(s)<=0.5?[structFallTop(F,s,d),s,d]:[0,s,d]; };
  for(const pass of [0,1]) for(let Y=Z0-R;Y<Z0+R;Y++) for(let X=X0-R;X<X0+R;X++){ const [h,s,d]=top(X,Y); if(!h) continue; if(!pass){ x.fillStyle='rgba(8,8,12,.55)'; x.fillRect(X,Y,2,2); continue; }
    const n=H(X,Y,101), lit=top(X,Y-1)[0]===0||top(X-1,Y)[0]===0, y=d+0.1; let c;
    if(V){ c=n<0.14?'#6f7981':n>0.9?'#98a2a9':'#828c94'; if(y>0.7&&y<0.88) c=n<0.35?'#747c84':'#ad6c2a'; if(Math.abs(s)>0.44) c=n<0.3?'#444c54':'#525b65'; else if(n<0.05||H(X>>2,Y>>2,102)<0.08) c='#74482c'; if(y<0.12) c='#434a52'; }
    else { c=n<0.16?'#6f6c65':n>0.9?'#959289':'#807d76'; if(H(X>>1,Y>>1,103)<0.05) c='#55524c'; if(Math.abs(y-0.55)<0.035) c='#5f5c56'; }
    if(lit) c=V?'#b4bdc4':'#b1ada3'; x.fillStyle=c; x.fillRect(X,Y,1,1); }
  const P=(s,d)=>[Math.round((cx+F.u[0]*s+F.dir[0]*d)*T),Math.round((cz+F.u[1]*s+F.dir[1]*d)*T)];
  for(let i=0;i<6;i++){ const [X,Y]=P((H(F.x*5+i,F.y,104)-0.5)*1.05,i<3?-0.2-0.18*H(i,F.x,105):F.len+(H(i,F.y,105)-0.4)*0.25), k=1+Math.floor(H(i,F.x+F.y,106)*3); x.fillStyle='#15161b'; x.fillRect(X-1,Y,k+2,k+1); x.fillStyle=V&&i%2?'#8b949b':V?'#9c8653':'#96928a'; x.fillRect(X,Y,k,k); }
  if(!V) for(let i=0;i<4;i++){ const [X,Y]=P(-0.4+i*0.26,F.len-0.1), [X2,Y2]=P(-0.4+i*0.26+(H(i,F.x,107)-0.5)*0.15,F.len+0.05+0.18*H(i,F.y,108)); x.strokeStyle='#8a4a24'; x.lineWidth=1; x.beginPath(); x.moveTo(X+0.5,Y+0.5); x.lineTo(X2+0.5,Y2+0.5); x.stroke(); } }
/* 2D: the lamps, the crackling cables and the grit at clock t (seconds), T pixels a tile, where vis(x,z) says so; also used by Intel */
function structWallFx2D(ctx,L,t,T,vis){ const W=L.wfx; if(!W) return; const LF=STRUCT.lift*T/16, u=T/32, box=(X,Y,s,c)=>{ ctx.fillStyle=c; ctx.fillRect(X-s/2,Y-s/2,s,s); };
  for(const q of W.lamps) if(vis(q.x,q.z)){ const on=structLampOn(q,t), X=q.x*T, Y=q.z*T-q.h*LF+(q.nz<0?-3*u:q.nz>0?4*u:0); if(q.nz>=0||true){ box(X,Y,6*u,'#14171b'); box(X,Y,3.4*u,on?'#ffb060':'#5a2c14'); }
    if(on){ const g=ctx.createRadialGradient(X,Y,0,X,Y,44*u); g.addColorStop(0,'rgba(255,130,50,.42)'); g.addColorStop(1,'rgba(255,110,40,0)'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(X,Y,44*u,0,7); ctx.fill(); } }
  for(const q of W.sparks) if(vis(q.x,q.z)){ const s=structSparks(q,t); if(!s) continue; const X=q.x*T, Y=q.z*T-q.h*LF; if(s.f>0.05){ const g=ctx.createRadialGradient(X,Y,0,X,Y,26*u); g.addColorStop(0,`rgba(200,228,255,${0.7*s.f})`); g.addColorStop(1,'rgba(160,205,255,0)'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(X,Y,26*u,0,7); ctx.fill(); }
    for(const p of s.list){ ctx.globalAlpha=p[3]; box(X+p[0]*T,Y+p[1]*T*0.6-p[2]*LF*1.6,2*u,p[3]>0.6?'#ffffff':'#ffd48a'); } ctx.globalAlpha=1; }
  for(const q of W.grit) if(vis(q.x,q.z)){ const s=structGrit(q,t); if(!s) continue; const along=q.nx?[0,1]:[1,0], back=q.nz<0?0:1;
    for(const p of s.grains){ const X=(q.x+along[0]*p[0]+q.nx*p[2])*T, Y=(q.z+along[1]*p[0]+q.nz*p[2])*T-(q.h-p[1])*LF; ctx.globalAlpha=p[4]; box(X+u,Y+u,(1.4+1.8*p[3])*u,'rgba(20,18,16,.8)'); box(X,Y,(1.4+1.8*p[3])*u,p[3]>0.75?'#f0e6cf':'#cdbfa2'); } ctx.globalAlpha=1;
    const g=Math.sin(Math.PI*s.k), Y=q.z*T+q.nz*5*u; ctx.fillStyle=`rgba(214,200,172,${0.34*g})`; ctx.beginPath(); ctx.ellipse(q.x*T+q.nx*6*u,Y,(6+10*s.k)*u,(3+5*s.k)*u,0,0,7); ctx.fill(); if(back){ ctx.fillStyle=`rgba(214,200,172,${0.2*g})`; ctx.fillRect(q.x*T-5*u,Y-q.h*LF,10*u,q.h*LF); } } }

/* the manifold (32×32) and the ruptured main (48×24) as pixel sprites, as in the proposals */
const STRUCT_SPR={};
function structSprite(k){ if(STRUCT_SPR[k]) return STRUCT_SPR[k]; const c=document.createElement('canvas'), x=c.getContext('2d'), R=(a,b,w,h,col)=>{ x.fillStyle=col; x.fillRect(a,b,w,h); };
  if(k==='manifold'){ c.width=c.height=32;
    R(1,24,30,7,'#0a0b10'); R(2,25,28,5,'#8a8478'); for(let i=2;i<30;i+=4) R(i,29,2,1,'#f2c230');
    for(const X of [7,19]){ R(X,7,4,18,'#0a0b10'); R(X+1,8,2,16,'#8b6a45'); R(X-1,20,6,2,'#0a0b10'); R(X,20,4,1,'#5d6f83'); }
    R(2,12,28,8,'#0a0b10'); R(3,13,26,6,'#8b6a45'); R(3,13,26,2,'#a8865c'); R(1,12,3,8,'#0a0b10'); R(28,12,3,8,'#0a0b10'); R(2,13,1,6,'#5d6f83'); R(29,13,1,6,'#5d6f83');
    R(10,15,12,1,'#efe8d0');
    for(const [X,br] of [[4,0],[23,1]]){ R(X,2,6,6,'#0a0b10'); R(X+1,3,4,4,'#e8e4d6'); R(br?X+4:X+3,br?6:3,1,1,br?'#e2463a':'#0a0b10'); R(X+3,5,1,1,'#0a0b10'); R(X+3,8,1,4,'#4f5766'); if(br) R(X+1,3,1,1,'#ffffff'); }
    R(26,21,5,4,'#0a0b10'); R(27,22,3,2,'#ff3a2a'); }
  else if(k==='tanks'||k==='tanksU'){ c.width=c.height=32; const dmg=k==='tanksU';
    R(1,22,30,10,'#0a0b10'); R(2,23,28,8,'#8a8478'); for(let i=2;i<30;i+=4) R(i,30,2,1,'#f2c230');
    const tank=(y)=>{ R(2,y-4,28,9,'#0a0b10'); R(3,y-3,26,7,'#5f7458'); R(3,y-3,26,2,'#7d9476'); R(9,y-3,1,7,'#8e969e'); R(22,y-3,1,7,'#8e969e'); R(24,y-6,2,3,'#0a0b10'); R(24,y-6,2,1,'#a8322b'); };
    if(dmg){ x.save(); x.translate(16,11); x.rotate(0.08); R(-14,-4,28,9,'#0a0b10'); R(-13,-3,26,7,'#5f7458'); R(-9,-2,18,3,'#120d0a'); R(-7,-3,14,1,'#7d9476'); x.restore(); } else tank(10);
    tank(19); if(dmg){ R(5,16,3,1,'#e8f6ff'); R(14,15,2,1,'#e8f6ff'); R(24,17,2,1,'#e8f6ff'); R(8,19,2,1,'#e8f6ff'); }
    R(4,dmg?5:4,24,2,'#3a4150'); R(4,dmg?6:5,24,1,'#55626e'); R(28,4,3,18,'#0a0b10'); for(let i=0;i<6;i++) R(28,6+i*3,3,1,'#55626e'); }
  else { c.width=48; c.height=24;
    x.fillStyle='#625d53'; x.beginPath(); x.ellipse(6,19,8,4,0,0,7); x.fill();
    R(4,13,22,7,'#0a0b10'); R(5,14,20,5,'#8b6a45'); R(5,14,20,1,'#a8865c'); R(14,12,2,9,'#0a0b10'); R(14,13,2,7,'#5d6f83');
    x.fillStyle='#0a0b10'; x.beginPath(); x.moveTo(24,13); x.lineTo(33,6); x.lineTo(37,11); x.lineTo(27,20); x.fill(); x.fillStyle='#8b6a45'; x.beginPath(); x.moveTo(25,14); x.lineTo(33,8); x.lineTo(35,11); x.lineTo(27,18); x.fill();
    R(33,6,2,2,'#1a120c'); R(34,8,2,2,'#7ff6ff'); R(32,5,2,1,'#cfefff'); R(36,9,1,2,'#7ff6ff'); R(31,10,1,2,'#cfefff');
    R(37,17,9,4,'#0a0b10'); R(38,18,7,2,'#8b6a45'); R(36,16,2,6,'#0a0b10'); R(36,17,1,4,'#5d6f83'); R(28,21,3,1,'#7ff6ff'); R(22,21,2,1,'#cfefff'); }
  return STRUCT_SPR[k]=c; }

/* 2D: the vapour over one leak l (tiles) at clock t (seconds), T pixels a tile; also used by Intel (21b) */
function structVapour2D(ctx,l,t,T){ const V=STRUCT.vapour2d, f=T/32, big=(l.big?2.5:1)*f, n=Math.round(V.puffs*(l.big?2:1)), bx=l.x*T, by=l.z*T-l.h*STRUCT.lift*T/16, seed=Math.floor(l.x)*7.1+Math.floor(l.z)*3.3;
  for(let i=0;i<n;i++){ const k=((t/V.every)+i/n+seed)%1, sway=Math.sin(k*5+i*1.7+seed)*6*big;
    const x=bx+sway+k*10*big, y=by-k*34*big, r=V.size*big*(0.35+k*0.9), a=(l.big?0.55:0.4)*Math.sin(Math.PI*Math.min(1,k*1.3));
    ctx.fillStyle=`rgba(223,238,245,${a.toFixed(3)})`; ctx.beginPath(); ctx.arc(x,y,r,0,7); ctx.fill(); }
  if(l.big){ const a=0.18+0.06*Math.sin(t*1.3+seed); ctx.fillStyle=`rgba(210,232,242,${a.toFixed(3)})`; ctx.beginPath(); ctx.ellipse(bx-6*f,l.z*T+10*f,T*0.9,T*0.35,0,0,7); ctx.fill(); } }
/* how bright the manifold's warning lamp is (0–1) at clock t: the same stutter in 3D and in Intel */
const structLamp=t=>{ const ph=((t%3.1)+3.1)%3.1; return ph<0.12||(ph>0.3&&ph<0.42)?1:ph>2.4&&ph<2.47?0.6:0; };
/* 2D: vapour over the leaks (broken stretches, Ruptured Mains, and thick clouds over torn gas tanks), drawn every frame over the ground
   where the map has been seen; ctx is in world pixels (TILE a tile). */
function structFx2D(ctx,m,now,T){ const L=m.struct; if(!L) return; const t=now/1000;
  for(const p of L.pipes) if(p.leak&&!p._lk){ p._lk=1; L.leaks.push({x:p.leak.x,z:p.leak.z,h:p.leak.y}); }
  for(const l of L.leaks) if(G.seen[Math.floor(l.z)*m.w+Math.floor(l.x)]) structVapour2D(ctx,l,t,T);
  if((L.furn||[]).length){ const c=viewCenter(), rx=viewW()/2+TILE*3, ry=viewH()/2+TILE*3; furnFx2D(ctx,L,t,T,(x,z)=>Math.abs(x*T-c.x)<rx&&Math.abs(z*T-c.y)<ry&&G.vis[Math.floor(z)*m.w+Math.floor(x)]); }
  if(L.walls.length){ const c=viewCenter(), rx=viewW()/2+TILE*2, ry=viewH()/2+TILE*2; structWallFx2D(ctx,L,t,T,(x,z)=>Math.abs(x*T-c.x)<rx&&Math.abs(z*T-c.y)<ry&&G.vis[Math.floor(z)*m.w+Math.floor(x)]); wallMarks2D(ctx,T); } }
/* ---------- bullets that hit a wall (Dec 2026, only to look at): strayRound in 25b-animations.js looks for one behind the target ---------- */
const WALL_MARKS={ g:null, list:[], max:90 };   /* the marks of this game: x,z,h (tiles), nx,nz the side, k the wall's kind; not saved */
/* the first wall on the way from (x,y) in direction (dx,dy), at most reach pixels far; rock stops the bullet first */
function wallAhead(x,y,dx,dy,reach){ const m=G.map, L=m.struct; if(!L||!L.walls.length) return null; if(!L.wallAt){ L.wallAt=new Map(L.walls.map(w=>[w.x+','+w.y,w])); }
  for(let d=0;d<reach;d+=2){ const X=(x+dx*d)/TILE, Z=(y+dy*d)/TILE, c=tileAt(m,Math.floor(X),Math.floor(Z)); if(structWallCh(c)){ const w=L.wallAt.get(Math.floor(X)+','+Math.floor(Z)); if(!w) return null;
      for(const p of w.pieces) if(p.h>0.3&&X>=p.x0&&X<=p.x1&&Z>=p.z0&&Z<=p.z1){ const ax=p.role==='post'?Math.abs(dy)>Math.abs(dx):p.ax; return { x:ax?X:dx>0?p.x0:p.x1, z:ax?(dy>0?p.z0:p.z1):Z, nx:ax?0:dx>0?-1:1, nz:ax?(dy>0?-1:1):0, top:p.h, k:w.kind }; } }
    else if(FIRE_BLOCK[c]||furnStops(m,Math.floor(Z)*m.w+Math.floor(X))||doorShutAt(Math.floor(Z)*m.w+Math.floor(X))) return null; } return null; }
function wallHit(q){ const M=WALL_MARKS, h=Math.min(q.top-0.12,rand(0.35,0.95)), x=q.x*TILE, y=q.z*TILE, V=q.k==='V'; if(M.g!==G){ M.g=G; M.list=[]; } M.list.push({x:q.x,z:q.z,h,nx:q.nx,nz:q.nz,k:q.k,r:rand(0,6)}); if(M.list.length>M.max) M.list.shift(); M.n=(M.n||0)+1;
  for(let i=0;i<(V?8:4);i++) G.fx.push({k:'spark',x,y:y-h*8,air:h,vx:q.nx*rand(20,80)+rand(-35,35),vy:q.nz*rand(15,50)+rand(-50,5),t:0.35,max:0.35,col:V?pick(['#ffe2a8','#ffffff','#ffc060']):pick(['#cfc8ba','#a39c8e'])});
  if(!V){ const g=Math.max(5,ANIM.lowGravity); for(let i=0;i<3;i++){ const vh=rand(6,20); G.fx.push({k:'debris',x:x+q.nx*3,y:y+q.nz*3,vx:q.nx*rand(6,26)+rand(-8,8),vy:q.nz*rand(6,20)+rand(-5,5),h:h*TILE*0.5,vh,t:rand(1.6,2.6),max:3,col:pick(['#a5a199','#87847d','#6d6a64']),rest:false}); } }
  G.fx.push({k:'dust',x:x+q.nx*4,y:y+q.nz*4-h*6,vx:q.nx*9,vy:q.nz*7-4,t:V?0.6:1.5,max:V?0.6:1.5,r0:V?1:3,r1:V?4:11,col:V?'#a9b2b9':'#b9b1a2'}); }
function wallMarks2D(ctx,T){ const M=WALL_MARKS; if(M.g!==G) return; for(const q of M.list){ if(q.nz<0) continue; const X=Math.round(q.x*T+(q.nx?-q.nx:0)), Y=Math.round(q.z*T-q.h*STRUCT.lift*T/16); if(!G.seen[Math.floor(q.z)*G.map.w+Math.floor(q.x)]) continue; ctx.fillStyle=q.k==='V'?'#c6ced4':'#b9b5ab'; ctx.fillRect(X-2,Y-2,4,4); ctx.fillStyle='#0c0c0f'; ctx.fillRect(X-1,Y-1,2,2); } }

/* the ground a fallen wall lies on: plating when it lies in a room, else regolith */
function structUnder(get,x,y){ let n=0; for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++) if(get(x+i,y+j)==='=') n++; return n>=2?'=':'.'; }
