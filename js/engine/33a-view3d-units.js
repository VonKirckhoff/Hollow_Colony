'use strict';
/* ---------- 3D view: soldiers and the Mycelium's Brood (soldiers, creatures, the Crawler, the Husk, a body being turned, a fallen soldier, The Matron) ----------
   Part of the 3D view: settings, setup, terrain and the frame are in 33-view3d.js; this file only builds and poses models.
   Split out of 33-view3d.js in Dec 2026; plain globals as before, loaded right after it (see index.html). */
/* ---------- soldiers ---------- */
const ROLE_COL={ trooper:'#86a36e', gunner:'#d0563c', pyro:'#ee8a26', medic:'#f2f4f6', engineer:'#f2c230', scientist:'#d9dee4' };
const SKIN={ corps:{ armor:'#5a6880', dark:'#262b35', suit:'#3d4556', metal:'#2c2f36' }, osprey:{ armor:'#2e2621', dark:'#15110e', suit:'#3b2f27', metal:'#211d1a', band:'#c0231d' },
  risen:{ armor:'#5f7055', dark:'#1f261c', suit:'#3a4634', metal:'#2a3028', medic:'#a9b89a', skin:'#8fa877', eye:'#9dff6a' } };   /* zombie mode: a mouldy green copy of the Corps kit, as the 2D sprite */
/* rounded parts for soldiers and the Husk (Dec 2026, Von's style C: no more blocks): a rounded box (a sphere pushed towards a cube),
   limbs that taper (lathe with round ends), a torso wider at the chest than at the waist, and open curved shells for armour plates.
   All shapes are cached in GEO and shared, so a soldier costs no more draw calls than before, only more triangles. */
function v3RBox(){ if(GEO.rbox) return GEO.rbox; const g=new THREE.SphereGeometry(0.5,12,8), q=g.attributes.position, v=new THREE.Vector3(), f=t=>Math.sign(t)*Math.pow(Math.abs(t),0.3);
  for(let i=0;i<q.count;i++){ v.fromBufferAttribute(q,i).multiplyScalar(2); q.setXYZ(i,f(v.x)*0.5,f(v.y)*0.5,f(v.z)*0.5); } g.computeVertexNormals(); return GEO.rbox=g; }
const rbox=(m,w,h,d,x,y,z)=>part(v3RBox(),m,w,h,d,x,y,z);
/* a limb len long along y (centred), radius rt at the top and rb at the bottom, round at both ends */
function v3Limb(len,rt,rb,seg=12){ const k='limb'+len+'|'+rt+'|'+rb+'|'+seg; if(GEO[k]) return GEO[k]; const yb=-len/2+rb, yt=len/2-rt, p=[];
  for(let i=0;i<=4;i++){ const a=-Math.PI/2+i/8*Math.PI; p.push(new THREE.Vector2(Math.max(1e-3,rb*Math.cos(a)),yb+rb*Math.sin(a))); }
  for(let i=1;i<=4;i++){ const a=i/8*Math.PI; p.push(new THREE.Vector2(Math.max(1e-3,rt*Math.cos(a)),yt+rt*Math.sin(a))); }
  return GEO[k]=new THREE.LatheGeometry(p,seg); }
const limbP=(m,len,rt,rb,x,y,z,seg)=>part(v3Limb(len,rt,rb,seg),m,1,1,1,x,y,z);
function v3Lathe(k,pts,seg=16){ return GEO[k]||(GEO[k]=new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),seg)); }
/* an open curved plate: the front a radians of a cone (rt top, rb bottom, h high) */
function v3Shell(k,rt,rb,h,a,seg=14){ return GEO[k]||(GEO[k]=new THREE.CylinderGeometry(rt,rb,h,seg,1,true,-a/2,a)); }
function v3SoldierGeo(){ if(GEO.sTorso) return;
  v3Lathe('sTorso',[[0.001,0],[0.11,0],[0.118,0.06],[0.13,0.14],[0.145,0.2],[0.14,0.25],[0.09,0.285],[0.001,0.29]]);   /* waist at 0, shoulders at 0.25 */
  v3Lathe('sVest',[[0.122,0.1],[0.136,0.15],[0.152,0.2],[0.148,0.255],[0.1,0.29],[0.04,0.3]]);
  v3Lathe('sCoat',[[0.16,0],[0.15,0.08],[0.135,0.2],[0.14,0.3],[0.145,0.36],[0.1,0.39],[0.04,0.4]]);   /* the scientist's lab coat */
  v3Shell('sChest',0.158,0.142,0.15,2.3,16); v3Shell('sAbs',0.135,0.128,0.05,2,14); v3Shell('sThigh',0.07,0.06,0.15,2,10); v3Shell('sShin',0.054,0.045,0.13,2.2,10);
  GEO.sVisor=new THREE.SphereGeometry(1,16,6,Math.PI/2-0.95,1.9,Math.PI/2-0.38,0.52); GEO.sCollar=new THREE.TorusGeometry(0.075,0.018,6,16); }
/* ---------- petting a grazer (Dec 2026, 09b-pets.js) ----------
   v3PetSoldier: the weapon swings round to his back (PET3D.back: how far behind him, per role), he leans in, the hand nearest her head
   strokes her neck (strokeAt), the other rests on her shoulder; both arms reach with a simple two-bone solve. All eased by e.petK.
   v3PetGrazer: e.petK = she closes her eyes, droops her ears, leans into the hand, chews, wags and thumps a hind leg; e.callT = she looks
   at him coming; e.begging = she stands looking up at him; e.hop = frolicking. Returns how high she is off the ground. */
const PET3D={ lean:0.2, hopUp:0.2, hopRate:9, back:{ trooper:-0.225, gunner:-0.34, pyro:-0.31, medic:-0.27, engineer:-0.28 } };
const petEase=k=>{ k=clamp(k,0,1); return k*k*(3-2*k); };
function v3Reach(arm,w,k){ const A=0.18, B=0.2, p=arm.parent.worldToLocal(w.clone()).sub(arm.position), d=clamp(p.length(),0.12,A+B-0.004), b=Math.PI-Math.acos((A*A+B*B-d*d)/(2*A*B));
  const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,-A-B*Math.cos(b),B*Math.sin(b)).normalize(),p.normalize()); arm.quaternion.slerp(q,k); arm.userData.el.rotation.x=-1.25*(1-k)-b*k; }
function v3PetSoldier(e,g,U,T){ const P=U.petRest||(U.petRest={ arms:U.arms.map(a=>[a.rotation.y,a.rotation.z]), gp:U.gun&&U.gun.position.clone(), gr:U.gun&&U.gun.rotation.clone() });
  U.arms.forEach((a,i)=>{ a.rotation.set(a.rotation.x,P.arms[i][0],P.arms[i][1]); if(U.petOn) a.rotation.x=a.userData.base||0; if(a.userData.el) a.userData.el.rotation.x=-1.25; });
  if(U.gun){ U.gun.position.copy(P.gp); U.gun.rotation.copy(P.gr); }
  const k0=e.petK||0; U.petOn=k0>0; if(!U.petOn) return;
  const sl=petEase(k0*1.6), k=petEase((k0-0.35)/0.65);
  if(U.gun){ U.gun.position.set(P.gp.x+(0.04-P.gp.x)*sl+Math.sin(sl*Math.PI)*0.22,P.gp.y+(0.72-P.gp.y)*sl,P.gp.z+((PET3D.back[e.type]??-0.26)-P.gp.z)*sl); U.gun.rotation.set(-sl*Math.PI/2,sl*0.55,0); }
  const c=e.order&&e.order.type==='pet'?e.order.target:U.petCow; U.petCow=c; const cg=c&&!c.dead&&V3.objs.get(c); if(!cg||k<=0) return;
  g.rotation.order='YXZ'; g.rotation.x=PET3D.lean*k; g.updateMatrixWorld(true); cg.updateMatrixWorld(true); if(dist(e,c)>1.4*TILE) return;
  const C=cg.userData, s=cg.worldToLocal(g.position.clone()).x<0?-1:1, st=strokeAt(T), i=g.worldToLocal(C.head.getWorldPosition(new THREE.Vector3())).x<0?0:1;
  v3Reach(U.arms[i],C.neck.localToWorld(new THREE.Vector3(s*(0.1+st.lift*0.063),0.045+st.lift*0.035,0.28-0.21*st.st)),k);
  v3Reach(U.arms[1-i],C.torso.localToWorld(new THREE.Vector3(s*0.2,0.2,0)),k); }
/* the flare in her mouth: a red stick with a burning tip; its tip in the world (33c puts the glow there), or null when nobody carries it */
function v3PetStick(e,U){ const on=!!(e.pet&&e.pet.flare&&e.pet.flare.by===e); if(on&&!U.stick){ const s=grp(0,-0.075,0.235); s.add(rotZ(cyl(mat('#b8322a'),0.016,0.26,0.016,0,0,0),Math.PI/2)); const t=ball(glow('#fff2d0'),0.024,0.024,0.024,0.145,0,0); s.add(t); s.userData.tip=t; U.head.add(s); U.stick=s; } if(U.stick) U.stick.visible=on; }
function v3PetMouth(f){ const c=flareHolder(f), g=c&&V3.objs.get(c), s=g&&g.userData.stick; return s&&s.visible?s.userData.tip.getWorldPosition(new THREE.Vector3()):null; }
function v3PetGrazer(e,g,U,T,mv){ v3PetStick(e,U); const ease=(n,w,r)=>U[n]=(U[n]||0)+(w-(U[n]||0))*r, joy=petEase(e.petK||0), look=ease('pLook',(e.callT>0&&!(e.petT>0))?1:0,0.08), beg=ease('pBeg',e.begging?1:0,0.1), bow=ease('pBow',e.bow?1:0,0.2), hop=ease('pHop',e.hop?1:0,0.2);
  if(joy+look+beg+hop+bow<0.01){ if(U.petOn){ U.petOn=false; U.neck.rotation.y=0; U.head.rotation.z=0; U.torso.rotation.z=0; U.tail.rotation.x=0; if(U.lids) U.lids.forEach(m=>m.visible=false); U.legs[2].userData.knee.rotation.x=0; U.legs[3].userData.knee.rotation.x=0; } return 0; }
  U.petOn=true; const mix=(a,b,k)=>a+(b-a)*k, sw=Math.sin(T*2.1), by=e.petBy; let s=U.petSide||1; if(by&&joy>0){ const q=V3.objs.get(by); if(q) s=U.petSide=g.worldToLocal(q.position.clone()).x<0?-1:1; }
  const N=U.neck.rotation, H=U.head.rotation, up=Math.max(look,beg);
  N.x=mix(mix(N.x,-0.85,up),-0.5+sw*0.05,joy); H.x=mix(mix(H.x,beg>look?0.35:0.55,up),0.12+sw*0.07,joy);
  N.y=s*joy*(0.2+sw*0.04); H.y=mix(H.y,0,Math.max(up,joy))+s*joy*0.1; H.z=-s*joy*(0.26+sw*0.06)+beg*Math.sin(T*1.6)*0.22;
  if(joy>0.05) U.jaw.rotation.x=joy*Math.max(0,Math.sin(T*4.2))*0.22;
  U.ears.forEach((r,i)=>{ const o=-Math.sign(r.userData.bz); r.rotation.z=r.userData.bz+o*(up*0.7*(1-joy)-joy*(0.55+0.12*Math.sin(T*3+i))+hop*Math.sin(T*PET3D.hopRate*2+i)*0.5); });
  const happy=Math.max(joy,beg*0.8,hop); U.tail.rotation.y=Math.sin(T*(hop>0.5?11:6.5))*0.75*happy; U.tail.rotation.x=0.35*happy+0.5*hop;
  U.torso.rotation.z=-s*joy*(0.07+sw*0.015);   /* into the hand */
  const L=U.legs[s<0?2:3], th=joy*petEase(Math.sin(T*0.9+e.id)*3-1); if(joy>0.02){ L.rotation.x=(L.userData.bx||0)+th*(-0.25+Math.sin(T*24)*0.16); L.userData.knee.rotation.x=th*0.5; }   /* now and then a hind leg thumps along */
  if(joy>0.5) v3Lids(U);
  if(U.lids) U.lids.forEach(m=>m.visible=joy>0.6);
  if(bow>0.02){ N.x=mix(N.x,0.6,bow); H.x=mix(H.x,0.75,bow); }   /* head down: taking the flare, or laying it at his feet */
  if(hop<0.02) return 0; const p=T*PET3D.hopRate+e.id, a=Math.abs(Math.sin(p)), c=Math.cos(p)*Math.sign(Math.sin(p)||1);   /* bounding: nose up off the ground, nose down landing, the legs tucked at the top */
  U.torso.rotation.x=-c*0.2*hop; N.x=mix(N.x,-0.75-c*0.1,hop);
  U.legs.forEach((l,i)=>{ l.rotation.x=mix(l.rotation.x,(l.userData.bx||0)+(i<2?-1:1)*(0.15+0.5*a)*(mv?1:0.6),hop); l.userData.knee.rotation.x=mix(l.userData.knee.rotation.x,a*0.9,hop); });
  return a*PET3D.hopUp*hop; }
/* ---------- the pets' tricks in 3D (09c-pet-tricks.js): wreath, bell and name plate; the flower in her mouth; asleep (e.sleep), on guard (e.watch), singing (e.choirOn, e.singUntil);
   the calf (smaller, a bigger head, longer legs) and its tumble. Comes after v3PetGrazer and returns how far she is moved up or down. ---------- */
function v3Flower(col,k=1){ const f=grp(); for(let i=0;i<5;i++){ const a=i*1.257; f.add(ball(glow(col),0.026*k,0.008*k,0.018*k,Math.cos(a)*0.026*k,0,Math.sin(a)*0.026*k)); f.children[i].rotation.y=-a; } f.add(ball(glow('#ffd23f'),0.014*k,0.012*k,0.014*k,0,0.004*k,0)); return f; }
function v3Wreath(U,name){ const w=grp(0,0.0,0.1), cs=['#ff7aa8','#ffe27a','#ffffff','#b48cff','#ff9d5c']; w.rotation.x=0.15;
  for(let i=0;i<14;i++){ const a=i/14*6.283, r=0.125; w.add(ball(mat('#4f8a3f'),0.034,0.034,0.034,Math.cos(a)*r,Math.sin(a)*r*0.95,0)); if(i%2===0){ const f=v3Flower(cs[(i/2)%5],1.35); f.position.set(Math.cos(a)*r*1.22,Math.sin(a)*r*1.16,0.012); f.rotation.set(Math.PI/2,0,0); f.rotation.order='ZXY'; f.rotation.z=a-Math.PI/2; f.rotation.x=0.5; w.add(f); } }
  const b=grp(0,-0.15,0.03); b.add(cyl(shiny('#e0a92e'),0.036,0.06,0.052,0,-0.03,0)); b.add(ball(mat('#5a4010'),0.014,0.014,0.014,0,-0.066,0)); w.add(b); U.bell=b;
  const t=new THREE.CanvasTexture((()=>{ const c=document.createElement('canvas'); c.width=128; c.height=48; const x=c.getContext('2d'); x.fillStyle='#e8c46a'; x.fillRect(0,0,128,48); x.strokeStyle='#6a4a14'; x.lineWidth=5; x.strokeRect(3,3,122,42); x.fillStyle='#2a1c08'; x.textAlign='center'; x.textBaseline='middle'; let z=30; do x.font=`bold ${z}px Michroma, sans-serif`; while(x.measureText(name.toUpperCase()).width>108&&--z>8); x.fillText(name.toUpperCase(),64,25); return c; })());
  const p=new THREE.Mesh(GEO.petPlate||(GEO.petPlate=new THREE.PlaneGeometry(0.19,0.072)),v3Fogify(new THREE.MeshLambertMaterial({ map:t, side:THREE.DoubleSide }))); p.position.set(0,-0.1,0.085); p.rotation.x=0.1; w.add(p); U.neck.add(w); U.wreath=w; }
function v3Lids(U){ if(U.lids) return; U.lids=[]; const eyes=U.head.children.filter(o=>o.isMesh&&Math.abs(Math.abs(o.position.x)-0.085)<0.001&&Math.abs(o.position.z-0.09)<0.001);
  for(const o of eyes){ const m=new THREE.Mesh(o.geometry,mat(U.calfOn?'#e6e1d7':U.bull?'#a87a42':'#96693a')), l=new THREE.Mesh(o.geometry,mat('#2e2218')), x=Math.sign(o.position.x); m.position.copy(o.position); m.position.x+=x*0.006; m.scale.copy(o.scale).multiplyScalar(1.2); l.position.copy(m.position); l.position.y-=0.012; l.position.x+=x*0.004; l.scale.set(o.scale.x*1.24,0.006,o.scale.z*1.24); U.head.add(m,l); U.lids.push(m,l); } }
/* another hide: white (Pepper) or black (the bull), both with stripes in the brown the cows wear */
const V3_HIDE={ white:{ '#a87a42':'#f3f0ea','#6e4e2a':'#d9d3c8','#d6b47e':'#ffffff','#96693a':'#e6e1d7','#4f3720':'#b4aea5' }, black:{ '#a87a42':'#2b2723','#6e4e2a':'#1f1c19','#d6b47e':'#4d443b','#96693a':'#35302a','#4f3720':'#5a3f24' } };
function v3Hide(g,U,white){ const W=Object.entries(V3_HIDE[white?'white':'black']).map(([a,b])=>[mat(a),mat(b)]); g.traverse(o=>{ const q=o.isMesh&&W.find(w=>w[0]===o.material); if(q) o.material=q[1]; });
  const B=mat('#a87a42'), band=(p,w,h,d,x,y,z,rx)=>p.add(rotX(part(GEO.cyl,B,w,h,d,x,y,z),rx));
  for(const [z,w,h,y] of [[0.31,0.283,0.212,0.05],[0.16,0.312,0.232,0],[0.0,0.318,0.246,0],[-0.16,0.312,0.232,0],[-0.31,0.264,0.2,0.04]]) band(U.torso,w,0.045,h,0,y,z,Math.PI/2+(z>0?0.1:-0.1));
  U.legs.forEach(l=>{ l.add(box(B,0.098,0.045,0.118,0,-0.15,0)); l.userData.knee.add(box(B,0.068,0.035,0.073,0,-0.1,0)); });
  for(const k of [-1,1]) U.head.add(ball(B,0.03,0.075,0.05,k*0.083,0.03,0.04)); }   /* and a brown patch round the eyes */
