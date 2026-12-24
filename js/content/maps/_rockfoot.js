'use strict';
/* The foot of the high rock (Dec 2026), shared by the game and the Map Editor: where the rock (# ^ *) meets the ground.
   The tiles stay what they are for walking; only the look changes: the edge wanders a little to both sides of the tile line, corners are
   worn round, dust climbs the rock and loose stones lie at its foot. rockEdge() gives the shape, rockFootPaint() paints it into the ground
   and rockStones() says where the stones lie, so the 2D picture and the 3D models (33j-view3d-rockfoot.js) agree. */
const ROCK_FOOT = {
  wander:0.28,      /* how far the edge strays from the tile line (tiles) */
  rough:0.12,       /* the small jags on top of that */
  apron:0.26,       /* 3D: how high the dust is piled up against the rock (tiles) … */
  reach:0.7,        /* … and how far out it runs */
  dust:0.55,        /* how high the dust climbs the rock face (tiles) */
  boulders:1.3, slabs:0.3, pebbles:3   /* loose stones per tile of edge */
};
const ROCK_CH = { '#':1, '^':1, '*':1 };
const ROCK_FOOT_OK = { '.':1, ',':1, 'o':1, 'O':1, '@':1, '~':1, '_':1, '&':1, t:1, T:1, '{':1, '[':1, '}':1, ']':1 };   /* open ground: here the rock may stick out and stones may lie; elsewhere (plating, ramps, pipes) the edge only draws back */
/* Patches on the ground (Dec 2026): brown dust (,) and ice (~) run out into the regolith instead of stopping at the tile line. Look only. */
const PATCH_EDGE = {
  wander:0.55,   /* how far the edge of a patch strays from the tile line (tiles) */
  soft:0.2,      /* dust: how gradually it thins out (0 = a sharp edge) */
  grain:0.4,     /* dust: how speckled the thinning-out is */
  rim:14         /* ice: how much lighter its broken edge is (colour steps) */
};
const PATCH_ON = { '.':'r', ',':'d', 'o':'r', 'O':'r', '@':'r', '~':'i', t:'r', T:'r', '{':'r', '[':'r', '}':'r', ']':'r' };   /* r regolith, d dust, i ice; other ground (plating, rims, ramps …) keeps its own straight edge */
const PATCH_COL = { r:[70,72,82], d:[86,82,76], i:[132,164,180] };
/* patches of a layout: near(tx,ty) = does this tile lie at the edge of one; tile(tx,ty,S) = per pixel [how much dust, how much ice] */
function groundPatches(get,w,h){ const W=w+8, K=new Uint8Array(W*(h+8)), raw=(x,y)=>PATCH_ON[get(x,y)]||'', at=(x,y)=>x<-4||y<-4||x>=w+4||y>=h+4?0:K[(y+4)*W+x+4];   /* 0 none, 1 regolith, 2 dust, 3 ice */
  for(let y=-4;y<h+4;y++) for(let x=-4;x<w+4;x++){ let c=raw(x,y); if(!c) continue; if(c==='r'){ let d=0, i=0; for(let q=-1;q<2;q++) for(let p=-1;p<2;p++){ const o=raw(x+p,y+q); if(o==='d') d++; else if(o==='i') i++; } if(d>5) c='d'; else if(i>5) c='i'; }   /* a crate or a marker in the middle of a patch leaves no hole in it */
    K[(y+4)*W+x+4]=c==='r'?1:c==='d'?2:3; }
  const near=(tx,ty)=>{ const own=raw(tx,ty); if(!own) return false; let a=0; for(let j=-2;j<3;j++) for(let i=-2;i<3;i++){ const c=at(tx+i,ty+j); if(!c) continue; if(!a) a=c; else if(c!==a) return true; } return a!=={ r:1, d:2, i:3 }[own]; };
  /* the share of dust and ice round a point, over the tiles that can carry them (a soft 3×3 window) */
  const cov=(x,y)=>{ const P=PATCH_EDGE.wander*2, X=x+(rfN(x*0.7+5,y*0.7,81)-0.5)*P+(rfN(x*1.9,y*1.9+3,82)-0.5)*P*0.5, Y=y+(rfN(x*0.7,y*0.7+9,83)-0.5)*P+(rfN(x*1.9+6,y*1.9,84)-0.5)*P*0.5, i=Math.floor(X), j=Math.floor(Y), u=X-i, v=Y-j;
    const a=[(1-u)*(1-u)/2,0,u*u/2], b=[(1-v)*(1-v)/2,0,v*v/2]; a[1]=1-a[0]-a[2]; b[1]=1-b[0]-b[2]; let s=0, d=0, e=0; for(let q=0;q<3;q++) for(let p=0;p<3;p++){ const c=at(i+p-1,j+q-1), k=a[p]*b[q]; if(!c) continue; s+=k; if(c===2) d+=k; else if(c===3) e+=k; } return s>0.02?[d/s,e/s]:null; };
  const tile=(tx,ty,S)=>{ const N=4, G=[]; for(let j=0;j<=N;j++) for(let i=0;i<=N;i++) G.push(cov(tx+i/N,ty+j/N)); const c0=at(tx,ty), own=[c0===2?1:0,c0===3?1:0], F=PATCH_EDGE;   /* the slow part on a coarse grid, the grain per pixel */
    return (i,j)=>{ const u=(i+0.5)/S*N, v=(j+0.5)/S*N, a=Math.floor(u), b=Math.floor(v), f=u-a, g=v-b, k=b*(N+1)+a, q=n=>{ const A=G[k]||own, B=G[k+1]||own, C=G[k+N+1]||own, D=G[k+N+2]||own; return (A[n]*(1-f)+B[n]*f)*(1-g)+(C[n]*(1-f)+D[n]*f)*g; };
      const x=tx+(i+0.5)/S, y=ty+(j+0.5)/S, px=tx*S+i, py=ty*S+j, n=(rfN(x*4.2,y*4.2,85)-0.5)*0.28, d=q(0), e=q(1); let D=0, I=0;
      if(d>0.02){ D=d>0.98?1:rfS(0.5-F.soft-0.02,0.5+F.soft+0.02,d+n+(hash2(px,py,86)-0.5)*F.grain); }
      if(e>0.02) I=e>0.98?1:e+n>0.5?(e+n<0.58?2:1):0;   /* 2: its broken edge */
      return [D,I]; }; };
  return { near, tile }; }
