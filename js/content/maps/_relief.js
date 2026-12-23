'use strict';
/* Slab rock and shallow pools (Dec 2026), shared by the game and the Map Editor.
     t  small slab rock, about 2 tiles across      T  large slab rock, about 4 tiles across
     {  small mirror pool   [  large mirror pool   (black water, the Earth shines in it)
     }  small sap pool      ]  large sap pool      (the Mycelium's glowing sap)
   One character is one whole rock or pool: its middle lies on the lower right corner of that tile (as for the crater @).
   A pool whose character lies on or right beside a rock runs all the way round that rock: { and } a narrow moat, [ and ] a wide one.
   Everything stays walkable: on the rock a unit stands a little higher, in a pool it wades to its ankles. What they do in the game: TERRAIN_FX in
   js/engine/07b-relief.js; the 3D models: 33i-view3d-relief.js. They need free ground (. , or craters): next to rock walls, plating and structures the shape fades out.
   Changes to RELIEF show on the next map load (reload the page). */
const RELIEF = {
  small:0.52, large:1.0,          /* size of the slab rock (1 = about 4 tiles across) */
  step1:0.17, step2:0.15,         /* height of the two steps (tiles) */
  poolSmall:1.15, poolLarge:2.0,  /* radius of a pool from its middle to the rim (tiles) */
  moatSmall:1.0, moatLarge:1.7,   /* a pool round a rock: how far its rim lies outside the rock (tiles) */
  depth:0.32,                     /* how deep a pool's bed lies under the ground (tiles) */
  level:0.17                      /* how far the water lies under the ground (tiles): depth − level = how deep they wade */
};
const RELIEF_LEDGE = [[0.12,0.16],[-0.03,0.22],[-0.2,0.25],[-0.42,0.37]];   /* the mirror pool's crumbled edge: where each ledge lies (tiles from the rim, + = outside) and its share of the depth */
const RELIEF_CH = { t:['rock','small'], T:['rock','large'], '{':['mirror','small'], '[':['mirror','large'], '}':['sap','small'], ']':['sap','large'] };
const RELIEF_OK = { '.':1, ',':1, 'o':1, 'O':1, '@':1, t:1, T:1, '{':1, '[':1, '}':1, ']':1 };   /* ground they may lie on */
const RELIEF_G = 24;   /* the baked height grid: points per tile */
const rfS=(a,b,x)=>{ x=(x-a)/(b-a); x=x<0?0:x>1?1:x; return x*x*(3-2*x); };
function rfN(x,y,s){ const i=Math.floor(x), j=Math.floor(y); let f=x-i, g=y-j; f=f*f*(3-2*f); g=g*g*(3-2*g); return (hash2(i,j,s)*(1-f)+hash2(i+1,j,s)*f)*(1-g)+(hash2(i,j+1,s)*(1-f)+hash2(i+1,j+1,s)*f)*g; }
const rfF=(x,y,s)=>rfN(x,y,s)*0.55+rfN(x*2.1+5,y*2.1,s)*0.3+rfN(x*4.3,y*4.3+9,s)*0.15;
/* cracks: distance to the edge between two plates, and a number per plate */
function rfW(x,y,s){ const I=Math.floor(x), J=Math.floor(y); let a=9, b=9, id=0; for(let q=-1;q<2;q++) for(let p=-1;p<2;p++){ const cx=I+p+hash2(I+p,J+q,s), cy=J+q+hash2(I+p,J+q,s+1), d=Math.hypot(cx-x,cy-y); if(d<a){ b=a; a=d; id=hash2(I+p,J+q,s+2); } else if(d<b) b=d; } return [b-a,id]; }
/* an angular outline of n sides: 1 on the edge */
function rfPoly(x,z,n,s,r){ let m=0; for(let i=0;i<n;i++){ const a=(i+hash2(i,s,51)*0.7)/n*Math.PI*2, R=r*(0.82+0.36*hash2(i,s,52)); m=Math.max(m,(x*Math.cos(a)+z*Math.sin(a))/R); } return m; }
/* every rock and pool in a layout. get(x,y) gives the raw character. A pool on or beside a rock becomes its moat (spot.rock). Overlapping ones: the first counts (bad:true on the others) */
function reliefSpots(get,w,h){ const all=[];
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const k=RELIEF_CH[get(x,y)]; if(!k) continue; const seed=1+Math.floor(hash2(x,y,53)*900), big=k[1]==='large';
    if(k[0]==='rock'){ const s=RELIEF[k[1]]; all.push({ kind:'rock', big, x:x+1, y:y+1, tx:x, ty:y, s, ext:2.35*s, seed, rot:hash2(x,y,54)*Math.PI*2 }); }
    else all.push({ kind:'pool', liquid:k[0], big, x:x+1, y:y+1, tx:x, ty:y, r:big?RELIEF.poolLarge:RELIEF.poolSmall, seed }); }
  const rocks=all.filter(q=>q.kind==='rock'), out=[];
  for(const p of all) if(p.kind==='pool'){ const r=rocks.filter(r=>!r.moat).map(r=>[Math.hypot(r.x-p.x,r.y-p.y),r]).filter(([d,r])=>d<=r.ext+1.2).sort((a,b)=>a[0]-b[0])[0];
    if(r){ const k=r[1]; k.moat=true; p.rock=k; p.x=k.x; p.y=k.y; p.r=k.ext+(p.big?RELIEF.moatLarge:RELIEF.moatSmall); } }
  for(const q of all){ if(q.moat) continue; q.half=q.kind==='rock'?q.ext+0.35:q.r*1.13+0.75; q.id=out.length; if(out.some(o=>Math.hypot(o.x-q.x,o.y-q.y)<o.half+q.half-0.5)){ q.bad=true; } else out.push(q); }
  out.bad=all.filter(q=>q.bad); return out; }
