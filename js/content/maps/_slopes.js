'use strict';
/* Crater rings, ramps, cliffs and plateaus (Dec 2026), shared by the game and the Map Editor: ) _ : % &
   The tiles stay what they are for walking; only the look changes. A ring of rim tiles becomes one round, crumbled ridge round a sunken floor, a ramp
   runs out into the ground at both ends, a cliff becomes a broken rock face. One field of heights (slope.H) gives the shading in 2D (slopeShade)
   and the shape of the ground in 3D (33j), so both show the same. Dust also blows a little over the edge of plating (=). */
const SLOPE = {
  wander:0.32,      /* how far these edges stray from the tile line (tiles) */
  rimBump:0.35,     /* how uneven the top of a crater ring is (0–1) */
  boulders:0.55, pebbles:1.2,   /* loose stones per tile of crater ring or cliff foot */
  plateDust:0.9,   /* how thick the dust lies on the edge of plating (0 = none) */
  shade:330         /* 2D: how strong slopes catch the light */
};
const SLOPE_CH = { ')':1, '_':2, ':':3, '&':4, '%':5 };
const SLOPE_H = { rim:0.4, crater:-0.5, plateau:0.9, cliff:1.15 };   /* heights (tiles) for the 2D shading; in 3D VIEW3D's own */
const SLOPE_COL = { rim:[96,96,102], floor:[50,52,60], ramp:[86,84,86], high:[98,95,98], face:[70,67,66] };
/* near(tx,ty): does the picture of this tile change; at(k,x,y): share round a point of 0 rim, 1 floor, 2 ramp, 3 high ground (plateau and cliff), 4 cliff, 5 the plain tile heights, 6 open ground beside plating; H(x,y): height */
function groundSlopes(get,w,h){ const W=w+6, C=new Uint8Array(W*(h+6)).fill(9), N=8, GW=(w+4)*N+1, GH=(h+4)*N+1, CH=7; let any=false, G=null, TH=null;
  for(let y=-3;y<h+3;y++) for(let x=-3;x<w+3;x++){ const c=get(x,y), k=ROCK_CH[c]?9:SLOPE_CH[c]||(PATCH_ON[c]?6:c==='='||c==='D'?7:0); C[(y+3)*W+x+3]=k; if(k>0&&k<6) any=true; }
  const at=(x,y)=>x<-3||y<-3||x>=w+3||y>=h+3?9:C[(y+3)*W+x+3];
  const base=c=>c===1?SLOPE_H.rim:c===2?SLOPE_H.crater:c===4?SLOPE_H.plateau:c===5?SLOPE_H.cliff:0;
  const th=(x,y)=>{ if(!TH) TH=new Float32Array(W*(h+6)).fill(99); if(x<-3||y<-3||x>=w+3||y>=h+3) return 0; const i=(y+3)*W+x+3; if(TH[i]<98) return TH[i]; const c=at(x,y); let v=base(c); if(c===3){ let s=0,n=0; for(let q=-1;q<2;q++) for(let p=-1;p<2;p++){ const o=at(x+p,y+q); if(o!==3&&o!==1&&o!==5&&o!==9){ s+=base(o); n++; } } v=n?s/n:0; } return TH[i]=v; };   /* a ramp: between what lies at its ends */
  const node=(gx,gy)=>{ if(!G) G=new Float32Array(GW*GH*CH).fill(NaN); const o=(gy*GW+gx)*CH; if(G[o]===G[o]) return o; const x=gx/N-2, y=gy/N-2, P=SLOPE.wander*2;
    const X=x+(rfN(x*0.75+2,y*0.75,91)-0.5)*P+(rfN(x*2.3,y*2.3+3,92)-0.5)*P*0.35, Y=y+(rfN(x*0.75,y*0.75+4,93)-0.5)*P+(rfN(x*2.3+7,y*2.3,94)-0.5)*P*0.35, i=Math.floor(X), j=Math.floor(Y), u=X-i, v=Y-j;
    const a=[(1-u)*(1-u)/2,0,u*u/2], b=[(1-v)*(1-v)/2,0,v*v/2]; a[1]=1-a[0]-a[2]; b[1]=1-b[0]-b[2]; let s=0, r=0, f=0, m=0, p=0, c5=0, l=0, g=0;
    for(let q=0;q<3;q++) for(let t=0;t<3;t++){ const c=at(i+t-1,j+q-1), k=a[t]*b[q]; if(c===9) continue; s+=k; l+=k*th(i+t-1,j+q-1); if(c===1) r+=k; else if(c===2) f+=k; else if(c===3) m+=k; else if(c===4) p+=k; else if(c===5){ p+=k; c5+=k; } else if(c===6) g+=k; }
    if(s<0.02) s=1; G[o]=r/s; G[o+1]=f/s; G[o+2]=m/s; G[o+3]=p/s; G[o+4]=c5/s; G[o+5]=l/s; G[o+6]=g/s; return o; };
  const A=(k,x,y)=>{ let gx=(x+2)*N, gy=(y+2)*N; gx=gx<0?0:gx>GW-1.001?GW-1.001:gx; gy=gy<0?0:gy>GH-1.001?GH-1.001:gy; const i=Math.floor(gx), j=Math.floor(gy), u=gx-i, v=gy-j, a=node(i,j), b=node(i+1,j), c=node(i,j+1), d=node(i+1,j+1); return (G[a+k]*(1-u)+G[b+k]*u)*(1-v)+(G[c+k]*(1-u)+G[d+k]*u)*v; };
  const near=(tx,ty)=>{ if(!any||at(tx,ty)===9||at(tx,ty)===7||at(tx,ty)===0) return false; for(let j=-2;j<3;j++) for(let i=-2;i<3;i++){ const c=at(tx+i,ty+j); if(c>0&&c<6) return true; } return false; };
  const plate=(tx,ty)=>{ if(at(tx,ty)!==7) return false; for(let j=-2;j<3;j++) for(let i=-2;i<3;i++) if(at(tx+i,ty+j)===6) return true; return false; };
  /* V: heights { rim, crater, plateau, cliff } */
  const H=(x,y,V)=>{ V=V||SLOPE_H; const r=A(0,x,y), f=A(1,x,y), m=A(2,x,y), p=A(3,x,y), n=rfN(x*1.7,y*1.7,95), n2=rfN(x*4.5,y*4.5,96);
    let q=V.rim*1.35*rfS(0.12,0.72,r)*(1-SLOPE.rimBump+SLOPE.rimBump*2*(n*0.6+n2*0.4))+V.crater*rfS(0.12,0.62,f);
    if(p>0.02){ const s=rfS(0.5,0.74,p+(n2-0.5)*0.08); q=q*(1-s)+s*(V.plateau+(V.cliff-V.plateau)*rfS(0.1,0.6,A(4,x,y))*(0.4+n)); }
    if(m>0.02){ const t=rfS(0.05,0.4,m); q+=(A(5,x,y)-q)*t; } return q; };
  return { any, at, near, plate, A, H }; }