/* bring the pixels of tile tx,ty over from their own tile's colour to that of the patches */
function patchPaint(d,pw,S,E,tx,ty){ const ch=E.get(tx,ty), own=PATCH_ON[ch]; if(!own) return; const f=E.patch.tile(tx,ty,S), B=PATCH_COL[own], R=PATCH_COL.r, U=PATCH_COL.d, C=PATCH_COL.i;
  for(let j=0;j<S;j++) for(let i=0;i<S;i++){ const q=f(i,j), k=((ty*S+j)*pw+tx*S+i)*4, strip=(i+j*2+tx*3)%11===0; for(let c=0;c<3;c++){ let v=d[k+c]-B[c]; if(own==='i'&&strip) v=Math.min(v,6); let t=R[c]+(U[c]-R[c])*q[0]; if(q[1]) t=C[c]+(strip?(c<2?30:24):0)+(q[1]===2?PATCH_EDGE.rim:0); v+=t; d[k+c]=v<0?0:v>255?255:v; } } }
/* the shape of the edge. d(x,y): < 0 rock, > 0 ground, about the distance in tiles (−0.5…0.5); out(x,y): the same, wider (−1…1); near(tx,ty): is this tile beside the edge */
function rockEdge(get,w,h){ const W=w+4, M=new Uint8Array(W*(h+4)), F=ROCK_FOOT; for(let y=-2;y<h+2;y++) for(let x=-2;x<w+2;x++) M[(y+2)*W+x+2]=ROCK_CH[get(x,y)]?1:0;
  const at=(x,y)=>M[(y<-2?0:y>h+1?h+3:y+2)*W+(x<-2?0:x>w+1?w+3:x+2)], cov=(x,y)=>{ x-=0.5; y-=0.5; const i=Math.floor(x), j=Math.floor(y), u=x-i, v=y-j; return (at(i,j)*(1-u)+at(i+1,j)*u)*(1-v)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*v; };
  const wx=(x,y)=>(rfN(x*0.8+3,y*0.8,61)-0.5)*2.4*F.wander, wy=(x,y)=>(rfN(x*0.8,y*0.8+7,62)-0.5)*2.4*F.wander;
  const d=(x,y)=>{ const c=cov(x+wx(x,y),y+wy(x,y)); let e=0.5-c; if(c>0&&c<1) e+=(rfN(x*3.1,y*3.1,63)*0.6+rfN(x*7.3,y*7.3,64)*0.4-0.5)*2*F.rough*Math.min(1,8*c*(1-c));
    if(e<0.02){ const tx=Math.floor(x), ty=Math.floor(y); if(!at(tx,ty)&&!ROCK_FOOT_OK[get(tx,ty)]) e=0.02; } return e; };
  const out=(x,y)=>{ const X=x+wx(x,y), Y=y+wy(x,y); return 1-(cov(X-0.5,Y-0.5)+cov(X+0.5,Y-0.5)+cov(X-0.5,Y+0.5)+cov(X+0.5,Y+0.5))/2; };
  const near=(tx,ty)=>{ const a=at(tx,ty); for(let j=-1;j<2;j++) for(let i=-1;i<2;i++) if(at(tx+i,ty+j)!==a) return true; return false; };
  return { w, h, get, at, d, out, near, patch:groundPatches(get,w,h), slope:groundSlopes(get,w,h) }; }