function v3PetTricks(e,g,U,T,mv){
  if(e.calf&&!U.calfOn){ U.calfOn=true; U.s0=(U.s0||g.scale.x)*PETX.calfSize; g.scale.setScalar(U.s0); U.top*=PETX.calfSize; U.head.scale.setScalar(1.75); U.neck.scale.set(0.9,0.9,0.78); U.torso.scale.set(0.9,0.95,0.85); U.legs.forEach(l=>l.scale.set(1,1.14,1));
    v3Hide(g,U,true); }
  if(isBull(e)&&!U.bull){ U.bull=true; U.s0=(U.s0||g.scale.x)*1.12; g.scale.setScalar(U.s0); U.top*=1.12; U.horns.forEach((h,i)=>{ h.scale.set(0.034,0.034,0.24); h.rotation.set(-2.2,(i?1:-1)*0.75,0); });   /* the bull: heavier horns swept outwards, a thick neck, a ring in his nose */
    U.neck.add(ball(mat('#96693a'),0.13,0.13,0.17,0,0.0,0.06)); const r=new THREE.Mesh(GEO.bullRing||(GEO.bullRing=new THREE.TorusGeometry(0.032,0.007,6,14)),shiny('#e8b83a')); r.position.set(0,-0.088,0.232); r.rotation.x=0.25; U.head.add(r); v3Hide(g,U,false); }
  if(e.named&&!U.wreath) v3Wreath(U,e.named); if(U.bell) U.bell.rotation.z=(mv?Math.sin(T*13)*0.6:Math.sin(T*1.7)*0.06);
  const fl=!!(e.pet&&e.pet.flower); if(fl&&!U.flower){ const s=grp(0,-0.075,0.235); s.add(rotZ(cyl(mat('#5f9a6a'),0.007,0.2,0.007,0,0,0),Math.PI/2)); const f=v3Flower(PET_FLOWER[e.id%3],1.9); f.position.set(0.12,0.01,0); f.rotation.z=-0.7; s.add(f); U.head.add(s); U.flower=s; } if(U.flower) U.flower.visible=fl;
  const ease=(n,w,r)=>U[n]=(U[n]||0)+(w-(U[n]||0))*r, S=ease('kSleep',e.sleep?1:0,0.05), W=ease('kWatch',e.watch?1:0,0.2), C=ease('kChoir',e.choirOn?1:0,0.1), O=ease('kOpen',e.choirOn&&G.time<(e.singUntil||0)?1:0,0.35), mix=(a,b,k)=>a+(b-a)*k, N=U.neck.rotation, H=U.head.rotation; let y=0;
  if(S+W+C>0.01||U.trickOn){ U.trickOn=S+W+C>0.01;
    N.y=mix(N.y,0,Math.max(S,W,C)); H.y=mix(H.y,0,Math.max(S,W,C)); H.z=mix(H.z,0,Math.max(S,W,C)); U.torso.rotation.z=C*Math.sin(T*3.1+e.id)*0.07;
    if(S>0.005){ U.torso.position.y-=0.375*S-Math.sin(T*1.8)*0.008*S; N.x=mix(N.x,0.5,S); H.x=mix(H.x,0.0,S); U.jaw.rotation.x*=1-S; U.legs.forEach((l,i)=>{ l.rotation.x=mix(l.rotation.x,i<2?-1.42:1.35,S); l.userData.knee.rotation.x=mix(l.userData.knee.rotation.x,i<2?2.75:-2.7,S); }); U.ears.forEach(r=>r.rotation.z=mix(r.rotation.z,r.userData.bz*2.6,S)); U.tail.rotation.y*=1-S; }
    if(W>0.005){ const k=petBark(e), L=U.legs; N.x=mix(N.x,-0.55+0.32*k,W); H.x=mix(H.x,0.5-0.62*k,W); U.jaw.rotation.x=mix(U.jaw.rotation.x,0.75*k,W); U.torso.rotation.x=(0.1-0.2*k)*W; y+=0.07*k*W;   /* head thrust out, jaw open, front feet off the ground at every woof; braced in between */
      for(const i of [0,1]){ L[i].rotation.x=mix(L[i].rotation.x,(L[i].userData.bx||0)-0.3-0.35*k,W); L[i].userData.knee.rotation.x=mix(L[i].userData.knee.rotation.x,0.5*k,W); } U.ears.forEach(r=>r.rotation.z=mix(r.rotation.z,r.userData.bz-Math.sign(r.userData.bz)*0.8,W)); U.tail.rotation.x=mix(U.tail.rotation.x,0.7,W); }
    if(C>0.005){ N.x=mix(N.x,mix(-0.75,-1.05,O),C); H.x=mix(H.x,mix(0.5,0.1,O),C); U.jaw.rotation.x=mix(U.jaw.rotation.x,O*0.55,C); }
    if(!U.trickOn){ H.z=0; U.torso.rotation.z=0; U.legs.forEach(l=>{ l.userData.knee.rotation.x=0; }); U.jaw.rotation.x=0; } }
  if(e.scout&&!e.watch){ U.yapOn=true; U.jaw.rotation.x=0.75*petBark(e); } else if(U.yapOn){ U.yapOn=false; U.jaw.rotation.x=0; }   /* the calf yaps while it runs */
  const B=e.guard; if(B||U.kBull>0.01){ const st=B?B.step:'', P=U.kBull=ease('kPaw',st==='paw'?1:0,0.15), R=ease('kRam',st==='charge'?1:0,0.2), pw=bullMove(e.pawAt,0.6), ki=bullMove(e.kickAt,0.45), sn=bullMove(e.snortAt,0.7), L=U.legs, f=((e.pawAt||0)*7|0)%2; U.kBull=Math.max(P,R,st==='kick'?1:0,ki);   /* Endgame: horns down, a front foot scraping back; or hind legs lashing out; or the charge */
    const dn=Math.max(P,R); N.x=mix(N.x,0.12-0.35*sn,dn); H.x=mix(H.x,0.55+0.3*sn,dn); N.y*=1-dn; H.z=P*sn*Math.sin(T*22)*0.12; U.jaw.rotation.x=mix(U.jaw.rotation.x,sn*0.25,dn); U.torso.rotation.x=mix(U.torso.rotation.x,0.1,P);
    if(pw>0){ const q=(G.time-e.pawAt)/0.6; L[f].rotation.x=(L[f].userData.bx||0)+P*(q<0.35?-0.9*q/0.35:-0.9+1.5*Math.min(1,(q-0.35)/0.4)); L[f].userData.knee.rotation.x=P*(q<0.35?1.1*q/0.35:1.1*Math.max(0,1-(q-0.35)/0.25)); } else for(const i of [0,1]) L[i].userData.knee.rotation.x*=1-P*0.5;
    if(ki>0){ U.torso.rotation.x=0.5*ki; y+=0.1*ki; for(const i of [2,3]){ L[i].rotation.x=(L[i].userData.bx||0)+1.15*ki; L[i].userData.knee.rotation.x=0.15*ki; } for(const i of [0,1]) L[i].rotation.x=(L[i].userData.bx||0)-0.5*ki; N.x=mix(N.x,-0.2,ki); }
    if(st==='kick'){ N.y=0.55*Math.sign(Math.sin(T*0.9))*(1-ki); } U.tail.rotation.x=mix(U.tail.rotation.x,0.9,Math.max(dn,ki)); U.tail.rotation.y=Math.sin(T*9)*0.5; if(U.kBull<=0.01){ N.y=0; H.z=0; U.tail.rotation.x=0; L.forEach(l=>l.userData.knee.rotation.x=0); } }
  if(S>0.5) v3Lids(U); if(U.lids&&S>0.5) U.lids.forEach(m=>m.visible=true); else if(U.lids&&S>0.01&&!(e.petK>0.3)) U.lids.forEach(m=>m.visible=false);
  if(e.tumble>0){ const q=1.5-e.tumble, k=q<0.3?petEase(q/0.3):e.tumble<0.4?petEase(e.tumble/0.4):1; g.rotation.order='YXZ'; g.rotation.x=0.75*k; g.rotation.z=0.35*k; y+=0.05*k; U.legs.forEach((l,i)=>{ l.rotation.x=(l.userData.bx||0)+k*((i<2?-1.2:0.9)+Math.sin(T*16+i*2)*0.3); }); N.x=mix(N.x,-0.9,k); }   /* over its own feet, legs everywhere */
  return y; }
/* moonflowers on the ground */
function v3PetGifts(now,put){ const P=V3.petGifts||(V3.petGifts=[]), L=(G.petS&&G.petS.gifts||[]).filter(q=>G.vis[Math.floor(q.y/TILE)*G.map.w+Math.floor(q.x/TILE)]); L.forEach((q,i)=>{ const x=q.x/TILE, z=q.y/TILE, y=v3H(x,z);
    let o=P[i]; if(!o||o.userData.k!==q.k){ if(o) V3.fxg.remove(o); o=P[i]=grp(); o.userData.k=q.k; o.add(rotX(cyl(mat('#5f9a6a'),0.01,0.26,0.01,0,0.015,-0.12),Math.PI/2)); const f=v3Flower(PET_FLOWER[q.k],2.6); f.position.set(0,0.05,0.03); f.rotation.x=0.5; o.add(f); V3.fxg.add(o); }
    o.visible=true; o.position.set(x,y+0.01,z); o.rotation.y=q.k*1.7+0.4; o.scale.setScalar(Math.min(1,q.t/5)*1.2); put(x,y+0.12,z,0.5,'#9fc4ff',(0.22+0.06*Math.sin(now/500))*Math.min(1,q.t/5)); });
  for(let i=L.length;i<P.length;i++) if(P[i]) P[i].visible=false; }
function v3Soldier(e){
  const t=e.type, osp=e.faction==='osprey'||!!e.crew, rz=!osp&&!!(e.vet&&e.vet.risen), P=osp?SKIN.osprey:rz?SKIN.risen:SKIN.corps, g=new THREE.Group(), U=g.userData;
  v3SoldierGeo(); const DS={ side:THREE.DoubleSide }, sci=t==='scientist';
  const aCol=t==='medic'&&!osp?(rz?P.medic:'#d8dde3'):P.armor, rCol=osp?'#4a3a2e':ROLE_COL[t]||ROLE_COL.trooper;
  let A=mat(aCol), A2=mat(aCol,DS), S=mat(P.suit); const D=mat(P.dark), Mt=shiny(P.metal), R=mat(ROLE_COL[t]||ROLE_COL.trooper), Rs=mat(rCol), Rs2=mat(rCol,DS), skin=mat(rz?P.skin:'#c99a78'), Po=mat('#3a3a2e'), sole=mat('#16181c');
  const bulk=t==='gunner'?1.18:1, plates=!sci;
  U.legs=[]; U.arms=[];
  /* legs: a tapering thigh and shin, a round knee pad, plates on thigh and shin, a boot with a toe cap and a sole */
  for(const s of [-1,1]){ const hip=grp(s*0.07,0.46,0); hip.add(limbP(S,0.25,0.062,0.047,0,-0.115,0)); if(plates) hip.add(part(GEO.sThigh,A2,1,1,1,0,-0.1,0.008));
    const knee=grp(0,-0.23,0); knee.add(limbP(S,0.2,0.046,0.036,0,-0.09,0)); knee.add(rotX(part(GEO.half,A,0.052,0.042,0.05,0,-0.005,0.03),Math.PI/2)); if(plates) knee.add(part(GEO.sShin,A2,1,1,1,0,-0.1,0.006));
    const boot=grp(0,-0.2,0); boot.add(rbox(D,0.092,0.075,0.15,0,0,0.02)); boot.add(ball(D,0.046,0.036,0.055,0,-0.006,0.085)); boot.add(rbox(sole,0.1,0.022,0.2,0,-0.035,0.035)); knee.add(boot); knee.userData.boot=boot;
    hip.add(knee); hip.userData.knee=knee; g.add(hip); U.legs.push(hip); }
  /* hips, belt with pouches */
  g.add(rbox(S,0.23,0.12,0.15,0,0.47,0)); g.add(cyl(D,0.126*bulk,0.045,0.09*bulk,0,0.515,0));
  for(const x of [-0.085,0,0.085]) g.add(rbox(Po,0.055,0.06,0.045,x,0.505,0.09*bulk));
  if(plates) for(const s of [-1,1]) g.add(rbox(Po,0.045,0.08,0.06,s*0.13*bulk,0.49,0.01));
  if(sci){ A=A2=S=mat('#d9dee4'); }   /* Dr. Maas: the lab coat over his upper body and arms */
  /* torso: chest wider than the waist; vest, a curved chest plate, two belly plates, a collar and two webbing straps */
  g.add(part(GEO.sTorso,S,bulk,1,0.72*bulk,0,0.5,0));
  if(sci){ g.add(part(GEO.sCoat,mat('#d9dee4',DS),1,1,0.78,0,0.38,0)); g.add(rbox(mat('#3a6a8a'),0.12,0.15,0.04,0.075,0.62,0.105)); g.add(rbox(glow('#7ff6ff'),0.07,0.03,0.045,0.075,0.64,0.11)); }
  else { g.add(part(GEO.sVest,A2,bulk,1,0.76*bulk,0,0.5,0.004)); g.add(part(GEO.sChest,A2,bulk,1,0.8*bulk,0,0.69,0.012));
    g.add(part(GEO.sAbs,A2,bulk,1,0.82*bulk,0,0.6,0.006)); g.add(part(GEO.sAbs,A2,0.96*bulk,1,0.8*bulk,0,0.555,0.004)); g.add(rotX(part(GEO.sCollar,D,1.05*bulk,1,0.9*bulk,0,0.795,0),Math.PI/2));
    for(const s of [-1,1]) g.add(rotZ(rbox(Po,0.035,0.24,0.02,s*0.075*bulk,0.66,0.112*bulk+0.004),s*0.12)); }
  /* arms held forward round the weapon: shoulder plates in two layers (role colour over armour), a tapering upper arm, an armoured forearm, elbow pad, glove */
  for(const s of [-1,1]){ const sh=grp(s*0.168*bulk,0.765,0); sh.add(limbP(S,0.2,0.047,0.04,0,-0.085,0));
    if(plates){ sh.add(rotZ(part(GEO.half,Rs2,0.082*bulk,0.07,0.092*bulk,s*0.01,0,0),-s*0.25)); sh.add(rotZ(part(GEO.half,A2,0.074*bulk,0.05,0.084*bulk,s*0.02,-0.045,0),-s*0.35)); }
    if(osp&&s<0) sh.add(cyl(mat(P.band),0.052,0.045,0.052,0,-0.075,0));   /* the Rogue crew's red armband */
    const el=grp(0,-0.18,0); el.add(limbP(A,0.18,0.044,0.034,0,-0.08,0)); el.add(ball(D,0.04,0.046,0.042,0,-0.18,0)); if(plates) el.add(rotX(part(GEO.half,A,0.038,0.03,0.034,0,0,-0.022),-Math.PI/2));
    el.rotation.x=-1.25; sh.add(el); sh.rotation.x=s<0?-0.55:-0.3; sh.rotation.z=s*-0.18; sh.userData.base=sh.rotation.x; sh.userData.el=el; g.add(sh); U.arms.push(sh); }
  /* neck and head */
  g.add(cyl(D,0.045,0.07,0.045,0,0.82,0));
  if(sci){ g.add(ball(skin,0.1,0.11,0.1,0,0.94,0)); g.add(ball(mat('#5a4632'),0.105,0.07,0.105,0,1.0,-0.01)); }
  else if(t==='engineer'){ g.add(ball(D,0.1,0.1,0.1,0,0.92,0)); g.add(part(GEO.half,Rs,0.13,0.11,0.14,0,0.95,0)); g.add(cyl(Rs,0.15,0.012,0.16,0,0.95,0.01)); g.add(rbox(glow('#7ff6ff'),0.14,0.04,0.03,0,0.92,0.1)); }
  else if(t==='pyro'){ g.add(ball(A,0.12,0.11,0.12,0,0.93,0)); for(const k of [-1,1]){ g.add(rotX(cyl(D,0.05,0.07,0.05,k*0.045,0.89,0.1),1.4)); g.add(ball(glow('#ffb347'),0.026,0.02,0.01,k*0.04,0.96,0.112)); } }   /* gas mask with two filters */
  else { g.add(ball(D,0.08,0.085,0.09,0,0.885,0.008)); g.add(part(GEO.half,A,0.122,0.115,0.13,0,0.9,-0.006)); g.add(cyl(A,0.126,0.026,0.134,0,0.9,-0.006));   /* helmet: dome, rim, a curved visor, the role stripe, ear cups */
    g.add(part(GEO.sVisor,rz?glow(P.eye):shiny(osp?'#ff5040':'#7ff6ff',{ emissive:osp?0x801010:0x2a8a96 }),0.108,0.11,0.118,0,0.885,0.005));
    g.add(rbox(Rs,0.028,0.022,0.2,0,1.015,-0.01)); for(const k of [-1,1]) g.add(rotZ(cyl(A,0.035,0.022,0.035,k*0.122,0.895,0),Math.PI/2)); }
  /* helmet lamp: a small lamp on the right of the helmet; in dark missions it glows and throws a visible beam down to the spot it lights (v3Pose) */
  { const lx=-0.1, ly=sci?0.98:t==='engineer'||t==='pyro'?1.0:0.96, lz=0.085; g.add(rotX(cyl(mat('#2a2e33'),0.032,0.05,0.032,lx,ly,lz-0.015),Math.PI/2));
    const bulb=ball(glow('#5a5e66'),0.026,0.026,0.012,lx,ly,lz+0.012); g.add(bulb); U.lampBulb=bulb; U.lampBulbOff=bulb.material;
    const beam=grp(lx,ly,lz+0.02); beam.userData.noXray=true;
    for(const [r,o] of [[0.22,1],[0.4,0.45]]){ const m=new THREE.MeshBasicMaterial({ color:0xe4ecff, transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide });
      const c=new THREE.Mesh(V3.beamGeo||(V3.beamGeo=new THREE.ConeGeometry(1,1,18,1,true).translate(0,-0.5,0).rotateX(-Math.PI/2)),m); c.scale.set(r,r,1); c.userData.noXray=true; c.userData.op=o; c.raycast=()=>{}; beam.add(c); (U.own||(U.own=[])).push(m); }
    const halo=v3Sprite(); halo.material.color.set('#fff2d0'); halo.scale.setScalar(0.32); halo.position.set(lx,ly,lz+0.04); halo.userData.noXray=true; halo.raycast=()=>{}; halo.visible=false; g.add(halo); U.lampHalo=halo; U.own.push(halo.material);
    beam.visible=false; g.add(beam); U.beam=beam; }
  if(t==='medic'){ g.add(box(mat('#e2463a'),0.03,0.07,0.02,0,0.975,0.098)); g.add(box(mat('#e2463a'),0.07,0.03,0.02,0,0.975,0.098)); for(const s of [-1,1]) g.add(box(mat('#e2463a'),0.02,0.06,0.02,s*0.255,0.79,0.02)); }
  /* back and weapon: per role */
  const gun=grp(0.07,0.66,0.2); g.add(gun); U.gun=gun;
  if(t==='gunner'){ g.add(rotZ(cyl(D,0.11,0.24,0.11,0,0.68,-0.18),Math.PI/2)); g.add(rbox(Po,0.04,0.04,0.25,0.12,0.6,-0.04));   /* ammo drum and belt */
    gun.add(rbox(Mt,0.13,0.13,0.3,0,0,0.05)); gun.add(rbox(D,0.06,0.1,0.12,0,-0.08,-0.02)); const spin=grp(0,0,0.26); for(let i=0;i<6;i++){ const a=i*Math.PI/3; spin.add(rotX(cyl(Mt,0.018,0.32,0.018,Math.cos(a)*0.035,Math.sin(a)*0.035,0.12),Math.PI/2)); }
    spin.add(rotX(cyl(D,0.06,0.04,0.06,0,0,0.24),Math.PI/2)); gun.add(spin); U.spin=spin; }
  else if(t==='pyro'){ for(const s of [-1,1]){ g.add(cyl(shiny('#c4501c'),0.075,0.34,0.075,s*0.075,0.66,-0.17)); g.add(part(GEO.half,shiny('#c4501c'),0.075,0.05,0.075,s*0.075,0.83,-0.17)); }
    g.add(rotZ(cyl(D,0.02,0.3,0.02,0.1,0.55,-0.02),0.6));
    gun.add(rbox(Mt,0.07,0.09,0.42,0,0,0.08)); gun.add(rotX(part(GEO.taper,Mt,0.035,0.08,0.035,0,0,0.33),-Math.PI/2)); const pilot=ball(glow('#5ab0ff'),0.025,0.025,0.025,0,-0.02,0.38); gun.add(pilot); U.pilot=pilot; }
  else if(t==='medic'){ g.add(rbox(mat('#eef2f5'),0.24,0.24,0.12,0,0.67,-0.16)); g.add(box(mat('#e2463a'),0.05,0.14,0.02,0,0.69,-0.225)); g.add(box(mat('#e2463a'),0.14,0.05,0.02,0,0.69,-0.225));
    g.add(rbox(mat('#eef2f5'),0.08,0.08,0.1,-0.17,0.48,0.02)); gun.add(rbox(Mt,0.05,0.08,0.22,0,0,0.04)); gun.add(rbox(D,0.03,0.08,0.03,0,-0.06,0)); }
  else if(t==='engineer'){ g.add(rbox(R,0.26,0.26,0.14,0,0.66,-0.17)); g.add(rbox(D,0.27,0.04,0.15,0,0.72,-0.17)); g.add(cyl(Mt,0.008,0.38,0.008,0.09,0.94,-0.2)); const bl=ball(glow('#ff5a4f'),0.02,0.02,0.02,0.09,1.13,-0.2); g.add(bl); U.blink=bl;
    g.add(rbox(Po,0.29,0.05,0.2,0,0.51,0.01)); gun.add(rbox(Mt,0.06,0.07,0.28,0,0,0.06)); const w=box(glow('#9fd3ff'),0.03,0.03,0.04,0,0,0.22); gun.add(w); U.weld=w; }
  else if(sci){ g.remove(gun); U.gun=null; }
  else { g.add(rbox(D,0.21,0.23,0.1,0,0.67,-0.15)); g.add(rotZ(cyl(Po,0.05,0.2,0.05,0,0.58,-0.2),Math.PI/2)); g.add(rbox(D,0.12,0.06,0.04,0,0.6,-0.21));   /* trooper: pack, bedroll and a pouch */
    gun.add(rbox(Mt,0.066,0.095,0.27,0,0,0.03)); gun.add(rotX(cyl(D,0.033,0.17,0.033,0,0,0.24),Math.PI/2)); gun.add(rotX(cyl(Mt,0.012,0.12,0.012,0,0.01,0.37),Math.PI/2));
    gun.add(rotX(rbox(D,0.045,0.11,0.055,0,-0.08,0.08),0.22)); gun.add(rbox(D,0.05,0.07,0.15,0,-0.02,-0.14)); gun.add(rbox(R,0.04,0.026,0.09,0,0.062,0.01)); }
  if(rz) v3Risen(g,U,t);
  U.soldier=true; U.top=1.1; return g; }