/* the shape at a point (relative to the middle, in tiles): h height, rk how much of it is rock (0–1), d distance to a pool's rim (− = inside) */
function reliefAtRaw(q,x,z){ let h=0, rk=0, d=9; const R=q.kind==='rock'?q:q.rock;
  if(q.kind==='pool'){ const a=Math.atan2(z,x), n=rfF(Math.cos(a)*1.4+4,Math.sin(a)*1.4+4,q.seed)-0.5, n2=rfF(x*1.7+9,z*1.7,q.seed+5)-0.5, n3=rfF(x*5,z*5,q.seed+6)-0.5; d=Math.hypot(x,z)-q.r*(1+n*0.34)+n2*0.42+n3*0.1;   /* an uneven shore, no neat ring */
    if(q.liquid==='mirror'){ const e=d+n3*0.12; for(let k=0;k<4;k++){ const at=RELIEF_LEDGE[k]; h-=RELIEF.depth*at[1]*(1-rfS(at[0]-0.035,at[0],e+(rfN(x*6+k*9,z*6,q.seed+8)-0.5)*0.12)); } }   /* crumbled: the ground breaks away in small rough ledges */
    else h=-RELIEF.depth*(1-rfS(-Math.min(0.62,q.r*0.5),0.22,d));   /* sap: a soft bank */
    h+=n3*0.035*(1-rfS(0.3,0.7,d))+0.022*Math.max(0,n2+0.25)*Math.exp(-Math.pow((d-0.3)/0.16,2)); h*=(1-rfS(0.42,0.66,d))*(1-rfS(q.half-0.3,q.half-0.04,Math.max(Math.abs(x),Math.abs(z)))); }
  if(R){ const s=R.s, c=Math.cos(R.rot), n=Math.sin(R.rot), X=(x*c+z*n)/s, Z=(-x*n+z*c)/s; if(Math.hypot(X,Z)<2.7){
      const w=0.14*(rfF(X*2.2,Z*2.2,R.seed)-0.5), a=rfPoly(X/1.12,Z,7,R.seed,1.72)+w, b=rfPoly((X-0.15)/1.12,Z+0.1,6,R.seed+7,1.12)+w, e=0.05/Math.sqrt(s); rk=1-rfS(1-e,1,a);
      if(rk>0){ const v=rfW(X*1.05+3,Z*1.05+8,R.seed), inn=1-rfS(0.9,0.97,a); let t=RELIEF.step1+RELIEF.step2*(1-rfS(1-e*1.2,1,b)); t-=0.06*inn*(1-rfS(0,0.08,v[0])); t+=inn*(v[1]-0.5)*0.035; h=h*(1-rk)+t*rk; } } }
  return { h, rk, d }; }
