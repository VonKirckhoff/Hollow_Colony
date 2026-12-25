'use strict';
/* ---------- 3D: the walls (Dec 2026): hab walls (V), reinforced concrete (K), walls that fell over (v x), the joint with rock ----------
   Called from v3KitBuild (33g), one tile at a time, from the stretches in w.runs (structLayout in js/content/maps/_structures.js); the heights come
   from structWallTop and structFallTop there, so the 2D picture and the model always match. Merged with the rest of the kit, per material.
   What moves (v3WallFx): the emergency lamps, the crackling cables, the grit, the bullet marks. Nothing here can be destroyed. */
const K3W={};   /* materials, made once */
function k3wTex(w,h,draw){ const [c,x]=pxCtx(w,h,true); draw(x,w,h); const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=4; return t; }
const k3wSpeck=(x,w,h,n,a)=>{ for(let i=0;i<n;i++){ x.fillStyle=hash2(i,w,1)<0.5?`rgba(0,0,0,${a})`:`rgba(255,255,255,${a*0.7})`; x.fillRect(hash2(i,1,2)*w,hash2(i,2,3)*h,1+hash2(i,3,4)*2,1+hash2(i,4,5)*1.5); } };
const k3wGrime=(x,w,h,k)=>{ let g=x.createLinearGradient(0,h,0,h*0.5); g.addColorStop(0,`rgba(98,88,74,${k})`); g.addColorStop(1,'rgba(98,88,74,0)'); x.fillStyle=g; x.fillRect(0,0,w,h);
  g=x.createLinearGradient(0,0,0,h*0.2); g.addColorStop(0,'rgba(0,0,0,.35)'); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(0,0,w,h); };