/* the risen (zombie mode): torn armour with the green showing through, dead green eyes, a pulsing green haze and a shamble (v3Pose) */
function v3Risen(g,U,t){ const rot=glow(SKIN.risen.eye), D=mat('#141a12');
  if(t==='scientist'||t==='engineer'||t==='pyro') for(const k of [-1,1]) g.add(ball(rot,0.022,0.022,0.022,k*0.04,0.94,t==='scientist'?0.095:0.11));   /* dead eyes where there is no visor */
  for(const [x,y,z,w,h,ry] of [[0.07,0.72,0.134,0.07,0.05,0.3],[-0.1,0.62,0.09,0.05,0.06,-0.8],[0.04,0.33,0.08,0.04,0.07,0.4]]){ const q=grp(x,y,z); q.rotation.y=ry; q.add(box(D,w+0.02,h+0.02,0.012,0,0,0)); q.add(box(rot,w,h,0.014,0,0,0.002)); g.add(q); }   /* tears in the kit, glowing inside */
  g.add(box(D,0.12,0.03,0.12,-0.075,0.04,0.01));   /* a scrap of rag at one boot */
  const haze=v3Sprite(); haze.material.color.set('#7cff52'); haze.scale.set(0.9,1.2,1); haze.position.set(0,0.55,0); haze.userData.noXray=true; haze.raycast=()=>{}; g.add(haze);
  U.risen=haze; U.lean=0.14; }

/* ---------- creatures ----------
   The Mycelium is its own life: lunar fungus and burrowing arthropods, plum flesh with bone plates and green light in the seams.
   On purpose nothing here is shaped like a film monster: no long smooth skulls, no tubes on the back, no bladed tails,
   no crowned queen with an egg sac, no eggs that open in petals. Names (Nov 2026): Scuttler (type drone), Sporebag (bloater), The Matron (broodmother). */
const CH={ body:'#3d2a4a', dark:'#2a1e33', bone:'#bcae90', pale:'#7d6290', glow:'#a6ff4a' };
function fung(col){ return shiny(col,{ specular:0x3a3044, shininess:22 }); }
/* spots of light along a shell */
function spots(par,n,rx,ry,rz,y0,seed,size=0.03){ for(let i=0;i<n;i++){ const a=i*2.39+seed, b=0.3+((i*0.37+seed)%1)*0.9; par.add(ball(glow(CH.glow),size,size,size,Math.cos(a)*Math.sin(b)*rx,y0+Math.cos(b)*ry,Math.sin(a)*Math.sin(b)*rz)); } }
/* a cloven goat hoof under a pastern: two glossy dark halves with a split between them, two dewclaws behind (lvl levels it on the ground) */
function v3Hoof(par,y,sc,lvl=0){ const h=grp(0,y,0); h.rotation.x=lvl; h.userData.hoof=true; par.add(h); const m=shiny('#1d191c',{ specular:0x6a6070, shininess:60 });
  h.add(ball(mat('#2a1e33'),0.05*sc,0.03*sc,0.05*sc,0,0,0));
  for(const k of [-1,1]){ const hf=part(GEO.taper,m,0.03*sc,0.065*sc,0.05*sc,k*0.029*sc,-0.035*sc,0.012*sc); hf.rotation.z=-k*0.1; h.add(hf); const toe=part(GEO.cone,m,0.022*sc,0.04*sc,0.02*sc,k*0.03*sc,-0.05*sc,0.055*sc); toe.rotation.x=Math.PI/2+0.3; h.add(toe); }
  for(const k of [-1,1]){ const dc=part(GEO.cone,m,0.012*sc,0.035*sc,0.012*sc,k*0.025*sc,0.0,-0.045*sc); dc.rotation.x=Math.PI-0.5; h.add(dc); }
  return h; }
/* ---------- the Crawler: a centipede (Nov 2026) ----------
   Ten linked segments, each with a small bone back plate, a green light and one pair of legs; a pale head with two eyes,
   two long feelers and two bone poison fangs; two trailing prongs at the tail. It slithers: the segments ride a sine wave
   running back from the head, the legs ripple in a wave down the body, the body bends into a turn.
   In a fight it rears its front up, and on every bite (e.lunge) the front strikes forward and the fangs snap shut. Tunables: CENTI3D. */
const CENTI3D = { segs:10, spacing:0.058, wave:0.045, waveIdle:0.015, waveLen:0.66, legRate:2.4, legSwing:0.5, legLift:0.4, rear:0.5, rearLift:0.11, strike:0.3, reach:0.08, bend:0.55 };
/* a two-part leg on a hip: thigh out to the side (splay), shin down (knee). Order YZX: splay first, then yaw sweeps the foot. sweep(+) = foot forward on both sides */
function v3Leg(par,m,mb,x,y,z,l1,l2,w,splay,yaw,knee){ const s=x<0?-1:1, hip=grp(x,y,z); hip.rotation.order='YZX';
  hip.add(box(m,w,l1,w,0,-l1/2,0)); const kn=grp(0,-l1,0); kn.add(box(mb,w*0.8,l2,w*0.8,0,-l2/2,0)); kn.add(rotX(part(GEO.cone,mb,w*0.45,l2*0.28,w*0.45,0,-l2*1.12,0),Math.PI)); hip.add(kn); par.add(hip);
  Object.assign(hip.userData,{ s, splay, yaw, knee, kn }); v3SetLeg(hip,0,0); return hip; }
function v3SetLeg(h,sweep,lift){ const u=h.userData; h.rotation.y=u.yaw-u.s*sweep; h.rotation.z=u.s*(u.splay+lift); u.kn.rotation.z=-u.s*(u.knee-lift*0.6); }
/* a feeler of two joints */
function v3Feeler(par,m,x,y,z,len,up,out){ const f=grp(x,y,z); f.rotation.order='YXZ'; f.rotation.set(-up,out,0); f.add(part(GEO.claw,m,0.007,0.007,len*0.55,0,0,0));
  const f2=grp(0,0,len*0.52); f2.rotation.x=0.35; f2.add(part(GEO.claw,m,0.005,0.005,len*0.5,0,0,0)); f.add(f2); Object.assign(f.userData,{ up, out, f2 }); return f; }
function v3Centipede(g,U){ const D=CENTI3D, C=fung(CH.body), Dk=fung(CH.dark), B=fung(CH.bone), L=fung(CH.pale), eye=glow(CH.glow);
  U.centi=true; U.segs=[]; U.cLegs=[];
  for(let i=0;i<D.segs;i++){ const sg=grp(0,0.06,0.26-i*D.spacing); g.add(sg); U.segs.push(sg); const w=i===0?0.07:0.085-Math.max(0,i-6)*0.01;
    if(i===0){ sg.add(ball(L,0.065,0.04,0.06,0,0.01,0)); for(const s of [-1,1]) sg.add(ball(eye,0.012,0.012,0.012,s*0.035,0.03,0.04));
      U.fangs=[-1,1].map(s=>{ const f=grp(s*0.035,0,0.05); f.add(part(GEO.claw,B,0.014,0.012,0.08,0,0,0)); f.rotation.set(0.15,-s*0.5,0); f.userData.s=s; sg.add(f); return f; });
      U.feelers2=[-1,1].map(s=>{ const f=v3Feeler(sg,B,s*0.025,0.03,0.05,0.24,0.35,s*0.5); sg.add(f); return f; }); continue; }
    sg.add(ball(i%2?C:Dk,w,0.035,0.04,0,0,0)); sg.add(part(GEO.half,B,w*0.6,0.03,0.022,0,0.014,-0.012)); sg.add(ball(eye,0.011,0.008,0.011,0,0.045,0));
    for(const s of [-1,1]){ const l=v3Leg(sg,Dk,B,s*(w-0.012),0,0,0.045,0.06,0.013,1.2,0,1.5); l.userData.seg=i; U.cLegs.push(l); } }
  U.prongs=[-1,1].map(s=>{ const p=part(GEO.claw,B,0.008,0.008,0.12,s*0.02,0,-0.02); p.rotation.y=Math.PI+s*0.3; U.segs[D.segs-1].add(p); return p; });
  U.rear=0; U.bend=0; U.top=0.25; return g; }
function v3PoseCentipede(e,U,T,mv,fight,ph){ const D=CENTI3D, N=U.segs.length, dt=Math.min(0.1,Math.max(0,T-(U.ct??T))); U.ct=T;
  /* the turn the body bends into, and rearing up while it is in a fight */
  const yr=U.cyaw==null||!dt?0:Math.atan2(Math.sin(U.yaw-U.cyaw),Math.cos(U.yaw-U.cyaw))/dt; U.cyaw=U.yaw; U.bend+=(clamp(yr,-6,6)-U.bend)*Math.min(1,dt*8);
  U.rear+=((fight?1:0)-U.rear)*Math.min(1,dt*6);
  if(e.lunge>0&&!U.biteSeen){ U.biteSeen=true; U.biteT=T; } if(!(e.lunge>0)) U.biteSeen=false;
  const bt=U.biteT==null?9:(T-U.biteT)/D.strike, strike=bt<1?Math.sin(bt*Math.PI):0, shut=bt>0.25&&bt<0.75;
  const amp=mv?D.wave:D.waveIdle, wph=mv?ph*1.2:T*1.2+e.id, pt=i=>{ const zz=0.26-i*D.spacing, back=i*D.spacing; return [amp*Math.sin(wph-i*D.waveLen)-U.bend*D.bend*back*back*0.5, zz]; };
  for(let i=0;i<N;i++){ const sg=U.segs[i], [x,z]=pt(i), [x2,z2]=pt(Math.min(N-1,i+1)), [x0,z0]=pt(Math.max(0,i-1));
    const up=i<3?U.rear*(D.rearLift-i*D.rearLift/3)+(i===0?strike*0.02:0):0;
    sg.position.set(x,0.06+up,z+(i<3?strike*D.reach*(1-i/3):0)); sg.rotation.y=Math.atan2(x0-x2,z0-z2); sg.rotation.x=i<3?-U.rear*D.rear+strike*0.4:0; }
  for(const l of U.cLegs){ const s=l.userData.s, p=ph*D.legRate-l.userData.seg*0.9+(s>0?Math.PI:0);
    if(l.userData.seg<3&&U.rear>0.3) v3SetLeg(l,0.3,0.6*U.rear);
    else if(mv) v3SetLeg(l,Math.sin(p)*D.legSwing,Math.max(0,Math.cos(p))*D.legLift); else v3SetLeg(l,Math.sin(T+l.userData.seg+e.id)*0.04,0); }
  U.fangs.forEach(f=>f.rotation.y=-f.userData.s*(shut?-0.4:0.5+(fight?Math.sin(T*3+e.id)*0.08:0)));
  U.feelers2.forEach((f,i)=>{ const u=f.userData, a=Math.sin(T*2.6+i*1.4+e.id)*0.2; f.rotation.x=-u.up+a; f.rotation.y=u.out+(mv?Math.sin(ph+i)*0.1:Math.sin(T*1.1+i*2+e.id)*0.35); u.f2.rotation.x=0.35+a*0.8; });
  U.prongs.forEach((p,i)=>p.rotation.x=Math.sin(T*2+i+e.id)*0.15); }
/* ---------- the Husk (Dec 2026, Von's "Zwamkraag"): a fallen Corps soldier overgrown by the Mycelium ----------
   Bracket fungi in clusters grow out of fleshy mycel lumps on both shoulders and down the spine (lobed caps, dark at the base and
   lighter towards a pale lip, glowing gills underneath, green warts on top like a fly agaric); armour pieces pushed loose; a cracked
   visor with green light behind it; ordinary gloved hands. Pale threads burst from the armour seams and trail on the ground behind it,
   green at the root, purple at the tip, with green pulses running outward like the veins of a hive (shader v3HuskThreadMat;
   the beard of threads under the helmet went in Dec 2026: it walks head down, so no one saw it). It screams (u.screamAt, set in huskScream): head back, arms out, the caps flare open, the
   gills, warts and threads blaze, spores drift up. Below HUSK3D.breakAt health the top cap on its left shoulder breaks off and falls
   (V3.huskBits); it grows back once healed above regrowAt. Grown in a box HUSK3D.scale big so it stands as tall as a soldier. */
const HUSK3D = { scale:0.88, pulse:0.55, screamPulse:1.6, pulseGap:1.6, sway:1, spores:14, scream:2.4, breakAt:0.5, regrowAt:0.75, glow:1 };
const HUSK_COL={ capIn:'#2a1c33', capMid:'#5c3e6e', capOut:'#a284b3', lip:'#c9b3d4', gill:'#a6ff4a', gillLine:'#2f4a16', wart:'#b8ff5a', crack:'#c8ff7a',
  flesh:'#2e1f38', fleshHi:'#5c3e6e', vein:'#cbbfd8', armor:'#4a5468', suit:'#3d4556', skin:'#56614b', visor:'#1c2028', glove:'#2f3440', boot:'#262b35' };
