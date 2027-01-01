'use strict';
/* ---------- 3D: the doors of a town (Dec 2026), street lamps and lit windows ----------
   The state comes from 10d-doors.js (G.doors, townLit); this file only shows it. The frames go into the kit's bag with the walls (one mesh per
   material on the whole map); the leaves and slats are drawn from one shared set of shapes per kind and width (T3.parts), so a town full of doors stays cheap.
   t3Build(B,L,grp) from v3KitBuild (33g, also for Intel's little world), v3TownFx every frame from 33c, t3Pose puts one door in its state. */
const T3={ parts:new Map(), H:1.44 };
function t3Mats(){ if(T3.M) return T3.M; furnMats(); const M=k3Mats(), W=k3wMats(); const L=(c,r,g=0.4)=>v3Fogify(new THREE.MeshLambertMaterial({map:k3Tex(c,r,g)}));
  return T3.M={ body:L('#99a1a6',2.2), slat:L('#878d90',2.4), frame:L('#59616a',2.4), steel:L('#767f87',2), dark:W.beam, black:W.dark, haz:M.haz, band:L('#b8742c',1.2) }; }
/* meshes under a group → one geometry per material, in the group's own space */
function t3Merge(root){ const by=new Map(); root.updateMatrixWorld(true); root.traverse(o=>{ if(!o.isMesh) return; const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry; g.applyMatrix4(o.matrixWorld); if(!by.has(o.material)) by.set(o.material,[]); by.get(o.material).push(g); });
  return [...by].map(([m,L])=>{ const n=L.reduce((s,g)=>s+g.attributes.position.count,0), G3=new THREE.BufferGeometry(); for(const [k,z] of [['position',3],['normal',3],['uv',2]]){ const A=new Float32Array(n*z); let o=0; for(const g of L){ A.set(g.attributes[k].array,o); o+=g.attributes[k].array.length; } G3.setAttribute(k,new THREE.BufferAttribute(A,z)); } return [m,G3]; }); }
function t3Group(key,make){ let P=T3.parts.get(key); if(!P){ const r=new THREE.Group(), b=(m,w,h,d,x,y,z)=>{ const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m); o.position.set(x,y,z); r.add(o); }; make(b,t3Mats()); T3.parts.set(key,P=t3Merge(r)); }
  const g=new THREE.Group(); for(const [m,geo] of P){ const o=new THREE.Mesh(geo,m); o.castShadow=m===T3.M.body||m===T3.M.slat; o.receiveShadow=true; o.raycast=()=>{}; g.add(o); } return g; }
