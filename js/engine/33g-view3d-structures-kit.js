'use strict';
/* ---------- 3D: the map's structures (Dec 2026): pipe runs, the Pressure Manifold, the Ruptured Main, hab wall panels, concrete ruin walls ----------
   Built once per map from G.map.struct (structLayout in js/content/maps/_structures.js, the same numbers the 2D picture is painted from).
   Everything that never moves is merged into one mesh per material (a whole station's pipework costs a handful of draw calls) and
   follows the ground (k3H: the ground without the foot of a rock next to it). What moves stays apart: the manifold's lamp and gauge needles; the leaks puff vapour into V3.smoke.
   Nothing here is an entity: it cannot be clicked, targeted or destroyed. */
const STRUCT3D = {
  vapour:1,        /* vapour puffs a second from each leak (broken stretch, Ruptured Main) while it is in sight; 0 = none */
  tank:{ rate:5, size:0.9, alpha:0.5, burst:10, near:16 },   /* a torn gas tank (U): puffs a second per leak, their size, how thick, how many in a burst (every 2–5 s); only within near tiles of the view's middle (the 3D effect sprites are shared) */
  bands:0.28,      /* spacing of the clamp rings on the insulated line (tiles) */
  rivets:1         /* rivets on the hab wall panels (0 = off: lighter on a slow computer) */
};
const K3={};   /* materials, made once */
function k3Tex(base,rust,dust,s=128){ const [c,x]=pxCtx(s,s,true); x.fillStyle=base; x.fillRect(0,0,s,s);
  for(let i=0;i<s*s/14;i++){ const l=hash2(i,s,7); x.fillStyle=l<0.5?'rgba(0,0,0,.08)':'rgba(255,255,255,.05)'; x.fillRect(hash2(i,1,3)*s,hash2(i,2,4)*s,1+hash2(i,3,5)*2,1+hash2(i,4,6)*2); }
  for(let i=0;i<rust*40;i++){ const X=hash2(i,5,9)*s, Y=hash2(i,6,9)*s, R=2+hash2(i,7,9)*9, g=x.createRadialGradient(X,Y,0,X,Y,R); g.addColorStop(0,'rgba(140,70,25,.55)'); g.addColorStop(1,'rgba(110,60,25,0)'); x.fillStyle=g; x.fillRect(X-R,Y-R,R*2,R*2); x.fillStyle='rgba(120,60,20,.35)'; x.fillRect(X,Y,1,R*1.6); }
  const g=x.createLinearGradient(0,s,0,s*0.55); g.addColorStop(0,`rgba(150,140,120,${dust})`); g.addColorStop(1,'rgba(150,140,120,0)'); x.fillStyle=g; x.fillRect(0,0,s,s);
  const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=4; return t; }
function k3Hazard(){ const [c,x]=pxCtx(128,32,true); x.fillStyle='#f2c230'; x.fillRect(0,0,128,32); x.fillStyle='#14161b';
  for(let i=-2;i<12;i++){ x.beginPath(); x.moveTo(i*20,32); x.lineTo(i*20+10,32); x.lineTo(i*20+26,0); x.lineTo(i*20+16,0); x.fill(); } const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; return t; }
function k3Stencil(txt,col,bg){ const k='st|'+txt+col+bg; if(K3[k]) return K3[k]; const w=256, h=48, [c,x]=pxCtx(w,h,true); if(bg){ x.fillStyle=bg; x.fillRect(0,0,w,h); }
  x.font='700 30px "Chakra Petch",sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillStyle=col; x.fillText(txt,w/2,h/2+2);
  x.globalCompositeOperation='destination-out'; for(let i=0;i<w*h/30;i++){ x.fillStyle=`rgba(0,0,0,${hash2(i,8,2)*0.8})`; x.fillRect(hash2(i,1,8)*w,hash2(i,2,8)*h,1+hash2(i,3,8)*3,1); }
  x.fillRect(w*0.3,0,2,h); x.fillRect(w*0.62,0,2,h);
  return K3[k]=v3Fogify(new THREE.MeshLambertMaterial({ map:new THREE.CanvasTexture(c), transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2 })); }