/* the loose stones: { x, y, r (tiles), k:'boulder'|'slab'|'pebble', s:seed 0–1, a:direction towards the rock, tone } */
function rockStones(E){ const F=ROCK_FOOT, L=[]; for(let ty=0;ty<E.h;ty++) for(let tx=0;tx<E.w;tx++){ if(!E.near(tx,ty)&&!E.slope.near(tx,ty)) continue; const ch=E.get(tx,ty); if(E.slope.near(tx,ty)) slopeStones(E,tx,ty,L); if(!E.near(tx,ty)) continue; if(!E.at(tx,ty)&&!ROCK_FOOT_OK[ch]) continue;
    let q=0; const put=(k,n,lo,hi,r0,r1)=>{ n*=1.7; const N=Math.floor(n)+(hash2(tx,ty,70+q)<n%1?1:0); for(let i=0;i<N;i++){ q++; const x=tx+hash2(tx,ty,100+q*5), y=ty+hash2(tx,ty,101+q*5), d=E.d(x,y); if(d<lo||d>hi) continue; const s=hash2(tx,ty,102+q*5), t=hash2(tx,ty,103+q*5);
        const g=0.08, gx=E.out(x+g,y)-E.out(x-g,y), gy=E.out(x,y+g)-E.out(x,y-g); if(Math.abs(gx)+Math.abs(gy)<0.02) continue; L.push({ x, y, k, r:r0+(r1-r0)*s*s, s:t, a:Math.atan2(-gy,-gx), tone:hash2(tx,ty,104+q*5) }); } };
    const patch=0.35+1.3*rfN(tx*0.45,ty*0.45,65);   /* here a heap, there almost none */
    put('boulder',F.boulders*patch,-0.06,0.2,0.1,0.27); put('slab',F.slabs*patch,-0.08,0.14,0.2,0.4); put('pebble',F.pebbles*patch,0,0.42,0.03,0.07); }
  return L.sort((a,b)=>a.y-b.y); }
/* stones on a crater's ring and at the foot of a cliff, lighter than those of the dark rock */
function slopeStones(E,tx,ty,L){ const Z=E.slope, F=SLOPE; if(!Z.at(tx,ty)||Z.at(tx,ty)===3) return; const patch=0.3+1.4*rfN(tx*0.5,ty*0.5,73); let q=0;
  for(const [k,n0,r0,r1] of [['boulder',F.boulders,0.08,0.22],['pebble',F.pebbles,0.03,0.07]]){ const n=n0*patch*2, N=Math.floor(n)+(hash2(tx,ty,74+q)<n%1?1:0); for(let i=0;i<N;i++){ q++; const x=tx+hash2(tx,ty,300+q*4), y=ty+hash2(tx,ty,301+q*4), r=Z.A(0,x,y), p=Z.A(3,x,y), m=Z.A(2,x,y); if(m>0.12||E.d(x,y)<0.05) continue;
      if(!(r>(k==='boulder'?0.32:0.16)||(p>0.32&&p<0.5))) continue; const s=hash2(tx,ty,302+q*4); L.push({ x, y, k, r:r0+(r1-r0)*s*s, s:hash2(tx,ty,303+q*4), a:s*6, tone:0.55+hash2(tx,ty,304+q*4)*0.75, pale:true }); } } }