/* the height grid of one spot: H (sharp, for the picture), S (smoothed, for feet), K (rock), D (distance to the rim). tile(x,y) = the ground character */
function reliefBake(q,tile){ const g=RELIEF_G, N=Math.ceil(q.half*2*g)+1, H=new Float32Array(N*N), S=new Float32Array(N*N), K=new Float32Array(N*N), D=new Float32Array(N*N);
  for(let j=0;j<N;j++) for(let i=0;i<N;i++){ const x=i/g-q.half, z=j/g-q.half, X=q.x+x, Y=q.y+z, tx=Math.floor(X), ty=Math.floor(Y); let far=1;   /* fades out towards ground it may not lie on */
    for(let b=-1;b<=1;b++) for(let a=-1;a<=1;a++) if(!RELIEF_OK[tile(tx+a,ty+b)]){ const dx=Math.max(tx+a-X,0,X-tx-a-1), dy=Math.max(ty+b-Y,0,Y-ty-b-1); far=Math.min(far,Math.hypot(dx,dy)); }
    const o=reliefAtRaw(q,x,z), f=rfS(0.05,0.5,far), k=j*N+i; H[k]=o.h*f; K[k]=o.rk*f; D[k]=far<0.05?9:o.d; }
  for(let j=0;j<N;j++) for(let i=0;i<N;i++){ let s=0, n=0; for(let b=-1;b<=1;b++) for(let a=-1;a<=1;a++){ const x=i+a*3, y=j+b*3; if(x<0||y<0||x>=N||y>=N) continue; s+=H[y*N+x]; n++; } S[j*N+i]=s/n; }
  Object.assign(q,{ N, H, S, K, D }); return q; }
function reliefGrid(q,A,x,y){ const g=RELIEF_G, fx=(x-q.x+q.half)*g, fy=(y-q.y+q.half)*g, i=Math.floor(fx), j=Math.floor(fy), N=q.N; if(i<0||j<0||i>=N-1||j>=N-1) return 0;
  const u=fx-i, v=fy-j, k=j*N+i; return (A[k]*(1-u)+A[k+1]*u)*(1-v)+(A[k+N]*(1-u)+A[k+N+1]*u)*v; }
/* baked spots are kept: the Map Editor redraws the whole map at every stroke, and most rocks and pools did not change */
const RELIEF_KEPT=new Map();
function reliefBaked(q,tile){ let k=[q.kind,q.liquid,q.x,q.y,q.half,q.r,q.s,q.seed,q.rock?q.rock.seed+'/'+q.rock.s:'',Object.values(RELIEF).join()].join('|'); for(let y=Math.floor(q.y-q.half)-1;y<=q.y+q.half+1;y++) for(let x=Math.floor(q.x-q.half)-1;x<=q.x+q.half+1;x++) k+=RELIEF_OK[tile(x,y)]?1:0;
  const o=RELIEF_KEPT.get(k); if(o){ q.N=o.N; q.H=o.H; q.S=o.S; q.K=o.K; q.D=o.D; return q; } reliefBake(q,tile); if(RELIEF_KEPT.size>200) RELIEF_KEPT.clear(); RELIEF_KEPT.set(k,{ N:q.N, H:q.H, S:q.S, K:q.K, D:q.D }); return q; }
const reliefSpotAt=(L,x,y)=>{ if(L) for(const q of L) if(Math.abs(x-q.x)<q.half&&Math.abs(y-q.y)<q.half) return q; return null; };
/* the whole list, baked, plus tiles: per tile 0 nothing, 1 rock, 2 mirror pool, 3 sap pool */
function reliefMake(get,tile,w,h){ const L=reliefSpots(get,w,h); if(!L.length) return null; const T=new Uint8Array(w*h);
  for(const q of L){ reliefBaked(q,tile); for(let y=Math.max(0,Math.floor(q.y-q.half));y<Math.min(h,q.y+q.half);y++) for(let x=Math.max(0,Math.floor(q.x-q.half));x<Math.min(w,q.x+q.half);x++){ let v=0;
      for(const [a,b] of [[0.5,0.5],[0.15,0.15],[0.85,0.15],[0.15,0.85],[0.85,0.85]]){ if(reliefGrid(q,q.K,x+a,y+b)>0.3){ v=1; break; } if(q.liquid&&reliefGrid(q,q.H,x+a,y+b)<-RELIEF.level) v=q.liquid==='sap'?3:2; }
      if(v) T[y*w+x]=v; } }
  L.tiles=T; return L; }