function k3Mats(){ if(K3.ok) return K3; const L=(o)=>v3Fogify(new THREE.MeshLambertMaterial(o));
  Object.assign(K3,{ ok:true,
    steel:L({map:k3Tex('#5d6670',0.5,0.35)}), steelD:L({map:k3Tex('#3a4150',0.35,0.3)}), rust:L({map:k3Tex('#8b6a45',1.6,0.3)}), gas:L({map:k3Tex('#b89a3a',0.8,0.35)}),
    jacket:L({map:k3Tex('#b9bdb0',0.2,0.4)}), band:L({color:'#8e969e'}), bolt:L({color:'#30353c'}), haz:L({map:k3Hazard()}),
    conc:L({map:k3Tex('#8a8478',0.15,0.45),flatShading:true}), concD:L({map:k3Tex('#6d675d',0.1,0.3),flatShading:true}),
    panel:L({map:k3Tex('#7d8a95',0.35,0.45)}), panelB:L({map:k3Tex('#55626e',0.5,0.4)}), foam:L({color:'#c9b066',flatShading:true}),
    dark:L({color:'#0e1014'}), red:L({color:'#a8322b'}), cable:L({color:'#16181c'}), rebar:L({color:'#6e4e2a'}), rock:L({color:'#4b4740',flatShading:true}),
    dust:L({color:'#5c5850'}), ice:L({color:'#cfefff',emissive:'#2a5a6a',flatShading:true}), face:L({color:'#e8e4d6'}), hole:L({color:'#0c0806',side:THREE.DoubleSide}),
    glass:v3Fogify(new THREE.MeshLambertMaterial({color:'#9fd6ff',transparent:true,opacity:0.3,side:THREE.DoubleSide,depthWrite:false})),
    scorch:v3Fogify(new THREE.MeshBasicMaterial({map:(()=>{ const [c,x]=pxCtx(128,128,true), g=x.createRadialGradient(64,64,4,64,64,62); g.addColorStop(0,'rgba(10,8,6,.9)'); g.addColorStop(.6,'rgba(20,15,10,.5)'); g.addColorStop(1,'rgba(20,15,10,0)'); x.fillStyle=g; x.fillRect(0,0,128,128); return new THREE.CanvasTexture(c); })(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}))
  });
  K3.green=v3Fogify(new THREE.MeshLambertMaterial({map:k3Tex('#5f7458',0.5,0.35)})); K3.greenD=K3.green.clone(); K3.greenD.side=THREE.DoubleSide; v3Fogify(K3.greenD);
  K3.rustD=K3.rust.clone(); K3.rustD.side=THREE.DoubleSide; v3Fogify(K3.rustD); K3.jacketD=K3.jacket.clone(); K3.jacketD.side=THREE.DoubleSide; v3Fogify(K3.jacketD); K3.gasD=K3.gas.clone(); K3.gasD.side=THREE.DoubleSide; v3Fogify(K3.gasD);
  return K3; }
/* the ground under a structure (Dec 2026). The terrain's slope up a rock starts a third of a tile out on the open tile beside it; a pipe that followed it was pulled
   up on one side and swelled. So a height point on the edge of a rock takes the height of the open ground next to it instead (k3Node, kept per terrain). */
const K3H={ hv:null, n:null };
function k3Node(i,j){ const NX=V3.NX, NZ=V3.NZ; if(K3H.hv!==V3.hv){ K3H.hv=V3.hv; K3H.n=new Float32Array(NX*NZ).fill(NaN); } const k=j*NX+i; if(!Number.isNaN(K3H.n[k])) return K3H.n[k];
  const rock=(a,b)=>{ const xs=a%V3S?[Math.floor(a/V3S)]:[a/V3S-1,a/V3S], ys=b%V3S?[Math.floor(b/V3S)]:[b/V3S-1,b/V3S]; return xs.some(x=>ys.some(y=>'#^*%'.includes(tileAt(G.map,x-V3B,y-V3B)))); };
  let h=V3.hv[k]; if(rock(i,j)) for(let r=1;r<=V3S;r++){ let s=0,n=0; for(let b=-r;b<=r;b++) for(let a=-r;a<=r;a++){ const x=i+a, y=j+b; if(Math.max(Math.abs(a),Math.abs(b))!==r||x<0||y<0||x>=NX||y>=NZ||rock(x,y)) continue; s+=V3.hv[y*NX+x]; n++; } if(n){ h=s/n; break; } }
  return K3H.n[k]=h; }
function k3H(x,z){ if(!V3.hv) return 0; const gx=clamp((x+V3B)*V3S,0,V3.NX-1.001), gz=clamp((z+V3B)*V3S,0,V3.NZ-1.001), i=Math.floor(gx), j=Math.floor(gz), fx=gx-i, fz=gz-j;
  return (k3Node(i,j)*(1-fx)+k3Node(i+1,j)*fx)*(1-fz)+(k3Node(i,j+1)*(1-fx)+k3Node(i+1,j+1)*fx)*fz; }
const K3_LANE={ rust:'rust', jacket:'jacket', gas:'gas' };

/* ---- collecting: every static piece goes into a list per material, merged at the end ---- */
function k3Bag(){ return { by:new Map(), add(geo,m,pos,rot,scl,quat){ const o=new THREE.Object3D(); if(pos) o.position.set(pos[0],pos[1],pos[2]); if(quat) o.quaternion.copy(quat); else if(rot) o.rotation.set(rot[0]||0,rot[1]||0,rot[2]||0,rot[3]||'XYZ'); if(scl) o.scale.set(scl[0],scl[1],scl[2]);
    o.updateMatrix(); const g=geo.index?geo.toNonIndexed():geo.clone(); g.applyMatrix4(o.matrix); if(!g.attributes.uv){ g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2)); }
    if(!this.by.has(m)) this.by.set(m,[]); this.by.get(m).push(g); geo.dispose&&!geo.userData.keep&&geo.dispose(); } }; }
function k3Merge(bag,group){ for(const [m,list] of bag.by){ let n=0; for(const g of list) n+=g.attributes.position.count;
    const P=new Float32Array(n*3), N=new Float32Array(n*3), U=new Float32Array(n*2); let o=0;
    for(const g of list){ const c=g.attributes.position.count; P.set(g.attributes.position.array,o*3); N.set(g.attributes.normal.array,o*3); U.set(g.attributes.uv.array.subarray(0,c*2),o*2); o+=c; g.dispose(); }
    for(let i=0;i<n;i++){ P[i*3+1]+=k3H(P[i*3],P[i*3+2]); }   /* follow the ground */
    const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(P,3)); geo.setAttribute('normal',new THREE.BufferAttribute(N,3)); geo.setAttribute('uv',new THREE.BufferAttribute(U,2));
    const mesh=new THREE.Mesh(geo,m); mesh.castShadow=!m.transparent; mesh.receiveShadow=true; mesh.raycast=()=>{}; mesh.matrixAutoUpdate=false; group.add(mesh); } }
const K3G={};   /* shared unit shapes */
function k3G(){ if(K3G.box) return K3G; Object.assign(K3G,{ box:new THREE.BoxGeometry(1,1,1), cyl8:new THREE.CylinderGeometry(1,1,1,8), cyl16:new THREE.CylinderGeometry(1,1,1,16), ball:new THREE.SphereGeometry(1,6,4),
  dode:new THREE.DodecahedronGeometry(1,0), tet:new THREE.TetrahedronGeometry(1), dome:new THREE.SphereGeometry(1,16,6,0,Math.PI*2,0,Math.PI/2), plane:new THREE.PlaneGeometry(1,1), circle:new THREE.CircleGeometry(1,14) });
  for(const k in K3G) K3G[k].userData.keep=true; return K3G; }
const k3Up=new THREE.Vector3(0,1,0);
const k3Q=(dir,from=k3Up)=>new THREE.Quaternion().setFromUnitVectors(from,new THREE.Vector3(dir[0],dir[1],dir[2]).normalize());