/* a surface from a function of (u,v) in [0,1]², optionally with a colour per vertex */
function v3Grid(fn,NU,NV,colFn,flip){ const pos=[], col=[], uv=[], idx=[], c=new THREE.Color();
  for(let j=0;j<=NV;j++) for(let i=0;i<=NU;i++){ const u=i/NU, v=j/NV; pos.push(...fn(u,v)); uv.push(u,v); if(colFn){ colFn(u,v,c); col.push(c.r,c.g,c.b); } }
  for(let j=0;j<NV;j++) for(let i=0;i<NU;i++){ const a=j*(NU+1)+i, b=a+1, d=a+NU+1, e=d+1; if(flip) idx.push(a,b,d,b,e,d); else idx.push(a,d,b,b,d,e); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  if(colFn) g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
/* several geometries as one (fewer draw calls): every attribute the first one has, indices shifted */
function v3Merge(list){ const first=list[0], names=Object.keys(first.attributes), out={}, idx=[]; let base=0;
  for(const n of names) out[n]=[];
  for(const g of list){ const cnt=g.attributes.position.count;
    for(const n of names){ const a=g.attributes[n], s=a.itemSize; for(let i=0;i<cnt*s;i++) out[n].push(a.array[i]); }
    if(g.index) for(let i=0;i<g.index.count;i++) idx.push(g.index.getX(i)+base); else for(let i=0;i<cnt;i++) idx.push(i+base);
    base+=cnt; }
  const m=new THREE.BufferGeometry(); for(const n of names) m.setAttribute(n,new THREE.Float32BufferAttribute(out[n],first.attributes[n].itemSize)); m.setIndex(idx); m.computeBoundingSphere(); return m; }
/* one bracket fungus: a lobed fan along +x from its root (which sits inside the flesh), domed on top, thin at the lip, gills under it */
function v3HuskCap(r,seed){ const k='huskCap'+r+'|'+seed; if(GEO[k]) return GEO[k];
  let rnd=seed*9301+49297; const rand=()=>{ rnd=(rnd*9301+49297)%233280; return rnd/233280; };
  const A=0.95+rand()*0.35, ph1=rand()*6, ph2=rand()*6, C=HUSK_COL, cIn=new THREE.Color(C.capIn), cMid=new THREE.Color(C.capMid), cOut=new THREE.Color(C.capOut), cLip=new THREE.Color(C.lip);
  const Rr=a=>r*(1+0.14*Math.sin(3*a+ph1)+0.07*Math.sin(7*a+ph2)+0.03*Math.sin(13*a+ph1))*(0.72+0.28*Math.cos(a*1.25));
  const rin=r*0.1, end=u=>Math.pow(Math.sin(Math.PI*u),0.45);
  const top=(u,v)=>{ const a=-A+2*A*u, R=Rr(a), rho=rin+(R-rin)*v, e=end(u);
    return [rho*Math.cos(a),r*0.45*(1-Math.pow(v,1.7))*(0.6+0.4*Math.cos(a))*e-Math.pow(v,4)*r*0.16+r*0.025*Math.sin(a*9+ph2)*v*e,rho*Math.sin(a)]; };
  const bot=(u,v)=>{ const a=-A+2*A*u, R=Rr(a), rho=rin+(R-rin)*v, e=end(u); return [rho*Math.cos(a),-r*0.38*Math.pow(1-v,1.2)*e-Math.pow(v,4)*r*0.16,rho*Math.sin(a)]; };
  const col=(u,v,c)=>{ if(v<0.55) c.copy(cIn).lerp(cMid,v/0.55); else c.copy(cMid).lerp(cOut,(v-0.55)/0.4); if(v>0.93) c.lerp(cLip,(v-0.93)/0.07); c.offsetHSL(0,0,Math.sin(v*24+ph1)*0.05+Math.sin(u*40)*0.01); };
  const gills=[]; for(let i=0;i<16;i++){ const u=(i+0.5)/16, pts=[0.12,0.4,0.7,0.96].map(v=>{ const p=bot(u,v); return new THREE.Vector3(p[0],p[1]-0.002,p[2]); });
    gills.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),6,0.0024,3,false)); }
  const warts=[], n=Math.round(4+r*55); for(let i=0;i<n;i++){ const u=0.12+rand()*0.76, v=0.2+rand()*0.66, p=top(u,v), wr=r*(0.06+rand()*0.06);
    warts.push(new THREE.SphereGeometry(wr,7,5).scale(1,0.6,1).translate(p[0],p[1]+wr*0.15,p[2])); }
  return (GEO[k]={ top:v3Grid(top,30,10,col,false), bot:v3Grid(bot,30,6,null,true), gills:v3Merge(gills), warts:v3Merge(warts) }); }
/* a lump of mycel flesh: a wobbly sphere, plum with pale veins */
function v3HuskFlesh(seed){ const k='huskFlesh'+seed; if(GEO[k]) return GEO[k];
  const geo=new THREE.SphereGeometry(1,20,14), p=geo.attributes.position, col=[], c=new THREE.Color(), lo=new THREE.Color(HUSK_COL.flesh), hi=new THREE.Color(HUSK_COL.fleshHi), vein=new THREE.Color(HUSK_COL.vein);
  for(let i=0;i<p.count;i++){ const x=p.getX(i), y=p.getY(i), z=p.getZ(i), n=Math.sin(x*4.2+seed)*0.5+Math.sin(y*5.1+seed*2)*0.3+Math.sin(z*4.7+seed*3)*0.3, s=1+n*0.14;
    p.setXYZ(i,x*s,y*s,z*s); c.copy(lo).lerp(hi,0.5+n*0.4); if(Math.abs(Math.sin(x*6.3+z*4.9+seed))<0.08) c.copy(vein); col.push(c.r,c.g,c.b); }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); geo.computeVertexNormals(); return (GEO[k]=geo); }
/* the threads: tubes along a path, uv.x running from root (0) to tip (1); aPh = its own pulse phase, aT = 1 where it follows the torso */
function v3HuskThreads(key,paths,r){ if(GEO[key]) return GEO[key];
  const list=paths.map(P=>{ const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.pts),18,r,4,false), n=g.attributes.position.count;
    g.setAttribute('aPh',new THREE.Float32BufferAttribute(new Array(n).fill(P.ph),1)); g.setAttribute('aT',new THREE.Float32BufferAttribute(new Array(n).fill(P.torso?1:0),1)); return g; });
  return (GEO[key]=v3Merge(list)); }
/* green at the root, purple at the tip, green pulses running outward; the threads sway (more towards the tip), the part near a seam on
   the torso turns with the torso (uTor, about the hip, uPiv) so it stays on its seam; darkened by the fog of war like every model */
function v3HuskThreadMat(){ return v3MycShader(
  `attribute float aPh; attribute float aT; uniform float uSw; uniform float uTor; uniform vec3 uPiv; uniform float uSeed; varying float vU; varying float vPh; varying vec3 vN;
   void main(){ vU=uv.x; vPh=aPh; vN=normalMatrix*normal; vec3 p=position;
     float w=aT*(1.0-smoothstep(0.0,0.45,vU)), a=uTor*w, c=cos(a), s=sin(a); vec3 q=p-uPiv; p=uPiv+vec3(q.x,q.y*c-q.z*s,q.y*s+q.z*c);
     float sw=uSw*vU*(p.y<0.03?0.35:1.0); p.x+=sin(v3Time*1.8+aPh*6.283+uSeed+vU*3.0)*0.02*sw; p.z+=cos(v3Time*1.3+aPh*4.1+uSeed)*0.012*sw;
     vec4 wp=modelMatrix*vec4(p,1.0); vW=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }`,
  `uniform float uClk; uniform float uGap; uniform float uBoost; uniform float uCut; varying float vU; varying float vPh; varying vec3 vN;
   void main(){ if(vU>uCut*1.5-vPh*0.5) discard; vec3 g=vec3(0.62,1.0,0.27), pu=vec3(0.36,0.23,0.44); float k=smoothstep(0.0,0.8,vU); vec3 c=mix(g,pu,k);
     float x=fract(vU*uGap-uClk+vPh), band=smoothstep(0.0,0.04,x)*(1.0-smoothstep(0.04,0.22,x));
     float d=0.5+0.5*max(dot(normalize(vN),normalize(vec3(0.3,0.8,0.5))),0.0);
     vec3 col=c*d+g*(1.0-k)*(0.3+uBoost*0.4)+vec3(0.8,1.0,0.5)*band*(0.75+uBoost)*(1.0-k*0.45);
     vec4 f=texture2D(v3Fog,vW.xz/v3Size); gl_FragColor=vec4(col*(1.0+0.2*f.g)*(1.0-f.a),1.0); }`,
  { uClk:{value:0}, uGap:{value:HUSK3D.pulseGap}, uBoost:{value:0}, uSw:{value:1}, uTor:{value:0}, uPiv:{value:new THREE.Vector3(0,0.54,0)}, uSeed:{value:0}, uCut:{value:9} }); }
function v3Husk(g,U){ const C=HUSK_COL, H=HUSK3D, V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const A=mat(C.armor), Su=mat(C.suit), Sk=mat(C.skin), Gl=mat(C.glove), Bt=mat(C.boot), Vi=shiny(C.visor,{ specular:0x667080, shininess:80 });
  const capM=shiny('#ffffff',{ vertexColors:true, side:THREE.DoubleSide, specular:0x3a3044, shininess:18 }), fleshM=shiny('#ffffff',{ vertexColors:true, specular:0x3a3044, shininess:30 }), gillLine=mat(C.gillLine);
  /* glowing parts get their own material per Husk: they flare when it screams */
  const gillM=new THREE.MeshBasicMaterial({ color:C.gill, side:THREE.DoubleSide }), wartM=new THREE.MeshBasicMaterial({ color:C.wart }), crackM=new THREE.MeshBasicMaterial({ color:C.crack }), thrM=v3HuskThreadMat();
  thrM.uniforms.uSeed.value=Math.random()*6; U.own=[gillM,wartM,crackM,thrM]; U.husk={ gillM, wartM, crackM, thrM };
  const root=grp(); root.scale.setScalar(H.scale); g.add(root); U.hroot=root;
  const body=grp(0,0.5,0); root.add(body); U.hbody=body;
  v3SoldierGeo(); const A2=mat(C.armor,{ side:THREE.DoubleSide });
  body.add(rbox(Su,0.25,0.13,0.16,0,0,0));
  const torso=grp(0,0.04,0); torso.rotation.x=0.42; body.add(torso); U.htorso=torso;
  /* the soldier's rounded torso (style C, Dec 2026): suit, vest, a chest plate knocked askew and one belly plate left, the pack's remains on the back */
  torso.add(part(GEO.sTorso,Su,1.05,1.2,0.75,0,-0.01,0)); torso.add(part(GEO.sVest,A2,1.05,1.2,0.8,0,-0.01,0.004));
  { const c=part(GEO.sChest,A2,1.05,1.1,0.82,0.01,0.22,0.014); c.rotation.set(0.08,0.12,-0.1); torso.add(c); } torso.add(part(GEO.sAbs,A2,1,1,0.85,0,0.11,0.006));
  torso.add(rbox(Bt,0.19,0.14,0.06,0,0.22,-0.12));
  /* head: helmet, a cracked visor with green light in the cracks */
  const neck=grp(0,0.36,0.02); torso.add(neck); U.hneck=neck;
  neck.add(ball(Sk,0.085,0.085,0.085,0,0.06,0.02));
  GEO.huskHelm=GEO.huskHelm||new THREE.SphereGeometry(1,18,12,0,Math.PI*2,0,Math.PI*0.58); neck.add(part(GEO.huskHelm,A,0.115,0.115,0.115,0,0.08,0));
  neck.add(box(A,0.2,0.04,0.17,0,0.04,0));
  GEO.huskVisor=GEO.huskVisor||new THREE.SphereGeometry(1,16,10,-0.9,1.8,1.15,0.75); neck.add(part(GEO.huskVisor,Vi,0.105,0.105,0.105,0,0.08,0.012));
  for(const [x,y,r,l] of [[0.02,0.07,0.6,0.07],[-0.025,0.065,-0.9,0.05],[0.005,0.045,0.2,0.06],[0.045,0.05,-0.4,0.035]]){ const c=box(crackM,0.006,l,0.006,x,y,0.113); c.rotation.z=r; c.castShadow=false; neck.add(c); }
  /* arms with ordinary gloved hands */
  U.harms=[]; for(const s of [-1,1]){ const sh=grp(s*0.175,0.3,0); torso.add(sh); sh.add(rotZ(part(GEO.half,A2,0.082,0.065,0.09,s*0.01,0.005,0),-s*0.3)); sh.add(limbP(Su,0.23,0.045,0.038,0,-0.11,0));
    const el=grp(0,-0.22,0); sh.add(el); el.add(limbP(A,0.12,0.045,0.04,0,-0.055,0)); el.add(limbP(Su,0.11,0.038,0.032,0,-0.15,0)); el.add(rotX(part(GEO.half,A,0.036,0.03,0.034,0,0,-0.024),-Math.PI/2));
    const hand=grp(0,-0.2,0); el.add(hand); hand.add(rbox(Gl,0.065,0.06,0.062,0,-0.025,0));
    const fingers=grp(0,-0.05,0.01); hand.add(fingers); for(let k=0;k<4;k++) fingers.add(limbP(Gl,0.048,0.0075,0.0065,-0.022+k*0.0145,-0.02,0.008,6));
    const th=limbP(Gl,0.038,0.0085,0.0075,-s*0.035,-0.035,0.025,6); th.rotation.z=s*0.5; hand.add(th);
    U.harms.push({ sh, el, fingers, s }); }
  U.hlegs=[]; for(const s of [-1,1]){ const th=grp(s*0.075,-0.03,0); body.add(th); th.add(limbP(Su,0.26,0.06,0.047,0,-0.12,0)); th.add(part(GEO.sThigh,A2,1,1,1,0,-0.11,0.008));
    const kn=grp(0,-0.24,0); th.add(kn); kn.add(rotX(part(GEO.half,A,0.054,0.045,0.052,0,0,0.03),Math.PI/2)); kn.add(limbP(Su,0.21,0.046,0.036,0,-0.1,0)); kn.add(part(GEO.sShin,A2,1,1,1,0,-0.1,0.006));
    kn.add(rbox(Bt,0.095,0.075,0.15,0,-0.21,0.02)); kn.add(ball(Bt,0.046,0.036,0.055,0,-0.216,0.085)); kn.add(rbox(mat('#16181c'),0.1,0.022,0.2,0,-0.245,0.035));
    U.hlegs.push({ th, kn, s }); }
  /* the flesh the fungi grow from, and armour it pushed loose */
  const flesh=(seed,r,sx,sy,sz,x,y,z)=>torso.add(part(v3HuskFlesh(seed),fleshM,r*sx,r*sy,r*sz,x,y,z));
  flesh(1,0.07,1.25,0.75,1.15,-0.19,0.35,-0.01); flesh(2,0.05,1,0.9,1,-0.235,0.3,-0.03); flesh(3,0.045,1.2,0.8,1,-0.13,0.37,-0.07);
  flesh(4,0.06,1.2,0.75,1.1,0.19,0.35,-0.01); flesh(5,0.04,1.1,0.8,1,0.14,0.38,-0.07); flesh(6,0.065,0.7,1.7,0.55,0,0.24,-0.115);
  for(const [w,d,x,y,z,rx,ry,rz] of [[0.05,0.06,-0.25,0.37,0.04,0.3,0.4,-0.6],[0.04,0.05,0.25,0.36,0.04,0.2,-0.3,0.7]]){ const b=box(A,w,0.012,d,x,y,z); b.rotation.set(rx,ry,rz); torso.add(b); }
  /* the bracket fungi: three on the left shoulder, two on the right, three down the spine */
  U.caps=[]; const cap=(x,y,z,ry,r,tilt,seed)=>{ const G0=v3HuskCap(r,seed), c=grp(x,y,z); c.rotation.y=ry; torso.add(c); const t=grp(); t.rotation.z=tilt; c.add(t);
    const top=new THREE.Mesh(G0.top,capM), und=new THREE.Mesh(G0.bot,gillM), gl=new THREE.Mesh(G0.gills,gillLine), wa=new THREE.Mesh(G0.warts,wartM);
    top.castShadow=true; t.add(top,und,gl,wa); const o={ c, t, tilt }; U.caps.push(o); return o; };
  U.breaker=cap(-0.215,0.375,-0.01,Math.PI-0.25,0.12,0.06,11);
  cap(-0.245,0.31,-0.02,Math.PI+0.25,0.085,-0.04,12); cap(-0.15,0.405,-0.075,Math.PI-0.95,0.075,0.12,13);
  cap(0.215,0.37,-0.01,0.2,0.105,0.05,14); cap(0.155,0.4,-0.075,0.95,0.07,0.12,15);
  cap(0,0.33,-0.135,Math.PI/2,0.115,-0.05,16); cap(0.045,0.22,-0.13,Math.PI/2-0.4,0.085,-0.05,17); cap(-0.045,0.13,-0.12,Math.PI/2+0.4,0.07,0,18);
  /* threads from the seams, trailing on the ground behind it (laid out from the rest pose: torso at the hip turned 0.42 forward) */
  if(!GEO.huskSeams){ const tor=new THREE.Matrix4().makeTranslation(0,0.54,0).multiply(new THREE.Matrix4().makeRotationX(0.42));
    const seams=[[1,[0.15,0.15,-0.06],0.6],[1,[-0.15,0.14,-0.05],-0.5],[1,[0.06,0.15,-0.1],0.2],[1,[-0.08,0.16,-0.1],-0.15],[1,[0.17,0.3,0.03],0.75],[1,[-0.17,0.3,0.03],-0.7],[0,[-0.03,0.23,-0.05],-0.35],[0,[0.03,0.23,-0.05],0.35]];
    GEO.huskSeams=v3HuskThreads('huskSeamsGeo',seams.map(([t,p,side],i)=>{ const a=t?V(...p).applyMatrix4(tor):V(...p), len=0.12+(i%3)*0.06;
      const g1=V(side*0.2,0.012,-0.14), g2=V(side*0.23,0.012,-0.14-len*0.5), g3=V(side*(0.25+len*0.15),0.012,-0.14-len), m1=a.clone().add(V(side*0.07,-0.05,-0.06)), m2=V((m1.x+g1.x)/2,Math.max(0.06,m1.y*0.4),(m1.z+g1.z)/2-0.03);
      return { pts:[a,m1,m2,g1,g2,g3], ph:i*0.37%1, torso:!!t }; }),0.0075); }
  const seamM=new THREE.Mesh(GEO.huskSeams,thrM); seamM.frustumCulled=false; root.add(seamM);
  U.top=1.02*H.scale; return g; }
/* posing the Husk: hunched, the head swaying; a shuffling walk with the left leg dragging; it raises both hands and lunges to grab;
   a scream (u.screamAt) throws the head back and the arms out and flares the caps; a hit makes it jerk back */