const k3wStreak=(x,X,Y,L,W,col)=>{ const g=x.createLinearGradient(0,Y,0,Y+L); g.addColorStop(0,col); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(X,Y,W,L); };
function k3wCrack(x,X,Y,n,s,col,k=1){ x.strokeStyle=col; let a=1.2+hash2(s,1,1)*0.8; x.beginPath(); x.moveTo(X,Y); for(let i=0;i<n;i++){ a+=(hash2(s,i,2)-0.5)*1.3; X+=Math.cos(a)*9*k; Y+=Math.sin(a)*9*k; x.lineTo(X,Y); } x.lineWidth=1.3; x.stroke(); }
function k3wMats(){ if(K3W.ok) return K3W; k3Mats(); const L=o=>v3Fogify(new THREE.MeshLambertMaterial(o),false,1), S=256;
  /* one hab panel: a tile wide, a wall high; worn paint, pressed frames, an orange band, bolts with rust running down */
  const panel=v=>k3wTex(S,S,(x,w,h)=>{ x.fillStyle=['#9aa3aa','#8d979f','#a39f94'][v]; x.fillRect(0,0,w,h);
    for(let i=0;i<60;i++){ x.fillStyle=`rgba(${i%2?'255,255,255':'0,0,0'},.025)`; x.fillRect(0,hash2(i,v,3)*h,w,1+hash2(i,v,4)*9); }
    x.fillStyle=v===2?'#a8562a':'#c07a2c'; x.fillRect(0,h*0.44,w,h*0.055); for(let i=0;i<260;i++){ x.fillStyle='rgba(74,80,86,.8)'; x.fillRect(hash2(i,v,8)*w,h*0.435+hash2(i,v,9)*h*0.065,1+hash2(i,1,v)*5,1+hash2(i,2,v)*2); }
    x.strokeStyle='rgba(20,24,28,.75)'; x.lineWidth=2.5; x.strokeRect(7,9,w-14,h*0.4-5); x.strokeRect(7,h*0.52,w-14,h*0.38); x.strokeStyle='rgba(255,255,255,.22)'; x.lineWidth=1; x.strokeRect(9,11,w-18,h*0.4-9); x.strokeRect(9,h*0.52+2,w-18,h*0.38-4);
    for(let i=0;i<13;i++) for(const Y of [4,h*0.42,h*0.51,h*0.93]){ const X=10+i*19.5; x.fillStyle='rgba(20,22,26,.8)'; x.fillRect(X-2,Y-1,5,4); x.fillStyle='#b9c0c5'; x.fillRect(X-2,Y-2,4,4); if(hash2(i,Y|0,v)<0.35) k3wStreak(x,X-1.5,Y,20+hash2(i,v,6)*55,3.5,'rgba(122,62,24,.6)'); }
    for(let i=0;i<60;i++){ x.strokeStyle=`rgba(${i%3?'225,230,234':'40,44,48'},.28)`; x.lineWidth=0.7; const X=hash2(i,v,11)*w, Y=hash2(i,v,12)*h; x.beginPath(); x.moveTo(X,Y); x.lineTo(X+(hash2(i,v,13)-0.5)*35,Y+(hash2(i,v,14)-0.5)*13); x.stroke(); }
    for(let i=0;i<9;i++){ const X=hash2(i,v,21)*w, Y=hash2(i,v,22)*h, r=3+hash2(i,v,23)*11; x.fillStyle='rgba(108,58,26,.7)'; for(let j=0;j<16;j++){ x.beginPath(); x.arc(X+(hash2(i,j,v)-0.5)*r*2,Y+(hash2(j,i,v)-0.5)*r*2,r*0.3*hash2(i,j,9),0,7); x.fill(); } }
    k3wSpeck(x,w,h,1800,0.09); k3wGrime(x,w,h,0.75); });
  /* cast concrete: formwork seams and tie holes, cracks, weather */
  const conc=k3wTex(S,S,(x,w,h)=>{ x.fillStyle='#8b8983'; x.fillRect(0,0,w,h);
    for(let i=0;i<40;i++){ const X=hash2(i,1,31)*w, Y=hash2(i,2,31)*h, r=20+hash2(i,3,31)*45, g=x.createRadialGradient(X,Y,0,X,Y,r); g.addColorStop(0,i%2?'rgba(40,34,28,.16)':'rgba(255,244,226,.12)'); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(0,0,w,h); }
    x.fillStyle='rgba(24,20,16,.5)'; x.fillRect(0,0,1.5,h); x.fillRect(0,h*0.5,w,1.5); for(const X of [0.25,0.75]) for(const Y of [0.38,0.62,0.85]){ x.beginPath(); x.arc(X*w,Y*h,3.5,0,7); x.fill(); k3wStreak(x,X*w-2,Y*h,35,4,'rgba(60,40,24,.45)'); }
    for(let i=0;i<5;i++) k3wCrack(x,hash2(i,7,41)*w,h*(0.25+hash2(i,8,41)*0.4),12,i+9,'rgba(20,16,12,.75)');
    for(let i=0;i<14;i++){ const X=hash2(i,5,51)*w, Y=hash2(i,6,51)*h, r=2.5+hash2(i,7,51)*6; x.fillStyle='rgba(38,32,26,.6)'; x.beginPath(); x.arc(X,Y,r,0,7); x.fill(); x.fillStyle='rgba(220,208,188,.35)'; x.beginPath(); x.arc(X+0.5,Y+1.5,r*0.75,0,7); x.fill(); }
    k3wSpeck(x,w,h,3000,0.1); k3wGrime(x,w,h,0.55); });
  const edge=L({color:'#8b9298'}); Object.assign(K3W,{ ok:true, p:[0,1,2].map(v=>L({map:panel(v)})), beam:L({map:k3Tex('#4b535c',0.8,0.3)}), edge, curl:L({color:'#8b9298',side:THREE.DoubleSide}), core:L({color:'#9c8653',flatShading:true}), foam:L({color:'#c0a765',flatShading:true}), dark:L({color:'#14171b'}),
    cast:L({map:conc,flatShading:true}), raw:L({color:'#74726c',flatShading:true}), rebar:L({color:'#6b3f22'}), dust:L({color:'#524e50'}), cable:L({color:'#15171a'}), copper:L({color:'#b8672e'}), rock:[L({color:'#55535a',flatShading:true}),L({color:'#4a4950',flatShading:true}),L({color:'#625e60',flatShading:true})],
    mark:{ V:null, K:null } }); K3W.thread=v3Fogify(new THREE.MeshLambertMaterial({color:'#694479',emissive:'#1a0d20'}),false,2); K3W.thread.userData.noShadow=true;
  for(const k of ['V','K']) K3W.mark[k]=v3Fogify(new THREE.MeshBasicMaterial({ map:k3wTex(32,32,x=>{ x.clearRect(0,0,32,32); const g=x.createRadialGradient(16,16,1,16,16,15); g.addColorStop(0,'rgba(5,5,6,1)'); g.addColorStop(.3,'rgba(18,16,15,.95)'); g.addColorStop(.42,k==='V'?'rgba(205,212,218,.8)':'rgba(196,188,172,.75)'); g.addColorStop(1,'rgba(150,145,135,0)'); x.fillStyle=g; x.fillRect(0,0,32,32); }), transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-3 }));
  return K3W; }
/* a stretch of wall along v, from a to b tiles off the tile's middle, off tiles aside: two faces, a broken top, closed ends. hf(s) = height, bump(s,y) = how far the face stands out */
function k3Slab(B,m,o){ const {cx,cz,v,a,b,off=0,T,y0=0,hf,bump=null,N=8,M=1,mt=m}=o, n=v[0]?[0,1]:[1,0], P=[], U=[], P2=[], U2=[];
  const wa=s=>v[0]?cx+v[0]*s:cz+v[1]*s, pt=(s,sd,y)=>{ const l=off+sd*(T/2+(bump?bump(s,y):0)); return [cx+v[0]*s+n[0]*l,y,cz+v[1]*s+n[1]*l]; };
  const top=[]; for(let i=0;i<=N;i++) top.push(Math.max(y0+0.01,hf(a+(b-a)*i/N)));
  for(let i=0;i<N;i++){ const s0=a+(b-a)*i/N, s1=a+(b-a)*(i+1)/N, h0=top[i], h1=top[i+1];
    for(const sd of [-1,1]) for(let j=0;j<M;j++){ const y=(h,k)=>y0+(h-y0)*k/M, q=[[s0,y(h0,j)],[s1,y(h1,j)],[s1,y(h1,j+1)],[s0,y(h0,j+1)]]; k3Quad(P,U,...q.map(c=>pt(c[0],sd,c[1])),n[0]*sd,0,n[1]*sd,q.map(c=>[wa(c[0]),c[1]/1.6])); }
    k3Quad(P2,U2,pt(s0,-1,h0),pt(s1,-1,h1),pt(s1,1,h1),pt(s0,1,h0),0,1,0,K3_UV); }
  for(const [s,d,h] of [[a,-1,top[0]],[b,1,top[N]]]) k3Quad(P2,U2,pt(s,-1,y0),pt(s,1,y0),pt(s,1,h),pt(s,-1,h),v[0]*d,0,v[1]*d,K3_UV);
  B.add(k3Geo(P,U),m); B.add(k3Geo(P2,U2),mt); }