function v3KitBuild(){ const L=G.map.struct; if(!L) return; const M=k3Mats(), Q=k3G(), B=k3Bag(), grp=new THREE.Group(); grp.name='kit'; V3.kit={ g:grp, leaks:[], anim:[] };
  const box=(m,w,h,d,x,y,z,rot)=>B.add(Q.box,m,[x,y,z],rot,[w,h,d]);
  const yaw=(ang,ax,ay,az)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(ax||0,ang,az||0,'YXZ'));
  /* ---- pipe runs ---- */
  for(const p of L.pipes){
    for(const ln of p.lanes){ const pts=ln.pts.map(q=>new THREE.Vector3(q[0],q[1],q[2])); if(pts.length<2) continue;
      const cur=new THREE.CatmullRomCurve3(pts,false,'centripetal'), m=M[K3_LANE[ln.k]]; B.add(new THREE.TubeGeometry(cur,Math.max(4,pts.length*2),ln.r,ln.r>0.1?14:7,false),m);
      if(ln.k==='jacket'){ const len=cur.getLength(); for(let d=0.12;d<len;d+=STRUCT3D.bands){ const u=d/len, q=cur.getPointAt(u), t=cur.getTangentAt(u); B.add(Q.cyl16,M.band,[q.x,q.y,q.z],null,[ln.r*1.08,0.025,ln.r*1.08],k3Q([t.x,t.y,t.z])); } } }
    for(const f of p.flanges){ const q=k3Q(f.dir); B.add(Q.cyl16,M.steel,f.pt,null,[f.r*1.4,0.07,f.r*1.4],q);
      for(let i=0;i<8;i++){ const a=i/8*Math.PI*2, s=new THREE.Vector3(Math.cos(a),0,Math.sin(a)).applyQuaternion(q); B.add(Q.ball,M.bolt,[f.pt[0]+s.x*f.r*1.22,f.pt[1]+s.y*f.r*1.22,f.pt[2]+s.z*f.r*1.22],null,[0.018,0.018,0.018]); } }
    for(const c of p.caps){ const q=k3Q(c.dir);
      if(!c.torn){ B.add(Q.cyl16,M.steel,c.pt,null,[c.r*1.4,0.06,c.r*1.4],q); continue; }
      const geo=new THREE.CylinderGeometry(c.r*1.02,c.r*1.02,0.16,14,2,true), pos=geo.attributes.position; for(let i=0;i<pos.count;i++) if(pos.getY(i)>0){ const an=Math.atan2(pos.getZ(i),pos.getX(i)); pos.setY(i,pos.getY(i)-0.07*Math.abs(Math.sin(an*2.7+p.x))-hash2(i,p.x,p.y)*0.05); pos.setX(i,pos.getX(i)*(1+hash2(i,p.y,3)*0.3)); }
      geo.computeVertexNormals(); B.add(geo,M[K3_LANE[c.r>0.13?'rust':c.r>0.1?'jacket':'gas']+'D'],[c.pt[0]+c.dir[0]*0.06,c.pt[1]+c.dir[1]*0.06,c.pt[2]+c.dir[2]*0.06],null,null,q);
      B.add(Q.circle,M.hole,c.pt,null,[c.r*0.9,c.r*0.9,1],k3Q(c.dir,new THREE.Vector3(0,0,1)));
      if(c.r>0.13) for(let i=0;i<5;i++){ const a=hash2(p.x,p.y,i)*6.28; B.add(Q.tet,M.ice,[c.pt[0]+Math.cos(a)*c.r,c.pt[1]+Math.sin(a)*c.r,c.pt[2]+(hash2(i,p.x,2)-0.5)*0.1],[a,a*2,0],[0.04,0.04,0.04]); } }
    for(const s of p.sup){ const q=yaw(-s.ang), off=(lx,ly,lz)=>{ const v=new THREE.Vector3(lx,ly,lz).applyQuaternion(q); return [s.x+v.x,ly,s.z+v.z]; };
      const sb=(m,w,hh,d,lx,ly,lz,rx)=>B.add(Q.box,m,off(lx,ly,lz),null,[w,hh,d],rx?yaw(-s.ang,rx):q);
      if(s.kind==='saddle'){ sb(M.conc,0.2,s.h-0.08,0.78,0,(s.h-0.08)/2,0); sb(M.concD,0.24,0.04,0.82,0,0.02,0);
        for(const lz of [-0.2,0.19]) B.add(new THREE.TorusGeometry(0.155,0.015,5,12,Math.PI),M.band,off(0,s.h,lz),null,null,yaw(-s.ang+Math.PI/2)); }
      else { const top=s.h-0.17; for(const sd of [-1,1]){ sb(M.steelD,0.07,top+0.05,0.09,0,top/2,sd*0.36); sb(M.haz,0.24,0.035,0.22,0,0.018,sd*0.4); }
        sb(M.steelD,0.08,0.07,0.9,0,top,0); sb(M.steelD,0.08,0.06,0.8,0,top*0.5,0); sb(M.steelD,0.04,0.04,Math.hypot(0.7,top*0.45),0,top*0.73,0,Math.atan2(top*0.45,0.7));
        for(const lz of [-0.2,0.19]) B.add(new THREE.TorusGeometry(0.155,0.014,5,12,Math.PI),M.band,off(0,s.h,lz),null,null,yaw(-s.ang+Math.PI/2)); } }
    if(p.tray){ const t=p.tray; box(M.steel,t.ax?1:0.22,0.02,t.ax?0.22:1,t.x+(t.ax?0:-0.05),t.y,t.z+(t.ax?0.05:0)); box(M.cable,t.ax?1:0.04,0.04,t.ax?0.04:1,t.x+(t.ax?0:-0.1),t.y+0.03,t.z+(t.ax?0.1:0)); }
    if(p.rock){ const r=p.rock; box(M.concD,r.ax?0.14:0.8,r.h+0.3,r.ax?0.8:0.14,r.x,(r.h+0.3)/2,r.z); for(let i=0;i<4;i++) B.add(Q.dode,M.rock,[r.x+(hash2(p.x,i,1)-0.5)*0.5,0.05,r.z+(hash2(p.y,i,2)-0.5)*0.5],[i,i*2,0],[0.08,0.05,0.08]); }
    if(p.mound) B.add(Q.dome,M.dust,[p.mound.x,0,p.mound.z],null,[0.42,0.12,0.42]);
    if(p.fallen){ const f=p.fallen, q=yaw(-f.ang,0,Math.PI/2); B.add(Q.cyl16,M.rust,[f.x,0.13,f.z],null,[0.14,0.5,0.14],q); for(let i=0;i<5;i++) B.add(Q.dode,M.rust,[f.x+(hash2(p.x,i,4)-0.5)*0.6,0.02,f.z+(hash2(p.y,i,5)-0.5)*0.6],[i,i,0],[0.05,0.03,0.05]); }
    if(p.leak) V3.kit.leaks.push({x:p.leak.x,y:p.leak.y,z:p.leak.z,dx:p.leak.dx,dz:p.leak.dz,acc:0}); }
  /* ---- junction boxes ---- */
  for(const j of L.jboxes){ const cx=j.x+0.5, cz=j.y+0.5; box(M.panelB,0.62,0.6,0.62,cx,j.h,cz); box(M.haz,0.66,0.06,0.66,cx,j.h-0.27,cz);
    if(j.h>0.6) for(const s of [-1,1]) for(const t of [-1,1]) box(M.steelD,0.07,j.h-0.3,0.07,cx+s*0.24,(j.h-0.3)/2,cz+t*0.24);
    B.add(new THREE.TorusGeometry(0.12,0.02,6,16),M.red,[cx,j.h+0.38,cz],[Math.PI/2,0,0]); B.add(Q.cyl8,M.steel,[cx,j.h+0.33,cz],null,[0.025,0.1,0.025]);
    for(const s of j.stubs){ const a=new THREE.Vector3(...s.pts[0]), b=new THREE.Vector3(...s.pts[1]); B.add(new THREE.TubeGeometry(new THREE.LineCurve3(a,b),1,s.r,s.r>0.1?14:7,false),M[K3_LANE[s.k]]); } }
  /* ---- manifolds ---- */
  for(const mf of L.manifolds) mf.ok=!!L.ok, k3Manifold(B,M,Q,mf,grp);
  /* ---- ruptured mains ---- */
  for(const mn of L.mains) k3Main(B,M,Q,mn);
  /* ---- gas storage: the Twin Bullet Tanks ---- */
  for(const sl of (L.silos||[])) k3Tanks(B,M,sl);
  /* ---- walls ---- */
  for(const w of L.walls) k3Wall(B,M,Q,w,grp);
  k3Merge(B,grp); V3.g.add(grp); }