/* the sap pool's roots: lines of points (tiles, relative to the middle) from outside the rim into the sap */
function reliefRoots(q){ if(q.liquid!=='sap') return []; const out=[], n=q.r>1.6?Math.round(q.r*4.5):6;
  for(let i=0;i<n;i++){ let a=(i+hash2(i,q.seed,61)*0.7)/n*Math.PI*2, r=q.r+0.35+0.35*hash2(i,q.seed,62); const p=[], L=Math.min(q.r*0.55,1.15)+0.4; for(let k=0;k<9;k++){ p.push([Math.cos(a)*r,Math.sin(a)*r]); r-=L/8; a+=(hash2(i,k,q.seed+63)-0.5)*0.55/Math.max(1,q.r*0.6); } out.push(p); } return out; }
/* what lies on the shore: stones in groups round a mirror pool, some half in the water; bubbles along the edge of the sap. x, y in tiles, s size, k flat, c shade 0–3 */
function reliefShore(q){ if(q.shore) return q.shore; const out=[], sap=q.liquid==='sap', n=Math.round(q.r*(sap?26:62)); if(!q.liquid) return out;
  for(let i=0;i<n;i++){ const a=hash2(i,q.seed,81)*Math.PI*2, cl=rfN(Math.cos(a)*2.2+5,Math.sin(a)*2.2+5,q.seed+20); if(!sap&&hash2(i,1,82)>rfS(0.25,0.7,cl)+0.12) continue;
    let R0=null; for(let R=q.half-0.1;R>q.r*0.4;R-=0.04){ const x=q.x+Math.cos(a)*R, y=q.y+Math.sin(a)*R; if(reliefGrid(q,q.K,x,y)>0.1) break; if(reliefGrid(q,q.H,x,y)<-RELIEF.level){ R0=R; break; } } if(R0==null) continue;
    const big=Math.pow(hash2(i,2,83),4), R=R0+(sap?-0.03-0.1*hash2(i,3,84):(hash2(i,3,84)-0.38)*0.44), x=q.x+Math.cos(a)*R, y=q.y+Math.sin(a)*R; if(reliefGrid(q,q.K,x,y)>0.05) continue;
    out.push({ x, y, s:sap?0.02+0.05*hash2(i,4,85)**2:0.022+0.05*hash2(i,4,85)+0.15*big, k:0.55+0.3*hash2(i,6,87), w:0.9+0.5*hash2(i,5,86), r:hash2(i,7,88)*6.28, c:Math.floor(hash2(i,8,89)*4) }); }
  return q.shore=out; }