/* one sliding leaf, w wide, its middle at 0; s = -1 the left one, 1 the right one; the teeth of its edge fit into the other */
const t3Leaf=(w,s)=>t3Group('leaf'+w+'|'+s,(b,M)=>{ const H=T3.H, e=-s*(w/2-0.04); b(M.body,w,H-0.05,0.09,0,H/2,0); for(const z of [-0.05,0.05]){ b(M.steel,w*0.86,0.5,0.02,0,0.33,z); b(M.band,w,0.09,0.016,0,0.7,z); b(M.steel,w*0.86,0.42,0.02,0,1.08,z); b(M.dark,0.2,0.3,0.03,-s*w*0.2,1.08,z); b(M.dark,0.05,0.26,0.05,-s*w*0.34,0.42,z); b(M.haz,0.07,H-0.06,0.022,e,H/2,z); b(M.dark,w*0.7,0.02,0.03,0,0.2,z); } for(let i=0;i<4;i++) b(M.dark,0.08,0.16,0.1,e-s*(i%2?0.05:-0.01),0.2+i*0.34,0); });
/* a shutter: five lengths of three slats each, the lowest with a striped foot; a length that is up hides behind the lintel and the drum */
const T3_LEN=0.3, t3Slat=(w,foot)=>t3Group('slat'+w+foot,(b,M)=>{ for(let i=0;i<3;i++){ b(foot&&!i?M.haz:M.slat,w,0.09,0.05,0,0.05+i*0.1,0); b(M.dark,w,0.02,0.035,0,0.1+i*0.1,0); } });
const T3_SIGN={ V:['CLINIC','HAB 4','CREW 2','SURVEY','WASH','HAB 1'], K:['STORES','DEPOT 7','WORKS','DEPOT 2'] };
function t3Lamp(c){ const m=new THREE.MeshBasicMaterial({color:c}); m.userData.own=1; return v3Fogify(m); }
function t3Build(B,L,grp){ const K=V3.kit; K.town=null; const lamps=(L.furn||[]).filter(f=>f.k==='streetlamp'), qs=L.doors||[]; if(!qs.length&&!lamps.length) return; const M=t3Mats(), Q=k3G(), N=K.town={ doors:[], lamps:[], wins:[] };
  for(const q of qs){ const H=T3.H, half=q.n/2, ry=q.ax?0:Math.PI/2, R=new THREE.Group(); R.position.set(q.cx,0,q.cz); R.rotation.y=ry; R.updateMatrixWorld(true);
    const at=(x,y,z)=>q.ax?[q.cx+x,y,q.cz+z]:[q.cx+z,y,q.cz-x], b=(m,w,h,d,x,y,z)=>B.add(Q.box,m,at(x,y,z),[0,ry,0],[w,h,d]);
    for(const s of [-1,1]){ b(M.frame,0.2,H+0.1,0.46,s*half,(H+0.1)/2,0); b(M.steel,0.06,H,0.5,s*(half-0.1),H/2,0); for(const z of [-0.24,0.24]) for(let i=0;i<5;i++) b(M.dark,0.03,0.03,0.02,s*(half+0.03),0.2+i*0.3,z); b(M.haz,0.18,0.3,0.48,s*half,0.2,0); }
    b(M.frame,q.n+0.24,0.2,0.48,0,H+0.12,0); b(M.steel,q.n+0.3,0.05,0.54,0,H+0.24,0); b(M.haz,q.n-0.3,0.07,0.5,0,H+0.05,0); b(M.dark,q.n-0.16,0.03,0.5,0,0.015,0); for(const z of [-0.2,0.2]) b(M.haz,q.n-0.3,0.034,0.07,0,0.018,z);
    const sg=T3_SIGN[q.k], txt=q.name||sg[Math.floor(structHash(q.x,q.y,93)*sg.length)], roll=q.k!=='V'; if(roll){ b(M.steel,q.n,0.3,0.4,0,H+0.4,0); b(M.dark,q.n+0.06,0.05,0.44,0,H+0.56,0); }
    for(const s of [-1,1]){ if(q.n>1){ b(M.black,0.62,0.16,0.02,-0.5*s,H+0.13,s*0.25); B.add(Q.plane,k3wSten(txt,'#e8e2d0'),at(-0.5*s,H+0.13,s*0.263),[0,ry+(s<0?Math.PI:0),0],[0.6,0.13,1]); } b(M.black,0.14,0.2,0.05,s*half,0.8,s*0.25); }
    /* what moves or lights up */
    const lm=t3Lamp('#5a2018'), add=(w,h,d,x,y,z)=>{ const o=new THREE.Mesh(Q.box,lm); o.scale.set(w,h,d); o.position.set(x,y,z); o.raycast=()=>{}; R.add(o); }; add(0.16,0.07,0.55,q.n>1?0.05:0,H+0.13,0); for(const s of [-1,1]) add(0.08,0.05,0.02,s*half,0.84,s*0.285);
    const d={ q, R, lm, half, leaf:null, slat:null, wm:null, y:k3H(q.cx,q.cz) }; R.position.y=d.y;
    if(!roll){ d.wm=t3Lamp('#1a2024'); const w=half-0.12; d.w=w; d.leaf=[-1,1].map(s=>{ const g=t3Leaf(w,s), o=new THREE.Mesh(Q.box,d.wm); o.scale.set(0.14,0.24,0.1); o.position.set(-s*w*0.2,1.08,0); o.raycast=()=>{}; g.add(o); g.rotation.order='YXZ'; R.add(g); return g; }); }
    else d.slat=[...Array(5)].map((_,i)=>{ const g=t3Slat(q.n-0.24,i===0); R.add(g); return g; });
    grp.add(R); N.doors.push(d); }
  for(const f of lamps){ const [x,z]=furnAt(f,STREETLAMP.x,STREETLAMP.z), m=t3Lamp('#20242a'), o=new THREE.Mesh(Q.box,m), side=f.r%2; o.scale.set(side?0.34:0.15,0.03,side?0.15:0.34); o.position.set(x,k3H(f.cx,f.cz)+STREETLAMP.y,z); o.raycast=()=>{}; grp.add(o); N.lamps.push({f,x,z,m,y:o.position.y}); }
  for(const w of L.walls) if(w.win&&qs.length){ const m=new THREE.MeshBasicMaterial({color:'#ffd79a',transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}); m.userData.own=1; v3Fogify(m); const o=new THREE.Mesh(Q.plane,m); o.scale.set(0.6,0.6,1); o.position.set(w.x+0.5,0.94+k3H(w.x+0.5,w.y+0.5),w.y+0.5); if(!w.runs[0].v[0]) o.rotation.y=Math.PI/2; o.raycast=()=>{}; o.visible=false; grp.add(o); N.wins.push({w,m,o}); } }