function k3Manifold(B,M,Q,mf,grp){ const X=mf.x+1, Z=mf.y+1, box=(m,w,h,d,x,y,z)=>B.add(Q.box,m,[X+x,y,Z+z],null,[w,h,d]);
  box(M.conc,1.9,0.1,1.7,0,0.05,0); for(const s of [-1,1]) box(M.haz,1.9,0.02,0.12,0,0.105,s*0.79);
  for(const x of [-0.6,0.6]){ box(M.steelD,0.12,0.45,0.5,x,0.32,0); box(M.steelD,0.3,0.05,0.6,x,0.12,0); }
  B.add(Q.cyl16,M.rust,[X,0.72,Z],[0,0,Math.PI/2],[0.27,1.6,0.27]);
  for(const x of [-0.82,0.82]){ B.add(Q.cyl16,M.steel,[X+x,0.72,Z],[0,0,Math.PI/2],[0.29,0.1,0.29]); for(let i=0;i<10;i++){ const a=i/10*Math.PI*2; B.add(Q.ball,M.bolt,[X+x*1.06,0.72+Math.cos(a)*0.24,Z+Math.sin(a)*0.24],null,[0.022,0.022,0.022]); } }
  for(const x of [-0.2,0.2]) B.add(Q.cyl16,M.band,[X+x,0.72,Z],[0,0,Math.PI/2],[0.28,0.04,0.28]);
  /* risers into the ground, on the sides that no run comes in from */
  const busy=s=>mf.ports.some(p=>p.vz===s&&Math.abs(p.x-X)<1.2);
  for(const [x,s] of [[-0.35,1],[0.35,1],[-0.2,-1],[0.45,-1]]){ if(busy(s)) continue;
    B.add(Q.cyl16,M.rust,[X+x,0.72,Z+s*0.3],[Math.PI/2,0,0],[0.08,0.12,0.08]); B.add(new THREE.TorusGeometry(0.2,0.08,8,10,Math.PI/2),M.rust,[X+x,0.52,Z+s*0.36],[0,-s*Math.PI/2,0]);
    B.add(Q.cyl16,M.rust,[X+x,0.26,Z+s*0.56],null,[0.08,0.52,0.08]); B.add(Q.cyl16,M.steel,[X+x,0.3,Z+s*0.56],null,[0.11,0.07,0.11]); B.add(Q.dome,M.dust,[X+x,0,Z+s*0.56],null,[0.16,0.05,0.16]);
    B.add(new THREE.TorusGeometry(0.11,0.02,6,16),M.red,[X+x,0.46,Z+s*0.68]); }
  /* gauges: their needles move, so they stay out of the merge */
  const needle=(x,y,z,broken)=>{ B.add(Q.cyl8,M.steel,[X+x,y-0.08,Z+z],null,[0.02,0.14,0.02]); B.add(Q.cyl16,M.steel,[X+x,y,Z+z],[Math.PI/2,0,0],[0.1,0.05,0.1]); B.add(Q.cyl16,M.face,[X+x,y,Z+z+0.026],[Math.PI/2,0,0],[0.085,0.01,0.085]);
    const g=new THREE.BoxGeometry(0.012,0.07,0.006).translate(0,0.03,0), n=new THREE.Mesh(g,glow(broken?'#c0261c':'#111111')); n.position.set(X+x,y+k3H(X+x,Z+z),Z+z+0.034); n.raycast=()=>{}; grp.add(n); return n; };
  const g1=needle(-0.62,1.12,0.09,false), g2=needle(0.62,1.12,0.09,true); g2.rotation.z=-1.9;
  box(M.panelB,0.34,0.44,0.2,0.75,0.38,-0.62); box(M.dark,0.26,0.14,0.01,0.75,0.48,-0.515);
  const lm=new THREE.MeshBasicMaterial({color:'#ff3a2a'}), lamp=new THREE.Mesh(new THREE.SphereGeometry(0.025,8,6),lm); lamp.position.set(X+0.7,0.31+k3H(X,Z),Z-0.51); lamp.raycast=()=>{}; grp.add(lamp);
  V3.kit.anim.push({k:'manifold',g1,g2,lm,lamp,ok:mf.ok,seed:mf.x*7+mf.y});
  B.add(Q.plane,k3Stencil('MANIFOLD 3','#efe8d0'),[X,0.62,Z+0.272],null,[0.7,0.11,1]); B.add(Q.plane,k3Stencil('DO NOT OPERATE','#e2463a'),[X,0.5,Z+0.24],null,[0.58,0.08,1]);
  /* couplings for the runs that end here */
  for(const pt of mf.ports){ const side=pt.vx!==0, H=pt.h+0.26, cx=pt.x-pt.vx*0.15, cz=pt.z-pt.vz*0.15;
    B.add(Q.box,M.panelB,[cx,H/2,cz],null,[side?0.3:0.82,H,side?0.82:0.3]); B.add(Q.box,M.haz,[cx,0.05,cz],null,[side?0.32:0.84,0.08,side?0.84:0.32]);
    B.add(Q.plane,k3Stencil(pt.h>0.6?'FEED B':'FEED A','#efe8d0'),[cx+pt.vx*0.152,H-0.12,cz+pt.vz*0.152],[0,side?(pt.vx>0?Math.PI/2:-Math.PI/2):(pt.vz>0?0:Math.PI),0],[0.36,0.09,1]);
    if(pt.h>0.6) B.add(Q.cyl16,M.rust,[pt.x-pt.vx*0.35,0.6+(pt.h-0.6)/2+0.1,pt.z-pt.vz*0.35],null,[0.1,pt.h-0.6,0.1]);
    else B.add(Q.cyl16,M.rust,[(pt.x-pt.vx*0.3+X)/2,0.5,(pt.z-pt.vz*0.3+Z)/2],side?[0,0,Math.PI/2]:[Math.PI/2,0,0],[0.09,Math.max(0.1,Math.hypot(pt.x-pt.vx*0.3-X,pt.z-pt.vz*0.3-Z)-0.25),0.09]); } }

