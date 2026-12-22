'use strict';
/* ---------- 33h. Pepper's extras in 3D (Dec 2026, 09d-pepper.js) ----------
   What he carries (wrench, scrap), his purple hooves, the lamp on his collar, sitting and howling, strutting, shaking his head. Called at the end of v3PetTricks (33a);
   returns how far he is moved up or down. */
function v3PepperKit(U){ const K=U.pep={}, mouth=()=>{ const s=grp(0,-0.075,0.235); U.head.add(s); return s; }, st=shiny('#c9d2dc'), dk=mat('#5d6772');
  const w=K.wrench=mouth(); w.add(rotZ(cyl(st,0.017,0.24,0.017,0,0,0),Math.PI/2)); for(const k of [-1,1]){ w.add(ball(st,0.034,0.022,0.034,k*0.13,0,0)); for(const q of [-1,1]) w.add(box(st,0.05,0.022,0.018,k*0.165,0,q*0.024)); }
  const s=K.scrap=mouth(); s.add(box(dk,0.13,0.07,0.09,0,0,0)); s.add(rotZ(cyl(mat('#c98a3a'),0.02,0.2,0.02,0.02,0.03,0.01),1.1)); s.add(box(mat('#8d99a6'),0.07,0.09,0.03,-0.05,0.02,0.03));
  K.hoof=U.legs.map(l=>{ const h=new THREE.Mesh(GEO.pepHoof||(GEO.pepHoof=new THREE.CylinderGeometry(0.062,0.07,0.085,12)),mat('#9a62d0')); h.position.set(0,-0.215,0.01); l.userData.knee.add(h); return h; });
  const L=K.lamp=grp(0,-0.115,0.1); L.add(box(mat('#3a3f46'),0.05,0.03,0.05,0,0.03,0)); L.add(ball(glow('#ffe9b0'),0.036,0.036,0.036,0,-0.005,0)); U.neck.add(L); return K; }
function v3Pepper(e,g,U,T){ if(!e.calf||!U.legs||!U.head) return 0; const K=U.pep||v3PepperKit(U), ease=(n,w,r)=>U[n]=(U[n]||0)+(w-(U[n]||0))*r, mix=(a,b,k)=>a+(b-a)*k, N=U.neck.rotation, H=U.head.rotation; let y=0;
  K.wrench.visible=!!e.loot&&e.loot.k==='wrench'; K.scrap.visible=!!e.loot&&e.loot.k==='scrap'; K.lamp.visible=pepperLit(e);
  const hf=e.hoof||0; K.hoof.forEach(h=>{ h.visible=hf>0.12; h.scale.set(1,0.5+0.5*hf,1); });
  const S=ease('kSit',e.sit?1:0,0.12), R=ease('kStrut',e.strut?1:0,0.15), sh=bullMove(e.shakeAt,0.9), dig=e.act&&e.act.step==='dig';
  if(S>0.01){ U.torso.rotation.x=mix(U.torso.rotation.x,-0.62,S); y-=0.13*S; N.x=mix(N.x,-0.35-0.2*(U.kOpen||0),S); H.x=mix(H.x,-0.05-0.35*(U.kOpen||0),S);   /* on its behind, front legs straight, nose to the sky */
    U.legs.forEach((l,i)=>{ l.rotation.x=mix(l.rotation.x,i<2?0.55:-0.75,S); l.userData.knee.rotation.x=mix(l.userData.knee.rotation.x,i<2?0:1.55,S); }); U.jaw.rotation.x=mix(U.jaw.rotation.x,0.75*(U.kOpen||0),S); U.tail.rotation.y=Math.sin(T*5)*0.5*S; U.pepOn=true; }
  if(R>0.01){ const p=T*7; N.x=mix(N.x,-1.0,R); H.x=mix(H.x,0.75,R); y+=Math.abs(Math.sin(p))*0.035*R; U.legs.forEach((l,i)=>{ const q=Math.sin(p+(i===0||i===3?0:Math.PI)); l.rotation.x=mix(l.rotation.x,(l.userData.bx||0)-Math.max(0,q)*0.75+Math.min(0,q)*-0.3,R); l.userData.knee.rotation.x=mix(l.userData.knee.rotation.x,Math.max(0,q)*1.1,R); }); U.tail.rotation.x=mix(U.tail.rotation.x,0.9,R); U.tail.rotation.y=Math.sin(T*8)*0.6*R; U.pepOn=true; }
  if(sh>0){ H.z=Math.sin(T*38)*0.4*sh; H.y=Math.sin(T*38+1)*0.25*sh; U.torso.rotation.z=Math.sin(T*34)*0.09*sh; U.ears.forEach((r,i)=>{ r.rotation.z=r.userData.bz+Math.sin(T*34+i*2)*0.6*sh; }); U.pepOn=true; }
  if(dig){ U.torso.rotation.x=0.16; for(const i of [0,1]){ const q=Math.sin(T*20+i*Math.PI); U.legs[i].rotation.x=(U.legs[i].userData.bx||0)-0.35+0.5*q; U.legs[i].userData.knee.rotation.x=0.55-0.35*q; } U.tail.rotation.y=Math.sin(T*16)*0.7; U.pepOn=true; }
  if(U.pepOn&&S<=0.01&&R<=0.01&&!(sh>0)&&!dig){ U.pepOn=false; H.z=0; H.y=0; U.torso.rotation.z=0; U.torso.rotation.x=0; U.tail.rotation.x=0; U.tail.rotation.y=0; U.legs.forEach(l=>{ l.userData.knee.rotation.x=0; }); }
  return y; }