function v3PoseHusk(e,g,U,T,mv,fight){ const H=HUSK3D, K=U.husk, sm=(a,b,x)=>{ x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); };
  const dt=Math.min(0.1,Math.max(0,T-(U.lt??T))); U.lt=T;
  if(e.screamAt!=null&&e.screamAt!==U.scrSeen){ U.scrSeen=e.screamAt; U.scrT=0; }
  let scr=0; if(U.scrT!=null){ U.scrT+=dt; const t=U.scrT; scr=sm(0,0.3,t)*(1-sm(H.scream-0.7,H.scream,t)); if(t>H.scream) U.scrT=null; }
  const ease=(k,to,r)=>k+(to-k)*Math.min(1,dt*r);
  U.up=ease(U.up||0,fight&&!(e.lunge>0)&&e.cd<0.35?1:0,10); U.lg=ease(U.lg||0,e.lunge>0?1:0,16); U.hitK=ease(U.hitK||0,e.flash>0?1:0,18); U.walk=ease(U.walk||0,mv?1:0,6);
  if(mv) U.wp=(U.wp||e.id)+dt*7.5;
  const up=U.up*(1-U.lg), lunge=U.lg, hitK=U.hitK, w=U.walk, ph=U.wp||0, id=e.id;
  const body=U.hbody, torso=U.htorso, neck=U.hneck;
  body.position.y=0.5+Math.abs(Math.sin(ph))*0.025*w-hitK*0.04; body.position.z=-hitK*0.06; body.rotation.z=w*Math.sin(ph*0.5)*0.08+(1-w)*Math.sin(T*0.8+id)*0.02;
  torso.rotation.x=0.42+Math.sin(T*1.2+id)*0.03+lunge*0.3-up*0.15-scr*0.35-hitK*0.3+w*0.05;
  neck.rotation.x=0.25-scr*0.75+lunge*0.1+(1-w)*Math.sin(T*0.7+id)*0.1; neck.rotation.z=Math.sin(T*0.6+id)*0.1+hitK*0.3;
  for(const a of U.harms){ let x=0.05+Math.sin(T*1.1+a.s+id)*0.05, z=a.s*0.1, el=-0.35, f=0.3;
    x+=w*Math.sin(ph+(a.s>0?0:Math.PI))*0.3; el-=w*0.1;
    x=x*(1-up-lunge)+up*-1.9+lunge*-0.7; el=el*(1-up-lunge)+up*-0.2+lunge*-0.05; f=f*(1-up)+up*-0.1+lunge*1.1; z+=up*-a.s*0.1;
    z+=a.s*scr*0.9; x-=scr*0.5; el-=scr*0.3; a.sh.rotation.x=x; a.sh.rotation.z=z; a.el.rotation.x=el; a.fingers.rotation.x=f; }
  for(const l of U.hlegs){ const p=ph+(l.s>0?Math.PI:0), dr=l.s<0?0.55:1; let x=w*Math.sin(p)*0.42*dr, kx=0.1+w*(0.02+Math.max(0,-Math.cos(p))*0.6*dr);
    if(lunge>0){ x=x*(1-lunge)+lunge*(l.s>0?0.5:-0.2); kx+=lunge*0.2; } l.th.rotation.x=-x; l.kn.rotation.x=kx; }
  U.caps.forEach((c,i)=>{ c.t.rotation.z=c.tilt+scr*0.45; if(c!==U.breaker||!U.broke) c.c.scale.setScalar((1+Math.sin(T*2+i+id)*0.02+scr*0.2)*(c===U.breaker?U.regrow??1:1)); });
  const gk=H.glow*(0.55+Math.sin(T*3+id)*0.15+scr*1.4+hitK*1.2), wk=H.glow*(0.7+Math.sin(T*2.5+id)*0.15+scr*0.8);
  K.gillM.color.set(HUSK_COL.gill).multiplyScalar(Math.min(1.6,gk)); K.wartM.color.set(HUSK_COL.wart).multiplyScalar(Math.min(1.4,wk)); K.crackM.color.set(HUSK_COL.crack).multiplyScalar(0.75+Math.sin(T*3+id)*0.15+scr*0.5);
  const u=K.thrM.uniforms; u.uClk.value+=dt*(H.pulse+scr*H.screamPulse+hitK*1.5); u.uBoost.value=scr*1.2+hitK; u.uSw.value=H.sway*(1+w*1.5+scr); u.uTor.value=torso.rotation.x-0.42; u.uGap.value=H.pulseGap;
  /* the top cap on its left shoulder breaks off below breakAt and grows back once healed */
  const f=e.maxHp?e.hp/e.maxHp:1, B=U.breaker;
  if(!U.broke&&f<H.breakAt&&!e.dead){ U.broke=true; B.c.visible=false; if(V3.objs.get(e)===g&&V3.fxg) v3HuskDrop(B.c); }
  else if(U.broke&&f>=H.regrowAt){ U.broke=false; U.regrow=0; B.c.visible=true; }
  if(U.regrow!=null){ U.regrow=Math.min(1,U.regrow+dt/1.5); if(U.regrow>=1) U.regrow=null; }
  /* spores while it screams (also seen in 2D) */
  if(scr>0.3&&G.fx&&V3.objs.get(e)===g&&Math.random()<dt*H.spores) G.fx.push({ k:'spark', x:e.x+rand(-8,8), y:e.y-rand(12,24), vx:rand(-6,6), vy:rand(-22,-10), t:1.4, max:1.4, col:'#cfe8a8' }); }
/* a broken-off cap: a copy falls from where it was, tumbles to the ground, lies there a while and sinks away */
function v3HuskDrop(c){ c.updateWorldMatrix(true,false); const o=c.clone(true); o.visible=true; c.matrixWorld.decompose(o.position,o.quaternion,o.scale);
  V3.fxg.add(o); (V3.huskBits||(V3.huskBits=[])).push({ o, v:new THREE.Vector3(rand(-0.6,0.6),0.5,rand(-0.6,0.6)), spin:new THREE.Vector3(rand(2,4),rand(-1,1),rand(2,4)), t:0, gy:v3H(o.position.x,o.position.z)+0.04 }); }
function v3HuskBits(dt){ const L=V3.huskBits; if(!L) return;
  for(let i=L.length-1;i>=0;i--){ const b=L[i], o=b.o; b.t+=dt; if(o.parent!==V3.fxg||b.t>6){ if(o.parent) o.parent.remove(o); L.splice(i,1); continue; }
    if(o.position.y>b.gy){ b.v.y-=3*dt; o.position.addScaledVector(b.v,dt); o.rotation.x+=b.spin.x*dt; o.rotation.y+=b.spin.y*dt; o.rotation.z+=b.spin.z*dt; if(o.position.y<=b.gy){ o.position.y=b.gy; o.rotation.set(Math.PI,o.rotation.y,0); } }
    else if(b.t>4.5) o.position.y=b.gy-(b.t-4.5)*0.06; } }
/* ---------- a body being turned and the mound it becomes (Dec 2026, see 'turning a body' in 25-hive-life.js) ----------
   The body: green spores on it once the hive has spat; pale threads (green at the root in the hypha, purple at the tip, pulses running
   along them) crawl out of the ground over it as b.claim grows, then it sinks SPIT.sink into the ground.
   The mound (a Cocoon with c.mound): a low dome of plum flesh with threads woven over it, root to tip from the top down into the hypha, a
   small bracket fungus with green warts on top; it swells on each beat (c.beat), the threads flare, cracks of light open near the end
   and it shakes before it bursts. What tears out of it rises out of the ground (u.emergeAt, SPIT.rise). */
function v3TurnThreads(fauna){ const us=VIEW3D.unitScale, k=(fauna?'turnThrF':'turnThr')+us; if(GEO[k]) return GEO[k]; const V=(x,y,z)=>new THREE.Vector3(x,y,z), L=(fauna?0.5:0.5)*us, W=(fauna?0.26:0.2)*us, H=(fauna?0.36:0.27)*us;
  return (GEO[k]=v3HuskThreads(k+'G',Array.from({length:12},(_,i)=>{ const z=-L*0.9+i*(L*1.8/11), s=i%2?1:-1, q=((i*7)%5)/5;   /* from the hypha on one side up over the body, down its other flank */
    return { pts:[V(s*(W+0.22+q*0.12),0.012,z+0.07),V(s*(W+0.05),0.05,z+0.04),V(s*W*0.6,H*0.95,z+0.01),V(-s*W*0.1,H*1.05,z-0.01),V(-s*W*0.7,H*0.85,z-0.03),V(-s*(W+0.04),0.06,z-0.05)], ph:(i*0.37)%1, torso:false }; }),0.009)); }
function v3BodyTurn(e,g,T){ const U=g.userData, c=e.claim||0;
  if(!U.turn){ const m=v3HuskThreadMat(); m.uniforms.uSw.value=0.4; const t=new THREE.Mesh(v3TurnThreads(!!e.fauna),m); t.frustumCulled=false;
    const us=VIEW3D.unitScale, sp=grp(); for(let i=0;i<9;i++){ const a=i*2.4, r=(0.04+((i*5)%7)/7*0.12)*us; sp.add(ball(glow('#a6ff4a'),0.025,0.014,0.025,Math.cos(a)*r,(e.fauna?0.37:0.28)*us,Math.sin(a)*r*2.4)); }
    g.add(t,sp); U.turn={ t, m, sp }; (U.own||(U.own=[])).push(m); }
  const K=U.turn, cr=Math.min(1,c/SPIT.crawl), sk=Math.max(0,(c-SPIT.crawl)/(1-SPIT.crawl)), dt=Math.min(0.1,Math.max(0,T-(K.lt??T))); K.lt=T;
  K.sp.visible=!!e.spored; K.t.visible=c>0; K.m.uniforms.uCut.value=cr; K.m.uniforms.uClk.value+=dt*HUSK3D.pulse*1.4; K.m.uniforms.uBoost.value=0.3*sk;
  if(e.fauna) K.t.rotation.y=-g.rotation.y+((e.id%7)*0.9);   /* along the carcass, which lies turned in its group */
  g.position.y-=sk*SPIT.sink; }
/* the hypha drags a body to the hive (b.pulling, Dec 2026): taut threads from the ground ahead of it to the body,
   root (green) in the hypha, the tip (purple) on the body, pulses running along them */
function v3BodyPull(e,g,T){ const U=g.userData;
  if(!U.pull){ if(!e.pulling) return; const m=v3HuskThreadMat(); m.uniforms.uSw.value=0.15;
    if(!GEO.pullThr) GEO.pullThr=v3HuskThreads('pullThrG',[{ pts:[new THREE.Vector3(0,0,0),new THREE.Vector3(0,0,0.5),new THREE.Vector3(0,0,1)], ph:0, torso:false }],0.02);
    U.pull={ m, th:[0,1,2,3,4].map(i=>{ const o=new THREE.Mesh(GEO.pullThr,m); o.frustumCulled=false; g.add(o); return o; }) }; (U.own||(U.own=[])).push(m); }
  const K=U.pull, on=!!e.pulling; K.th.forEach(o=>o.visible=on); if(!on) return;
  const dt=Math.min(0.1,Math.max(0,T-(K.lt??T))); K.lt=T; K.m.uniforms.uClk.value+=dt*HUSK3D.pulse*2;
  const a=e.pullA||0, dx=Math.cos(a), dz=Math.sin(a), nx=-dz, nz=dx, gx=g.position.x, gz=g.position.z, gy=g.position.y, us=VIEW3D.unitScale;
  g.updateMatrixWorld(true); const A=new THREE.Vector3(), B=new THREE.Vector3();
  K.th.forEach((o,i)=>{ const q=((i*7+e.id)%5)/5, lat=(i-2)*0.11*us, reach=(0.55+q*0.35)*us, wob=Math.sin(T*2.2+i*1.7)*0.03;
    A.set(gx+dx*reach+nx*(lat*1.6+wob),v3H(gx+dx*reach,gz+dz*reach)+0.02,gz+dz*reach+nz*(lat*1.6+wob));   /* out of the hypha ahead */
    B.set(gx+dx*0.12*us+nx*lat,gy+0.16*us,gz+dz*0.12*us+nz*lat);   /* onto the body */
    g.worldToLocal(A); g.worldToLocal(B); o.position.copy(A); o.lookAt(g.localToWorld(B.clone())); o.scale.set(1,1,A.distanceTo(B)); }); }
function v3Mound(e){ const g=new THREE.Group(), U=g.userData, V=(x,y,z)=>new THREE.Vector3(x,y,z), f=!!e.fauna, rx=f?0.5:0.44, ry=f?0.26:0.22, rz=f?0.36:0.3;
  const inner=grp(); g.add(inner); U.inner=inner; inner.rotation.y=(e.face||1)>0?0:Math.PI;
  const flesh=shiny('#5c3e6e',{ specular:0x3a3044, shininess:30 }), dark=shiny('#3a2448',{ specular:0x3a3044, shininess:20 });
  const dome=part(GEO.half,flesh,rx,ry,rz,0,0,0); inner.add(dome); U.dome=dome; inner.add(part(GEO.half,dark,rx*1.12,ry*0.35,rz*1.15,0,0,0));
  for(let i=0;i<5;i++){ const a=i*1.3+0.4, r=0.55; inner.add(part(GEO.half,dark,rx*0.3,ry*0.4,rz*0.3,Math.cos(a)*rx*r,0,Math.sin(a)*rz*r)); }   /* lumps */
  const k='moundThr'+(f?'F':''); if(!GEO[k]) GEO[k]=v3HuskThreads(k+'G',Array.from({length:12},(_,i)=>{ const a=i/12*Math.PI*2+0.2, pts=[];
    for(const th of [0.15,0.6,1.0,1.35]){ const sn=Math.sin(th), cs=Math.cos(th); pts.push(V(Math.cos(a)*rx*sn*1.04,ry*cs*1.04+0.01,Math.sin(a)*rz*sn*1.04)); }
    pts.push(V(Math.cos(a)*rx*1.25,0.012,Math.sin(a)*rz*1.25)); pts.push(V(Math.cos(a+0.15)*rx*1.5,0.012,Math.sin(a+0.15)*rz*1.5)); return { pts, ph:(i*0.31)%1, torso:false }; }),0.009);
  const m=v3HuskThreadMat(); m.uniforms.uSw.value=0.3; const thr=new THREE.Mesh(GEO[k],m); thr.frustumCulled=false; inner.add(thr);
  const capG=v3HuskCap(0.08,21+(e.id%3)), cap=grp(rx*0.25,ry*0.85,-rz*0.1); cap.rotation.set(0,0.3,0.15); inner.add(cap);
  const gill=new THREE.MeshBasicMaterial({ color:'#a6ff4a', side:THREE.DoubleSide }), wart=new THREE.MeshBasicMaterial({ color:'#b8ff5a' }), crack=new THREE.MeshBasicMaterial({ color:'#d8ff9a' });
  cap.add(new THREE.Mesh(capG.top,shiny('#ffffff',{ vertexColors:true, side:THREE.DoubleSide, specular:0x3a3044, shininess:18 })),new THREE.Mesh(capG.bot,gill),new THREE.Mesh(capG.gills,mat('#2f4a16')),new THREE.Mesh(capG.warts,wart));
  U.cracks=[]; for(let i=0;i<7;i++){ const a=i*0.9+0.3, th=0.5+((i*3)%4)*0.15, c=box(crack,0.012,0.012,0.12+(i%3)*0.04,Math.cos(a)*rx*Math.sin(th),ry*Math.cos(th)+0.012,Math.sin(a)*rz*Math.sin(th)); c.rotation.set(0,-a+0.6,(i%2?0.4:-0.3)); c.castShadow=false; c.visible=false; inner.add(c); U.cracks.push(c); }
  U.mound={ m, gill, wart, crack }; U.own=[m,gill,wart,crack]; U.top=0.5; return g; }
function v3PoseMound(e,U,T){ const K=U.mound, p=e.hatchMax?1-e.hatchT/e.hatchMax:0, b=e.beat||0, dt=Math.min(0.1,Math.max(0,T-(U.lt??T))); U.lt=T;
  const sw=1+0.05*b+0.05*p; U.inner.scale.set(sw,1+0.09*b+0.08*p,sw);
  U.inner.position.set(e.hatchT<1.5?(Math.random()-0.5)*0.05:0,0,e.hatchT<1.5?(Math.random()-0.5)*0.05:0);
  K.m.uniforms.uClk.value+=dt*(HUSK3D.pulse+p*1.5); K.m.uniforms.uBoost.value=b*1.2+p*0.4;
  K.gill.color.set('#a6ff4a').multiplyScalar(0.55+b*0.9); K.wart.color.set('#b8ff5a').multiplyScalar(0.7+b*0.6); K.crack.color.set('#d8ff9a').multiplyScalar(0.6+b);
  const n=p<0.55?0:Math.ceil((p-0.55)/0.45*U.cracks.length); U.cracks.forEach((c,i)=>c.visible=i<n); }