function k3Main(B,M,Q,mn){ const cx=mn.vert?mn.x+0.5:mn.x+1.5, cz=mn.vert?mn.y+1.5:mn.y+0.5, ry=mn.vert?-Math.PI/2:0, q0=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,0));
  const W=(lx,ly,lz)=>{ const v=new THREE.Vector3(lx,ly,lz).applyQuaternion(q0); return [cx+v.x,v.y,cz+v.z]; }, r=0.2;
  B.add(Q.dome,M.dust,W(-1.45,0,0),[0,ry,0],[0.5,0.22,0.45]); B.add(Q.cyl16,M.rust,W(-0.75,0.16,0),[0,ry,Math.PI/2,'YXZ'],[r,1.6,r]);
  for(const x of [-0.5,0]){ B.add(Q.cyl16,M.steel,W(x,0.16,0),[0,ry,Math.PI/2,'YXZ'],[r*1.38,0.07,r*1.38]); }
  for(const x of [-1.2,-0.25]) B.add(Q.box,M.conc,W(x,0.07,0),[0,ry,0],[0.22,0.14,0.5]);
  /* the bent, torn end */
  const qb=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,0.42-Math.PI/2,'YXZ')), geo=new THREE.CylinderGeometry(r,r,0.9,20,4,true), pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){ const y=pos.getY(i); if(y>0.44){ const a=Math.atan2(pos.getZ(i),pos.getX(i)); pos.setY(i,y-0.08-0.14*Math.abs(Math.sin(a*3.3))-hash2(i,mn.x,1)*0.08); pos.setX(i,pos.getX(i)*(1+hash2(i,mn.y,2)*0.25)); } }
  geo.computeVertexNormals(); const base=W(0.05,0.16,0), dir=new THREE.Vector3(0,1,0).applyQuaternion(qb);
  B.add(geo,M.rustD,[base[0]+dir.x*0.45,base[1]+dir.y*0.45,base[2]+dir.z*0.45],null,null,qb);
  B.add(new THREE.CylinderGeometry(r*0.92,r*0.92,0.6,16,1,true),M.hole,[base[0]+dir.x*0.35,base[1]+dir.y*0.35,base[2]+dir.z*0.35],null,null,qb);
  for(let i=0;i<12;i++){ const a=hash2(mn.x,i,3)*6.28, p=dir.clone().multiplyScalar(0.78), side=new THREE.Vector3(Math.cos(a)*r,0,Math.sin(a)*r).applyQuaternion(qb); B.add(Q.tet,M.ice,[base[0]+p.x+side.x,base[1]+p.y+side.y,base[2]+p.z+side.z],[a,a*2,a],[0.05,0.05,0.05]); }
  /* the piece that broke off, lying in the dust */
  const ps=W(1.15,0.13,0.42); B.add(Q.cyl16,M.rust,ps,[0,ry+0.7,Math.PI/2+0.1,'YXZ'],[r*0.95,0.75,r*0.95]); B.add(Q.dome,M.dust,W(1.35,0,0.55),[0,ry,0],[0.35,0.1,0.3]);
  for(let i=0;i<8;i++){ const p=W(0.55+(hash2(mn.x,i,6)-0.3)*0.7,0.008,(hash2(mn.y,i,7)-0.5)*0.7); B.add(Q.circle,M.ice,p,[-Math.PI/2,0,0],[0.08,0.08,1]); }
  V3.kit.leaks.push({x:base[0]+dir.x*0.82,y:base[1]+dir.y*0.82,z:base[2]+dir.z*0.82,dx:dir.x,dz:dir.z,acc:0,burst:true}); }