const K3_UV=[[0,0],[1,0],[1,1],[0,1]];
function k3Quad(p,u,p0,p1,p2,p3,nx,ny,nz,uv){ const e=[p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]], f=[p2[0]-p0[0],p2[1]-p0[1],p2[2]-p0[2]], d=(e[1]*f[2]-e[2]*f[1])*nx+(e[2]*f[0]-e[0]*f[2])*ny+(e[0]*f[1]-e[1]*f[0])*nz, q=d>=0?[0,1,2,0,2,3]:[0,2,1,0,3,2], A=[p0,p1,p2,p3]; for(const i of q){ p.push(...A[i]); u.push(...uv[i]); } }
function k3Geo(p,u){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3)); g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(u),2)); g.computeVertexNormals(); return g; }
const k3wTube=(B,m,pts,r,n=5,k=4)=>B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(p[0],p[1],p[2]))),n,r,k,false),m);
const k3wSten=(t,c)=>{ const m=k3Stencil(t,c); if(!m.userData.wall){ m.userData.wall=1; v3Fogify(m,false,1); m.needsUpdate=true; } return m; };   /* the hypha grows over the letters too */
const k3wBolt=(B,m,p,r)=>B.add(k3G().box,m,p,null,[r*2,r*2,r*2]);

/* ---- a hab wall: two steel skins with foam between them, heavy frames; where it is torn the sheets curl and cables stick out ---- */
function k3Hull(B,w){ const M=k3wMats(), Q=k3G(), cx=w.x+0.5, cz=w.y+0.5, H=STRUCT.walls.panel, hs=k=>hash2(w.x,w.y,k), pm=M.p[hs(1)<0.5?0:hs(1)<0.8?1:2], bite=w.bite, bs=(structHash(w.x,w.y,3)-0.5)*0.4;
  for(const r of w.runs){ const v=r.v, n=v[0]?[0,1]:[1,0], ax=!!v[0], at=(s,y,l)=>[cx+v[0]*s+n[0]*l,y,cz+v[1]*s+n[1]*l], len=r.b-r.a, mid=(r.a+r.b)/2, sz=(a,h,d)=>ax?[a,h,d]:[d,h,a], rim=r.rimA||r.rimB, torn=r.free||bite||rim;
    const box=(m,s,y,l,a,h,d)=>B.add(Q.box,m,at(s,y,l),null,sz(a,h,d)), top=k=>s=>structWallTop(w,r,s,k), win=w.win, N=torn?Math.round(14*len):1;
    const skin=(a,b,y0,hf,nn)=>{ for(const sd of [-1,1]) k3Slab(B,pm,{cx,cz,v,a,b,off:sd*0.125,T:0.028,y0,hf:hf||top(sd),N:nn||N,mt:M.edge}); };
    if(win){ skin(-0.5,-0.3,0); skin(0.3,0.5,0); skin(-0.3,0.3,0,()=>0.62,1); skin(-0.3,0.3,1.24,()=>H,1);
      box(M.core,-0.4,H/2-0.02,0,0.2,H-0.05,0.2); box(M.core,0.4,H/2-0.02,0,0.2,H-0.05,0.2); box(M.core,0,0.3,0,0.6,0.6,0.2); box(M.core,0,(1.25+H)/2,0,0.6,H-1.28,0.2);
      for(const l of [-0.15,0.15]){ for(const y of [0.61,1.25]) box(M.beam,0,y,l,0.7,0.06,0.05); for(const s of [-0.32,0.32]) box(M.beam,s,0.93,l,0.06,0.66,0.05); if(STRUCT3D.rivets) for(const s of [-0.32,0,0.32]) for(const y of [0.61,1.25]) k3wBolt(B,M.edge,at(s,y,l*1.18),0.013); }
      box(M.beam,0,0.93,0,0.03,0.6,0.05);
      const sh=q=>B.add(new THREE.ShapeGeometry(new THREE.Shape(q.map(c=>new THREE.Vector2(...c)))),K3.glass,at(0,0.63,0),[0,ax?0:Math.PI/2,0]); sh([[-0.3,0],[-0.02,0],[-0.06,0.14],[-0.16,0.2],[-0.21,0.42],[-0.3,0.6]]); sh([[0.02,0],[0.3,0],[0.3,0.36],[0.22,0.24],[0.13,0.1],[0.02,0.08]]); }
    else { skin(r.a,r.b,0); k3Slab(B,M.core,{cx,cz,v,a:r.a,b:r.b,T:0.21,hf:s=>top(5)(s)-0.07-0.06*structNoise((cx+cz+s)*8,2,6),N:torn?Math.round(10*len):1}); }
    /* the foot, pressed ribs, the capping rail */
    const L2=r.free?len*0.8:len; box(M.beam,mid,0.055,0,L2,0.11,0.38);
    if(!r.free&&!rim){ for(const l of [-0.147,0.147]) for(const y of win?[0.2,0.42]:[0.24,0.48,0.98,1.22]) if(!bite||y<0.9) box(M.edge,mid,y,l,len*0.86,0.028,0.022);
      if(!bite){ box(M.beam,mid,H+0.025,0,len,0.05,0.34); B.add(Q.cyl8,M.edge,at(mid,H+0.06,0),ax?[0,0,Math.PI/2]:[Math.PI/2,0,0],[0.045,len,0.045]); } }
    /* the frame between two panels; now and then the stump of the roof arch stands on it */
    if(!r.free&&!r.rimB&&(v[0]>0||v[1]>0)){ const e=0.5; box(M.beam,e,H/2+0.03,0,0.045,H+0.06,0.34); for(const l of [-0.185,0.185]){ box(M.beam,e,H/2+0.03,l,0.13,H+0.06,0.03); if(STRUCT3D.rivets) for(const y of [0.2,0.5,0.8,1.1,1.4]) for(const q of [-0.04,0.04]) k3wBolt(B,M.edge,at(e+q,y,l*1.09),0.012); }
      if(hs(ax?20:21)<0.32){ const o=-r.out, R=1.1, A=0.35+hs(22)*0.45, pts=[]; for(let i=0;i<=4;i++){ const q=A*i/4; pts.push(at(e,H+Math.sin(q)*R,o*(R-Math.cos(q)*R))); } k3wTube(B,M.beam,pts,0.045,6,6); const p=pts[4]; for(const l of [0.03,-0.03]) k3wTube(B,M.copper,[p,[p[0]+l,p[1]+0.05,p[2]+l],[p[0]+l*2.4,p[1]-0.03,p[2]+o*0.08]],0.008); } }
    /* where it is torn: curled sheet, cables, scrap in the dust */
    if(torn){ const q0=r.free?0.3:bite?bs:r.rimB?0.45:-0.45; for(let i=0;i<5;i++){ const s=q0+(hash2(w.x,i,61)-0.5)*0.24, sd=i%2?1:-1, y=Math.max(0.15,top(sd)(s)), k=0.06+hash2(w.y,i,62)*0.1, g=new THREE.PlaneGeometry(0.09,k*2,1,4), p=g.attributes.position;
        for(let j=0;j<p.count;j++){ const t=(p.getY(j)+k)/(k*2); p.setXYZ(j,p.getX(j)*(1-t*0.6),t*k*1.4,t*t*k*1.5*sd); } g.computeVertexNormals(); B.add(g,M.curl,at(s,y-0.02,sd*0.125),ax?null:[0,Math.PI/2,0]); }
      for(let i=0;i<4;i++){ const s=q0+(hash2(w.x,i,71)-0.5)*0.2, y=Math.max(0.2,top(5)(s))*(0.7+0.3*hash2(i,w.y,72)), e=0.1+hash2(i,w.x,73)*0.12; k3wTube(B,i%2?M.cable:M.copper,[at(s-0.08,y-0.05,(i-1.5)*0.04),at(s+0.03,y+0.05,(i-1.5)*0.05),at(s+e,y-0.02-e*0.6,(i-1.5)*0.07)],i%2?0.014:0.008); }
      for(let i=0;i<6;i++){ const s=q0+(hash2(w.x,i,81)-0.3)*0.6, l=(hash2(w.y,i,82)-0.5)*0.9, k=0.04+hash2(i,w.x,83)*0.07; B.add(Q.box,i%3?pm:M.foam,at(s,k*0.4,l),[hash2(i,1,w.x)*0.5,i*1.7,0.3],[k*2.2,k*0.5,k*1.6]); } }
    for(const l of [-1,1]) B.add(Q.dome,M.dust,at(mid+(hs(31)-0.5)*0.3,-0.01,l*0.24),null,ax?[0.62,0.05+hs(32+l)*0.06,0.2]:[0.2,0.05+hs(32+l)*0.06,0.62]);
    /* a junction box indoors, or the name of the place outdoors */
    if(w.straight&&!w.join.length&&!bite&&hs(41)<0.4){ const o=r.out; if(hs(42)<0.4){ box(M.beam,0.05,1.1,-o*0.2,0.26,0.34,0.1); box(M.dark,0.05,1.14,-o*0.255,0.18,0.14,0.01); k3wTube(B,M.cable,[at(0.05,0.94,-o*0.2),at(0.02,0.6,-o*0.19),at(0.05,0.1,-o*0.22)],0.016); }
      else if(!win) B.add(Q.plane,k3wSten([G.map.id==='hollow'?'HOLLOW COLONY':'KAPPA STN','HAB 2','SECTOR 2','LC'][Math.floor(hs(6)*4)],'#e8e2d0'),at(0,1.36,o*0.162),[0,ax?(o>0?0:Math.PI):(o>0?Math.PI/2:-Math.PI/2),0],[0.74,0.14,1]); } }
  if(!w.straight&&w.n>=2){ B.add(Q.box,M.beam,[cx,H/2+0.05,cz],null,[0.36,H+0.1,0.36]); for(const y of [0.12,0.8,H+0.06]) B.add(Q.box,M.edge,[cx,y,cz],null,[0.4,0.06,0.4]); } }