function v3Creature(e){
  const t=e.type, g=new THREE.Group(), U=g.userData; U.legs=[]; U.arms=[];
  const C=fung(CH.body), Dk=fung(CH.dark), B=fung(CH.bone), L=fung(CH.pale), eye=glow(CH.glow);
  if(t==='crawler') return v3Centipede(g,U);
  if(t==='drone'){
    /* the Scuttler: an upright mantis of the dark. A low ringed abdomen, a thin standing body, a small head with two big glowing eyes,
       two bone scythes folded ready in front, four long splayed legs */
    const abd=grp(0,0.4,-0.16); abd.rotation.x=-0.25; abd.add(ball(Dk,0.11,0.1,0.24,0,0,-0.04)); for(let i=0;i<3;i++) abd.add(part(GEO.torus,B,0.105-i*0.012,0.25,0.1-i*0.012,0,0,0.08-i*0.1)); spots(abd,3,0.08,0.07,0.18,0.01,0.7,0.02); g.add(abd);
    const body=grp(0,0.42,0.0); body.rotation.x=-0.35; g.add(body); U.torso=body;
    body.add(box(C,0.09,0.34,0.08,0,0.17,0)); body.add(box(B,0.095,0.04,0.085,0,0.08,0)); body.add(box(B,0.095,0.04,0.085,0,0.22,0));
    const head=grp(0,0.38,0.03); head.add(rotX(part(GEO.cone,L,0.07,0.1,0.06,0,0,0.03),Math.PI/2)); for(const k of [-1,1]) head.add(ball(eye,0.035,0.04,0.035,k*0.06,0.01,0.0));
    for(const k of [-1,1]){ const md=part(GEO.claw,B,0.008,0.008,0.06,k*0.02,-0.03,0.09); md.rotation.y=-k*0.5; head.add(md); } body.add(head); U.head=head;
    for(const k of [-1,1]){ const sh=grp(k*0.06,0.29,0.04); sh.add(box(B,0.035,0.2,0.035,0,0.1,0)); const el=grp(0,0.2,0); el.add(box(B,0.03,0.2,0.03,0,-0.1,0));
      const blade=part(GEO.claw,B,0.012,0.04,0.18,0,-0.2,0); blade.rotation.x=Math.PI/2+0.3; el.add(blade); for(let i=0;i<3;i++) el.add(part(GEO.cone,B,0.008,0.03,0.008,0,-0.05-i*0.05,0.02));
      el.rotation.x=2.5; sh.add(el); sh.rotation.set(-0.9,0,k*0.08); sh.userData.base=-0.9; body.add(sh); U.arms.push(sh); }
    for(let i=0;i<2;i++) for(const k of [-1,1]){ const hip=grp(k*0.06,0.42,0.02-i*0.16); hip.rotation.set(0,k*(i?-0.5:0.5),k*1.2); hip.add(box(Dk,0.03,0.3,0.03,0,-0.15,0));
      const kn=grp(0,-0.3,0); kn.rotation.z=-k*1.9; kn.add(box(B,0.025,0.42,0.025,0,-0.21,0)); hip.add(kn); g.add(hip); U.legs.push(hip); }
    U.top=0.95; return g; }
  if(t==='spitter'){
    /* a squat mortar-beetle: four thick legs, a huge glowing acid bladder on its back, a hard nozzle curving up from the face */
    const body=grp(0,0.38,0); g.add(body); U.torso=body;
    body.add(ball(C,0.2,0.14,0.24,0,0,0)); body.add(part(GEO.torus,B,0.2,0.4,0.24,0,-0.02,0));
    const sac=grp(0,0.2,-0.06); sac.add(ball(glow('#7ad62a'),0.16,0.15,0.18,0,0,0)); sac.add(ball(mat('#5fae22',{ transparent:true, opacity:0.5 }),0.21,0.2,0.23,0,0,0)); for(let i=0;i<4;i++) sac.add(rotZ(box(B,0.015,0.02,0.42,0,0,0),0)), sac.children[sac.children.length-1].rotation.set(0,i*0.8,0), sac.children[sac.children.length-1].position.y=0.17; body.add(sac); U.sac=sac;
    const head=grp(0,0.02,0.24); head.add(ball(L,0.09,0.08,0.08,0,0,0)); head.add(ball(eye,0.02,0.02,0.02,0.05,0.04,0.06)); head.add(ball(eye,0.02,0.02,0.02,-0.05,0.04,0.06));
    const noz=grp(0,0.03,0.07); let seg=noz; for(let i=0;i<3;i++){ const s=grp(0,0,0.06); s.add(rotX(cyl(B,0.03-i*0.004,0.08,0.03-i*0.004,0,0,0.03),Math.PI/2)); s.rotation.x=-0.35; seg.add(s); seg=s; } seg.add(ball(glow('#c7f05a'),0.025,0.025,0.025,0,0,0.08)); head.add(noz); body.add(head); U.head=head;
    for(const z of [0.13,-0.13]) for(const k of [-1,1]){ const hip=grp(k*0.17,0.38,z); hip.rotation.z=k*0.7; hip.add(box(Dk,0.07,0.22,0.07,0,-0.11,0)); const kn=grp(0,-0.22,0); kn.rotation.z=-k*0.9; kn.add(box(B,0.05,0.22,0.05,0,-0.11,0)); hip.add(kn); g.add(hip); U.legs.push(hip); }
    U.top=0.85; return g; }
  if(t==='brute'){
    /* an armoured ram: seven overlapping bone bands like an armadillo (knobs on top, plum flesh and a thin green glow in the seams),
       a flat battering-ram skull plate with cracks, curled ram horns, eyes deep under the plate, two curved tusks on the jaw,
       forelegs with a studded bone club at the wrist, digitigrade hind legs, all four on cloven goat hooves, a short goat tail over the rump plate.
       U.bands break off as it gets hurt (v3Pose: below 50% and 25%), the seams behind them glow brighter. */
    const body=grp(0,0.78,0); g.add(body); U.torso=body; U.bands=[]; U.seams=[];
    body.add(ball(C,0.38,0.33,0.55,0,0,0)); body.add(ball(Dk,0.33,0.2,0.48,0,-0.13,0.02));
    const B2=fung('#a89a7e'), B3=fung('#8f8268'), seam=glow('#3f6a1e');
    for(let i=0;i<7;i++){ const r=0.46-Math.abs(i-2.6)*0.032, z=0.42-i*0.145, yo=0.02-Math.max(0,i-4)*0.035, band=grp(0,yo,z);
      band.add(part(GEO.half,i%2?B:B2,r,r*0.92,0.135,0,0,0)); band.add(part(GEO.half,B3,r+0.014,r*0.92+0.014,0.03,0,0,-0.105));   /* the band and its raised back edge */
      for(const a of [-0.55,0,0.55]){ const kn=part(GEO.cone,B3,0.035,0.07,0.035,Math.sin(a)*r*0.98,Math.cos(a)*r*0.9+0.02,-0.02); kn.rotation.z=-a; band.add(kn); }
      body.add(band); band.userData.by=yo; U.bands.push(band);
      if(i<6){ const sm=part(GEO.half,seam,r*0.955,r*0.88,0.03,0,yo,z-0.15); body.add(sm); U.seams.push(sm); } }
    spots(body,4,0.36,0.12,0.45,-0.16,2.1,0.03);
    const rump=part(GEO.half,B2,0.25,0.12,0.22,0,-0.04,-0.55); rump.rotation.x=-Math.PI/2; body.add(rump);
    for(let i=0;i<5;i++){ const a=i*1.257+0.3, kn=part(GEO.lowball,B3,0.04,0.04,0.04,Math.cos(a)*0.17,-0.04+Math.sin(a)*0.15,-0.6); body.add(kn); }
    /* a short goat tail: up and back from the rump, curling over, a bony tuft at the tip (v3PoseBrute flicks it) */
    { let tl=grp(0,0.06,-0.64); tl.rotation.x=-0.55; body.add(tl); U.tail=tl;
      for(let i=0;i<4;i++){ const rr=0.055-i*0.01; tl.add(cyl(i%2?C:Dk,rr,0.09,rr,0,0.045,0)); tl.add(part(GEO.torus,B3,rr*1.1,0.6,rr*1.1,0,0.08,0)); const nx=grp(0,0.09,0); nx.rotation.x=-0.38; tl.add(nx); tl=nx; }
      for(let i=0;i<6;i++){ const a=i*1.05, tf=part(GEO.cone,B3,0.024,0.1,0.024,Math.cos(a)*0.016,0.04,Math.sin(a)*0.016); tf.rotation.set(Math.sin(a)*0.55,0,-Math.cos(a)*0.55); tl.add(tf); } }
    /* the head: skull, ram plate, cracks, brow, sockets with small eyes, jaw with tusks, nostrils (steam comes out here) */
    const head=grp(0,-0.12,0.58); body.add(head); U.head=head;
    head.add(ball(L,0.19,0.16,0.2,0,0,0));
    const plate=grp(0,0.04,0.17); plate.rotation.x=-0.28; head.add(plate);
    plate.add(ball(B,0.17,0.145,0.06,0,0,0)); plate.add(ball(B2,0.19,0.045,0.07,0,0.12,-0.01)); plate.add(ball(B3,0.13,0.03,0.05,0,-0.13,0.0));
    for(const [x,y,h,r] of [[-0.07,0.03,0.09,0.5],[-0.035,-0.035,0.06,-0.3],[0.08,0.0,0.07,-0.9],[0.04,0.06,0.05,0.2]]){ const ck=box(B3,0.009,h,0.01,x,y,0.058); ck.rotation.z=r; plate.add(ck); }   /* old cracks in the plate */
    for(const k of [-1,1]){ head.add(ball(Dk,0.045,0.035,0.03,k*0.115,-0.06,0.18)); head.add(ball(eye,0.022,0.018,0.015,k*0.115,-0.06,0.2)); }
    const jaw=grp(0,-0.13,0.06); jaw.add(box(Dk,0.2,0.06,0.2,0,0,0.04)); head.add(jaw); U.jaw=jaw; U.tusks=[];
    for(const k of [-1,1]){ let tg=grp(k*0.09,-0.01,0.12); tg.rotation.set(0.6,0,k*0.2); jaw.add(tg); U.tusks.push(tg);   /* two tusks: down and back out of the jaw, then curving forward */
      for(let i=0;i<4;i++){ const rr=0.032-i*0.0065; tg.add(cyl(i?B:B2,rr,0.058,rr,0,-0.029,0)); const nx=grp(0,-0.058,0); nx.rotation.x=-0.45; tg.add(nx); tg=nx; } }
    for(const k of [-1,1]) head.add(ball(glow('#120c16'),0.02,0.015,0.01,k*0.04,-0.1,0.21));
    const snout=grp(0,-0.1,0.24); head.add(snout); U.snout=snout;
    /* curled ram horns: a chain of ridged segments that grows up and back, then curls down and forward around the side of the head */
    for(const k of [-1,1]){ let seg=grp(k*0.17,0.1,-0.03); seg.rotation.set(-0.5,0,-k*0.6); head.add(seg);
      for(let i=0;i<7;i++){ const rr=0.065-i*0.0065, ln=0.085; seg.add(cyl(i%2?B:B2,rr,ln,rr,0,ln/2,0)); seg.add(part(GEO.torus,B3,rr*1.05,0.6,rr*1.05,0,0.004,0));
        const nx=grp(0,ln,0); nx.rotation.set(-0.72,0,-k*0.07); seg.add(nx); seg=nx; } }
    /* forelegs: a thick upper arm under a bone shoulder plate, a forearm with a knuckled, studded bone club at the wrist, a slim pastern on a goat hoof */
    U.fore=[]; U.hind=[]; U.brute=true;
    for(const k of [-1,1]){ const sh=grp(k*0.33,-0.05,0.3); sh.add(box(Dk,0.17,0.34,0.18,0,-0.16,0)); sh.add(part(GEO.half,B2,0.13,0.1,0.15,k*0.02,0.0,0)); sh.children[1].rotation.z=-k*0.5;
      const el=grp(0,-0.33,0); el.add(part(GEO.taper,C,0.08,0.24,0.08,0,-0.11,0)); el.children[0].rotation.x=Math.PI; el.add(ball(B,0.115,0.12,0.12,0,-0.22,0.02)); el.add(box(B3,0.15,0.035,0.15,0,-0.17,0.02));
      for(let i=0;i<6;i++){ const a=i*1.05; el.add(part(GEO.cone,B3,0.022,0.05,0.022,Math.cos(a)*0.11,-0.22+Math.sin(a)*0.04,0.02+Math.sin(a)*0.09)); el.children[el.children.length-1].rotation.set(Math.sin(a)*1.2,0,-Math.cos(a)*1.4); }
      el.add(cyl(Dk,0.04,0.1,0.04,0,-0.32,0)); v3Hoof(el,-0.36,1.35);
      sh.add(el); sh.rotation.x=-0.15; body.add(sh); U.fore.push({ sh, el, k, off:k<0?0:Math.PI }); }
    /* hind legs: thigh down and forward, shin down and back, a long upright pastern on a goat hoof */
    for(const k of [-1,1]){ const hip=grp(k*0.27,0.64,-0.38); hip.rotation.x=-0.45; hip.add(box(Dk,0.17,0.34,0.2,0,-0.16,0));
      const kn=grp(0,-0.32,0); kn.rotation.x=0.95; kn.add(box(C,0.12,0.26,0.13,0,-0.12,0)); kn.add(ball(B3,0.07,0.06,0.07,0,0,0));
      const ft=grp(0,-0.25,0); ft.rotation.x=-0.5; ft.add(cyl(Dk,0.045,0.12,0.045,0,-0.05,0)); v3Hoof(ft,-0.1,1.35,0.5);
      kn.add(ft); hip.add(kn); g.add(hip); U.hind.push({ hip, kn, ft, k, off:k<0?Math.PI:0 }); }
    U.top=1.3; return g; }
  if(t==='bloater') return v3Grazer(e,true);
  if(t==='husk') return v3Husk(g,U);   /* the Zwamkraag (Dec 2026), see v3Husk above */
  if(t==='seedling'){ const pod=grp(0,0.75,0); pod.add(ball(shiny('#5c3e6e'),0.3,0.36,0.3,0,0,0)); for(let i=0;i<5;i++) pod.add(ball(glow('#c58cff'),0.05,0.05,0.05,Math.cos(i*1.26)*0.27,0.08,Math.sin(i*1.26)*0.27)); g.add(pod); U.sac=pod;
    U.tents=v3Tentacles(g,fung('#45304f'),fung('#7a5a8e')); U.top=1.15; return g; }
  if(t==='broodmother'||t==='heir') return v3Matron(e);   /* the Heir: the same model, smaller (scale below) */
  if(t==='grazer') return v3Grazer(e,false);
  return null; }

/* the Seedling's eight octopus tentacles (TENTACLES in 17-rendering.js): a chain of six tapering joints each, laid out in an
   S-bend from under the pod down to the ground with the tip curled up (TENT3D.bend, angles from straight down). v3PoseTentacles
   lets a wave run from root to tip and from one tentacle to the next, lifts them in turn while walking, writhes them sideways,
   rolls the tips; taking root they lie flatter and nearly still. */
const TENT3D = { n:8, seg:0.14, width:0.08, root:0.42, ring:0.12, bend:[1.15,0.85,0.55,0.5,1.25,2.0], lift:0.35, writhe:0.12 };
function v3Tentacles(g,mB,mT){ const C=TENT3D, out=[]; GEO.tent=GEO.tent||new THREE.CylinderGeometry(1,0.7,1,8).translate(0,-0.5,0);
  for(let i=0;i<C.n;i++){ const a=(i+0.5)/C.n*Math.PI*2, root=grp(Math.cos(a)*C.ring,C.root,Math.sin(a)*C.ring); root.rotation.y=-a; g.add(root);
    const joints=[]; let par=root, prev=0;
    C.bend.forEach((ab,k)=>{ const f=k/C.bend.length, w=C.width*(1-0.75*f), j=grp(0,k?-C.seg:0,0); j.rotation.z=ab-prev; j.userData.base=j.rotation.z; prev=ab;
      j.add(part(GEO.tent,f>0.6?mT:mB,w,C.seg,w,0,0,0)); j.add(ball(f>0.6?mT:mB,w,w,w,0,0,0)); par.add(j); par=j; joints.push(j); });
    out.push(joints); }
  return out; }
function v3PoseTentacles(e,U,T,mv){ const C=TENTACLES, D=TENT3D, rooting=e.rootT!=null, sp=rooting?0.4:mv?C.walk:C.idle, n=D.bend.length;
  U.tents.forEach((js,i)=>{ const ph=T*sp-i*C.ripple+e.id, dir=i%2?1:-1, up=mv?Math.max(0,Math.sin(ph))*D.lift:0;
    js.forEach((j,k)=>{ const f=k/n, w=Math.sin(ph-k*0.9)*C.wave*(rooting?0.2:1)*(0.25+f)*0.6, curl=k>=n-2?(0.5+0.5*Math.sin(ph*0.7))*C.curl*0.6:0;
      j.rotation.z=j.userData.base+w+curl+(rooting&&k===0?0.25:0)+(k===0?-up:k===1?up*0.4:0);
      j.rotation.x=Math.sin(ph*0.8-k*0.7)*D.writhe*(mv?2:1)*dir*(rooting?0.2:1); }); }); }
/* the grazer: docile lunar fauna in dusty ochre with a pale belly. A folded hide, two rows of slanted dark plates down the back,
   a long neck, big dark eyes, flap ears, two short back-swept horns, feelers under the snout to scrape lichen off the rock,
   knees and broad flat hooves for the dust, a stubby tail. Infected (the Sporebag) it is the same beast, swollen: the hide split
   over a see-through belly full of glowing acid, purple rot in the folds, green eyes. */