function k3Wall(B,M,Q,w,grp){ const cx=w.x+0.5, cz=w.y+0.5, hs=(k)=>hash2(w.x,w.y,k);
  for(const pc of w.pieces){ const sx=pc.x1-pc.x0, sz=pc.z1-pc.z0, mx=(pc.x0+pc.x1)/2, mz=(pc.z0+pc.z1)/2;
    if(w.kind==='V'){ const winHere=w.win&&pc.role==='seg';
      if(pc.role==='post'){ B.add(Q.box,M.panelB,[mx,pc.h/2,mz],null,[sx,pc.h,sz]); B.add(Q.box,M.haz,[mx,0.06,mz],null,[sx+0.02,0.1,sz+0.02]); continue; }
      if(winHere){ /* half a panel round the window opening */ const ax=pc.ax, L=ax?sx:sz, T=ax?sz:sx, sgn=(pc.d==='E'||pc.d==='S')?1:-1, o0=sgn*0.25;
        const put=(o,len,y0,y1)=>B.add(Q.box,M.panel,[cx+(ax?o:0),(y0+y1)/2,cz+(ax?0:o)],null,[ax?len:T,y1-y0,ax?T:len]);
        put(o0,L,0,0.55); put(o0,L,1.25,pc.h); put(sgn*0.385,0.23,0.55,1.25);
        for(const [ww,hh,o,yy] of [[0.28,0.05,sgn*0.14,0.55],[0.28,0.05,sgn*0.14,1.25],[0.05,0.74,sgn*0.27,0.9]]) B.add(Q.box,M.steel,[cx+(ax?o:0),yy,cz+(ax?0:o)],null,[ax?ww:T+0.05,hh,ax?T+0.05:ww]);
        if(sgn<0){ const sh=new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0,0),new THREE.Vector2(0.22,0),new THREE.Vector2(0.05,0.32)])); B.add(sh,M.glass,[cx-(ax?0.25:0),0.58,cz-(ax?0:0.25)],[0,ax?0:Math.PI/2,0]); } }
      else B.add(Q.box,pc.role==='break'?M.panelB:M.panel,[mx,pc.h/2,mz],null,[sx,pc.h,sz]);
      B.add(Q.box,M.panelB,[mx,pc.h-0.02,mz],null,[sx+(pc.ax?0:0.03),0.05,sz+(pc.ax?0.03:0)]);
      if(STRUCT3D.rivets&&pc.role==='seg') for(const rr of [0.18,0.8,1.42]) if(rr<pc.h-0.1&&!(winHere&&rr>0.5&&rr<1.3)) for(let i=0;i<4;i++){ const q=0.06+i*0.12, v=STRUCT_DV[pc.d]; for(const s of [-1,1]) B.add(Q.ball,M.bolt,[cx+v[0]*q+(v[1]?s*0.074:0),rr,cz+v[1]*q+(v[0]?s*0.074:0)],null,[0.013,0.013,0.013]); } }
    else { /* concrete */ B.add(Q.box,pc.role==='post'?M.concD:M.conc,[mx,pc.h/2,mz],null,[sx,pc.h,sz]);
      if(pc.role==='slice'){ for(let j=1;j<4;j++) if(j*0.38<pc.h-0.05) B.add(Q.box,M.concD,[mx,j*0.38,mz],null,[sx+(pc.ax?0:0.01),0.014,sz+(pc.ax?0.01:0)]);
        const hh=hash2(Math.floor(mx*8),Math.floor(mz*8),5); if(hh<0.45) for(const s of [-1,1]){ const L=0.1+hash2(Math.floor(mx*8),s+3,7)*0.2, bent=hash2(Math.floor(mz*8),s,9)<0.35;
          B.add(Q.cyl8,M.rebar,[mx+(pc.ax?0:s*0.06),pc.h+L/2,mz+(pc.ax?s*0.06:0)],bent?[hash2(s,mx,1)-0.5,0,hash2(s,mz,2)*2-1]:null,[0.011,L,0.011]); } } } }
  /* decoration per tile */
  if(w.kind==='V'&&w.straight){ const ax=STRUCT_DV[w.con[1]][0]!==0, T=0.14;
    if(hs(4)<0.4){ const txt=['KAPPA STN','HAB 2','SECTOR 2','LC'][Math.floor(hs(6)*4)]; B.add(Q.plane,k3Stencil(txt,'#e8e2d0'),[cx+(ax?0:T/2+0.012),1.4,cz+(ax?T/2+0.012:0)],[0,ax?0:Math.PI/2,0],[0.8,0.15,1]); }
    if(hs(8)<0.5) B.add(Q.box,M.haz,[cx+(ax?0:T/2+0.01),0.12,cz+(ax?T/2+0.01:0)],null,[ax?1:0.02,0.1,ax?0.02:1]);
    B.add(Q.box,M.panelB,[cx+(ax?0.5:0),(w.top||1.6)/2,cz+(ax?0:0.5)],null,[ax?0.05:T+0.04,w.top||1.6,ax?T+0.04:0.05]);
    if(hs(9)<0.3) for(let i=0;i<5;i++) B.add(Q.dode,M.foam,[cx+(ax?(hash2(w.x,i,1)-0.5)*0.8:-T/2-0.03),0.8+hash2(w.y,i,2)*0.6,cz+(ax?-T/2-0.03:(hash2(w.x,i,3)-0.5)*0.8)],null,[ax?0.08:0.04,0.08,ax?0.04:0.08]);
    for(const s of [-1,1]) if(hs(10+s)<0.5) B.add(Q.dome,M.dust,[cx+(ax?(hs(12)-0.5)*0.4:s*0.22),0,cz+(ax?s*0.22:(hs(13)-0.5)*0.4)],null,[ax?0.6:0.18,0.1,ax?0.18:0.6]); }
  if(w.free){ const v=STRUCT_DV[w.free]; for(let i=0;i<(w.kind==='K'?10:4);i++){ const s=0.06+hash2(w.x,i,4)*0.08; B.add(Q.dode,w.kind==='K'?M.conc:M.panel,[cx+v[0]*(0.3+hash2(w.x,i,5)*0.3)+(hash2(w.y,i,6)-0.5)*0.4,s*0.4,cz+v[1]*(0.3+hash2(w.y,i,7)*0.3)+(hash2(w.x,i,8)-0.5)*0.4],[i,i*2,0],[s,s*0.6,s]); }
    if(w.kind==='K') B.add(Q.dome,M.dust,[cx+v[0]*0.25,0,cz+v[1]*0.25],null,[0.45,0.08,0.45]); }
  if(w.kind==='K'&&w.straight&&hs(13)<0.3){ const ax=STRUCT_DV[w.con[1]][0]!==0; B.add(Q.plane,M.scorch,[cx+(ax?0:0.12),0.65,cz+(ax?0.12:0)],[0,ax?0:Math.PI/2,0],[1,0.9,1]); }
  if(w.kind==='K'&&hs(14)<0.35) for(let i=0;i<5;i++){ const s=0.05+hash2(w.x,i,9)*0.06; B.add(Q.dode,M.conc,[cx+(hash2(w.y,i,1)-0.5)*0.8,s*0.4,cz+(hash2(w.x,i,2)-0.5)*0.8],[i,i,0],[s,s*0.6,s]); } }