/* paint the edge into RGBA pixels d (pw×ph, S pixels per tile). Stones go on with rockStonePaint (2D only: in 3D they are models). skip(tx,ty): leave this tile out (the Map Editor keeps what did not change) */
function rockFootPaint(d,pw,ph,S,E,skip){ const c1=v=>v<0?0:v>255?255:v;
  for(let ty=0;ty<E.h;ty++) for(let tx=0;tx<E.w;tx++){ const pt=E.patch.near(tx,ty), rk=E.near(tx,ty), sl=E.slope.near(tx,ty), pl=E.slope.plate(tx,ty); if(!pt&&!rk&&!sl&&!pl||(skip&&skip(tx,ty))) continue; if(pt) patchPaint(d,pw,S,E,tx,ty); if(sl) slopePaint(d,pw,S,E,tx,ty); if(pl) platePaint(d,pw,S,E,tx,ty); if(!rk) continue;   /* slopes: _slopes.js */ const own=E.at(tx,ty), ch=E.get(tx,ty); if(!own&&(ch===')'||ch==='%'||ch===':')) continue;
    const nb=[]; if(own){ for(let j=-1;j<2;j++) for(let i=-1;i<2;i++) if(!E.at(tx+i,ty+j)){ const c=E.get(tx+i,ty+j); nb.push([tx+i+0.5,ty+j+0.5,c===','?[86,82,76]:c==='~'?[132,164,180]:c==='_'?[50,52,60]:c==='&'?[98,95,98]:c===')'?[96,96,102]:[70,72,82]]); } }
    for(let j=0;j<S;j++) for(let i=0;i<S;i++){ const px=tx*S+i, py=ty*S+j, x=(px+0.5)/S, y=(py+0.5)/S, e=E.d(x,y), k=(py*pw+px)*4, n=hash2(px,py,7), n2=hash2(px>>2,py>>2,3); if(own&&ch==='*'&&Math.abs(i-8)+Math.abs(j-9)<5) continue;
      let r=d[k], g=d[k+1], b=d[k+2];
      if(own&&e>-0.34){ let B=null, best=9; for(const q of nb){ const D=Math.hypot(q[0]-x,q[1]-y)+rfN(x*3,y*3,66)*0.5; if(D<best){ best=D; B=q[2]; } } const t=(n2-0.5)*10+(n>0.9?9:0)-(n<0.06?10:0);   /* the ground beside it, carried on */
        if(e>0){ r=B[0]+t; g=B[1]+t; b=B[2]+t; }
        else { const v=(ch==='^'?26:36)+(n2*10|0)+(n>0.93?10:0), f=rfS(-0.05-0.28*rfN(x*2.6,y*2.6,67),0.02,e)*0.75; r=v+(B[0]*0.86-v)*f; g=v+(B[1]*0.86-v)*f; b=v+8+(B[2]*0.86-v-8)*f; } }   /* dust on the lowest rock, in tongues */
      else if(!own&&e<=0){ const v=36+(n2*10|0)+(n>0.93?10:0), f=rfS(-0.05-0.28*rfN(x*2.6,y*2.6,67),0.02,e)*0.75; r=v+(r*0.86-v)*f; g=v+(g*0.86-v)*f; b=v+8+(b*0.86-v-8)*f; }
      if(e>0){ const up=E.d(x,y-0.16)<0?1:0.45, s=(1-rfS(0,0.2,e))*24*up; r-=s; g-=s; b-=s;   /* the shadow in the corner, deeper under rock to the north */
        const o=E.out(x,y); if(o<0.8){ const m=rfN(x*2.2,y*2.2,68)*(1-rfS(0.15,0.8,o)), h=hash2(px,py,69); if(h<m*0.2){ const u=h<m*0.1?-15:13; r+=u; g+=u; b+=u; } } }   /* grit */
      else if(e>-0.2){ const l=E.d(x,y-0.09)>0?26:E.d(x-0.09,y)>0?12:0; r+=l; g+=l; b+=l; }   /* the light from the north catches the edge */
      d[k]=c1(r); d[k+1]=c1(g); d[k+2]=c1(b); d[k+3]=255; } } }
/* the stones as small shaded blobs */
function rockStonePaint(d,pw,ph,S,L){ for(const o of L){ const R=o.r*S, X=o.x*S, Y=o.y*S, long=o.k==='slab'?1.25:1, fl=o.k==='slab'?0.62:0.8, co=Math.cos(o.a+Math.PI/2+(o.s-0.5)), si=Math.sin(o.a+Math.PI/2+(o.s-0.5)), v0=56+o.tone*34, sd=Math.floor(o.s*900);
    const n=Math.ceil(R*long+1); if(o.k==='pebble'){ const p=(Math.floor(Y)*pw+Math.floor(X))*4; if(d[p]!=null) for(let c=0;c<3;c++) d[p+c]=Math.min(255,v0+18+c*2); if(R>0.8&&d[p+pw*4]!=null) for(let c=0;c<3;c++) d[p+pw*4+c]*=0.7; continue; }
    for(let j=-n;j<=n+1;j++) for(let i=-n;i<=n;i++){ const px=Math.floor(X)+i, py=Math.floor(Y)+j; if(px<0||py<0||px>=pw||py>=ph) continue; const u=(i*co+j*si)/long, w=(-i*si+j*co)/fl, m=rfPoly(u,w,o.k==='slab'?5:6,sd,R*1.05), k=(py*pw+px)*4;
      if(m<=1){ const v=v0+(j<-R*0.25?26:j>R*0.3?-24:0)+(hash2(px,py,71)-0.5)*10-(i>R*0.4?8:0); d[k]=v; d[k+1]=v; d[k+2]=v+7; }
      else if(j>0&&rfPoly((i*co+(j-1.6)*si)/long,(-i*si+(j-1.6)*co)/fl,o.k==='slab'?5:6,sd,R*1.05)<=1){ d[k]*=0.55; d[k+1]*=0.55; d[k+2]*=0.6; } } } }