/* paint tile tx,ty: the ground's materials, no light (that is slopeShade in 2D, the sun in 3D) */
function slopePaint(d,pw,S,E,tx,ty){ const L=E.slope, own=L.at(tx,ty), soft=own===6, K=SLOPE_COL, pf=soft?null:E.patch.tile(tx,ty,S), R=PATCH_COL.r, U=PATCH_COL.d, I=PATCH_COL.i;
  for(let j=0;j<S;j++) for(let i=0;i<S;i++){ const px=tx*S+i, py=ty*S+j, x=(px+0.5)/S, y=(py+0.5)/S, k=(py*pw+px)*4, h1=hash2(px,py,7), h2=hash2(px>>2,py>>2,3), t=(h2-0.5)*10+(h1>0.9?9:0)-(h1<0.06?10:0); let c0=d[k], c1=d[k+1], c2=d[k+2];
    if(!soft){ const q=pf(i,j); c0=R[0]+(U[0]-R[0])*q[0]+t; c1=R[1]+(U[1]-R[1])*q[0]+t; c2=R[2]+(U[2]-R[2])*q[0]+t; if(q[1]){ c0=I[0]+t; c1=I[1]+t; c2=I[2]+t; } }
    const mix=(C,f,e)=>{ c0+=(C[0]+e-c0)*f; c1+=(C[1]+e-c1)*f; c2+=(C[2]+e-c2)*f; }, n=rfN(x*3.4,y*3.4,97)-0.5, g=(hash2(px,py,98)-0.5)*0.22, r=L.A(0,x,y), f=L.A(1,x,y), m=L.A(2,x,y), p=L.A(3,x,y);
    if(f>0.05) mix(K.floor,rfS(0.3,0.62,f+n*0.2+g*0.6),t);
    if(p>0.05){ const e=p+n*0.1; mix(K.face,rfS(0.44,0.5,e),t+(((y*S+n*9)|0)%5===0?-12:0)); mix(K.high,rfS(0.66,0.76,e+g*0.4),t); }
    if(r>0.05){ const e=r+n*0.24+g*0.5, a=rfS(0.22,0.46,e); if(a>0){ const v=rfW(x*2.6+n*0.5,y*2.6,99); mix(K.rim,a*(0.55+0.45*rfS(0.3,0.6,e)),t+(v[1]-0.5)*26-(1-rfS(0,0.09,v[0]))*24); } }   /* the ring: broken blocks, thinner towards its edges */
    if(m>0.05){ const a=rfS(0.2,0.6,m+n*0.4+g*0.6); if(a>0){ const e=0.12, gx=L.A(5,x+e,y)-L.A(5,x-e,y), gy=L.A(5,x,y+e)-L.A(5,x,y-e), l=Math.hypot(gx,gy)||1, across=(-x*gy+y*gx)/l, along=(x*gx+y*gy)/l; mix(K.ramp,a*0.85,t*0.8+(rfN(across*6.5,along*0.8,100)-0.5)*26); } }   /* a trodden slope: worn streaks run up and down it */
    d[k]=c0<0?0:c0>255?255:c0; d[k+1]=c1<0?0:c1>255?255:c1; d[k+2]=c2<0?0:c2>255?255:c2; d[k+3]=255; } }
