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
     V  hab wall panel (steel)    K  concrete ruin wall (pressed regolith). Walls join each other (V to K too) into straight
        stretches, corners and T's; a loose end is broken off. Walls block the way, bullets and sight, and give cover.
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
  vapour2d:{ puffs:5, every:2.6, size:9 }   /* 2D: the vapour over leaks (structFx2D): puffs per leak at a time, seconds a puff lives, its size in px (×2.5 over torn gas tanks) */
};
const STRUCT_CH = { L:1, H:1, X:1, M:1, Z:1, V:1, K:1, G:1, U:1 };
/* the lines keep their side through every bend, as real pipework does: a line you follow never changes colour at a joint.
   Where a run starts (at a junction box, a loose end, or the first tile of a closed loop) the rusty main lies north or west,
   so the lines going straight through a junction box line up on both sides of it (Dec 2026). */
const STRUCT_LANES = [ {o:-0.2, r:0.14, dy:0, k:'rust'}, {o:0.19, r:0.12, dy:0, k:'jacket'}, {o:0, r:0.05, dy:-0.19, k:'gas'} ];
const STRUCT_DV = { E:[1,0], W:[-1,0], S:[0,1], N:[0,-1] }, STRUCT_OPP = { E:'W', W:'E', N:'S', S:'N' }, STRUCT_DIRS = ['N','E','S','W'];
const structPipe=c=>c==='L'||c==='H'||c==='X', structWallCh=c=>c==='V'||c==='K', structRock=c=>c==='#'||c==='^'||c==='*'||c==='%';
function structHash(x,y,k){ let h=(x*374761393+y*668265263+(k|0)*982451653)|0; h=Math.imul(h^(h>>>13),1274126177); return ((h^(h>>>16))>>>0)/4294967296; }
/* is this structure tile walkable? get(x,y) gives the raw character */
function structWalk(get,x,y){ const c=get(x,y); if(c==='H') return 1; if(c!=='X') return 0;
  const ns=STRUCT_DIRS.map(d=>get(x+STRUCT_DV[d][0],y+STRUCT_DV[d][1])).filter(c=>c==='H'||c==='L'); return ns.length&&ns.every(c=>c==='H')?1:0; }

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
  /* walls: per tile, the pieces that stand on it (boxes in plan with a height) */
  const wconn=(x,y)=>DIRS.filter(d=>structWallCh(nb(x,y,d)));
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const c=at(x,y); if(!structWallCh(c)) continue;
    const con=wconn(x,y), n=con.length, cx=x+0.5, cz=y+0.5, straight=n===2&&DV[con[0]][0]===-DV[con[1]][0]&&DV[con[0]][1]===-DV[con[1]][1];
    const W={kind:c,x,y,con,n,straight,pieces:[]};
    const box=(d,from,len,hh,T,role)=>{ const v=DV[d], a=from, b=from+len;
      W.pieces.push({ x0:Math.min(cx+v[0]*a,cx+v[0]*b)-(v[0]?0:T/2), z0:Math.min(cz+v[1]*a,cz+v[1]*b)-(v[1]?0:T/2),
        x1:Math.max(cx+v[0]*a,cx+v[0]*b)+(v[0]?0:T/2), z1:Math.max(cz+v[1]*a,cz+v[1]*b)+(v[1]?0:T/2), h:hh, ax:v[0]!==0, role, d, from, len }); };
    if(c==='V'){ const T=0.14, H=STRUCT.walls.panel;
      if(straight){ const top=H-(structHash(x,y,2)<0.25?0.3*structHash(x,y,3):0); W.win=structHash(x,y,1)<0.34; W.top=top;
        box(con[0],0,0.5,top,T,'seg'); box(con[1],0,0.5,top,T,'seg'); }
      else { for(const d of con) box(d,0,0.5,H-0.05*structHash(x,y,STRUCT_DIRS.indexOf(d)),T,'seg');
        if(n<=1){ const free=n===1?OPP[con[0]]:'E'; W.free=free; if(n===0) box('W',0,0.4,1.3,T,'seg'); const hs=[1.25,0.95,0.55,0.3]; for(let i=0;i<4;i++) box(free,0.06+i*0.11,0.11,hs[i]*(0.85+structHash(x,y,i)*0.3),T,'break'); }
        W.post=true; W.pieces.push({x0:cx-0.11,z0:cz-0.11,x1:cx+0.11,z1:cz+0.11,h:H+0.04,role:'post'}); } }
    else { const T=0.22, nH=(wx,wz)=>STRUCT.walls.concrete+0.28*Math.sin(wx*2.3+wz*1.7)+0.18*Math.sin(wx*5.1-wz*3.7)+0.14*(structHash(Math.floor(wx*8),Math.floor(wz*8),3)-0.5);
      const half=(d,taper)=>{ const v=DV[d]; for(let i=0;i<4;i++){ const q=i*0.125+0.0625; let hh=nH(cx+v[0]*q,cz+v[1]*q); if(taper) hh*=0.95-0.55*((3-i)/3)*(i<1?1:0.8); box(d,i*0.125,0.127,hh,T,'slice'); } };
      if(n===0){ half('W',true); half('E',true); } else for(const d of con) half(d,n===1);
      if(!straight&&n>=2||n>=3){ W.post=true; const hh=nH(cx,cz)+0.12; W.pieces.push({x0:cx-0.15,z0:cz-0.15,x1:cx+0.15,z1:cz+0.15,h:hh,role:'post'}); }
      if(n===1) W.free=OPP[con[0]]; }
    L.walls.push(W); }
  return L; }