const RELIEF_STONE=[[78,75,83],[64,62,70],[89,85,92],[74,68,73]];
/* paint them into RGBA pixels (pw wide, S pixels per tile). lit:false = the bare colours, for the 3D ground (light and water come from the 3D scene); lit:true = the 2D picture with light, shade and water */
const RELIEF_COL = { mirror:{ bed:[26,28,36], bank:[56,57,66], water:[17,21,34], shore:[62,66,82], damp:[0.6,0.58,0.52] }, sap:{ bed:[44,58,40], bank:[66,50,72], water:[66,116,52], shore:[150,190,96], damp:[0.5,0.4,0.68] } };
function reliefPaint(d,pw,ph,S,tile,L,lit){ for(const q of L){ const C=RELIEF_COL[q.liquid], e=1.1/RELIEF_G, x0=Math.max(0,Math.floor((q.x-q.half)*S)), x1=Math.min(pw-1,Math.ceil((q.x+q.half)*S)), y0=Math.max(0,Math.floor((q.y-q.half)*S)), y1=Math.min(ph-1,Math.ceil((q.y+q.half)*S));
    const col=(px,py,f)=>{ if(px<x0||py<y0||px>x1||py>y1) return; const p=(py*pw+px)*4; for(let m=0;m<3;m++) d[p+m]=Math.max(0,Math.min(255,f(d[p+m],m))); };
    for(let py=y0;py<=y1;py++) for(let px=x0;px<=x1;px++){ const x=(px+0.5)/S, y=(py+0.5)/S; if(!RELIEF_OK[tile(Math.floor(x),Math.floor(y))]) continue;
      const h=reliefGrid(q,q.H,x,y), k=reliefGrid(q,q.K,x,y), D=q.liquid?reliefGrid(q,q.D,x,y):9; if(!k&&Math.abs(h)<0.004) continue;
      const n=(hash2(px,py,55)-0.5)*12+(rfF(x*3,y*3,q.seed)-0.5)*32, up=h+RELIEF.level; let wet=0, sh=0;
      const under=C&&k<0.5&&up<0?C.bed:null, damp=C&&!under&&D<0.45?1-rfS(0.03,0.06+0.09*rfN(x*2.3,y*2.3,5),up):0,   /* damp ground near the water */ tone=(h>RELIEF.step1+0.05?[104,101,106]:[90,88,95]), rise=C?(rfF(x*9,y*9,3)-0.5)*26*(1-rfS(0.2,0.5,D)):0;
      if(lit){ const gy=reliefGrid(q,q.H,x,y+e)-reliefGrid(q,q.H,x,y-e), gx=reliefGrid(q,q.H,x+e,y)-reliefGrid(q,q.H,x-e,y); sh=Math.max(-46,Math.min(40,(gy+gx*0.45)*230));   /* the light comes from the top, as for the craters */
        if(C&&D<0.02&&h<-RELIEF.level) wet=0.55+Math.min(0.37,(-RELIEF.level-h)*4); else if(C&&k<0.5&&up>=0&&up<(q.liquid==='sap'?0.02:0.008)&&D<0.3) wet=-1; }
      col(px,py,(v,m)=>{ let c=under?under[m]+n*0.6:(v+rise)*(damp?1-damp*C.damp[m]:1); c=c*(1-k)+(tone[m]+n)*k; c+=sh; return wet>0?c*(1-wet)+C.water[m]*wet:wet<0?C.shore[m]:c; }); }
    if(lit&&C) for(const o of reliefShore(q)){ if(!RELIEF_OK[tile(Math.floor(o.x),Math.floor(o.y))]) continue; const sap=q.liquid==='sap', r=Math.max(0.5,o.s*S*1.15), X=o.x*S, Y=o.y*S, c=RELIEF_STONE[o.c]; if(!sap&&o.s<0.035) continue;   /* 2D: the stones and bubbles as pixels, lit from the top */
        for(let py=Math.floor(Y-r);py<=Y+r;py++) for(let px=Math.floor(X-r*o.w);px<=X+r*o.w;px++){ const u=(px+0.5-X)/(r*o.w), v=(py+0.5-Y)/r; if(u*u+v*v>1.15) continue; col(px,py,(q0,m)=>sap?[170,214,104][m]*(v<0?1:0.7):c[m]*(v<-0.1?1.35:v>0.45?0.6:1)); }
        if(!sap&&r>1) for(let px=Math.floor(X-r*o.w);px<=X+r*o.w;px++) col(px,Math.floor(Y+r)+1,v=>v*0.62); }
    for(const R of reliefRoots(q)) for(let i=0;i<R.length-1;i++) for(let t=0;t<1;t+=0.04){ const x=(q.x+R[i][0]*(1-t)+R[i+1][0]*t), y=(q.y+R[i][1]*(1-t)+R[i+1][1]*t); if(!RELIEF_OK[tile(Math.floor(x),Math.floor(y))]) continue; const px=Math.floor(x*S), py=Math.floor(y*S);
        col(px,py,(v,m)=>[104,62,112][m]); if(lit){ col(px,py+1,(v,m)=>v*0.92+[60,34,66][m]*0.08); } } } }