/* dust blown over the edge of plating */
function platePaint(d,pw,S,E,tx,ty){ const L=E.slope, pf=E.patch.tile(tx,ty,S), R=PATCH_COL.r, U=PATCH_COL.d; if(!SLOPE.plateDust) return;
  for(let j=0;j<S;j++) for(let i=0;i<S;i++){ const px=tx*S+i, py=ty*S+j, x=(px+0.5)/S, y=(py+0.5)/S, g=L.A(6,x,y); if(g<0.02) continue; const a=SLOPE.plateDust*rfS(0.2,0.65,g+(rfN(x*1.6,y*1.6,101)-0.5)*0.7+(hash2(px,py,102)-0.5)*0.35); if(a<=0) continue;
    const q=pf(i,j)[0], k=(py*pw+px)*4, t=(hash2(px>>2,py>>2,3)-0.5)*10; for(let c=0;c<3;c++) d[k+c]+=(R[c]+(U[c]-R[c])*q+t-d[k+c])*a; } }
/* 2D only: light from the north-west on every slope */
function slopeShade(d,pw,S,E,skip){ const L=E.slope; if(!L.any) return; const o=1.6/S; for(let ty=0;ty<E.h;ty++) for(let tx=0;tx<E.w;tx++){ if(!L.near(tx,ty)||(skip&&skip(tx,ty))) continue;
    for(let j=0;j<S;j++) for(let i=0;i<S;i++){ const x=tx+(i+0.5)/S, y=ty+(j+0.5)/S; if(E.d(x,y)<0) continue; let v=(L.H(x+o*0.5,y+o)-L.H(x-o*0.5,y-o))*SLOPE.shade*0.5; v=v>34?34:v<-40?-40:v; const k=((ty*S+j)*pw+tx*S+i)*4; for(let c=0;c<3;c++) d[k+c]=Math.max(0,Math.min(255,d[k+c]+v)); } } }