/* ---------- the 2D picture: from above at 16 px a tile, lifted by height; painted once into the map's ground ---------- */
const STRUCT_COL = { rust:['#8b6a45','#a8865c'], jacket:['#b9bdb0','#eef2f5'], gas:['#b89a3a','#d8bf5a'] };
function structPaint(x,L,T=16){ const LF=STRUCT.lift, P=(px,pz,h)=>[px*T,pz*T-h*LF];
  const items=[]; for(const p of L.pipes) items.push({z:p.y+0.5,p}); for(const j of L.jboxes) items.push({z:j.y+0.5,j});
  for(const m of L.manifolds) items.push({z:m.y+2,m}); for(const g of (L.silos||[])) items.push({z:g.y+2,g}); for(const m of L.mains) items.push({z:m.y+(m.vert?3:1),z2:1,mn:m});
  for(const w of L.walls) for(const pc of w.pieces) items.push({z:pc.z1,w,pc});
  items.sort((a,b)=>a.z-b.z);
  /* shadows */
  for(const it of items){ if(it.p) for(const l of it.p.lanes){ x.strokeStyle='rgba(0,0,0,.25)'; x.lineWidth=l.r*2*T; x.beginPath(); l.pts.forEach((q,i)=>{ const sx=q[0]*T+Math.max(0,q[1])*3, sy=q[2]*T+Math.max(0,q[1])*1.5; i?x.lineTo(sx,sy):x.moveTo(sx,sy); }); x.stroke(); }
    if(it.pc){ x.fillStyle='rgba(0,0,0,.28)'; x.fillRect(it.pc.x0*T+2,it.pc.z0*T+2,(it.pc.x1-it.pc.x0)*T+it.pc.h*4,(it.pc.z1-it.pc.z0)*T+1); } }
  const lane=l=>{ const pts=l.pts.map(q=>P(q[0],q[2],q[1])), w=Math.max(1.6,l.r*2*T), [c,hi]=STRUCT_COL[l.k];
    x.lineCap='butt'; x.lineJoin='round'; x.strokeStyle='#0a0b10'; x.lineWidth=w+1.6; x.beginPath(); pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])); x.stroke();
    x.strokeStyle=c; x.lineWidth=w; x.stroke(); x.strokeStyle=hi; x.lineWidth=Math.max(0.8,w*0.3); x.beginPath(); pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]-w*0.25):x.moveTo(p[0],p[1]-w*0.25)); x.stroke(); };
  for(const it of items){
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
    else if(it.pc){ const pc=it.pc, k=it.w.kind, lift=pc.h*LF, w=(pc.x1-pc.x0)*T, d=(pc.z1-pc.z0)*T, X0=pc.x0*T, Z0=pc.z0*T;
      const top=k==='V'?'#9aa6b0':'#8a8478', face=k==='V'?'#6b7884':'#6d675d';
      x.fillStyle='#0a0b10'; x.fillRect(X0-0.5,Z0-lift-0.5,w+1,d+lift+1); x.fillStyle=face; x.fillRect(X0,Z0+d-lift,w,lift); x.fillStyle=top; x.fillRect(X0,Z0-lift,w,d);
      if(k==='V'){ x.fillStyle='#4f5766'; for(let yy=Z0+d-lift+2;yy<Z0+d-1;yy+=4) for(let xx=X0+1;xx<X0+w-1;xx+=3) x.fillRect(xx,yy,1,1); if(it.w.win&&pc.ax&&pc.role==='seg'){ x.fillStyle='#0a0b10'; x.fillRect(pc.d==='E'?X0:X0+w-0.38*T,Z0+d-lift*0.78,0.38*T,lift*0.44); } }
      else { x.fillStyle='#5a554c'; for(let j=1;j<4;j++){ const yy=Z0+d-j*0.38*LF; if(yy>Z0+d-lift) x.fillRect(X0,Math.round(yy),w,1); } } } } }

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
  for(const l of L.leaks) if(G.seen[Math.floor(l.z)*m.w+Math.floor(l.x)]) structVapour2D(ctx,l,t,T); }