/* ---- a concrete wall: cast slabs, bent reinforcement over the break, patches where the steel shows, chunks at the foot ---- */
function k3Conc(B,w){ const M=k3wMats(), Q=k3G(), cx=w.x+0.5, cz=w.y+0.5, hs=k=>hash2(w.x,w.y,k), m=M.cast;
  for(const r of w.runs){ const v=r.v, n=v[0]?[0,1]:[1,0], ax=!!v[0], at=(s,y,l)=>[cx+v[0]*s+n[0]*l,y,cz+v[1]*s+n[1]*l], hf=s=>structWallTop(w,r,s,1), len=r.b-r.a, lo=Math.max(-0.5,r.a), hi=Math.min(0.5,r.b);
    k3Slab(B,m,{cx,cz,v,a:r.a,b:r.b,T:0.24,hf,bump:(s,y)=>0.008*(structNoise((cx+cz+s)*7,y*7,8)-0.5),N:Math.round(len*14),M:4,mt:M.raw});
    for(let i=0;i<Math.round((hi-lo)*8);i++) for(const l of [-0.075,0.075]){ if(hash2(w.x*9+i,w.y,l>0?1:2)<0.42) continue; const s=lo+(i+0.5)*0.125, h=hf(s), e=0.1+0.24*hash2(i,w.x,w.y+(l>0?3:4)), b=(hash2(i+w.x,w.y,5)-0.5)*0.3; k3wTube(B,M.rebar,[at(s,h-0.06,l),at(s,h+e*0.5,l),at(s+b,h+e*(1-Math.abs(b)),l+b*0.7)],0.011,3,3); }
    if(w.spall&&hf(0)>0.85) for(const o of [1,-1]){ if(hs(o>0?6:7)<0.4) continue; const y=0.54; for(let i=0;i<7;i++) B.add(Q.dode,M.dark,at((hash2(i,w.x,7+o)-0.5)*0.3,y+(hash2(i,w.y,8+o)-0.5)*0.26,o*0.108),null,ax?[0.11,0.1,0.02]:[0.02,0.1,0.11]);
      for(let i=0;i<4;i++) B.add(Q.box,M.rebar,at(-0.17+i*0.115,y,o*0.135),null,[0.02,0.42,0.02]); for(const q of [-0.1,0.08]) B.add(Q.box,M.rebar,at(0,y+q,o*0.145),null,ax?[0.42,0.02,0.02]:[0.02,0.02,0.42]); }
    if(w.straight&&!w.join.length&&hs(8)<0.3){ const o=hs(9)<0.5?1:-1; B.add(Q.box,m,at((hs(10)-0.5)*0.4,0.2,o*0.32),ax?[o*-0.85,(hs(11)-0.5)*0.6,0]:[0,(hs(11)-0.5)*0.6,o*0.85],ax?[0.5,0.5,0.1]:[0.1,0.5,0.5]); }   /* a slab that slid off and leans against it */
    const c=r.free?14:w.straight?8:4; for(let i=0;i<c;i++){ const q=hash2(w.x*3+i,w.y,15), sd=hash2(i,w.x+w.y,16)<0.5?-1:1, k=0.03+0.09*q*q, s=lo+hash2(i,w.x,17)*(hi-lo)+(r.free?0.1:0), l=sd*(0.19+(1-q)*0.3*hash2(w.y,i,18)); B.add(Q.dode,q<0.3?M.raw:m,at(s,k*0.45,l),[i,i*2.1,i*0.7],[k*1.3,k*0.85,k]); }
    for(const l of [-1,1]) B.add(Q.dome,M.dust,at((r.a+r.b)/2,-0.01,l*0.2),null,ax?[0.6,0.07,0.22]:[0.22,0.07,0.6]); }
  if(!w.straight&&w.n>=2){ const h=structConcTop(cx,cz); k3Slab(B,m,{cx,cz,v:[1,0],a:-0.16,b:0.16,T:0.32,hf:s=>h+0.07*structNoise((s+1)*9,w.x,4),N:4,mt:M.raw}); } }