function v3Grazer(e,sick){
  const g=new THREE.Group(), U=g.userData; U.legs=[]; U.arms=[]; U.grazer=!sick;
  const H=sick?mat('#7a5634'):mat('#a87a42'), Dk=sick?fung(CH.body):mat('#6e4e2a'), N=mat(sick?'#9a8a6a':'#d6b47e'), P=sick?fung('#4a3040'):mat('#4f3720'),
        Hf=mat('#2e2218'), Hn=mat(sick?'#8f8168':'#c9b48a'), eyeM=sick?glow(CH.glow):shiny('#141013',{ specular:0xffffff, shininess:110 });
  const body=grp(0,0.62,0); g.add(body); U.torso=body;
  if(sick){ const belly=grp(0,-0.02,0); belly.add(ball(glow('#a3c94a'),0.3,0.26,0.4,0,0,0)); belly.add(ball(mat('#6d7a2e',{ transparent:true, opacity:0.72 }),0.37,0.32,0.48,0,0,0));
      for(let i=0;i<10;i++){ const a=i*2.4, b=0.5+hash2(e.id,i,3)*0.9; belly.add(ball(glow('#d8ff6a'),0.035,0.035,0.035,Math.cos(a)*Math.sin(b)*0.37,Math.cos(b)*0.31,Math.sin(a)*Math.sin(b)*0.47)); }
      body.add(belly); U.sac=belly;
      for(const [x,z,w,a] of [[0.17,0.18,0.15,0.5],[-0.19,-0.06,0.17,-0.55],[0.13,-0.27,0.13,0.35],[-0.12,0.3,0.11,-0.3]]){ const sh=part(GEO.half,H,w,0.03,w*1.3,x,Math.sqrt(Math.max(0,1-(x/0.37)**2-(z/0.48)**2))*0.3-0.03,z); sh.rotation.z=-a; body.add(sh); }   /* torn flaps of hide still lying on the belly */
      spots(body,5,0.34,0.2,0.44,0.0,1.7,0.03); }
  else { body.add(ball(H,0.28,0.24,0.44,0,0,0)); body.add(ball(N,0.23,0.15,0.37,0,-0.1,0.02));
      const R=mat('#96693a'); body.add(ball(R,0.27,0.2,0.13,0,0.06,0.3)); body.add(ball(R,0.25,0.19,0.12,0,0.05,-0.3)); body.add(ball(R,0.2,0.12,0.06,0,0.03,0.39)); for(const k of [-1,1]) body.add(ball(R,0.05,0.14,0.2,k*0.25,-0.02,0.02)); }   /* rolls of loose hide over the shoulders, the rump and along the flanks */
  const bh=sick?0.32:0.24, bl=sick?0.48:0.44;
  for(let i=0;i<6;i++) for(const k of [-1,1]){ if(sick&&hash2(e.id,i,k+5)<0.5) continue; const z=0.3-i*0.12+(k>0?0.05:0), y=bh*Math.sqrt(Math.max(0,1-(z/bl)**2))-0.005;
      const pl=part(GEO.cone,P,0.012,0.11-Math.abs(i-2)*0.012,0.055,k*0.05,y+0.04,z); pl.rotation.z=-k*0.35; body.add(pl); }   /* two rows of slanted plates */
  const tail=grp(0,0.04,-bl+0.02); tail.add(rotX(part(GEO.taper,H,0.05,0.18,0.05,0,0,-0.08),-Math.PI/2-0.5)); body.add(tail); U.tail=tail;
  /* neck and head */
  const neck=grp(0,0.1,bl-0.1); neck.rotation.x=-0.6; neck.userData.base=-0.6; body.add(neck); U.neck=neck;
  neck.add(rotX(part(GEO.taper,H,0.085,0.32,0.1,0,0,0.15),-Math.PI/2)); neck.add(ball(sick?H:mat('#96693a'),0.1,0.09,0.08,0,0.0,0.04));
  neck.add(box(N,0.06,0.05,0.26,0,-0.06,0.15));
  const head=grp(0,0,0.32); head.rotation.x=0.6; head.userData.base=0.6; head.scale.setScalar(1.25); neck.add(head); U.head=head;
  head.add(ball(H,0.11,0.1,0.14,0,0,0.05)); head.add(ball(N,0.075,0.065,0.09,0,-0.03,0.17));
  for(const k of [-1,1]){ head.add(ball(eyeM,0.038,0.044,0.04,k*0.085,0.03,0.09)); if(!sick) head.add(ball(glow('#ffffff'),0.008,0.008,0.008,k*0.1,0.05,0.12));
    const ear=grp(k*0.075,0.07,-0.04); ear.add(ball(Dk,0.07,0.014,0.035,k*0.06,0,0)); ear.add(ball(N,0.05,0.016,0.022,k*0.06,0.004,0.005)); ear.rotation.set(0,k*0.5,-k*0.35); ear.userData.bz=-k*0.35; head.add(ear); (U.ears||(U.ears=[])).push(ear);
    const horn=part(GEO.claw,Hn,0.022,0.022,0.14,k*0.045,0.09,-0.0); horn.rotation.set(-2.5,k*0.25,0); head.add(horn); (U.horns||(U.horns=[])).push(horn); }
  const jaw=grp(0,-0.07,0.12); jaw.add(box(Dk,0.09,0.03,0.11,0,0,0.04)); head.add(jaw); U.jaw=jaw;
  U.feelers=[]; for(let i=0;i<4;i++){ const f=grp((i-1.5)*0.03,-0.07,0.22); f.add(cyl(sick?glow('#c7f05a'):Hn,0.005,0.08,0.005,0,-0.04,0)); f.rotation.x=0.3; head.add(f); U.feelers.push(f); }
  /* legs with knees and broad flat hooves; order: front left, front right, back left, back right */
  const lw=sick?1.15:1, spread=sick?0.2:0.17;
  for(const z of [0.26,-0.26]) for(const k of [-1,1]){ const hip=grp(k*spread,-0.07,z); hip.add(box(H,0.09*lw,0.27,0.11*lw,0,-0.12,0));
      const kn=grp(0,-0.26,0); kn.add(ball(Dk,0.05,0.045,0.055,0,0,0)); kn.add(box(Dk,0.06*lw,0.22,0.065*lw,0,-0.11,0)); kn.add(cyl(Hf,0.055,0.04,0.065,0,-0.235,0.01)); hip.add(kn); hip.userData.knee=kn;
      body.add(hip); U.legs.push(hip); }
  U.top=sick?1.05:1.0; return g; }

/* ---------- a fallen soldier ----------
   The soldier's own model (role, kit, Osprey colours) laid on his back: arms flung out, one knee bent, the head turned aside,
   the visor dark, his weapon beside his hand and a dark pool under him. When the Brood drags him off (b.carrier) he is pulled
   by the boots: feet up at the carrier, head and arms trailing over the ground, the weapon left behind, the pool gone.
   Tunables in FALLEN3D. */
const FALLEN3D={ lift:0.32, behind:0.5, sway:0.12, pool:0.7 };
function v3Fallen(e,g){
  const L=e.look||{ type:'trooper' }, s=v3Soldier({ id:e.id, type:L.type, faction:L.osp?'osprey':'corps', crew:L.osp }), U=g.userData, S=s.userData, h=(e.id*7919)%97/97;
  /* soldier space: feet at 0, head at y≈1.05, facing +z. Laid down (rotation.x −90°) the head ends at −z: on his back, the face up. */
  s.rotation.x=-Math.PI/2; s.position.set(0,0.09,0.52); s.rotation.z=(h-0.5)*0.25;
  s.traverse(o=>{ if(o.material&&!o.isSprite&&o!==S.lampBulb&&((o.material.emissive&&o.material.emissive.getHex())||(o.material.isMeshBasicMaterial&&!o.material.transparent))){ o.material=mat('#14181e'); } });   /* visor, goggles and lights go dark */
  if(S.beam) S.beam.visible=false; if(S.lampHalo) S.lampHalo.visible=false;
  S.arms.forEach((a,i)=>{ const k=i?1:-1; a.rotation.set(-0.15,0,k*(1.05+h*0.5)); (a.userData.el||a.children[1]).rotation.x=-0.35-h*0.4; a.userData.lie=a.rotation.z; });
  S.legs.forEach((l,i)=>{ const k=i?1:-1; l.rotation.set(i===(e.id%2)?-0.55:0,0,k*0.14); l.userData.knee.rotation.x=i===(e.id%2)?0.9:0.1; });
  /* the head turned aside: the parts above the shoulders roll a little round the neck */
  const head=new THREE.Group(); head.position.set(0,0.83,0); s.add(head);
  for(const c of [...s.children]) if(c!==head&&c.position.y>0.82&&c!==S.gun&&!(c.isSprite)){ c.position.y-=0.83; head.add(c); }
  head.rotation.y=(e.id%2?1:-1)*0.75; head.rotation.x=-0.15;
  if(S.gun){ s.remove(S.gun); const gun=S.gun; gun.position.set((e.id%2?-1:1)*0.42,0.04,0.12); gun.rotation.set(0,(e.id%2?-1:1)*(0.4+h),Math.PI/2); g.add(gun); U.gun=gun; }   /* his weapon, dropped by his hand */
  const pool=new THREE.Group(), bm=MAT.blood||(MAT.blood=v3Fogify(new THREE.MeshLambertMaterial({ color:0x2a0806 }))), P=FALLEN3D.pool;   /* an uneven dark pool under his back and head */
  for(const [px,pz,w,d] of [[0,-0.12,0.42,0.55],[(h-0.5)*0.3,-0.42,0.3,0.3],[(0.5-h)*0.25,0.12,0.22,0.26],[(e.id%2?1:-1)*0.22,-0.3,0.16,0.2]]){
    const b=part(GEO.ball,bm,P*w,0.008,P*d,px*P/0.55,0.012,pz*P/0.55); b.castShadow=false; b.receiveShadow=true; b.rotation.y=h*3+px*5; pool.add(b); }
  g.add(pool); U.pool=pool;
  const tilt=new THREE.Group(); tilt.add(s); g.add(tilt); U.tilt=tilt; U.body=s; U.S=S; U.fallen=true;
  g.rotation.order='YXZ'; U.yaw=(e.id%7)*0.9; s.scale.setScalar(VIEW3D.unitScale); U.top=0.35; return g; }
function v3PoseFallen(e,g,T,x,z){ const U=g.userData, F=FALLEN3D, c=e.carrier;
  if(c){ const dx=e.x-(U.px??e.x), dy=e.y-(U.py??e.y); if(Math.hypot(dx,dy)>0.3){ let d=Math.atan2(dx,dy)-U.yaw; d=Math.atan2(Math.sin(d),Math.cos(d)); U.yaw+=d*0.2; } }
  U.px=e.x; U.py=e.y;
  const drag=!!c, dt=Math.min(0.1,Math.max(0,T-(U.lt??T))); U.lt=T; const k=U.dk=(U.dk||0)+((drag?1:0)-(U.dk||0))*Math.min(1,dt*8);   /* eases between lying and being dragged */
  const bx=x-Math.sin(U.yaw)*F.behind*k, bz=z-Math.cos(U.yaw)*F.behind*k;   /* dragged: he trails behind the carrier, boots at its jaws */
  g.position.set(bx,v3H(bx,bz)+v3CreepAt(bx,bz),bz); g.rotation.set(0,U.yaw,0);
  U.tilt.position.y=F.lift*k*0.55; U.tilt.rotation.x=-F.lift*k;   /* feet up, head down on the ground */
  U.S.arms.forEach((a,i)=>{ const s=i?1:-1, tr=2.7+Math.sin(T*6+i*1.7+e.id)*F.sway;   /* dragged: the arms trail over the head */
    a.rotation.x=-0.15*(1-k)+tr*k; a.rotation.z=a.userData.lie*(1-k)+s*0.35*k; });
  U.body.rotation.z=(drag?Math.sin(T*5+e.id)*F.sway*0.6:0)+((e.id*7919)%97/97-0.5)*0.25*(1-k);
  if(U.gun) U.gun.visible=!drag; if(U.pool) U.pool.visible=!drag&&!e.home; }
function v3Model(e){
  let g=null;
  if(e.kind==='unit'){ const f=UNITS[e.type]&&UNITS[e.type].faction; g=(f==='corps'&&e.type!=='husk')?v3Soldier(e):v3Creature(e);
    if(!g){ const sp=SPR[e.sprite||e.def.sprite]; g=v3Billboard(sp.img,e.def.scale||2); }
    else { const sc=(e.type==='broodmother'||e.type==='brute'?1.1:e.type==='heir'?0.66:(e.def.radius||9)/9)*VIEW3D.unitScale; g.scale.setScalar(sc); g.userData.top*=sc; } }
  else if(e.kind==='building'){ g=v3Building(e); if(!g&&e.def&&ARTC[e.def.art]) g=v3Billboard(ARTC[e.def.art],2); }
  else g=v3Small(e);
  if(!g) g=v3Small(e);
  g.userData.ent=e; g.userData.yaw=e.face<0?-Math.PI/2:Math.PI/2; g.userData.px=e.x; g.userData.py=e.y; g.userData.top=g.userData.top||1; g.userData.legs=g.userData.legs||[]; g.userData.arms=g.userData.arms||[];
  g.traverse(o=>{ if(o.isMesh) o.receiveShadow=true; });
  return g; }


/* ---------- The Matron (Wortelhart, the root heart) ----------
   A two-chambered heart of flesh, shingled with bark and bone plates, thick knotted veins that pulse one after another,
   her glowing core showing through a split in the skin. A vertical maw at the front lined with bone hooks, a ring of small
   glowing eye pits above it, three grasping tendrils below. Brood pods sit in bark cups on top, each with a small Scuttler
   curled inside; a long root-arm on her back plucks a pod and flings it. Three bone chimneys on her back breathe spores
   (her acid rain comes out of them). She walks on eight knotted roots with side roots and root hairs, and drags a tail of
   mycel roots behind her. Shaped as a heart and a tree stump on purpose: no crown, no egg sac, nothing of a film queen.
   v3PoseMatron: rooted (roots dig in), charge, creeping, spit, egg flinging, acid rain, screech, eating, the drag back to
   her lair, healing, burrowing and breaking out; plates tear off at 66% and 33% health and the split widens. */