/* one door: d the model, D its state, t the game's clock, lit 0–1; gives back the colour of its lamp */
function t3Pose(d,D,t,lit){ const q=d.q, H=T3.H, jm=q.jam&&D.pow&&!D.broken&&D.open<0.6?doorJam(q,t):null, hit=D.hitAt!=null?t-D.hitAt:9, sh=hit<0.5?Math.exp(-hit*7)*Math.sin(hit*42)*0.035:jm&&jm.bang<0.3?0.02*Math.sin(jm.bang*60):0, s=-(D.from||1), E=k=>k*k*(3-2*k);
  const col=D.broken||lit<0.5?'#5a2018':q.jam||hit<2.5?(Math.floor(t*5)%2?'#ff4a36':'#3a1210'):D.open>0.05?'#7dffb0':'#ffb050'; d.lm.color.set(col); if(d.wm) d.wm.color.set(lit>0.5&&!D.broken?'#ffe2a8':'#1a2024');
  const f=D.broken?Math.min(1,(t-(D.brokeAt||0))/0.55):0, over=t-(D.brokeAt||0)-0.55, bump=D.broken&&over>0?0.05*Math.exp(-over*9)*Math.abs(Math.sin(over*22)):0, n=Math.min(2,D.hits||0);
  if(d.leaf) d.leaf.forEach((g,i)=>{ const a=i?1:-1, x=a*(d.w/2+0.01); if(D.broken){ const k=Math.pow(f,1.8)*Math.PI/2*0.97-bump; g.rotation.set(s*k*(i?Math.min(1,f*0.9+0.1):1),a*0.13,a*-0.05*f); g.position.set(x+a*0.06*f,0.07*f+(i?0.02:0),s*(0.1+(i?0.38:0.22)*f)); return; }
      const o=jm?(i?jm.r:jm.l):E(D.open); g.position.set(x+a*d.w*0.97*o,0,s*0.03*n*(1-o)); g.rotation.set(s*(0.05*n*(1-o)+Math.abs(sh)),a*-0.05*n*(1-o),a*sh*0.5); });
  if(d.slat){ const o=E(D.open); d.slat.forEach((g,i)=>{ if(D.broken){ g.visible=true; const k=E(f); g.position.set((hash2(i,q.x,5)-0.5)*0.2*k,i*T3_LEN*(1-k)+(0.05+0.03*(i%2))*k,s*(0.12+0.24*i)*k); g.rotation.set(s*(Math.PI/2-0.12*hash2(i,q.y,6))*k,(hash2(i,q.x,7)-0.5)*0.4*k,(hash2(i,q.y,8)-0.5)*0.12*k); return; }
      const y=i*T3_LEN+o*1.36, k=(1-o)*n; g.visible=y<H; g.position.set(0,y,s*k*0.05*Math.sin(Math.PI*(i+0.0)/5)+sh*Math.sin(i+1)); g.rotation.set(s*k*0.16*Math.cos(Math.PI*(i+0.5)/5),0,0); }); }
  return { col, jm }; }
function v3TownFx(now,put,lights){ const N=V3.kit&&V3.kit.town, R=doorRT(); if(!N||!R) return; const t=G.time, c=V3.look||{x:0,z:0}, W=G.map.w, seen=(x,z)=>G.seen[Math.floor(z)*W+Math.floor(x)], near=(x,z)=>Math.hypot(x-c.x,z-c.z);
  N.doors.forEach((d,i)=>{ const q=d.q, D=G.doors[i], o=R.doors[i]; if(!D) return; const far=near(q.cx,q.cz)>Math.max(20,VIEW3D.dist*1.5); d.R.visible=!far; if(far) return; const lit=townLit(o), p=t3Pose(d,D,t,lit); if(!seen(q.cx,q.cz)) return;
    if(lit>0.5&&!D.broken&&p.col!=='#3a1210') put(q.cx+(q.ax?0:0.3),d.y+1.58,q.cz+(q.ax?0.3:0),0.5,p.col,0.45);
    if(p.jm&&p.jm.bang<0.7&&G.vis[q.y*W+q.x]){ const k=p.jm.bang, f=Math.exp(-k*9), ox=q.ax?0:0.2, oz=q.ax?0.2:0; put(q.cx+ox,d.y+1.42,q.cz+oz,f+0.1,'#cfe6ff',f); lights.push({x:q.cx+ox*3,y:d.y+1.4,z:q.cz+oz*3,i:3*f,c:0xbfe0ff,d:4});
      for(let j=0;j<12;j++){ const a=hash2(j,q.x,7)*6.28, v=0.4+hash2(j,2,7)*1.1, y=1.42+hash2(j,3,7)*k-2.2*k*k; if(y>0.03) put(q.cx+ox+Math.cos(a)*v*k,d.y+y,q.cz+oz+Math.sin(a)*v*k,0.09,j%3?'#ffc870':'#ffffff',1-k/0.7); } } });
  N.lamps.forEach((l,i)=>{ const o=R.lamps[i], a=townLit(o); l.m.color.set(a>0.5?'#fff0cf':'#20242a'); if(a<0.1||near(l.x,l.z)>22||!seen(l.x,l.z)) return; put(l.x,l.y-0.05,l.z,1.1*a,'#ffe0a0',0.7*a); lights.push({x:l.x,y:l.y-0.25,z:l.z,i:1.6*a,c:0xffd28a,d:6.5}); });
  N.wins.forEach((w,i)=>{ const o=R.wins[i], a=o?townLit(o):0; w.o.visible=a>0.05; w.m.opacity=0.85*a; if(a>0.5&&near(o.x,o.z)<16&&seen(o.x,o.z)) put(o.x,w.o.position.y,o.z,0.9,'#ffcf8a',0.3); }); }