/* ---- a wall built onto rock: boulders packed round the joint, with a collar of concrete; a bank of stones where rock lies along its side ---- */
function k3Joint(B,w){ if(!w.join.length&&!w.bank.length) return; const M=k3wMats(), Q=k3G(), cx=w.x+0.5, cz=w.y+0.5, H=hash2;
  for(const d of w.join){ const v=STRUCT_DV[d], q=v[0]?[0,1]:[1,0], at=(f,y,l)=>[cx+v[0]*f+q[0]*l,y,cz+v[1]*f+q[1]*l], c=tileAt2(w,d), low=c===')', top=low?0.55:w.kind==='V'?STRUCT.walls.panel:STRUCT.walls.concrete;
    for(const sd of [-1,1]) for(let i=0;i<9;i++){ const k=i/9, r=(0.3-0.17*k)*(0.7+0.6*H(w.x*3+i,w.y+sd,91)), y=top*(i<6?0.45*k:0.35+0.6*H(i,w.y*2+sd,99)); B.add(Q.dode,M.rock[i%3],at((i<6?0.44:0.62)+0.24*(H(i,w.x+sd,92)-0.4),y,sd*(0.1+r*0.75+0.06*(1-k))),[i*1.3,i*2.1+sd,i*0.7],[r,r*0.85,r]); }
    if(!low){ for(let i=0;i<4;i++) B.add(Q.dode,M.rock[i%3],at(0.56+0.1*H(i,w.x,93),top+0.02+0.05*H(i,w.y,94),(H(i,w.x+w.y,95)-0.5)*0.24),[i,i*2,i*3],[0.15,0.11,0.14]);
      B.add(Q.box,M.raw,at(0.42,top*0.46,0),null,v[0]?[0.12,top*0.92,w.kind==='V'?0.42:0.34]:[w.kind==='V'?0.42:0.34,top*0.92,0.12]); if(w.kind==='V') for(const sd of [-1,1]) for(const y of [0.3,0.75,1.2]) k3wTube(B,M.beam,[at(0.36,y,sd*0.2),at(0.55,y+0.02,sd*0.24)],0.022,1,5); } }
  for(const d of w.bank){ const v=STRUCT_DV[d], q=v[0]?[0,1]:[1,0]; for(let i=0;i<8;i++){ const l=(i+0.5)/8-0.5, f=0.27+0.24*H(w.x*5+i,w.y,96), r=0.09+0.13*H(i,w.x*3+w.y,97), y=(f-0.2)*(0.5+0.9*H(i,w.y,98)); B.add(Q.dode,M.rock[i%3],[cx+v[0]*f+q[0]*l,y,cz+v[1]*f+q[1]*l],[i,i*2.3,i*0.9],[r*1.15,r*0.9,r]); }
    B.add(Q.dome,M.dust,[cx+v[0]*0.42,-0.02,cz+v[1]*0.42],null,v[0]?[0.3,0.16,0.56]:[0.56,0.16,0.3]); } }