/* a piece was mended (structRefresh in 03-maps.js): build the kit again */
function v3KitRebuild(m){ if(typeof V3==='undefined'||!V3.kit||!V3.g||V3.forG!==G||!G||G.map!==m) return; V3.g.remove(V3.kit.g); V3.kit.g.traverse(o=>{ if(o.geometry) o.geometry.dispose(); }); V3.kit=null; v3KitBuild(); }
/* the manifold's lamp and needles at clock T (also used by Intel, 21c) */
function v3KitAnim(K,T){
  for(const a of K.anim){ const on=structLamp(T+a.seed); if(a.ok) a.lm.color.setRGB(0.25,0.95,0.45); else a.lm.color.setRGB(0.15+0.85*on,0.04+0.2*on,0.03+0.15*on);
    a.g1.rotation.z=0.3*Math.sin(T*0.7+a.seed)+0.06*Math.sin(T*17)+0.04*Math.sin(T*23); a.g2.rotation.z=-1.95+0.015*Math.sin(T*31); } }
/* the moving bits: the manifold's lamp and needles, vapour from the leaks (only where seen) */
function v3KitTick(now,dt){ const K=V3.kit; if(!K) return; const T=now/1000;
  v3KitAnim(K,T);
  if(!STRUCT3D.vapour||!V3.smoke) return;
  const vc=viewCenter(), cx=vc.x/TILE, cz=vc.y/TILE;
  for(const l of K.leaks){ if(!G.seen[Math.floor(l.z)*G.map.w+Math.floor(l.x)]) continue; const TK=STRUCT3D.tank, g0=k3H(l.x,l.z); if(Math.hypot(l.x-cx,l.z-cz)>TK.near) continue;
    if(l.big){ /* a torn gas tank: a thick cold plume, bursts, and a mist that creeps along the ground */
      if(l.burst){ l.next=(l.next??rand(0.5,2))-dt; if(l.next<0){ l.next=rand(2,5); for(let i=0;i<TK.burst;i++) V3.smoke.push({x:l.x+rand(-0.15,0.15),y:l.y+g0,z:l.z+rand(-0.15,0.15),t:i*0.04,sz:TK.size*rand(0.9,1.6),col:pick(['#e6f2f8','#d4e6ee','#f2f8fb']),a:TK.alpha,rise:rand(2,3),life:rand(3,4.5)}); } }
      l.acc+=dt*TK.rate*STRUCT3D.vapour; while(l.acc>=1){ l.acc--; V3.smoke.push({x:l.x+l.dx*0.1+rand(-0.2,0.2),y:l.y+g0,z:l.z+l.dz*0.1+rand(-0.2,0.2),t:0,sz:TK.size*rand(0.7,1.2),col:pick(['#e6f2f8','#d4e6ee']),a:TK.alpha*0.85,rise:rand(1.6,2.6),life:rand(3,4.5)});
        if(Math.random()<0.4) V3.smoke.push({x:l.x+rand(-0.6,0.6),y:g0+0.1,z:l.z+rand(-0.6,0.6),t:0,sz:TK.size*rand(1.2,1.8),col:'#dbe9f0',a:TK.alpha*0.6,rise:0.05,life:rand(3.5,5)}); }
      continue; }
    if(l.burst){ l.next=(l.next??rand(1,4))-dt; if(l.next<0){ l.next=rand(2.5,6); for(let i=0;i<10;i++) V3.smoke.push({x:l.x+rand(-0.05,0.05),y:l.y+g0,z:l.z+rand(-0.05,0.05),t:i*0.05,sz:rand(0.22,0.4),col:'#dfeef5',a:0.5,rise:0.4,life:rand(2,3)}); } }
    l.acc+=dt*STRUCT3D.vapour*2.5; while(l.acc>=1){ l.acc--; V3.smoke.push({x:l.x+l.dx*0.05,y:l.y+g0,z:l.z+l.dz*0.05,t:0,sz:rand(0.18,0.3),col:'#dfeef5',a:0.45,rise:0.3,life:rand(2.5,3.5)}); } } }

/* ---- the Twin Bullet Tanks (G, U): built as ordinary meshes in a scratch group, then baked into the bag ---- */
function k3Bake(B,root){ root.updateMatrixWorld(true); root.traverse(o=>{ if(!o.isMesh) return; const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(); g.applyMatrix4(o.matrixWorld);
  if(!g.attributes.uv) g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2)); if(!g.attributes.normal) g.computeVertexNormals();
  if(!B.by.has(o.material)) B.by.set(o.material,[]); B.by.get(o.material).push(g); }); }