function v3Matron(e){
  const g=new THREE.Group(), U=g.userData; U.legs=[]; U.arms=[]; U.matron=true;
  const RX=1.1, RY=0.95, RZ=1.05, V=(x,y,z)=>new THREE.Vector3(x,y,z), UP=V(0,1,0), FW=V(0,0,1);
  const skin=(d,off=0)=>{ d=d.clone().normalize(); const p=d.multiplyScalar(1/Math.hypot(d.x/RX,d.y/RY,d.z/RZ)), n=V(p.x/RX/RX,p.y/RY/RY,p.z/RZ/RZ).normalize(); p.addScaledVector(n,off); return {p,n}; };
  const at=(o,p,n,ax=FW)=>{ o.position.copy(p); o.quaternion.setFromUnitVectors(ax,n); return o; };
  const seg=(m,r,a,b)=>{ const d=b.clone().sub(a), L=d.length(), o=part(GEO.cyl,m,r,L,r,0,0,0); o.position.copy(a).addScaledVector(d,0.5); o.quaternion.setFromUnitVectors(UP,d.normalize()); return o; };
  const flip=o=>{ o.rotation.x=Math.PI; return o; };
  const skinM=U.skinM=v3Fogify(new THREE.MeshPhongMaterial({ color:'#4a2a4e', specular:0x3a3044, shininess:22 }));
  const skin2=fung('#5e3a62'), bark=fung('#5b4a3a'), bark2=fung('#463729'), B=fung(CH.bone), B3=fung('#8f8268'), Dk=fung(CH.dark), C=fung(CH.body), flesh=fung('#6e3f5c'), root2=fung('#55405f');
  U.skinBase=new THREE.Color('#4a2a4e'); U.skinPale=new THREE.Color('#8a7488');
  /* the heart: a big chamber, a second chamber high at the back, an atrium on top */
  const heart=grp(0,1.55,0); g.add(heart); U.torso=heart; U.heart=heart;
  U.ch1=ball(skinM,RX,RY,RZ,0,0,0); U.ch2=ball(skinM,0.78,0.72,0.72,-0.5,0.4,-0.3); U.atr=ball(skin2,0.5,0.42,0.48,0.45,0.62,-0.35); heart.add(U.ch1,U.ch2,U.atr);
  /* bark and bone plates shingled over the skin; under each a patch of raw glowing flesh. Stage 1 plates tear off below 66%, stage 2 below 33% */
  U.plates=[];
  for(let i=0;i<24;i++){ const y=0.86-(i+0.5)/24*1.6, r=Math.sqrt(1-y*y), a=i*2.399+0.4, d=V(Math.cos(a)*r,y,Math.sin(a)*r);
    if(d.z>0.4&&Math.abs(d.x)<0.8&&d.y<0.6) continue;   /* the face stays bare: maw, eyes, the split */
    const {p,n}=skin(d), w=0.27+((i*0.618)%1)*0.1;
    heart.add(at(part(GEO.half,glow('#2f5a18'),w*0.8,0.035,w*0.65,0,0,0),p,n,UP));
    const pl=at(grp(),p.clone().addScaledVector(n,-0.05),n,UP), inn=grp(); inn.rotation.y=a*1.7; pl.add(inn);
    inn.add(part(GEO.half,i%2?bark:B,w,0.15,w*0.78,0,0,0)); inn.add(box(i%2?bark2:B3,w*1.1,0.035,0.035,0,0.13,0));
    for(const x of [-0.35,0.35]) inn.add(part(GEO.cone,B3,0.025,0.06,0.025,x*w,0.14,0));
    pl.userData.stage=i%3===0?1:i%3===1?2:0; heart.add(pl); U.plates.push(pl); }
  /* thick knotted veins from under her up over the top, each with its own pulse; a small fork halfway */
  U.veins=[];
  [-0.2,0.5,2.5,3.2,3.9,4.6,5.4].forEach((a0,i)=>{ const m=v3Fogify(new THREE.MeshPhongMaterial({ color:'#5e1426', emissive:0x1e0308, specular:0x552233, shininess:40 })); U.veins.push(m);
    const pts=[]; for(let j=0;j<=9;j++){ const t=j/9, y=-0.85+t*1.62, a=a0+Math.sin(t*3+i)*0.22, r=Math.sqrt(Math.max(0.04,1-y*y)); pts.push(skin(V(Math.cos(a)*r,y,Math.sin(a)*r),0.025).p); }
    for(let j=0;j<9;j++){ heart.add(seg(m,0.05*(1-j/18),pts[j],pts[j+1])); if(j%3===1) heart.add(ball(m,0.07,0.06,0.07,pts[j].x,pts[j].y,pts[j].z)); }
    const f0=pts[4], f1=skin(V(Math.cos(a0+0.5)*0.9,-0.05,Math.sin(a0+0.5)*0.9),0.02).p, f2=skin(V(Math.cos(a0+0.75)*0.85,0.3,Math.sin(a0+0.75)*0.85),0.02).p;
    heart.add(seg(m,0.03,f0,f1)); heart.add(seg(m,0.022,f1,f2)); });
  /* the split: her core glows through a tear between two swollen lips; a second split opens below 33% */
  const slit=(d)=>{ const s=skin(d,0.01), sg=at(grp(),s.p,s.n); const core=ball(glow('#a6ff4a'),0.07,0.42,0.09,0,0,-0.02), mem=ball(mat('#4fae22',{ transparent:true, opacity:0.45 }),0.13,0.5,0.07,0,0,0);
    const lips=[-1,1].map(k=>{ const l=grp(k*0.09,0,0); l.add(ball(flesh,0.07,0.5,0.09,0,0,0)); l.userData.k=k; sg.add(l); return l; });
    const drips=[0,1,2,3].map(i=>{ const dp=ball(glow('#a6ff4a'),0.025,0.045,0.025,0,0,0); dp.visible=false; sg.add(dp); return dp; });
    sg.add(core,mem); heart.add(sg); return { g:sg, core, mem, lips, drips }; };
  U.slits=[slit(V(0.75,0.25,0.62)),slit(V(-0.85,-0.1,0.5))]; U.slits[1].g.visible=false;
  /* the maw: a vertical slit at the front, lips with bone hooks, a red throat */
  const d0=V(0,-0.3,1).normalize(), mw=skin(d0), maw=at(grp(),mw.p,mw.n); heart.add(maw); U.maw=maw;
  maw.add(ball(mat('#1a0a12'),0.16,0.4,0.12,0,0,-0.02)); maw.add(ball(glow('#5a1222'),0.05,0.22,0.04,0,0,0.07));
  U.lips=[-1,1].map(k=>{ const lip=grp(k*0.06,0,0); lip.add(ball(flesh,0.1,0.46,0.11,k*0.06,0,0.02));
    for(let i=0;i<5;i++){ const c=part(GEO.claw,B,0.018,0.018,0.09,0,(i-2)*0.15,0.08); c.rotation.y=-k*1.2; lip.add(c); }
    lip.userData.k=k; maw.add(lip); return lip; });
  /* a ring of small eye pits above the maw */
  U.eyes=[]; const right=V(1,0,0), up=V(0,1,0.3).normalize();
  for(let i=0;i<9;i++){ const a=0.25+i/8*(Math.PI-0.5), d=d0.clone().addScaledVector(right,Math.cos(a)*0.5).addScaledVector(up,Math.sin(a)*0.5), {p,n}=skin(d), sz=0.026+0.016*Math.sin(a);
    heart.add(at(ball(Dk,sz*1.8,sz*1.8,sz,0,0,0),p,n)); const ey=at(ball(glow(CH.glow),sz,sz,sz*0.8,0,0,0),p.clone().addScaledVector(n,0.012),n); ey.userData.s=sz; heart.add(ey); U.eyes.push(ey); }
  /* three grasping tendrils under the maw */
  U.tents=[-1,0,1].map(k=>{ const s=skin(V(k*0.28,-0.8,0.8)), base=grp(s.p.x,s.p.y,s.p.z); base.rotation.y=k*0.25; heart.add(base); const segs=[]; let par=base;
    for(let j=0;j<6;j++){ const r=0.06-j*0.007, sg=grp(0,j?-0.18:0,0); sg.add(flip(part(GEO.taper,flesh,r,0.19,r,0,-0.09,0))); if(j===5) sg.add(flip(part(GEO.cone,B,0.025,0.1,0.025,0,-0.22,0)));
      par.add(sg); segs.push(sg); par=sg; } return segs; });
  /* brood pods in bark cups on top, a Scuttler curled in each */
  U.pods=[[0.35,1,0.4],[0,1,0.55],[0.6,0.85,0.1],[0.25,1,-0.05],[-0.25,0.9,0.6]].map(([x,y,z],i)=>{ const s=skin(V(x,y,z)), pg=at(grp(),s.p,s.n,UP);
    pg.add(part(GEO.half,bark2,0.19,0.08,0.19,0,-0.02,0)); pg.add(part(GEO.torus,bark,0.17,0.9,0.17,0,0.03,0));
    const pod=ball(mat('#6d8a35',{ transparent:true, opacity:0.5, depthWrite:false }),0.15,0.2,0.15,0,0.17,0), lit=ball(glow('#c7f05a'),0.06,0.04,0.06,0,0.05,0);
    const sc=grp(0,0.15,0); sc.add(box(Dk,0.025,0.11,0.03,0,0,0)); sc.add(ball(Dk,0.03,0.03,0.03,0,0.07,0.01)); for(const k of [-1,1]){ sc.add(ball(glow(CH.glow),0.008,0.008,0.008,k*0.014,0.075,0.035)); const cl=part(GEO.claw,B3,0.006,0.006,0.06,k*0.02,0.04,0.02); cl.rotation.x=0.9; sc.add(cl); }
    sc.rotation.z=0.5; pg.add(sc,pod,lit); heart.add(pg); return { pod, lit, sc }; });
  /* the root-arm on her back that flings a pod */
  { const s=skin(V(0.35,0.85,-0.45)), arm=grp(s.p.x,s.p.y,s.p.z); arm.rotation.x=-0.6; arm.rotation.z=-0.25; heart.add(arm); const segs=[]; let par=arm;
    for(let j=0;j<6;j++){ const r=0.11-j*0.013, sg=grp(0,j?0.2:0,0); sg.add(part(GEO.taper,j%2?C:root2,r,0.21,r,0,0.1,0)); sg.add(part(GEO.torus,bark2,r*1.05,0.7,r*1.05,0,0.01,0)); par.add(sg); segs.push(sg); par=sg; }
    const hand=grp(0,0.22,0); for(let i=0;i<3;i++){ const c=part(GEO.claw,B,0.02,0.02,0.14,Math.cos(i*2.09)*0.06,0,Math.sin(i*2.09)*0.06); c.rotation.set(-Math.PI/2+0.5*Math.sin(i*2.09),0,0); hand.add(c); }
    const pod=ball(mat('#6d8a35',{ transparent:true, opacity:0.6 }),0.12,0.15,0.12,0,0.12,0); pod.add(ball(glow('#c7f05a'),0.4,0.4,0.4,0,0,0)); hand.add(pod); par.add(hand);
    U.fling={ segs, pod }; }
  /* three bone chimneys on her back that breathe spores */
  U.vents=[[0.75,0.45,-0.6],[0.3,0.35,-0.95],[0.95,0.0,-0.4]].map(([x,y,z])=>{ const s=skin(V(x,y,z)), v=at(grp(),s.p,s.n,UP);
    v.add(part(GEO.taper,B,0.13,0.42,0.13,0,0.2,0)); v.add(part(GEO.torus,B3,0.13,0.8,0.13,0,0.1,0)); v.add(part(GEO.torus,B3,0.11,0.8,0.11,0,0.3,0));
    v.add(ball(Dk,0.08,0.03,0.08,0,0.42,0)); const top=ball(glow('#a6ff4a'),0.055,0.02,0.055,0,0.43,0); v.add(top); v.userData.top=top; heart.add(v); return v; });
  /* eight knotted roots with side roots and root hairs */
  U.roots=[];
  for(let i=0;i<8;i++){ const a=i*Math.PI/4+Math.PI/8, yawG=grp(Math.cos(a)*0.75,1.25,Math.sin(a)*0.75); yawG.rotation.y=-a; g.add(yawG);
    const hip=grp(); hip.rotation.z=1.0; yawG.add(hip);
    hip.add(flip(part(GEO.taper,C,0.17,0.95,0.17,0,-0.47,0))); hip.add(part(GEO.lowball,bark2,0.13,0.11,0.13,0,-0.95,0)); hip.add(part(GEO.lowball,bark,0.12,0.09,0.12,0,-0.4,0.02));
    const sr=grp(0,-0.5,0); sr.rotation.set(i%2?0.7:-0.7,0,0.6); sr.add(flip(part(GEO.taper,root2,0.045,0.38,0.045,0,-0.18,0))); hip.add(sr);
    const knee=grp(0,-0.95,0); knee.rotation.z=-1.3; hip.add(knee);
    knee.add(flip(part(GEO.taper,root2,0.11,0.8,0.11,0,-0.39,0))); knee.add(part(GEO.lowball,bark2,0.09,0.08,0.09,0,-0.35,0));
    const sr2=grp(0,-0.3,0); sr2.rotation.set(i%2?-0.8:0.8,0,-0.5); sr2.add(flip(part(GEO.taper,C,0.035,0.3,0.035,0,-0.14,0))); knee.add(sr2);
    const foot=grp(0,-0.78,0); knee.add(foot); foot.add(ball(bark2,0.07,0.05,0.07,0,0,0));
    for(let j=0;j<5;j++){ const hh=grp(); hh.rotation.set((j-2)*0.32,0,j%2?0.35:-0.35); hh.add(flip(part(GEO.cone,B3,0.02,0.22,0.02,0,-0.1,0))); foot.add(hh); }
    U.roots.push({ yawG, hip, knee, foot, a }); }
  /* a tail of mycel roots dragging behind her, glowing at the tips */
  U.trail=[0,1,2,3,4].map(k=>{ const base=grp((k-2)*0.22,0.55,-0.7); base.rotation.y=(k-2)*0.28; g.add(base); const segs=[]; let par=base;
    for(let j=0;j<6;j++){ const sg=grp(0,0,j?-0.3:0); sg.rotation.x=j===0?-1.0:0.3-(j>3?0.3:0); const m=part(GEO.cyl,j%2?C:root2,0.035-j*0.004,0.31,0.035-j*0.004,0,0,-0.15); m.rotation.x=Math.PI/2; sg.add(m);
      if(j===5) sg.add(ball(glow('#a6ff4a'),0.03,0.03,0.04,0,0,-0.3)); par.add(sg); segs.push(sg); par=sg; } return segs; });
  U.rootK=0; U.stage=0; U.lean=0; U.open=0; U.top=3.0; return g; }
/* one frame of the Matron; returns how far she sits lower or higher than the ground (burrowing, dragging, rooted) */
function v3PoseMatron(e,g,U,T,mv,fight,ph){
  const S=e.bossState||{}, d=e.def, A=e.bossAnim, since=k=>A&&A.k===k?G.time-A.at:99, lerp=(a,b,k)=>a+(b-a)*k;
  const charge=S.charge>0, flee=S.retreat==='go', heal=S.retreat==='heal', rooted=!charge&&!flee&&e.awake&&(e.speedMul||1)<=d.rootSpeed+0.01;
  U.rootK=lerp(U.rootK,rooted?1:0,0.08); let dy=-0.14*U.rootK+(charge?0.08:0)+(flee?-0.22:0);
  /* damage: plates tear off, the split opens wider, the second split opens, it drips */
  const f=e.hp/e.maxHp, stage=f<0.33?2:f<0.66?1:0;
  if(U.stage!==stage){ const was=U.stage; U.stage=stage;
    U.plates.forEach(p=>{ const off=p.userData.stage&&p.userData.stage<=stage; if(off&&p.visible&&stage>was&&V3.smoke){ const w=p.getWorldPosition(V3._w||(V3._w=new THREE.Vector3())); V3.smoke.push({x:w.x,z:w.z,y:w.y,t:0,sz:0.25,col:'#6b5a48'}); } p.visible=!off; });
    U.slits[1].g.visible=stage>=2; }
  const nd=stage===0?0:stage===1?2:4;
  U.slits.forEach((s,si)=>{ const w=si?0.6:1+stage*0.8; s.lips.forEach(l=>l.position.x=l.userData.k*(0.09+0.07*(si?1:stage))); s.core.scale.set(0.07*w,0.42,0.09); s.mem.scale.set(0.13*w,0.5,0.07);
    s.drips.forEach((dp,i)=>{ dp.visible=s.g.visible&&i<(si?2:nd); if(!dp.visible) return; const c=(T*0.7+i*0.37+si*0.2)%1; dp.position.set((i-1.5)*0.05,-0.15-c*0.9,0.05+c*0.12); dp.scale.setScalar(0.03*(1-c*0.6)); }); });
  /* the beat: lub-dub, faster when she charges or flees, slow while she heals; a hard beat when she lays eggs */
  const rate=charge?6.5:flee?5:heal?2.2:3.2, b1=Math.pow(Math.max(0,Math.sin(T*rate)),12)+(since('egg')<0.5?0.6:0), b2=Math.pow(Math.max(0,Math.sin(T*rate-0.6)),12);
  U.heart.scale.setScalar(1+0.035*b1); U.ch2.scale.set(0.78*(1+0.08*b2),0.72*(1+0.08*b2),0.72*(1+0.08*b2)); U.atr.scale.set(0.5*(1+0.1*b2),0.42*(1+0.1*b2),0.48*(1+0.1*b2));
  U.veins.forEach((m,i)=>{ const k=Math.pow(Math.max(0,Math.sin(T*rate-i*0.35)),6), p=flee?0.25:1; m.emissive.setRGB((0.08+0.4*k)*p,(0.01+0.03*k)*p,(0.03+0.08*k)*p); m.color.setHex(flee?0xb07a86:0x5e1426); });
  U.skinM.color.lerp(flee?U.skinPale:U.skinBase,0.05);
  const hk=heal?1.3+0.25*Math.sin(T*4):1; U.slits[0].core.scale.x*=hk; U.slits[0].core.scale.y*=heal?1.15:1;
  /* her face: the eyes flare when she screeches, the maw opens to spit, to scream and to eat */
  const sc=since('screech'), sp=since('spit'), ea=since('eat'), scr=sc<1.1;
  U.eyes.forEach((ey,i)=>ey.scale.setScalar(ey.userData.s*(scr?1.8:1)*(0.85+0.15*Math.sin(T*3+i))));
  const open=scr?1:sp<0.45?0.6:(ea>0.7&&ea<1.6)?0.8:0.08*Math.max(0,Math.sin(T*0.8+e.id));
  U.open=lerp(U.open,open,0.25); U.lips.forEach(l=>l.rotation.y=l.userData.k*U.open*0.7);
  U.lean=lerp(U.lean,charge?0.25:flee?0.12:scr?-0.22:sp<0.4?0.1:0,0.12); U.heart.rotation.x=U.lean;
  U.heart.position.x=scr?Math.sin(T*60)*0.03*(1-sc/1.1):0; U.heart.rotation.z=0;
  /* tendrils: sway; reach out and pull in what she eats; trail behind when she drags herself home */
  U.tents.forEach((segs,k)=>segs.forEach((s,j)=>{ let tg=j===0?-0.4:-0.25+Math.sin(T*1.4+j*0.7+k*2)*0.12;
    if(ea<0.7) tg=j===0?-1.2:-0.05; else if(ea<1.6) tg=j===0?-0.2:-0.55; else if(flee) tg=j===0?0.35:0.05+Math.sin(T*3+j+k)*0.1;
    s.rotation.x=lerp(s.rotation.x,tg,0.15); }));
  /* pods: they breathe, the Scuttlers inside twitch now and then; they light up when she lays or flings */
  const lob=since('lob'), egg=since('egg');
  U.pods.forEach((p,i)=>{ p.pod.scale.set(0.15,0.2*(1+0.04*Math.sin(T*2+i)),0.15); const tw=Math.sin(T*0.7+i*3)>0.85; p.sc.rotation.y=Math.sin(T*(tw?18:2)+i*1.7)*(tw?0.5:0.15);
    p.lit.scale.setScalar(0.06*((lob<0.8||egg<0.8)?1.8:1)); });
  /* the root-arm: rests curled over her back; winds back and snaps forward to fling a pod */
  U.fling.segs.forEach((s,j)=>{ const tg=lob<0.35?0.62:lob<0.65?-0.28:0.42+Math.sin(T*0.9+j)*0.05; s.rotation.x=lerp(s.rotation.x,tg,lob<0.65?0.35:0.1); });
  U.fling.pod.visible=!(lob>0.5&&lob<1.6);
  /* the chimneys: swell and blow green spores for the acid rain; a lazy puff now and then */
  const rn=since('rain');
  U.vents.forEach((v,i)=>{ const sw=rn<1.4?1+0.35*Math.abs(Math.sin(rn*14+i)):1+0.03*Math.sin(T*2+i); v.scale.set(1+(sw-1)*0.5,sw,1+(sw-1)*0.5);
    if(V3.smoke&&(rn<1.4?Math.random()<0.35:Math.random()<0.003)){ const w=v.userData.top.getWorldPosition(V3._w||(V3._w=new THREE.Vector3())); V3.smoke.push({x:w.x,z:w.z,y:w.y,t:0,sz:rn<1.4?0.3:0.15,col:rn<1.4?'#7ad62a':'#4a5a3a'}); } });
  /* roots: they step in pairs as she walks (fast in a charge, low and dragging when she flees), dig in when she is rooted */
  const mk=mv?1:0, p2=ph*(charge?1.6:1);
  U.roots.forEach((r,i)=>{ const p=p2*0.5+(i%2)*Math.PI+(i>>1)*0.4, lift=Math.max(0,Math.sin(p))*0.3*mk*(flee?0.4:1);
    r.yawG.rotation.y=-r.a+Math.sin(p)*0.15*mk; r.hip.rotation.z=1.0+lift+U.rootK*0.06-(flee?0.2:0); r.knee.rotation.z=-1.3-lift*0.6-U.rootK*0.1; r.foot.scale.setScalar(1+0.5*U.rootK); });
  U.trail.forEach((segs,k)=>segs.forEach((s,j)=>{ if(j) s.rotation.y=Math.sin(T*(mv?3:1.6)-j*0.8+k)*0.12; }));
  /* burrowing: she sinks into the ground; breaking out: she rises out of it */
  if(S.burrow){ const k=clamp((d.burrowTime-S.burrow.t)/0.9,0,1); dy-=k*3.2; U.heart.rotation.z=Math.sin(T*20)*0.08*k; }
  else if(S.calmAfter>d.burrowCalm-0.8){ const k=(S.calmAfter-(d.burrowCalm-0.8))/0.8; dy-=k*3; U.heart.rotation.z=Math.sin(T*20)*0.06*k; }
  return dy; }
/* the grazer: grazes with its head down and its jaw chewing, lifts its head and pricks its ears when something walks near,
   twitches an ear now and then, and gallops (front legs together, then the back ones, the body rocking) when it flees */
function v3PoseGrazer(e,U,T,mv){
  const flee=e.fleeT>0;
  if(U.alertT==null||T>U.alertT){ U.alertT=T+0.4; U.alert=G.ents.some(o=>!o.dead&&o.kind==='unit'&&o.faction!=='wild'&&o.faction!=='none'&&Math.abs(o.x-e.x)<5*TILE&&Math.abs(o.y-e.y)<5*TILE); }
  const up=flee||(U.alert&&!(e.pet&&e.pet.mode==='graze')), graze=!up&&!mv&&Math.sin(T*0.3+e.id*1.7)>-0.3, nw=up?-0.95:graze?0.55:-0.6, hw=graze?1.0:0.6;
  U.neck.rotation.x+=(nw-U.neck.rotation.x)*0.06; U.head.rotation.x+=(hw-U.head.rotation.x)*0.06;
  U.jaw.rotation.x=graze&&U.neck.rotation.x>0.3?Math.max(0,Math.sin(T*7+e.id))*0.35:0;
  U.ears.forEach((r,i)=>{ const s=-Math.sign(r.userData.bz), tw=Math.sin(T*1.3+e.id*3+i*2)>0.97?0.5:0; r.rotation.z=r.userData.bz+s*((up?0.7:0)+tw); });
  if(flee&&mv){ const p=T*16+e.id; U.legs.forEach((l,i)=>{ l.rotation.x=(l.userData.bx||0)+(i<2?1:-1)*Math.sin(p)*0.75; l.userData.knee.rotation.x=Math.max(0,Math.sin(p+(i<2?0:Math.PI)))*0.8; }); U.torso.rotation.x=Math.sin(p)*0.08; }
  else U.torso.rotation.x*=0.85; }