const tileAt2=(w,d)=>G.map.tiles?tileAt(G.map,w.x+STRUCT_DV[d][0],w.y+STRUCT_DV[d][1]):'#';

/* ---- a wall that fell over: slabs on the ground (structFallTop), low enough to walk over ---- */
function k3Fallen(B,F){ const M=k3wMats(), Q=k3G(), V=F.kind==='V', cx=F.x+0.5, cz=F.y+0.5, u=F.u, e=F.dir, H=hash2, at=(s,y,d)=>[cx+u[0]*s+e[0]*d,y,cz+u[1]*s+e[1]*d], NS=16, D0=-0.12, ND=Math.round((F.len-D0)*16), ds=1/NS, dd=(F.len-D0)/ND;
  const ok=[], hh=(i,j)=>structFallTop(F,-0.5+(i+0.5)*ds,D0+(j+0.5)*dd); for(let j=0;j<ND;j++){ ok.push([]); for(let i=0;i<NS;i++) ok[j].push(hh(i,j)); }
  /* the height of a corner: from the cells round it that belong to the same shard */
  const cor=(i,j,h)=>{ let s=0,n=0; for(const [a,b] of [[-1,-1],[0,-1],[-1,0],[0,0]]){ const c=(ok[j+b]||[])[i+a]; if(c&&Math.abs(c-h)<0.05){ s+=c; n++; } } return n?s/n:h; };
  const P=[],U=[],P2=[],U2=[], th=0.07;
  for(let j=0;j<ND;j++) for(let i=0;i<NS;i++){ const h=ok[j][i]; if(!h) continue; const s0=-0.5+i*ds, d0=D0+j*dd, c=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([a,b])=>[-0.5+a*ds,cor(a,b,h),D0+b*dd]);
    k3Quad(P,U,...c.map(q=>at(...q)),0,1,0,c.map(q=>[(F.ax?F.x:F.y)+0.5+q[0],V?q[2]/1.6:q[2]/1.6+0.1]));
    for(const [a,b,k0,k1,nx,nz] of [[-1,0,0,3,-1,0],[1,0,1,2,1,0],[0,-1,0,1,0,-1],[0,1,3,2,0,1]]){ const o=(ok[j+b]||[])[i+a]; if(o&&Math.abs(o-h)<0.05) continue; if(a&&(i+a<0||i+a>=NS)&&F.joined) continue; const p=c[k0], r=c[k1]; k3Quad(P2,U2,at(p[0],Math.max(0,p[1]-th*2),p[2]),at(r[0],Math.max(0,r[1]-th*2),r[2]),at(...r),at(...p),u[0]*nx+e[0]*nz,0,u[1]*nx+e[1]*nz,K3_UV); } }
  if(P.length) B.add(k3Geo(P,U),V?M.p[H(F.x,F.y,1)<0.6?0:1]:M.cast); if(P2.length) B.add(k3Geo(P2,U2),V?M.edge:M.raw);
  const bar=(m,s,y,d,a,h,l)=>{ const p=at(s,y,d); B.add(Q.box,m,p,null,u[0]?[a,h,l]:[l,h,a]); };
  /* what is left of the wall's foot, and what lies round it */
  if(V){ bar(M.beam,0,0.035,-0.12,1,0.07,0.3); bar(M.core,0.1,0.06,-0.12,0.7,0.06,0.18); bar(M.beam,0.47,0.13,F.len*0.42,0.09,0.09,F.len*0.8); bar(M.edge,-0.02,0.12,F.len-0.12,0.8,0.05,0.06);
    for(let i=0;i<3;i++) k3wTube(B,i%2?M.cable:M.copper,[at(-0.3+i*0.28,0.06,-0.1),at(-0.27+i*0.28,0.16,-0.17),at(-0.2+i*0.28,0.03,-0.3)],i%2?0.013:0.009); }
  else { k3Slab(B,M.cast,{cx:at(0,0,-0.14)[0],cz:at(0,0,-0.14)[2],v:u,a:-0.5,b:0.5,T:0.24,hf:s=>0.05+0.08*structNoise((cx+cz+s)*6,F.x,41),N:10,mt:M.raw});
    for(let i=0;i<5;i++){ const s=-0.42+i*0.2, b=(H(F.x,i,42)-0.5)*0.2; k3wTube(B,M.rebar,[at(s,0.05,-0.14),at(s+b*0.3,0.17,-0.1),at(s+b,0.2,0.08)],0.011,3,3); k3wTube(B,M.rebar,[at(s+0.06,0.09,F.len-0.12),at(s+0.06+b*0.4,0.1,F.len+0.05),at(s+0.06+b,0.05+0.08*H(i,F.y,43),F.len+0.2)],0.011,3,3); } }
  for(let i=0;i<9;i++){ const k=0.025+0.055*H(F.x*3+i,F.y,44), far=i%3===0, p=at((H(i,F.x,45)-0.5)*1.05,k*0.4,far?F.len+0.12*H(i,F.y,46):-0.28-0.2*H(i,F.y,46)); B.add(Q.dode,V?(i%2?M.foam:M.edge):i%2?M.raw:M.cast,p,[i,i*2,i*3],[k*1.3,k*0.8,k]); }
  for(const d of [-0.2,F.len-0.05]) B.add(Q.dome,M.dust,at(0,-0.01,d),null,u[0]?[0.56,0.05,0.24]:[0.24,0.05,0.56]); }