function k3Tanks(B,M,sl){ const root=new THREE.Group(); root.position.set(sl.x+1,0,sl.y+1); const dmg=sl.dmg;
  const ms=(geo,m,x,y,z,par)=>{ const o=new THREE.Mesh(geo,m); o.position.set(x,y,z); (par||root).add(o); return o; };
  const bx=(par,m,w,h,d,x,y,z)=>ms(new THREE.BoxGeometry(w,h,d),m,x,y,z,par);
  const cy_=(par,m,r,h,x,y,z,seg=12)=>ms(new THREE.CylinderGeometry(r,r,h,seg),m,x,y,z,par);
  const cx_=(par,m,r,h,x,y,z,seg=12)=>{ const o=cy_(par,m,r,h,x,y,z,seg); o.rotation.z=Math.PI/2; return o; };
  const wheel=(par,x,y,z,r)=>{ const t=ms(new THREE.TorusGeometry(r,0.015,6,14),M.red,x,y,z,par); t.rotation.x=Math.PI/2; for(let i=0;i<2;i++){ const sp=bx(par,M.red,r*2,0.015,0.015,x,y,z); sp.rotation.y=i*Math.PI/2; } };
  /* the pad */ bx(root,M.conc,1.9,0.1,1.9,0,0.05,0); for(const s of [-1,1]){ bx(root,M.haz,1.9,0.02,0.1,0,0.105,s*0.9); bx(root,M.haz,0.1,0.02,1.9,s*0.9,0.105,0); }
  const r=0.33, L=1.1, cy=0.6;
  for(const z of [-0.45,0.45]) for(const x of [-0.35,0.35]){ const brk=dmg&&z<0&&x>0, sd=bx(root,M.conc,0.16,brk?0.22:0.32,0.56,x,brk?0.11:0.16,z); if(brk) sd.rotation.z=0.2; }
  const tank=(z,broken)=>{ const t=new THREE.Group(); t.position.set(0,cy,z); root.add(t); if(broken){ t.rotation.set(0.45,0.12,0); t.position.set(0.05,cy-0.12,z-0.12); }
    if(!broken) cx_(t,M.green,r,L,0,0,0,28);
    else { const geo=new THREE.CylinderGeometry(r,r,L,28,6,true), pos=geo.attributes.position, idx=geo.index.array, keep=[];
      for(let i=0;i<idx.length;i+=3){ let ax=0,ay=0,az=0; for(let j=0;j<3;j++){ ax+=pos.getX(idx[i+j]); ay+=pos.getY(idx[i+j]); az+=pos.getZ(idx[i+j]); } const a=Math.atan2(az,ax), w=0.42*(1-Math.pow(ay/3/(L/2),2)); if(Math.abs(a-1.4)>w) keep.push(idx[i],idx[i+1],idx[i+2]); }
      geo.setIndex(keep); geo.computeVertexNormals(); ms(geo,M.greenD,0,0,0,t).rotation.z=Math.PI/2; ms(new THREE.CylinderGeometry(r*0.97,r*0.97,L,20,1,true),M.hole,0,0,0,t).rotation.z=Math.PI/2;
      for(const s of [-1,1]){ const lip=bx(t,M.greenD,L*0.75,0.015,0.14,0,Math.sin(1.4+s*0.42)*r+0.03,Math.cos(1.4+s*0.42)*r); lip.rotation.x=s*0.9; } }
    for(const s of [-1,1]){ const hd=ms(new THREE.SphereGeometry(r,20,10,0,Math.PI*2,0,Math.PI/2),broken?M.greenD:M.green,s*L/2,0,0,t); hd.rotation.z=-s*Math.PI/2; hd.scale.y=0.55; }
    for(const x of [-0.3,0.3]) ms(new THREE.TorusGeometry(r+0.01,0.016,6,28),M.steel,x,0,0,t).rotation.y=Math.PI/2;
    cy_(t,M.steel,0.03,0.14,0.35,r+0.05,0,8); cy_(t,M.red,0.045,0.035,0.35,r+0.13,0,8);
    ms(new THREE.PlaneGeometry(0.5,0.1),k3Stencil(z<0?'N2 · A':'N2 · B','#e8e4d6'),-0.1,0.05,r+0.012,t);
    return t; };
  tank(-0.45,dmg); tank(0.45,false);
  if(dmg){ for(let i=0;i<18;i++){ const a=hash2(sl.x,i,1)*6.28, x=(hash2(sl.y,i,2)-0.5)*1.2, o=ms(new THREE.TetrahedronGeometry(0.02+hash2(i,sl.x,3)*0.025),M.ice,x,cy+Math.sin(a)*0.34,0.45+Math.cos(a)*0.34); o.rotation.set(a,a,0); }
    const X=sl.x+1, Z=sl.y+1; V3.kit.leaks.push({x:X+0.35,y:cy+0.5,z:Z+0.45,dx:0,dz:0,acc:0,big:true},{x:X+0.1,y:cy+0.05,z:Z-0.3,dx:0.3,dz:-0.6,acc:0,burst:true,big:true}); }
  /* the header between the tanks, with valves */ cx_(root,M.rust,0.07,1.3,0,0.3,0,12); for(const x of [-0.35,0.35]){ cy_(root,M.rust,0.05,0.2,x,0.4,0,8); wheel(root,x,0.95,0,0.07); cy_(root,M.steel,0.015,0.4,x,0.72,0,6); }
  /* the walkway on top, sagging when the north tank rolled */ const cw=new THREE.Group(); root.add(cw); if(dmg){ cw.rotation.x=0.28; cw.position.y=-0.15; }
  bx(cw,M.steelD,1.4,0.03,0.26,0,cy+r+0.12,0); for(const s of [-1,1]){ bx(cw,M.steel,1.4,0.015,0.015,0,cy+r+0.45,s*0.13); for(let x=-0.65;x<=0.66;x+=0.32) bx(cw,M.steel,0.015,0.33,0.015,x,cy+r+0.29,s*0.13); }
  const st=new THREE.Group(); st.position.set(0.85,0,0); root.add(st); for(let i=0;i<6;i++) bx(st,M.steelD,0.16,0.02,0.24,0.12-0.03-i*0.03,0.12+i*0.15,0); for(const s of [-1,1]){ const rl=bx(st,M.steel,0.02,1.1,0.02,0.05,0.55,s*0.12); rl.rotation.z=0.25; }
  /* a run that ends here: a FILL LINE coupling with a valve, and a pipe to the header */
  for(const pt of sl.ports){ const lx=pt.x-(sl.x+1), lz=pt.z-(sl.y+1), v=[-pt.vx,-pt.vz], h=pt.h, side=v[0]!==0;
    bx(root,M.panelB,side?0.24:0.5,h+0.25,side?0.5:0.24,lx+v[0]*0.12,(h+0.25)/2,lz+v[1]*0.12); bx(root,M.haz,side?0.26:0.52,0.07,side?0.52:0.26,lx+v[0]*0.12,0.04,lz+v[1]*0.12);
    wheel(root,lx+v[0]*0.12,h+0.38,lz+v[1]*0.12,0.09); cy_(root,M.steel,0.02,0.12,lx+v[0]*0.12,h+0.3,lz+v[1]*0.12,6);
    const a=new THREE.Vector3(lx+v[0]*0.24,h,lz+v[1]*0.24), b=new THREE.Vector3(lx*0.7,0.3,Math.sign(lz||1)*0.05); if(side) b.set(Math.sign(lx)*0.65,0.3,0);
    ms(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a,a.clone().add(new THREE.Vector3(v[0]*0.15,0,v[1]*0.15)),a.clone().lerp(b,0.6),b]),16,0.1,10),M.rust,0,0,0);
    const f=cy_(root,M.steel,0.14,0.06,a.x,a.y,a.z,14); f.rotation.set(v[1]?Math.PI/2:0,0,v[0]?Math.PI/2:0);
    const pl=ms(new THREE.PlaneGeometry(0.32,0.08),k3Stencil('FILL LINE','#efe8d0'),lx+v[0]*0.12-v[0]*0.125,h+0.1,lz+v[1]*0.12-v[1]*0.125); pl.rotation.y=side?(v[0]>0?-Math.PI/2:Math.PI/2):(v[1]>0?Math.PI:0); }
  k3Bake(B,root); }