/* ---- threads of hypha up the walls near a nest: up one face, over the top, a bit down the other side. They are always in the model; the shader (V3_WALL_GLSL)
   only shows them as far as the hypha beside the wall reaches, so they grow and wither with it ---- */
function k3Threads(B,L){ if(!V3.u.wallM.value||!G.ents||!G.creepTgt&&!G.ents.length) return; const M=k3wMats(), N=nests(); if(!N.length) return; const H=hash2;
  for(const w of L.walls){ const cx=w.x+0.5, cz=w.y+0.5; if(!N.some(h=>Math.hypot(h.x/TILE-cx,h.y/TILE-cz)<hiveOpt(h,'creep',CREEP.max)+2)) continue;
    for(const r of w.runs){ const v=r.v, n=v[0]?[0,1]:[1,0], T=w.kind==='V'?0.2:0.14, at=(s,y,l)=>[cx+v[0]*s+n[0]*l,y,cz+v[1]*s+n[1]*l], lo=Math.max(-0.5,r.a), hi=Math.min(0.5,r.b), k=Math.round((hi-lo)*3);
      for(let i=0;i<k;i++) for(const sd of [-1,1]){ const h1=H(w.x*7+i,w.y+sd,121), h2=H(i,w.x+w.y*5+sd,122); if(h1<0.52) continue; let s=lo+(i+h2)*(hi-lo)/k, pts=[at(s+(h1-0.5)*0.4,0.02,sd*(T+0.28)),at(s,0.05,sd*(T+0.05))]; const top=structWallTop(w,r,s,1);
        for(let y=0.28;y<top-0.05;y+=0.28){ s=clamp(s+(H(i+Math.round(y*9),w.x*3+sd,w.y)-0.5)*0.2,lo,hi); pts.push(at(s,y,sd*(T+0.015))); }
        if(h2>0.35){ const t2=structWallTop(w,r,s,1); pts.push(at(s,t2+(w.kind==='V'?0.12:0.03),sd*T*0.5),at(s+0.05,t2+(w.kind==='V'?0.13:0.03),-sd*T*0.6),at(s+0.08,t2-0.2,-sd*(T+0.03)),at(s+0.02,t2-0.35-0.4*h1,-sd*(T+0.02))); }
        k3wTube(B,M.thread,pts,0.007+0.017*Math.pow(H(i,w.x,w.y+7),2),pts.length*2,5); } } } }

/* ---- the emergency lamps: a little housing each, the bulb on its own so it can flicker ---- */
function k3Lamps(L,grp){ V3.kit.lamps=[]; if(!L.wfx) return; const M=k3wMats(), Q=k3G(); for(const q of L.wfx.lamps){ const y=q.h+k3H(q.x,q.z), a=new THREE.Mesh(Q.box,M.dark), b=new THREE.Mesh(Q.box,new THREE.MeshBasicMaterial({color:'#5a2c14'})), sx=q.nx?0.09:0.22;
    a.position.set(q.x,y,q.z); a.scale.set(sx,0.12,q.nx?0.22:0.09); b.position.set(q.x+q.nx*0.05,y,q.z+q.nz*0.05); b.scale.set(q.nx?0.05:0.14,0.07,q.nx?0.14:0.05); for(const o of [a,b]){ o.raycast=()=>{}; grp.add(o); } V3.kit.lamps.push({q,b}); } }
/* every frame (from 33c): lamps, sparks, grit and bullet marks, close to the middle of the view and only where you see them */
function v3WallFx(now,put,lights){ const K=V3.kit, L=G.map.struct; if(!K||!L||!L.wfx) return; const R=STRUCT3D.wallFx, t=now/1000, c=V3.look||{x:0,z:0}, W=G.map.w, seen=q=>G.vis[Math.floor(q.z)*W+Math.floor(q.x)];
  const near=A=>A.map(q=>[Math.hypot(q.x-c.x,q.z-c.z),q]).filter(p=>p[0]<R&&seen(p[1])).sort((a,b)=>a[0]-b[0]); let n=0;
  for(const l of K.lamps||[]) l.b.material.color.set(structLampOn(l.q,t)&&G.seen[Math.floor(l.q.z)*W+Math.floor(l.q.x)]?'#ffa050':'#3a1c0e');
  if(R>0){ for(const [,q] of near(L.wfx.lamps)){ if(!structLampOn(q,t)) continue; const y=q.h+k3H(q.x,q.z), x=q.x+q.nx*0.12, z=q.z+q.nz*0.12; put(x,y,z,0.55,'#ff8a3a',0.55); if(n++<2) lights.push({x:q.x+q.nx*0.6,y:y-0.1,z:q.z+q.nz*0.6,i:1.3,c:0xff7a2a,d:4.5}); }
    n=0; for(const [,q] of near(L.wfx.sparks)){ const s=structSparks(q,t); if(!s) continue; const y=q.h+k3H(q.x,q.z); if(s.f>0.05){ put(q.x,y,q.z,0.7*s.f+0.2,'#cfe6ff',s.f); if(n++<1) lights.push({x:q.x,y:y+0.2,z:q.z,i:2.2*s.f,c:0xbfe0ff,d:3.5}); } for(const p of s.list) put(q.x+p[0],Math.max(0.04,y+p[2]),q.z+p[1],0.07,p[3]>0.6?'#ffffff':'#ffc870',p[3]); }
    n=0; for(const [,q] of near(L.wfx.grit)){ const s=structGrit(q,t); if(!s) continue; if(n++>=4) break; const g=k3H(q.x,q.z), ax=q.nx?0:1, S=STRUCT.grit.size, d=Math.sin(Math.PI*s.k);   /* light grains in front of a hanging curtain of dust, a puff where they land */
      for(let i=0;i<3;i++) put(q.x+q.nx*(0.08+0.05*i),g+q.h*(0.85-0.3*i)-s.k*0.15,q.z+q.nz*(0.08+0.05*i),0.34+0.12*i+0.2*s.k,'#cdbd9c',0.3*d,true);
      put(q.x+q.nx*(0.12+0.25*s.k),g+0.12,q.z+q.nz*(0.12+0.25*s.k),0.4+0.7*s.k,'#cdbd9c',0.42*d,true);
      for(const p of s.grains) put(q.x+ax*p[0]+q.nx*p[2],g+Math.max(0.03,q.h-p[1]),q.z+(1-ax)*p[0]+q.nz*p[2],S*(0.6+0.9*p[3]),p[3]>0.72?'#fff4dc':'#dccba8',p[4],true); } }
  /* bullet marks */
  const Z=WALL_MARKS, g=K.marks||(K.marks=new THREE.Group(),K.g.add(K.marks),K.marks); if(Z.g===G&&K.markN!==Z.n){ K.markN=Z.n; const geo=k3G().plane, M=k3wMats(); while(g.children.length<Z.list.length){ const o=new THREE.Mesh(geo,M.mark.V); o.raycast=()=>{}; g.add(o); }
    g.children.forEach((o,i)=>{ const q=Z.list[i]; o.visible=!!q; if(!q) return; o.material=M.mark[q.k]; o.position.set(q.x+q.nx*0.02,q.h+k3H(q.x,q.z),q.z+q.nz*0.02); o.rotation.set(0,q.nx?q.nx*Math.PI/2:q.nz>0?0:Math.PI,q.r,'YXZ'); const s=q.k==='V'?0.13:0.2; o.scale.set(s,s,1); }); } }
