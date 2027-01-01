'use strict';
/* ---------- 3D view: buildings and things on the ground (Sentry Gun, Command Post, barricade, crates, hives, the crashed Osprey, membrane, the Seed, relics, the dropship, a hive's death) ----------
   Part of the 3D view: settings, setup, terrain and the frame are in 33-view3d.js; this file only builds and poses models.
   Split out of 33-view3d.js in Dec 2026; plain globals as before, loaded right after it (see index.html). */
/* ---------- the Sentry Gun (Nov 2026): a tripod with knees, foot plates and ground spikes, an ammo/battery box with a cable, a slewing ring,
   an armoured turret (slanted plates, rivets, hazard stripe, LC stencil), one heavy barrel with a perforated cooling jacket and a muzzle brake,
   an ammo drum with a belt, a sensor head with a red lens, a radar dish and an antenna.
   Moves: unfolds when set up and folds when packed (legs out, turret rises, barrel swings up), recoil, muzzle flash and casings flying out,
   scans slowly with no target, the dish turns; below plateAt a side plate flies off, below smokeAt it sparks and smokes. ---------- */
const SENTRY3D = { camo:true, camoSpan:0.42, size:1.15, scan:0.7, scanSpeed:0.55, scanDelay:2, recoil:0.07, flash:1, casings:true, plateAt:0.5, smokeAt:0.25, smoke:5, sparks:4 };
function v3SentryTex(kind){ const k='sentryTex'+kind+(kind==='lc'&&SENTRY3D.camo?'C':''); if(MAT[k]) return MAT[k];
  const c=document.createElement('canvas'), x=c.getContext('2d',CPU2D);
  if(kind==='jacket'){ c.width=64; c.height=64; x.fillStyle='#363c45'; x.fillRect(0,0,64,64); x.fillStyle='#0b0c0e';
    for(let j=0;j<6;j++) for(let i=0;i<8;i++){ x.beginPath(); x.arc(4+i*8,5+j*10+(i%2)*5,2.3,0,7); x.fill(); }
    const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(2,1); return MAT[k]=v3Fogify(new THREE.MeshLambertMaterial({ map:t })); }
  /* 'lc': a worn plate with the Lunar Corps stencil */
  c.width=128; c.height=64; x.fillStyle='#323944'; x.fillRect(0,0,128,64); if(SENTRY3D.camo) v3Camo(x,128,64,14,14,CAMO_CORPS,79);   /* the camo cells as big as on the rest of the gun */
  for(let i=0;i<40;i++){ x.fillStyle=`rgba(${i%2?20:90},${i%2?22:96},${i%2?26:106},.35)`; x.fillRect(hash2(i,1,3)*128,hash2(i,2,3)*64,2+hash2(i,3,3)*10,1); }   /* scratches and grime */
  x.save(); x.globalAlpha=0.7; x.fillStyle='#b9c0c8'; x.font='bold 40px Impact, "Arial Black", sans-serif'; x.textAlign='center'; x.textBaseline='middle'; if(SENTRY3D.camo){ x.globalAlpha=0.9; x.strokeStyle='#1a1f26'; x.lineWidth=5; x.strokeText('LC',64,34); } x.fillText('LC',64,34); x.restore();   /* on camo: a dark edge so the stencil still reads */
  x.globalCompositeOperation='destination-out'; x.fillStyle='#000'; x.fillRect(52,14,2,40); x.fillRect(76,14,2,40); x.globalCompositeOperation='source-over';   /* stencil bridges */
  x.fillStyle='rgba(185,192,200,.55)'; x.fillRect(6,6,116,1); x.fillRect(6,57,116,1);
  const t=new THREE.CanvasTexture(c); t.anisotropy=4; return MAT[k]=v3Fogify(new THREE.MeshLambertMaterial({ map:t })); }
/* the Sentry Gun's camouflage (Nov 2026): the dropship's pixel pattern and colours. Camo parts get their own geometry with uvs in
   model units, so the cells are the same size on a big plate and a thin leg (SENTRY3D.camoSpan = model units per tile). */
function v3SentryCamo(){ if(MAT.sentryCamo) return MAT.sentryCamo; const c=document.createElement('canvas'); c.width=c.height=256; const x=c.getContext('2d',CPU2D);
  v3Camo(x,256,256,16,16,CAMO_CORPS,73);
  const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=4; t.magFilter=THREE.NearestFilter; return MAT.sentryCamo=v3Fogify(new THREE.MeshLambertMaterial({ map:t })); }
function v3CamoUv(g,faces){ const uv=g.attributes.uv, idx=g.index, sp=SENTRY3D.camoSpan;
  g.groups.forEach((gr,gi)=>{ const [su,sv]=faces(gi), ou=hash2(gi,su*97|0,11), ov=hash2(gi,sv*89|0,12), done=new Set();
    for(let i=gr.start;i<gr.start+gr.count;i++){ const v=idx?idx.getX(i):i; if(done.has(v)) continue; done.add(v); uv.setXY(v,uv.getX(v)*su/sp+ou,uv.getY(v)*sv/sp+ov); } });
  uv.needsUpdate=true; return g; }
function camoBox(m,w,h,d,x,y,z){ const k='cbox'+[w,h,d].join(','), g=GEO[k]||(GEO[k]=v3CamoUv(new THREE.BoxGeometry(w,h,d),i=>i<2?[d,h]:i<4?[w,d]:[w,h]));
  const o=new THREE.Mesh(g,m); o.position.set(x,y,z); o.castShadow=true; return o; }
function camoCyl(m,r,h,x,y,z){ const k='ccyl'+r+','+h, g=GEO[k]||(GEO[k]=v3CamoUv(new THREE.CylinderGeometry(r,r,h,12),i=>i===0?[2*Math.PI*r,h]:[2*r,2*r]));
  const o=new THREE.Mesh(g,m); o.position.set(x,y,z); o.castShadow=true; return o; }
function v3Sentry(e){
  const g=new THREE.Group(), U=g.userData; U.own=[]; GEO.plane=GEO.plane||new THREE.PlaneGeometry(1,1);
  const cm=SENTRY3D.camo, hull=cm?v3SentryCamo():mat('#262c34'), plate=cm?hull:mat('#313843'), cbox=cm?camoBox:box, ccyl=cm?((m,w,h,d,x,y,z)=>camoCyl(m,w,h,x,y,z)):cyl, dark=mat('#121418'), gunM=shiny('#363c45',{ specular:0x4a505a, shininess:45 }), yel=mat('#8a6d22'),
        brass=shiny('#7a5d1e',{ specular:0x665533, shininess:55 }), rub=mat('#0a0b0c'), lc=v3SentryTex('lc');
  const S=grp(); S.scale.setScalar(SENTRY3D.size); g.add(S); U.S=S;
  const L=0.6; U.L=L;
  /* the ammo/battery box on the ground between two legs, a cable up to the hub */
  const ba=Math.PI+Math.PI/3, B=grp(Math.sin(ba)*0.34,0,Math.cos(ba)*0.34); B.rotation.y=ba; S.add(B);
  B.add(cbox(plate,0.24,0.14,0.16,0,0.07,0)); B.add(box(dark,0.25,0.02,0.17,0,0.145,0)); B.add(box(yel,0.245,0.025,0.165,0,0.1,0));
  B.add(box(dark,0.1,0.02,0.02,0,0.165,0)); B.add(box(glow('#5fe3b0'),0.02,0.02,0.01,0.08,0.12,0.083)); for(const k of [-1,1]) B.add(box(dark,0.02,0.1,0.17,k*0.12,0.07,0));
  const bw=new THREE.Vector3(Math.sin(ba)*0.34,0.15,Math.cos(ba)*0.34), V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const cg=v3Tube([bw,V(bw.x*0.75,0.24,bw.z*0.75),V(bw.x*0.3,0.3,bw.z*0.3),V(0,0.4,0)],0.014,0.014,10,5); U.own.push(cg);
  U.cable=new THREE.Mesh(cg,rub); U.cable.castShadow=true; S.add(U.cable);
  /* the hub: legs hang from it, the slewing ring and turret sit on it (its height follows the legs) */
  const hub=grp(0,0.45,0); S.add(hub); U.hub=hub;
  hub.add(cyl(dark,0.1,0.14,0.1,0,0.0,0)); hub.add(ccyl(hull,0.17,0.05,0.17,0,0.08,0)); hub.add(part(GEO.torus,gunM,0.17,0.5,0.17,0,0.08,0));
  for(let i=0;i<8;i++){ const a=i/8*Math.PI*2; hub.add(ball(dark,0.012,0.012,0.012,Math.sin(a)*0.15,0.106,Math.cos(a)*0.15)); }   /* bolts on the ring */
  U.legs=[];
  for(let i=0;i<3;i++){ const r=grp(); r.rotation.y=Math.PI+i*2*Math.PI/3; hub.add(r); r.add(box(dark,0.07,0.06,0.09,0,-0.02,0.07));
    const h=grp(0,-0.02,0.1); r.add(h);
    h.add(cbox(hull,0.06,L*0.55,0.07,0,-L*0.275,0)); h.add(ball(dark,0.045,0.045,0.045,0,-L*0.55,0)); h.add(box(dark,0.045,L*0.47,0.05,0,-L*0.77,0));
    h.add(cyl(gunM,0.014,L*0.45,0.014,0,-L*0.3,-0.05)); h.add(box(yel,0.062,0.03,0.072,0,-L*0.12,0));   /* hydraulic piston, a yellow band */
    const f=grp(0,-L,0); h.add(f); f.add(cyl(dark,0.075,0.025,0.075,0,0.012,0)); f.add(rotX(part(GEO.cone,gunM,0.022,0.09,0.022,0,-0.035,0),Math.PI));
    U.legs.push({ h, f }); }
  /* the turret: forward is +z */
  const T=grp(0,0.11,0); hub.add(T); U.turret=T;
  T.add(box(dark,0.3,0.04,0.34,0,0.02,0)); T.add(cbox(hull,0.3,0.22,0.36,0,0.14,0));
  const gl=cbox(plate,0.32,0.17,0.05,0,0.16,0.19); gl.rotation.x=-0.55; T.add(gl);   /* slanted front plate */
  const top=grp(0,0.26,-0.02); top.add(cbox(plate,0.31,0.03,0.3,0,0,0)); const tl=new THREE.Mesh(GEO.plane,lc); tl.scale.set(0.24,0.12,1); tl.rotation.x=-Math.PI/2; tl.position.set(0,0.016,-0.05); top.add(tl); T.add(top);
  const side=(k)=>{ const p=grp(k*0.165,0.14,0); p.add(cbox(plate,0.03,0.2,0.32,0,0,0)); p.rotation.z=-k*0.1;
    for(const [yy,zz] of [[0.08,0.13],[0.08,-0.13],[-0.08,0.13],[-0.08,-0.13]]) p.add(ball(dark,0.012,0.012,0.012,k*0.016,yy,zz));
    const s=new THREE.Mesh(GEO.plane,lc); s.scale.set(0.24,0.12,1); s.rotation.y=k*Math.PI/2; s.position.set(k*0.016,0,-0.02); p.add(s); T.add(p); return p; };
  U.plate=side(-1); side(1);
  for(let i=0;i<6;i++) T.add(box(i%2?dark:yel,0.05,0.045,0.012,-0.125+i*0.05,0.08,-0.183));   /* hazard stripe on the back */
  for(const k of [-1,1]) T.add(box(dark,0.02,0.02,0.1,k*0.1,0.1,-0.2));   /* grab handles */
  /* the gun */
  const gn=grp(0,0.13,0.17); T.add(gn); U.gun=gn; U.gz=0.17;
  gn.add(box(dark,0.11,0.11,0.16,0,0,0.02)); gn.add(cbox(hull,0.115,0.04,0.1,0,0.06,0.0));
  gn.add(rotX(cyl(v3SentryTex('jacket'),0.048,0.32,0.048,0,0,0.26),Math.PI/2)); gn.add(rotX(cyl(dark,0.052,0.02,0.052,0,0,0.11),Math.PI/2)); gn.add(rotX(cyl(dark,0.052,0.02,0.052,0,0,0.42),Math.PI/2));
  gn.add(rotX(cyl(gunM,0.024,0.18,0.024,0,0,0.5),Math.PI/2));
  gn.add(box(dark,0.075,0.055,0.1,0,0,0.62)); for(const k of [-1,1]) gn.add(box(rub,0.077,0.012,0.012,0,k*0.012,0.6+k*0.02));   /* muzzle brake with slots */
  U.muzzle=grp(0,0,0.68); gn.add(U.muzzle); U.port=grp(0.06,0.02,0.04); gn.add(U.port);
  /* ammo drum on the right with the belt running into the gun */
  const dr=grp(0.25,0.13,0.0); T.add(dr); dr.add(rotZ(ccyl(hull,0.11,0.1,0.11,0,0,0),Math.PI/2)); dr.add(rotZ(cyl(dark,0.08,0.104,0.08,0,0,0),Math.PI/2)); dr.add(rotZ(part(GEO.torus,gunM,0.11,0.6,0.11,0.05,0,0),Math.PI/2));
  for(let i=0;i<7;i++){ const t=i/6, x=0.24-t*0.18, y=0.24+Math.sin(t*Math.PI)*0.04-t*0.02, z=0.05+t*0.11; const l=box(brass,0.022,0.012,0.04,x,y,z); l.rotation.y=0.6; T.add(l); }
  /* sensor head with the red lens, radar dish, antenna */
  const sh=grp(-0.1,0.31,0.11); T.add(sh); sh.add(box(dark,0.1,0.075,0.09,0,0,0)); sh.add(cbox(hull,0.11,0.015,0.11,0,0.044,0.01));
  U.lens=ball(glow('#ff3b2f'),0.026,0.026,0.012,0,0,0.047); sh.add(U.lens); sh.add(rotX(part(GEO.torus,gunM,0.03,0.4,0.03,0,0,0.046),Math.PI/2));
  U.ext=[];
  const dm=grp(0.07,0.275,-0.11); T.add(dm); dm.add(cyl(gunM,0.012,0.07,0.012,0,0.035,0)); U.dish=grp(0,0.075,0); dm.add(U.dish);
  const dish=part(GEO.half,gunM,0.075,0.025,0.075,0,0,0); dish.rotation.x=-1.25; U.dish.add(dish); U.dish.add(cyl(dark,0.006,0.06,0.006,0,0.02,0.02)); U.ext.push(dm);
  const an=grp(-0.12,0.275,-0.15); T.add(an); an.add(cyl(dark,0.007,0.34,0.007,0,0.17,0)); U.blink=ball(glow('#ff5a4f'),0.016,0.016,0.016,0,0.345,0); an.add(U.blink); U.ext.push(an);
  U.sentry=true; U.top=1.0*SENTRY3D.size; U.dishA=0; return g; }
/* u: 0 folded … 1 unfolded */
function v3PoseSentry(e,U,T){ const C=SENTRY3D;
  let u=1; if(e.built){ if(e.unfoldT>0) u=1-e.unfoldT/(ANIM.unfold||1); else if(e.packing>0&&e.packing<1) u=1-e.packing; }
  u=clamp(u,0,1); const s=u*u*(3-2*u), lu=clamp(s/0.6,0,1), gu=clamp((s-0.5)/0.5,0,1), sp=1.45+(0.72-1.45)*lu;
  U.hub.position.y=U.L*Math.cos(sp)+0.025;
  for(const l of U.legs){ l.h.rotation.x=-sp; l.f.rotation.x=sp; }
  U.cable.visible=u>=1; for(const o of U.ext) o.visible=gu>0.8;
  const dt=Math.min(0.1,Math.max(0,T-(U.lt??T))); U.lt=T;
  /* aim, or scan slowly with nothing to shoot at */
  const tg=e.target&&!e.target.dead; if(tg) U.aimT=T; const idle=T-(U.aimT??-99)>C.scanDelay&&u>=1;
  U.scanW=(U.scanW||0)+((idle?1:0)-(U.scanW||0))*Math.min(1,dt*1.5);
  const a=e.angle??-Math.PI/2; U.turret.rotation.y=Math.atan2(Math.cos(a),Math.sin(a))+U.scanW*Math.sin(T*C.scanSpeed+e.id)*C.scan;
  U.dishA+=dt*(idle?1.6:4.5); U.dish.rotation.y=U.dishA;
  /* barrel: hangs down while folded; recoil; a new shot flashes and throws a casing */
  const rc=e.recoil>0?e.recoil/0.08:0; U.gun.rotation.x=(1-gu)*0.9; U.gun.position.z=U.gz-C.recoil*rc;
  if(e.recoil>(U.lastRc||0)+0.005){ U.flashT=0.06; U.shot=true; } U.lastRc=e.recoil>0?e.recoil:0;
  U.lens.scale.set(0.026*(tg?1.35:1)*(0.85+0.15*Math.sin(T*(tg?9:3)+e.id)),0.026*(tg?1.35:1)*(0.85+0.15*Math.sin(T*(tg?9:3)+e.id)),0.012);
  /* damage */
  const f=e.hp/e.maxHp, gone=e.built&&f<C.plateAt;
  if(U.plateGone==null) U.plateGone=gone;
  else if(gone&&!U.plateGone){ U.plateGone=true; U.fly=true; }
  else if(!gone&&U.plateGone&&f>=C.plateAt) U.plateGone=false;
  U.plate.visible=!U.plateGone; U.burning=e.built&&f<C.smokeAt; }
function v3SentryFx(now,dt,put,lights){ const C=SENTRY3D, w=V3._sw||(V3._sw=new THREE.Vector3()), w2=V3._sw2||(V3._sw2=new THREE.Vector3());
  V3.bits=V3.bits||[]; V3.sparks=V3.sparks||[];
  for(const [e,g] of V3.objs){ const U=g.userData; if(!U.sentry||!g.visible) continue;
    if(U.flashT>0){ U.flashT-=dt; U.muzzle.getWorldPosition(w); if(C.flash>0){ put(w.x,w.y,w.z,0.38*C.flash*(0.8+Math.random()*0.4),'#fff3c4',1); put(w.x,w.y,w.z,0.7*C.flash,'#ffb347',0.45); }
      if(ANIM.muzzleLight&&C.flash>0) lights.push({ x:w.x, y:w.y+0.2, z:w.z, i:1.6*C.flash, c:0xffc070, d:3.5 }); }
    if(U.shot){ U.shot=false; if(C.casings&&V3.bits.length<40){ U.port.getWorldPosition(w); const r=U.turret.getWorldQuaternion(new THREE.Quaternion()), side=new THREE.Vector3(1,0,0).applyQuaternion(r);
        const o=cyl(MAT.sentryBrass||(MAT.sentryBrass=shiny('#b08a2c',{ specular:0x998855, shininess:60 })),0.014,0.045,0.014,w.x,w.y,w.z); V3.g.add(o);
        V3.bits.push({ o, vx:side.x*rand(1.0,1.6), vy:rand(1.4,2.0), vz:side.z*rand(1.0,1.6), sx:rand(10,20), sz:rand(5,12), t:0, life:2, fade:0 }); } }
    if(U.fly){ U.fly=false; U.plate.getWorldPosition(w); U.plate.getWorldQuaternion(V3._sq||(V3._sq=new THREE.Quaternion()));
      const o=SENTRY3D.camo?camoBox(v3SentryCamo(),0.035,0.23,0.37,w.x,w.y,w.z):box(mat('#313843'),0.035,0.23,0.37,w.x,w.y,w.z); o.quaternion.copy(V3._sq); V3.g.add(o); const side=new THREE.Vector3(-1,0,0).applyQuaternion(V3._sq);
      V3.bits.push({ o, vx:side.x*rand(1.5,2.2), vy:rand(2.2,3), vz:side.z*rand(1.5,2.2), sx:rand(4,8), sz:rand(2,5), t:0, life:6, fade:1.5, flat:true });
      for(let i=0;i<8;i++) V3.sparks.push({ x:w.x, y:w.y, z:w.z, vx:rand(-0.8,0.8), vy:rand(0.6,1.6), vz:rand(-0.8,0.8), t:0, life:rand(0.4,0.9), col:pick(['#ffd23f','#fff3c4','#ff8a2a']) }); }
    if(U.burning){ U.acc=(U.acc||0)+dt*C.smoke; U.sacc=(U.sacc||0)+dt*C.sparks; U.turret.getWorldPosition(w2);
      while(U.acc>=1){ U.acc--; V3.smoke.push({ x:w2.x+rand(-0.1,0.1), y:w2.y+0.25, z:w2.z+rand(-0.1,0.1), t:0, sz:rand(0.6,0.85), col:pick(['#1d1b1a','#2a2725','#3a3633']), a:0.8, rise:1.6, life:rand(2,3) }); }
      while(U.sacc>=1){ U.sacc--; V3.sparks.push({ x:w2.x+rand(-0.15,0.15), y:w2.y+0.2, z:w2.z+rand(-0.15,0.15), vx:rand(-0.6,0.6), vy:rand(0.5,1.3), vz:rand(-0.6,0.6), t:0, life:rand(0.3,0.7), col:pick(['#fff3c4','#ffd23f','#9fd3ff']) }); }
      if(Math.random()<dt*3) lights.push({ x:w2.x, y:w2.y+0.4, z:w2.z, i:0.8, c:0x9fd3ff, d:2 }); } }
  for(const b of V3.bits){ b.t+=dt; const o=b.o; if(!b.rest){ b.vy-=4.5*dt; o.position.x+=b.vx*dt; o.position.y+=b.vy*dt; o.position.z+=b.vz*dt; o.rotation.x+=b.sx*dt; o.rotation.z+=b.sz*dt;
      const gy=v3H(o.position.x,o.position.z)+(b.flat?0.02:0.01); if(o.position.y<=gy&&b.vy<0){ if(!b.flat){ b.t=b.life; continue; }   /* a casing is gone once it reaches the ground */
        o.position.y=gy; b.vy*=-0.3; b.vx*=0.5; b.vz*=0.5; b.sx*=0.5; b.sz*=0.5;
        if(Math.abs(b.vy)<0.4){ b.rest=true; o.rotation.set(0,o.rotation.y,Math.PI/2); } } }   /* a plate lies on its face */
    if(b.fade&&b.t>b.life-b.fade) o.position.y-=dt*0.02/b.fade; }   /* sinks into the dust before it goes */
  for(const b of V3.bits) if(b.t>=b.life) V3.g.remove(b.o);
  V3.bits=V3.bits.filter(b=>b.t<b.life); }

/* ---------- the Command Post (Nov 2026): a two-storey steel block in the style of the barricade ----------
   A dark foot painted all round with black/yellow hazard stripes; riveted plate walls with a hazard band along their top edges and on
   the rim of each roof (painted on canvas: one box per storey); angle irons with bolt heads on the corners; a sloping control
   console on the front (screen, gauges, keys, lamps that blink); louvred vent grilles on the sides and back; a roof fan that turns;
   pipes up the right side and along the back with flanges, brackets and a red valve wheel; the dome, a window slit and the antenna
   with its red blinking light.
   Two searchlights on the front corners: in dark missions they throw a beam that sweeps slowly over the ground and light it.
   Damage (as the Sentry Gun): below HQ3D.plateAt a riveted cover plate flies off the left wall (wires behind it) and a pipe joint
   leaks steam; below HQ3D.smokeAt it smokes from the roof and sparks from the hole, the screen and the searchlights flicker.
   Repaired above it: whole again. */
const HQ3D = { lamps:1, reach:4.2, sweep:0.45, sweepSpeed:0.35, light:1.6, beam:0.6, fan:4, plateAt:0.5, steam:7, smokeAt:0.25, smoke:5, sparks:4 };
function v3HqTex(kind){ const k='hqTex'+kind; if(MAT[k]) return MAT[k];
  const W=256, H=kind==='top'?256:kind==='upper'?88:kind==='foot'?24:kind==='console'?128:82, c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d',CPU2D);
  const rivet=(cx,cy,r=2.6)=>{ x.fillStyle='rgba(0,0,0,.45)'; x.beginPath(); x.arc(cx+0.8,cy+1,r,0,7); x.fill(); x.fillStyle='#9097a3'; x.beginPath(); x.arc(cx,cy,r,0,7); x.fill();
    x.fillStyle='#c9ced6'; x.beginPath(); x.arc(cx-0.8,cy-0.8,r*0.45,0,7); x.fill(); };
  const stripes=(y0,h,step=16)=>{ x.save(); x.beginPath(); x.rect(0,y0,W,h); x.clip(); x.fillStyle='#f2c230'; x.fillRect(0,y0,W,h); x.fillStyle='#17171a';
    for(let i=-4;i<W/step+4;i++){ x.beginPath(); x.moveTo(i*step,y0+h); x.lineTo(i*step+step/2,y0+h); x.lineTo(i*step+step/2+h,y0); x.lineTo(i*step+h,y0); x.fill(); } x.restore(); };
  const steel=(s)=>{ x.fillStyle='#646b78'; x.fillRect(0,0,W,H); for(let i=0;i<420;i++){ x.fillStyle=i%2?'rgba(255,255,255,.05)':'rgba(0,0,0,.07)'; x.fillRect(hash2(i,1,s)*W,hash2(i,2,s)*H,2+hash2(i,3,s)*6,1); } };
  if(kind==='foot'){ stripes(0,H,20); x.fillStyle='rgba(0,0,0,.35)'; x.fillRect(0,H-3,W,3); x.fillStyle='rgba(0,0,0,.5)'; x.fillRect(0,0,W,2); }
  else if(kind==='side'||kind==='upper'){   /* a wall: hazard band along the top, riveted seams, two plate seams with rivet columns, grime at the foot */
    const up=kind==='upper', bt=3, bh=up?13:15, s=up?11:12; steel(s);
    stripes(bt,bh); x.fillStyle='#2b2e35'; x.fillRect(0,0,W,bt); x.fillRect(0,bt+bh,W,2); x.fillStyle='rgba(255,255,255,.18)'; x.fillRect(0,bt+bh+2,W,1);
    for(const sx of [W/3,2*W/3]){ x.fillStyle='#454a54'; x.fillRect(sx-1,bt+bh+2,2,H); x.fillStyle='rgba(255,255,255,.12)'; x.fillRect(sx+1,bt+bh+2,1,H);
      for(let y=bt+bh+10;y<H-6;y+=11){ rivet(sx-5,y,2); rivet(sx+5,y,2); } }
    for(let i=0;i<16;i++){ rivet(8+i*16,bt+bh+7,2.2); rivet(8+i*16,H-6,2.2); }
    x.fillStyle='rgba(0,0,0,.2)'; x.fillRect(0,H-4,W,4);
    for(let i=0;i<9;i++){ x.fillStyle='rgba(70,45,25,.25)'; x.fillRect(hash2(i,4,s)*W,bt+bh+3,2,6+hash2(i,5,s)*24); }   /* rust runs from the band */
    if(!up){ x.save(); x.globalAlpha=0.55; x.fillStyle='#c9ced6'; x.font='bold 15px Impact, "Arial Black", sans-serif'; x.textBaseline='middle'; x.fillText('LC  CP-01',W/3+14,H-22); x.restore(); } }
  else if(kind==='top'){   /* a roof: hazard rim, riveted plate grid */
    const b=18; stripes(0,H,22); x.fillStyle='#2b2e35'; x.fillRect(b-3,b-3,W-2*b+6,H-2*b+6); x.fillStyle='#6c7381'; x.fillRect(b,b,W-2*b,H-2*b);
    for(let i=0;i<300;i++){ x.fillStyle=i%2?'rgba(255,255,255,.04)':'rgba(0,0,0,.06)'; x.fillRect(b+hash2(i,1,21)*(W-2*b),b+hash2(i,2,21)*(H-2*b),2+hash2(i,3,21)*6,1); }
    for(const p of [W/3,2*W/3]){ x.fillStyle='#4a505b'; x.fillRect(p-1,b,2,H-2*b); x.fillRect(b,p-1,W-2*b,2); }
    for(let i=0;i<12;i++){ const p=b+8+i*((W-2*b-16)/11); rivet(p,b+7); rivet(p,H-b-7); rivet(b+7,p); rivet(W-b-7,p); } }
  else {   /* the console face: a screen, two gauges, rows of keys, a hazard strip along the bottom */
    x.fillStyle='#2a2f38'; x.fillRect(0,0,W,H); x.fillStyle='#1a1d23'; x.fillRect(4,4,W-8,H-8);
    x.fillStyle='#0b1a12'; x.fillRect(12,12,104,62); x.strokeStyle='#59616f'; x.lineWidth=2; x.strokeRect(11,11,106,64);
    x.fillStyle='#5fe3b0'; for(let i=0;i<6;i++) x.fillRect(18,20+i*9,20+hash2(i,7,3)*70,3);
    for(const [gx,gy] of [[146,40],[200,40]]){ x.fillStyle='#d8dccf'; x.beginPath(); x.arc(gx,gy,20,0,7); x.fill(); x.strokeStyle='#17171a'; x.lineWidth=3; x.stroke();
      x.lineWidth=1; for(let a=0;a<9;a++){ const t=Math.PI*0.8+a*Math.PI*1.4/8; x.beginPath(); x.moveTo(gx+Math.cos(t)*14,gy+Math.sin(t)*14); x.lineTo(gx+Math.cos(t)*18,gy+Math.sin(t)*18); x.stroke(); }
      x.strokeStyle='#d0563c'; x.lineWidth=2; x.beginPath(); x.moveTo(gx,gy); const t=Math.PI*(1.1+hash2(gx,1,2)*0.9); x.lineTo(gx+Math.cos(t)*15,gy+Math.sin(t)*15); x.stroke(); }
    for(let r=0;r<2;r++) for(let i=0;i<14;i++){ x.fillStyle=['#3d4454','#525c70','#3d4454','#7a5d1e'][(i+r*3)%4]; x.fillRect(12+i*17,84+r*14,13,10); x.fillStyle='rgba(255,255,255,.15)'; x.fillRect(12+i*17,84+r*14,13,2); }
    x.save(); x.beginPath(); x.rect(4,H-12,W-8,8); x.clip(); x.fillStyle='#f2c230'; x.fillRect(0,H-12,W,8); x.fillStyle='#17171a'; for(let i=0;i<30;i++){ x.beginPath(); x.moveTo(i*12,H-4); x.lineTo(i*12+6,H-4); x.lineTo(i*12+14,H-12); x.lineTo(i*12+8,H-12); x.fill(); } x.restore(); }
  const tex=new THREE.CanvasTexture(c); tex.anisotropy=4;
  return MAT[k]=v3Fogify(new THREE.MeshLambertMaterial({ map:tex })); }
/* a louvred vent grille, facing +z of its group */
function v3Grille(w,h,dark,frame){ const g=grp(); g.add(box(dark,w,h,0.03,0,0,-0.005)); for(const k of [-1,1]){ g.add(box(frame,w+0.04,0.035,0.05,0,k*(h/2+0.0),0.01)); g.add(box(frame,0.035,h+0.04,0.05,k*(w/2),0,0.01)); }
  const n=Math.max(3,Math.round(h/0.06)); for(let i=0;i<n;i++){ const s=box(frame,w-0.02,0.012,0.045,0,-h/2+(i+0.5)*h/n,0.012); s.rotation.x=0.5; g.add(s); } return g; }
function v3Hq(e){ const g=new THREE.Group(), U=g.userData; U.own=[];
  const dark=mat('#24272e'), iron=mat('#3a3e47'), bolt=shiny('#8c939f',{ specular:0x777777, shininess:40 }), plate=mat('#5a616e'), frame=mat('#4a505b'),
        pipe=shiny('#6d7480',{ specular:0x555555, shininess:35 }), rust=mat('#7a5034'), red=mat('#b8332a'), steel=shiny('#8a95a6'), side=v3HqTex('side'), upper=v3HqTex('upper'), roof=v3HqTex('top'), foot=v3HqTex('foot');
  const V=(x,y,z)=>new THREE.Vector3(x,y,z), tube=(pts,r,m)=>{ const geo=v3Tube(pts,r,r,24,8); U.own.push(geo); const o=new THREE.Mesh(geo,m); o.castShadow=true; g.add(o); return o; };
  /* the foot with its hazard stripes, the two storeys */
  const ft=new THREE.Mesh(GEO.box,[foot,foot,dark,dark,foot,foot]); ft.scale.set(2.8,0.16,2.8); ft.position.y=0.08; ft.receiveShadow=true; g.add(ft);
  const B=1.25, Bh=0.8, b0=0.16, Uw=0.875, Uh=0.6, u0=b0+Bh;
  const lo=new THREE.Mesh(GEO.box,[side,side,roof,dark,side,side]); lo.scale.set(2*B,Bh,2*B); lo.position.y=b0+Bh/2; lo.castShadow=true; lo.receiveShadow=true; g.add(lo);
  const hi=new THREE.Mesh(GEO.box,[upper,upper,roof,dark,upper,upper]); hi.scale.set(2*Uw,Uh,2*Uw); hi.position.y=u0+Uh/2; hi.castShadow=true; hi.receiveShadow=true; g.add(hi);
  const top=u0+Uh;
  /* angle irons on the corners of both storeys, bolted */
  for(const [S,y0,h] of [[B,b0,Bh],[Uw,u0,Uh]]) for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]]){ const cx=sx*(S-0.03), cz=sz*(S-0.03);
    g.add(box(iron,0.09,h+0.04,0.09,cx,y0+h/2+0.01,cz));
    for(let y=y0+0.12;y<y0+h-0.05;y+=0.22){ g.add(part(GEO.ball,bolt,0.028,0.028,0.018,cx,y,sz*(S+0.017))); g.add(part(GEO.ball,bolt,0.018,0.028,0.028,sx*(S+0.017),y,cz)); } }
  /* the control console on the front (+z) */
  const cn=grp(-0.2,b0+0.36,B); g.add(cn);
  cn.add(box(dark,1.2,0.5,0.08,0,0,0.04)); const face=grp(0,0.06,0.16); face.rotation.x=-0.5; cn.add(face);
  face.add(box(plate,1.16,0.5,0.06,0,0,-0.035)); const fm=new THREE.Mesh(GEO.plane||(GEO.plane=new THREE.PlaneGeometry(1,1)),v3HqTex('console')); fm.scale.set(1.08,0.44,1); fm.position.z=0.0; face.add(fm);
  cn.add(box(plate,1.2,0.06,0.24,0,-0.22,0.12)); for(const k of [-1,1]) cn.add(box(iron,0.05,0.5,0.26,k*0.62,0,0.12));
  U.screen=box(glow('#5fe3b0',{ transparent:true, opacity:0.35 }),0.44,0.25,0.01,-0.31,0.07,0.006); face.add(U.screen);
  U.btns=[]; for(let i=0;i<6;i++){ const l=box(glow(['#ff5a4f','#5fe3b0','#ffb347','#9fd3ff','#5fe3b0','#ff5a4f'][i]),0.035,0.025,0.012,0.08+i*0.075,-0.14,0.006); face.add(l); U.btns.push(l); }
  /* the window slit on the upper storey, a door on the right of the console */
  g.add(box(iron,1.0,0.17,0.04,0,u0+0.33,Uw+0.01)); g.add(box(glow('#9fd3ff'),0.9,0.1,0.02,0,u0+0.33,Uw+0.03));
  const dr=grp(0.75,b0,B+0.01); g.add(dr); dr.add(box(iron,0.42,0.62,0.04,0,0.31,0)); dr.add(box(plate,0.36,0.56,0.03,0,0.31,0.02)); dr.add(box(dark,0.04,0.12,0.04,0.13,0.3,0.05));
  for(let i=0;i<5;i++) dr.add(box(i%2?dark:mat('#f2c230'),0.072,0.05,0.035,-0.144+i*0.072,0.66,0.0));   /* a striped lintel */
  /* vent grilles: two on each side of the ground floor, one on the back, one on the right of the upper storey */
  for(const sx of [-1,1]) for(const z of [-0.55,0.45]){ const v=v3Grille(0.5,0.32,dark,frame); v.position.set(sx*(B+0.02),b0+0.4,z); v.rotation.y=sx*Math.PI/2; g.add(v); }
  { const v=v3Grille(0.7,0.3,dark,frame); v.position.set(-0.55,b0+0.42,-B-0.02); v.rotation.y=Math.PI; g.add(v); }
  { const v=v3Grille(0.42,0.26,dark,frame); v.position.set(Uw+0.02,u0+0.3,-0.35); v.rotation.y=Math.PI/2; g.add(v); }
  /* the cover plate on the left of the upper storey (flies off when hurt) and the hole behind it */
  U.hole=grp(-Uw-0.005,u0+0.28,0.25); g.add(U.hole); U.hole.add(box(mat('#0d0e11'),0.02,0.3,0.44,0,0,0));
  for(let i=0;i<4;i++){ const w=box(mat(['#c0231d','#f2c230','#3a7bd5','#5fe3b0'][i]),0.02,0.24-i*0.03,0.018,-0.012,-0.03,-0.14+i*0.09); w.rotation.x=0.3*(i%2?1:-1); U.hole.add(w); }
  U.hole.visible=false;
  U.plate=grp(-Uw-0.02,u0+0.28,0.25); g.add(U.plate); U.plate.add(box(plate,0.03,0.36,0.5,0,0,0));
  for(const [yy,zz] of [[0.14,0.21],[0.14,-0.21],[-0.14,0.21],[-0.14,-0.21],[0.14,0],[-0.14,0]]) U.plate.add(part(GEO.ball,bolt,0.014,0.022,0.022,-0.018,yy,zz));
  /* pipes: two up the right wall and over onto the upper storey, one along the back; flanges, brackets, a valve wheel */
  const px=B+0.08;
  tube([V(px,0.05,0.62),V(px,0.75,0.62),V(px-0.02,1.0,0.62),V(B-0.1,u0+0.08,0.62),V(Uw+0.12,u0+0.12,0.62),V(Uw+0.07,u0+0.25,0.62),V(Uw+0.05,u0+0.45,0.62)],0.05,pipe);
  tube([V(px,0.05,0.36),V(px,0.8,0.36),V(px-0.03,0.98,0.36),V(B-0.15,u0+0.05,0.36),V(Uw+0.1,u0+0.09,0.36),V(Uw+0.04,u0+0.2,0.36)],0.034,rust);
  tube([V(B-0.15,0.05,-B-0.08),V(B-0.15,0.32,-B-0.09),V(B-0.35,0.42,-B-0.09),V(-B+0.3,0.42,-B-0.09),V(-B+0.12,0.38,-B-0.09),V(-B+0.02,0.32,-B-0.06)],0.045,pipe);
  for(const [y,z,r] of [[0.28,0.62,0.07],[0.56,0.62,0.07],[0.3,0.36,0.05],[0.62,0.36,0.05]]){ g.add(cyl(iron,r,0.04,r,px,y,z)); g.add(box(dark,0.1,0.03,r*1.5,px-0.05,y+0.06,z)); }   /* flanges and wall brackets */
  for(const x of [0.4,-0.1,-0.6]){ g.add(rotZ(cyl(iron,0.065,0.04,0.065,x,0.42,-B-0.09),Math.PI/2)); g.add(box(dark,0.03,0.08,0.1,x+0.08,0.42,-B-0.04)); }
  const vw=grp(px+0.1,0.45,0.62); vw.rotation.z=Math.PI/2; g.add(vw); vw.add(cyl(iron,0.015,0.1,0.015,0,-0.05,0)); vw.add(part(GEO.torus,red,0.09,0.6,0.09,0,0,0)); for(const a of [0,Math.PI/2]){ const s=box(red,0.17,0.014,0.014,0,0,0); s.rotation.y=a; vw.add(s); }
  U.leak=grp(px+0.05,0.75,0.62); g.add(U.leak);
  /* the roof: dome with a ring, the fan in its housing, the antenna */
  g.add(part(GEO.half,shiny('#5d6f83'),0.55,0.42,0.55,0.1,top,0.1)); g.add(part(GEO.torus,iron,0.56,0.5,0.56,0.1,top+0.01,0.1));
  const fa=grp(-0.52,top,-0.52); g.add(fa); fa.add(cyl(iron,0.24,0.14,0.24,0,0.07,0)); fa.add(cyl(dark,0.2,0.145,0.2,0,0.07,0));
  U.fan=grp(0,0.12,0); fa.add(U.fan); for(let i=0;i<4;i++){ const bl=box(plate,0.36,0.01,0.07,0,0,0); bl.rotation.y=i*Math.PI/4; bl.rotation.x=0.35; U.fan.add(bl); } U.fan.add(cyl(dark,0.04,0.03,0.04,0,0,0));
  for(let i=0;i<5;i++) fa.add(box(frame,0.44,0.015,0.02,0,0.15,-0.18+i*0.09));   /* the guard over it */
  fa.add(part(GEO.torus,frame,0.23,0.4,0.23,0,0.15,0));
  const an=grp(0.62,top,-0.62); g.add(an); an.add(box(iron,0.14,0.08,0.14,0,0.04,0)); an.add(cyl(steel,0.03,1.05,0.03,0,0.6,0)); for(const y of [0.55,0.8]) an.add(box(steel,0.26,0.02,0.02,0,y,0));
  U.blink=box(glow('#ff5a4f'),0.08,0.08,0.08,0,1.15,0); an.add(U.blink);
  /* searchlights on posts at the two front corners */
  U.spots=[];
  for(const sx of [-1,1]){ const cx=sx*(B-0.08), cz=B-0.08, base=Math.atan2(sx*0.55,1);
    g.add(cyl(iron,0.04,0.55,0.04,cx,u0+0.27,cz)); g.add(box(iron,0.14,0.04,0.14,cx,u0+0.02,cz));
    const yaw=grp(cx,u0+0.6,cz); g.add(yaw); yaw.add(box(dark,0.18,0.04,0.06,0,-0.02,0)); for(const k of [-1,1]) yaw.add(box(iron,0.02,0.14,0.04,k*0.09,0.05,0));
    const tilt=grp(0,0.08,0); yaw.add(tilt); tilt.add(rotX(cyl(plate,0.08,0.18,0.08,0,0,0),Math.PI/2)); tilt.add(rotX(cyl(iron,0.09,0.03,0.09,0,0,0.09),Math.PI/2));
    for(let i=0;i<3;i++) tilt.add(rotX(cyl(dark,0.065,0.012,0.065,0,0,-0.03+i*0.035),Math.PI/2));   /* cooling fins */
    const lensOff=glow('#5a5e66'), lens=part(GEO.ball,lensOff,0.07,0.07,0.02,0,0,0.1); tilt.add(lens);
    const beam=grp(0,0,0.1); beam.userData.noXray=true;
    for(const [r,o] of [[0.32,1],[0.6,0.45]]){ const m=new THREE.MeshBasicMaterial({ color:0xfff0c8, transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide });
      const c=new THREE.Mesh(V3.beamGeo||(V3.beamGeo=new THREE.ConeGeometry(1,1,18,1,true).translate(0,-0.5,0).rotateX(-Math.PI/2)),m); c.scale.set(r,r,1); c.userData.op=o; c.raycast=()=>{}; c.castShadow=false; beam.add(c); U.own.push(m); }
    beam.visible=false; tilt.add(beam);
    U.spots.push({ yaw, tilt, lens, lensOff, beam, base, side:sx, on:false }); }
  U.hq=true; U.top=2.7; return g; }
function v3PoseHq(e,U,T){ const C=HQ3D, dt=Math.min(0.1,Math.max(0,T-(U.lt??T))); U.lt=T;
  const f=clamp(e.hp/e.maxHp,0,1), alive=e.built!==false&&!e.dead, bad=alive&&f<C.smokeAt;
  U.fan.rotation.y+=dt*C.fan*(alive?1:0)*(bad?0.4+0.6*Math.random():1);
  U.screen.visible=alive&&(!bad||Math.random()>0.25); U.screen.material.opacity=0.28+0.1*Math.sin(T*9+e.id);
  U.btns.forEach((b,i)=>b.visible=alive&&hash2(Math.floor(T*(1.2+i*0.37)),i,e.id)>0.4);
  /* searchlights: on in dark missions, sweeping slowly; they flicker when the post is badly hurt */
  const on=!!G.mission.dark&&alive&&C.lamps>0;
  for(const s of U.spots){ s.on=on&&(!bad||Math.random()>0.18);
    s.yaw.rotation.y=s.base+(on?Math.sin(T*C.sweepSpeed+(s.side>0?Math.PI:0)+e.id)*C.sweep:0);
    const h=s.yaw.position.y+0.08+0.16, d=C.reach; s.tilt.rotation.x=on?Math.atan2(h,d):0.25; s.len=Math.hypot(h,d)*1.02;
    s.lens.material=s.on?(MAT.hqLampOn||(MAT.hqLampOn=glow('#fff6dc'))):s.lensOff;
    s.beam.visible=s.on&&C.beam>0; if(s.beam.visible) for(const c of s.beam.children){ c.scale.z=s.len; c.material.opacity=0.22*C.beam*c.userData.op; } }
  /* damage, as the Sentry Gun: the plate flies off once, comes back when repaired */
  const gone=alive&&f<C.plateAt;
  if(U.plateGone==null) U.plateGone=gone;
  else if(gone&&!U.plateGone){ U.plateGone=true; U.fly=true; }
  else if(!gone&&U.plateGone) U.plateGone=false;
  U.plate.visible=!U.plateGone; U.hole.visible=U.plateGone; U.leaking=U.plateGone; U.burning=bad; }
function v3HqFx(now,dt,put,lights){ const C=HQ3D, w=V3._hw||(V3._hw=new THREE.Vector3()), d=V3._hd||(V3._hd=new THREE.Vector3()), q=V3._hq||(V3._hq=new THREE.Quaternion());
  V3.bits=V3.bits||[]; V3.sparks=V3.sparks||[];
  for(const [e,g] of V3.objs){ const U=g.userData; if(!U.hq||!g.visible) continue;
    for(const s of U.spots) if(s.on){ s.beam.getWorldPosition(w); s.beam.getWorldQuaternion(q); d.set(0,0,1).applyQuaternion(q);
      const k=(w.y-v3H(w.x,w.z))/Math.max(0.15,-d.y), sx=w.x+d.x*k, sz=w.z+d.z*k, gy=v3H(sx,sz); s.spot={x:sx,z:sz};
      put(sx,gy+0.08,sz,1.8,'#fff0c8',0.3*C.beam); lights.push({ x:sx, y:gy+1.2, z:sz, i:C.light, c:0xfff0c8, d:C.reach*0.9+1.5 }); }
    if(U.fly){ U.fly=false; U.plate.getWorldPosition(w); U.plate.getWorldQuaternion(q);
      const o=box(mat('#5a616e'),0.03,0.36,0.5,w.x,w.y,w.z); o.quaternion.copy(q); V3.g.add(o); const out=new THREE.Vector3(-1,0,0).applyQuaternion(q);
      V3.bits.push({ o, vx:out.x*rand(1.5,2.2), vy:rand(2.2,3), vz:out.z*rand(1.5,2.2), sx:rand(4,8), sz:rand(2,5), t:0, life:6, fade:1.5, flat:true, hq:true });
      for(let i=0;i<10;i++) V3.sparks.push({ x:w.x, y:w.y, z:w.z, vx:out.x*rand(0.3,1)+rand(-0.4,0.4), vy:rand(0.6,1.6), vz:out.z*rand(0.3,1)+rand(-0.4,0.4), t:0, life:rand(0.4,0.9), col:pick(['#ffd23f','#fff3c4','#ff8a2a']) }); }
    if(U.leaking&&C.steam>0){ U.lacc=(U.lacc||0)+dt*C.steam; U.leak.getWorldPosition(w);
      while(U.lacc>=1){ U.lacc--; V3.smoke.push({ x:w.x+rand(0,0.08), y:w.y+rand(-0.03,0.03), z:w.z+rand(-0.05,0.05), t:0, sz:rand(0.22,0.34), col:pick(['#c9d0d6','#dfe4e8','#b7bec6']), a:0.4, rise:1.2, life:rand(1,1.6), steam:true }); } }
    if(U.burning){ U.acc=(U.acc||0)+dt*C.smoke; U.sacc=(U.sacc||0)+dt*C.sparks;
      while(U.acc>=1){ U.acc--; U.fan.getWorldPosition(w); V3.smoke.push({ x:w.x+rand(-0.15,0.15), y:w.y+0.2, z:w.z+rand(-0.15,0.15), t:0, sz:rand(0.8,1.1), col:pick(['#1d1b1a','#2a2725','#3a3633']), a:0.8, rise:1.8, life:rand(2.2,3.2) }); }
      while(U.sacc>=1){ U.sacc--; U.hole.getWorldPosition(w); V3.sparks.push({ x:w.x-0.05, y:w.y+rand(-0.1,0.1), z:w.z+rand(-0.15,0.15), vx:rand(-0.8,-0.2), vy:rand(0.4,1.2), vz:rand(-0.4,0.4), t:0, life:rand(0.3,0.7), col:pick(['#fff3c4','#ffd23f','#9fd3ff']) }); }
      if(Math.random()<dt*3){ U.hole.getWorldPosition(w); lights.push({ x:w.x-0.3, y:w.y, z:w.z, i:0.8, c:0x9fd3ff, d:2.5 }); } } } }

/* ---------- buildings, crates, bodies ---------- */
function v3Billboard(canvas,scale=2){ const tex=new THREE.CanvasTexture(canvas); tex.magFilter=THREE.NearestFilter;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({ map:tex, transparent:true })), w=canvas.width*scale/TILE, h=canvas.height*scale/TILE; s.scale.set(w,h,1); s.position.y=h/2;
  const g=new THREE.Group(); g.add(s); g.userData.top=h; g.userData.own=[s.material,tex]; return g; }
const V3_PICK=new THREE.MeshBasicMaterial({visible:false});
function v3Building(e){
  const t=e.type, s=e.size||1, g=new THREE.Group(), U=g.userData; let top=1;
  const metal=mat('#3d4454'), plate=mat('#525c70'), dark=mat('#262a33'), yel=mat('#f2c230'), steel=shiny('#8a95a6');
  if(t==='volatile'){ const b=e.box||[0,0,1,1], o=new THREE.Mesh(new THREE.BoxGeometry(b[2]*0.9,0.95,b[3]*0.9),V3_PICK); o.position.y=0.47; g.add(o); U.top=1.05; U.own=[o.geometry]; return g; }   /* only to click on: its model is with the furniture (33l) */
  if(t==='hq') return v3Hq(e);
  else if(t==='relay'){ g.add(box(metal,1.6,0.3,1.6,0,0.15,0)); for(const [x,z] of [[-0.4,-0.4],[0.4,-0.4],[-0.4,0.4],[0.4,0.4]]){ const l=cyl(plate,0.04,2.2,0.04,x*0.6,1.2,z*0.6); l.rotation.z=x*0.12; l.rotation.x=-z*0.12; g.add(l); }
    for(const y of [0.7,1.3,1.9]) g.add(box(plate,0.55,0.04,0.55,0,y,0));
    g.add(rotX(part(GEO.half,steel,0.45,0.15,0.45,0,2.3,0.05),-1.0)); U.blink=box(glow('#ffb347'),0.1,0.1,0.1,0,2.5,0); g.add(U.blink); top=2.6; }
  else if(t==='sentry') return v3Sentry(e);
  else if(t==='barricade') return v3Barricade(e);
  else if(t==='hive') return v3Hive(e);
  else if(t==='lz'){ U.lamps=[]; for(const [x,z] of [[-1,-1],[1,-1],[-1,1],[1,1]]){ g.add(cyl(dark,0.05,0.3,0.05,x*1.3,0.15,z*1.3)); const l=ball(glow('#ffb347'),0.05,0.05,0.05,x*1.3,0.32,z*1.3); g.add(l); U.lamps.push(l); } top=0.4; }
  else if(t==='beacon') top=v3Beacon(g,U,metal,plate,dark,yel,steel);   /* 10b-beacons.js */
  else if(t==='uplink'){ g.add(box(metal,0.8,0.2,0.8,0,0.1,0)); g.add(cyl(plate,0.06,1.0,0.06,0,0.6,0)); g.add(rotX(part(GEO.half,steel,0.42,0.14,0.42,0,1.1,0.05),-0.8)); top=1.4; }
  else if(t==='shaft'){ if(e.wall){ U.top=0.5; return g; } v3ShaftLip(g,e); top=0.6; }   /* dug by the Mycelium (Dec 2026): a lip of resin, no timber frame */
  else if(t==='generator'){ g.add(box(metal,1.6,0.9,1.2,0,0.45,0)); for(let i=0;i<4;i++) g.add(box(dark,0.08,0.6,1.22,-0.5+i*0.33,0.5,0)); g.add(cyl(plate,0.12,0.5,0.12,0.55,1.1,-0.3)); const core=box(glow('#ffb347'),0.4,0.25,0.06,0,0.6,0.62); g.add(core); U.core=core; top=1.2; }
  else if(t==='charge'){ g.add(cyl(mat('#59616f'),0.18,0.5,0.18,0,0.25,0)); g.add(box(yel,0.38,0.06,0.38,0,0.35,0)); U.blink=box(glow('#ff5a4f'),0.08,0.08,0.08,0,0.55,0); g.add(U.blink); top=0.7; }
  else if(t==='mendsite'){ const [bx,by,w,h]=e.box, hi=e.ch==='G'?1.1:0.6, hit=new THREE.Mesh(GEO.box,V3.noSee||(V3.noSee=new THREE.MeshBasicMaterial({visible:false}))); hit.scale.set(w,hi,h); hit.position.set(bx+w/2-e.x/TILE,hi/2,by+h/2-e.y/TILE); g.add(hit); top=hi+0.2; }   /* nothing to see (the pipes are 33g's), only something to click */
  else if(t==='chargesite') top=0.2;
  else if(t==='egg'){ /* a brood bulb: a round fungal pod with light in its veins and a curled sprout on top (no lid, no petals) */
    g.add(ball(fung('#6a4a72'),0.2,0.2,0.2,0,0.2,0)); g.add(ball(fung('#7d6290'),0.12,0.12,0.12,0.13,0.12,0.06)); g.add(ball(mat('#6d8a35',{ transparent:true, opacity:0.75 }),0.09,0.09,0.09,-0.1,0.3,0.08)); g.add(ball(glow('#c7f05a'),0.05,0.05,0.05,-0.1,0.3,0.08));
    let seg=grp(0,0.38,0); g.add(seg); for(let i=0;i<4;i++){ const s=grp(0,0.05,0); s.add(cyl(fung('#bcae90'),0.018-i*0.003,0.06,0.018-i*0.003,0,0.025,0)); s.rotation.z=0.45; seg.add(s); seg=s; } top=0.6; }
  else if(t==='cocoon'&&e.mound) return v3Mound(e);   /* a body pulled under (Dec 2026) */
  else if(t==='cocoon'){ const c=ball(shiny('#4f6a2a'),0.24,0.34,0.24,0,0.32,0); g.add(c); g.add(ball(glow('#a6ff4a'),0.08,0.12,0.08,0,0.34,0.17)); U.pulse=c; top=0.7; }
  else if(t==='door'){ g.add(box(mat('#59616f'),0.98,1.2,0.98,0,0.6,0)); g.add(box(yel,1.0,0.1,1.0,0,1.0,0)); top=1.3; }
  else if(t==='membrane') return v3Membrane(e);
  else if(t==='rubble'){ for(let i=0;i<5;i++) g.add(part(GEO.lowball,mat('#4a4a52'),0.25,0.2,0.25,(hash2(e.id,i,1)-0.5)*0.6,0.12,(hash2(e.id,i,2)-0.5)*0.6)); top=0.4; }
  else if(t==='wreck') return v3Wreck(e);
  else if(t==='medtent'){ const tent=new THREE.Mesh(new THREE.CylinderGeometry(0,1,1,4),mat('#c8d0c0')); tent.scale.set(0.9,1.6,0.9); tent.position.y=0.45; tent.rotation.y=Math.PI/4; tent.castShadow=true; g.add(tent); g.add(box(mat('#e2463a'),0.3,0.08,0.02,0,0.5,0.66)); top=1; }
  else if(t==='mortar'){ const bag=mat('#8a7a5a'); for(let i=0;i<10;i++){ const a=i/10*Math.PI*2; const b=part(GEO.ball,bag,0.2,0.13,0.13,Math.cos(a)*0.42,0.1,Math.sin(a)*0.42); b.rotation.y=-a; g.add(b); }   /* a ring of sandbags */
    g.add(cyl(dark,0.22,0.05,0.22,0,0.05,0)); const tube=grp(0,0.12,0); tube.add(cyl(steel,0.07,0.75,0.08,0,0.37,0)); tube.add(cyl(dark,0.085,0.06,0.085,0,0.74,0)); tube.rotation.x=-0.6; g.add(tube); U.tube=tube;   /* base plate and tube */
    for(const s2 of [-1,1]){ const l=cyl(plate,0.02,0.4,0.02,s2*0.12,0.2,-0.2); l.rotation.x=0.5; l.rotation.z=s2*0.25; g.add(l); } top=0.9; }   /* the bipod */
  else if(t==='terminal'){ g.add(box(metal,0.4,0.7,0.3,0,0.35,0)); g.add(box(glow('#5fe3b0'),0.3,0.22,0.02,0,0.55,0.16)); top=0.8; }
  else if(t==='choirpod'){ g.add(part(GEO.cone,shiny('#5c3e6e'),0.3,0.9,0.3,0,0.45,0)); g.add(ball(glow('#c58cff'),0.1,0.1,0.1,0,0.92,0)); top=1; }
  else return null;
  U.top=top; return g; }
/* ---------- the barricade (Nov 2026): a square steel block that fills its tile, as in 2D, so a row of them closes up into one wall ----------
   Riveted plate sides with a black/yellow hazard band round the top edge, a riveted top plate with a hatch, angle irons on the
   four corners with bolt heads, a dark foot. The sides and top are painted on canvas (cheap: one box per block). */
function v3BarTex(kind){ const k='barTex'+kind; if(MAT[k]) return MAT[k];
  const W=128, H=kind?128:84, c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d',CPU2D);
  const rivet=(cx,cy,r=2.6)=>{ x.fillStyle='rgba(0,0,0,.45)'; x.beginPath(); x.arc(cx+0.8,cy+1,r,0,7); x.fill(); x.fillStyle='#9097a3'; x.beginPath(); x.arc(cx,cy,r,0,7); x.fill();
    x.fillStyle='#c9ced6'; x.beginPath(); x.arc(cx-0.8,cy-0.8,r*0.45,0,7); x.fill(); };
  x.fillStyle='#6c727e'; x.fillRect(0,0,W,H);
  for(let i=0;i<260;i++){ x.fillStyle=i%2?'rgba(255,255,255,.05)':'rgba(0,0,0,.07)'; x.fillRect(hash2(i,1,kind+7)*W,hash2(i,2,kind+7)*H,2+hash2(i,3,1)*5,1); }   /* brushed, scuffed steel */
  if(!kind){   /* a side: hazard band along the top edge, riveted seams, a plate line down the middle */
    const bt=4, bh=17; x.save(); x.beginPath(); x.rect(0,bt,W,bh); x.clip(); x.fillStyle='#f2c230'; x.fillRect(0,bt,W,bh); x.fillStyle='#17171a';
    for(let i=-2;i<12;i++){ x.beginPath(); x.moveTo(i*16,bt+bh); x.lineTo(i*16+8,bt+bh); x.lineTo(i*16+8+bh,bt); x.lineTo(i*16+bh,bt); x.fill(); } x.restore();
    x.fillStyle='#2b2e35'; x.fillRect(0,0,W,bt); x.fillRect(0,bt+bh,W,2); x.fillStyle='rgba(255,255,255,.18)'; x.fillRect(0,bt+bh+2,W,1);
    x.fillStyle='#4a4f59'; x.fillRect(W/2-1,bt+bh+2,2,H); x.fillStyle='rgba(255,255,255,.12)'; x.fillRect(W/2+1,bt+bh+2,1,H);
    for(let i=0;i<8;i++){ const cx=8+i*16; rivet(cx,bt+bh+8); rivet(cx,H-8); }
    for(let y=bt+bh+22;y<H-14;y+=14){ rivet(W/2-6,y,2.2); rivet(W/2+6,y,2.2); }
    x.fillStyle='rgba(0,0,0,.18)'; x.fillRect(0,H-4,W,4);   /* grime at the foot */
    for(let i=0;i<5;i++){ x.fillStyle='rgba(60,40,25,.25)'; x.fillRect(hash2(i,4,3)*W,bt+bh+3,2,8+hash2(i,5,3)*30); } }   /* rust runs from the band */
  else {   /* the top: a framed plate, a hazard band all round the rim, a hatch in the middle */
    const b=12; x.fillStyle='#f2c230'; x.fillRect(0,0,W,H); x.fillStyle='#17171a';
    for(let i=-10;i<20;i++){ x.beginPath(); x.moveTo(i*16,0); x.lineTo(i*16+8,0); x.lineTo(i*16+8+H,H); x.lineTo(i*16+H,H); x.fill(); }
    x.fillStyle='#2b2e35'; x.fillRect(b-2,b-2,W-2*b+4,H-2*b+4); x.fillStyle='#727885'; x.fillRect(b,b,W-2*b,H-2*b);
    x.fillStyle='#565b66'; x.fillRect(38,38,52,52); x.fillStyle='#7f8592'; x.fillRect(40,40,48,48); x.fillStyle='#3d414a'; x.fillRect(52,61,24,6);   /* the hatch and its grip */
    for(let i=0;i<6;i++){ const p=b+8+i*((W-2*b-16)/5); rivet(p,b+7); rivet(p,H-b-7); rivet(b+7,p); rivet(W-b-7,p); }
    rivet(44,44,2); rivet(84,44,2); rivet(44,84,2); rivet(84,84,2); }
  const tex=new THREE.CanvasTexture(c); tex.anisotropy=4;
  return MAT[k]=v3Fogify(new THREE.MeshLambertMaterial({ map:tex })); }
function v3Barricade(e){ const g=new THREE.Group(), U=g.userData, S=0.98, Hb=0.66, side=v3BarTex(0), topM=v3BarTex(1), dark=mat('#24272e'), iron=mat('#3a3e47'), bolt=shiny('#8c939f',{ specular:0x777777, shininess:40 });
  g.add(box(dark,S+0.02,0.06,S+0.02,0,0.03,0));   /* the foot */
  const b=new THREE.Mesh(GEO.box,[side,side,topM,dark,side,side]); b.scale.set(S,Hb,S); b.position.y=0.06+Hb/2; b.castShadow=true; b.receiveShadow=true; g.add(b);
  for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]]){ const cx=sx*(S/2-0.025), cz=sz*(S/2-0.025);   /* angle irons on the corners, bolted */
    g.add(box(iron,0.07,Hb+0.04,0.07,cx,0.06+Hb/2+0.01,cz));
    for(const y of [0.2,0.45,0.66]){ g.add(part(GEO.ball,bolt,0.026,0.026,0.018,cx,y,sz*(S/2+0.012))); g.add(part(GEO.ball,bolt,0.018,0.026,0.026,sx*(S/2+0.012),y,cz)); } }
  U.top=Hb+0.1; return g; }
/* ---------- what an Engineer carries on his back (Dec 2026): the Barricade as a folded plate, or the Sentry Gun folded up ----------
   Built when he picks it up, gone when he sets it down. As in 2D, where the small picture hangs on his back. */
const LOAD3D = { size:0.46, thick:0.15, back:-0.33, y:0.44, gun:0.5, gunY:0.3 };
function v3Load(e,g,U){ const t=e.carry?e.carry.type:null; if(U.loadT===t) return;
  if(U.load){ g.remove(U.load); const own=U.load.userData.own||[]; for(const o of own) o.dispose(); if(U.own) U.own=U.own.filter(o=>!own.includes(o)); U.load=null; }
  U.loadT=t; if(!t) return; const L=LOAD3D, h=grp(0,0,0); let own=[];
  if(t==='sentry'){ const f={ id:e.id, type:'sentry', built:true, hp:1, maxHp:1, packing:0.999, angle:-Math.PI/2 }, s=v3Sentry(f); v3PoseSentry(f,s.userData,0); for(const l of s.userData.legs){ l.h.rotation.x=-0.1; l.f.rotation.x=0.1; } s.userData.hub.position.y=s.userData.L; s.userData.S.children[0].visible=false;   s.scale.setScalar(L.gun);   /* the legs hang together under it, no box on the ground */
     s.position.set(0,L.gunY,L.back-0.08); own=s.userData.own||[]; h.add(s); }
  else { const b=v3Barricade({ id:e.id }); b.scale.set(L.size,L.size,L.thick); b.position.set(0,L.y,L.back); h.add(b);
    for(const k of [-1,1]) h.add(box(mat('#15171b'),0.035,0.03,0.3,k*0.11,L.y+0.3,-0.16)); }   /* two straps over his shoulders */
  h.userData.own=own; if(own.length) (U.own||(U.own=[])).push(...own);
  h.traverse(o=>{ if(o.isMesh) o.receiveShadow=true; if(e.faction===G.side) o.layers.set(1); }); U.load=h; g.add(h); }
/* ---------- the hive: the root bulb of 2D, in 3D (Nov 2026) ----------
   A folded bulb with a wet shine (folds twist a little as they climb) on a foot of thick, twisting roots that sink into the mycel,
   each with a rootlet. Green sap runs along the roots towards the bulb. A curled sprout sways on top with a glowing bud; small
   mushrooms and spore puffs grow round its foot and spores drift up from them. The heart glows on the front as before.
   Hurt, as in 2D (below 66% and below 33%): roots wither (grey, shrunk, no sap), cracks open in the bulb, and at the worst the
   bulb sags and darkens, the bud dims and the sprout droops. A dying hive (HIVE_DEATH) uses the worst look. */
/* ---------- the crashed Osprey (Nov 2026): the 3D dropship nose-first in the ground, burnt, broken in two, one wing torn off ----------
   Smoke as in 2D but in plumes from the crack, the bent pod, the nose and the torn wing; sparks flying up; small open flames out of
   the bent pod; a flickering glow in the crack that lights the ground. The 2D smoke fx of a wreck are not drawn in 3D (f.wr). */
const WRECK3D = { size:2.5, smoke:18, smokeLife:4.2, smokeSize:1, embers:10, flames:1, fires:1, glow:1, light:2.4, lightReach:6 };
function v3Wreck(e){ const g=new THREE.Group(), U=g.userData, H=(i,s)=>hash2(e.id,i,s);
  GEO.plane=GEO.plane||new THREE.PlaneGeometry(1,1);
  const soot=mat('#19191c'), burnt=mat('#232428'), dark=mat('#0c0c0f'), rib=mat('#34363c'), paint=mat('#3c4753'), dirt=mat('#3d3a38'), dirt2=mat('#24211f'),
        glass=shiny('#0a1014',{ specular:0x667788, shininess:90 }), yel=mat('#a8862c'), crate=mat('#4f5766');
  U.own=[]; const emb=new THREE.MeshBasicMaterial({ color:'#ff6a20' }); U.own.push(emb); U.emb=emb;
  const yaw=0.4+H(1,1)*0.6, W=grp(); W.rotation.y=yaw; g.add(W);   /* W: the crash site, nose along +x */
  /* the ground: a scorched patch, the furrow it ploughed, the mound thrown up in front of the nose */
  /* Nov 2026: the scorched patch and the furrow are no flat disc and plank any more but a soft, ragged decal painted into the ground layer
     (v3WreckGround), so they follow the ground and fray at the edges */
  U.siteYaw=yaw;
  for(let i=0;i<16;i++){ const s=i%2?1:-1, x=-1.4-i*0.16-H(i,30)*0.2, z=s*(0.2+H(i,31)*0.16)*(1-i/30); const c=W.add(part(GEO.lowball,i%3?dirt:dirt2,0.025+H(i,32)*0.035,0.015+H(i,33)*0.02,0.025+H(i,34)*0.03,x,0.01,z)); }   /* small clods thrown up along the furrow's lips */
  for(let i=0;i<16;i++){ const a=(i/15-0.5)*2.6, r=1.95+H(i,2)*0.4; W.add(part(GEO.lowball,i%3?dirt:dirt2,0.1+H(i,3)*0.16,0.06+H(i,4)*0.12,0.1+H(i,5)*0.14,Math.cos(a)*r*0.95,0.04,Math.sin(a)*r*0.6)); }   /* the mound in front of the nose */
  /* the ship: pitched nose-down into the mound, rolled a little */
  const S=grp(0.05,0.44,0); S.rotation.order='YZX'; S.rotation.set(0.15,0,-0.22); W.add(S); U.ship=S;
  /* the same ship as the landing dropship (v3Dropship), broken in two: the rounded hull halves in burnt camouflage with OSPREY and LC-13 */
  v3ShipGeo(); const hullB=v3HullTex('wreck'), camoB=v3CamoTile(true), inner=mat('#121214',{ side:THREE.BackSide }), X=px=>(px-28)*shipPx;
  if(!GEO.wreckFront){ GEO.wreckFront=v3HullGeo(0.02,9); GEO.wreckRear=v3HullGeo(-9,-0.02); }
  /* front half: hull, crumpled nose, broken canopy */
  const F=grp(); S.add(F);
  const fh=part(GEO.wreckFront,hullB,1,1,1,0,0,0); F.add(fh); F.add(part(GEO.wreckFront,inner,0.99,0.97,0.97,0,0,0));
  const dent=part(GEO.lowball,soot,0.32,0.22,0.36,1.62,0.05,0.1); dent.rotation.set(0.3,0.5,0.2); F.add(dent);   /* the nose, crumpled into the mound */
  F.add(part(GEO.shipCap,dark,0.41,0.19,0.35,X(46.4),0.275,0));   /* the canopy frame, glass gone */
  for(let i=0;i<5;i++){ const sh=box(glass,0.13,0.02,0.08,1.2+H(i,6)*0.3,0.37+H(i,16)*0.05,(H(i,7)-0.5)*0.45); sh.rotation.set(H(i,8)*0.8,H(i,9)*3,H(i,10)*0.6); F.add(sh); }   /* shards */
  for(const s of [-1,1]) for(let i=0;i<3;i++){ const st=box(i%2?dark:yel,0.14,0.11,0.02,X(34+i*2.6),-0.06,s*0.663); st.rotation.y=s*-0.06; F.add(st); }   /* hazard stripes, half burnt */
  U.nose=grp(1.55,0.32,0.1); F.add(U.nose);
  /* the crack: frames, cables, embers inside */
  for(const s of [-1,1]) F.add(box(rib,0.05,0.66,0.05,0.04,0,s*0.5));
  const top=box(rib,0.05,0.05,0.62,0.04,0.36,0.2); top.rotation.x=0.3; F.add(top);
  for(let i=0;i<4;i++){ const c=cyl(dark,0.012,0.4+H(i,11)*0.3,0.012,-0.04,0.12-H(i,12)*0.2,(i-1.5)*0.22); c.rotation.z=0.4+H(i,13)*0.6; F.add(c); }
  for(let i=0;i<7;i++){ const a=i/7*Math.PI*2, j=part(GEO.cone,soot,0.05,0.08+H(i,22)*0.1,0.025,0.0,Math.sin(a)*0.44,Math.cos(a)*0.6); j.rotation.set(a,0,Math.PI/2); F.add(j); }   /* torn plate edges round the crack */
  F.add(box(emb,0.1,0.3,0.8,0.05,-0.18,0)); U.crack=grp(0,0.3,0); F.add(U.crack);
  /* rear half: broken off at the keel and sagging, the canted fins, the ramp hanging open */
  const R=grp(-0.1,-0.35,0); R.rotation.z=0.16; S.add(R); U.rear=R;
  R.add(part(GEO.wreckRear,hullB,1,1,1,0.1,0.35,0)); R.add(part(GEO.wreckRear,inner,0.99,0.97,0.97,0.1,0.35,0));
  for(const s of [-1,1]) R.add(box(rib,0.05,0.66,0.05,0.06,0.35,s*0.5));
  for(let i=0;i<6;i++){ const a=i/6*Math.PI*2+0.4, j=part(GEO.cone,soot,0.05,0.07+H(i,23)*0.1,0.025,0.08,0.35+Math.sin(a)*0.44,Math.cos(a)*0.6); j.rotation.set(a,0,-Math.PI/2); R.add(j); }
  const f1=part(GEO.shipFin,camoB,1,1,1,0.1,0.47,0.36); f1.rotation.x=0.95; R.add(f1);
  const f2=part(GEO.shipFin,camoB,1,0.75,1,0.1,0.47,-0.36); f2.rotation.x=-1.35; R.add(f2);   /* one fin bent flat */
  R.add(cyl(dark,0.015,0.24,0.015,X(12)+0.1,0.86,0.04));   /* the antenna, snapped */
  const ramp=grp(-1.45,-0.05,0); ramp.add(box(dark,0.62,0.05,0.5,-0.31,0,0)); ramp.add(box(yel,0.05,0.06,0.5,-0.6,0,0)); ramp.rotation.z=0.85; ramp.rotation.x=0.12; R.add(ramp);
  U.rearSmoke=grp(-0.9,0.8,0); R.add(U.rearSmoke);
  /* legs snapped off */
  for(const [x,z] of [[0.75,-0.36],[0.75,0.36]]) F.add(cyl(dark,0.05,0.18,0.05,x,-0.42,z));
  const leg=cyl(dark,0.05,0.5,0.05,-0.7,-0.05,0.5); leg.rotation.x=1.2; R.add(leg);
  /* the right wing (z-) bent up at the root, its pod snapped upwards and still burning */
  const RW=grp(0,-0.08,-0.5); RW.rotation.x=0.5; S.add(RW);
  RW.add(part(GEO.shipWingL,camoB,1,1,1,0,0,0.5));
  const pod=grp(X(23),0.11,-0.69); pod.rotation.set(-0.3,0.2,0.95); RW.add(pod);
  pod.add(rotZ(part(GEO.shipPod,camoB,0.25,1.1,0.25,-0.05,0,0),Math.PI/2)); pod.add(part(GEO.shipCap,soot,0.2,0.25,0.25,0.5,0,0));
  pod.add(rotZ(part(GEO.shipNoz,mat('#141518',{ side:THREE.DoubleSide }),0.21,0.18,0.21,-0.67,0,0),Math.PI/2)); pod.add(part(GEO.shipSeam,dark,1,0.255,0.255,-0.2,0,0));
  pod.add(part(GEO.shipCap,emb,0.04,0.15,0.15,0.69,0,0));   /* glowing where the intake was */
  U.pod=grp(0.72,0,0); pod.add(U.pod);
  /* the left wing (z+): only a torn stub */
  const stub=grp(-0.2,-0.08,0.55); S.add(stub); stub.add(box(camoB,0.9,0.08,0.3,0,0,0.12));
  for(let i=0;i<4;i++){ const sp=part(GEO.cone,burnt,0.06,0.1+H(i,14)*0.12,0.04,-0.35+i*0.24,0,0.36); sp.rotation.x=Math.PI/2; sp.rotation.z=(H(i,15)-0.5)*0.6; stub.add(sp); }
  /* the torn wing on the ground, its pod crushed beside it */
  const TW=grp(-1.0,0.07,2.15); TW.rotation.set(0.06,0.7,-0.04); W.add(TW);
  TW.add(part(GEO.shipWingR,camoB,1,1,1,0.2,0,-0.9)); for(let i=0;i<3;i++){ const sp=part(GEO.cone,burnt,0.08,0.25,0.05,-0.4+i*0.35,0,-0.45); sp.rotation.x=-Math.PI/2; TW.add(sp); }
  const cp=rotZ(part(GEO.shipPod,camoB,0.24,1.1,0.13,-0.2,0.12,0.6),Math.PI/2); cp.rotation.x=0.3; TW.add(cp); TW.add(part(GEO.shipCap,soot,0.18,0.22,0.13,0.37,0.12,0.6));
  U.wing=grp(-0.2,0.2,0.6); TW.add(U.wing);
  /* Nov 2026: the hull torn open in places (a dark hole, bent-out plate flaps, bare ribs, embers inside) and black scorch over the paint */
  U.fires=[]; const tear=(par,x,y,z,side,w,h,burning)=>{ const T=grp(x,y,z); if(side==='roof') T.rotation.x=0; else T.rotation.x=side==='left'?-Math.PI/2:Math.PI/2; par.add(T);
      const hole=part(GEO.lowball,dark,w,0.05,h,0,0,0); T.add(hole); T.add(part(GEO.lowball,soot,w*1.35,0.03,h*1.35,0,-0.008,0));
      for(let i=0;i<5;i++){ const a=i/5*Math.PI*2+H(i,40+x*10|0)*0.6, fl=box(camoB,0.12+H(i,41)*0.1,0.015,0.1+H(i,42)*0.08,Math.cos(a)*w*0.85,0.02,Math.sin(a)*h*0.85); fl.rotation.set(Math.sin(a)*0.9,a,-Math.cos(a)*0.9); T.add(fl); }   /* plate flaps bent outwards */
      for(let i=0;i<2;i++) T.add(box(rib,w*1.6,0.03,0.03,0,-0.03,(i-0.5)*h*0.7));   /* ribs across the hole */
      if(burning){ T.add(part(GEO.lowball,emb,w*0.45,0.02,h*0.4,0,-0.02,0)); const f=grp(0,0.05,0); T.add(f); U.fires.push(f); } return T; };
  tear(F,0.75,0.47,-0.1,'roof',0.26,0.2,true);   /* a hole in the roof of the front half, burning inside */
  tear(R,-0.55,0.35,0.64,'right',0.22,0.18,false);   /* a gash in the right flank of the rear half */
  tear(R,-0.2,0.8,-0.12,'roof',0.18,0.14,true);   /* and in its roof */
  tear(F,1.05,0.05,-0.6,'left',0.16,0.14,false);
  for(const [par,x,y,z,w,h] of [[F,0.3,0.46,0.2,0.4,0.3],[F,1.3,0.3,-0.3,0.3,0.22],[R,-1.2,0.75,0.1,0.35,0.3],[R,-0.9,0.35,-0.64,0.4,0.28]]){ const b=part(GEO.lowball,soot,w,0.02,h,x,y,z); if(Math.abs(z)>0.5) b.rotation.x=z>0?Math.PI/2:-Math.PI/2; par.add(b); }   /* black scorch */
  /* small fires: in the crack, on the nose, on the torn wing, in a pool of fuel on the ground by the bent pod, on a piece of debris */
  for(const [par,x,y,z] of [[F,0.05,0.28,-0.3],[F,1.6,0.15,-0.15],[TW,-0.3,0.08,-0.7],[W,-0.4,0.03,-1.55],[W,1.0,0.04,1.3]]){ const f=grp(x,y,z); par.add(f); U.fires.push(f); }
  const pool=part(GEO.disc,mat('#0a0806',{ transparent:true, opacity:0.75, depthWrite:false }),0.5,1,0.35,-0.4,0.035,-1.55); pool.castShadow=false; W.add(pool);   /* the fuel that burns */
  /* debris all round: plates, a crate, a fuel can, a bit of tail */
  for(let i=0;i<11;i++){ const a=H(i,16)*Math.PI*2, r=1.5+H(i,17)*1.4, x=Math.cos(a)*r, z=Math.sin(a)*r*0.8; if(x>1.6&&Math.abs(z)<1) continue; const k=i%4;
    const o=k===0?box(crate,0.3,0.22,0.24,x,0.11,z):k===1?box(i%3?burnt:paint,0.4+H(i,18)*0.3,0.03,0.25+H(i,19)*0.2,x,0.03,z):k===2?rotZ(cyl(rib,0.07,0.28,0.07,x,0.07,z),Math.PI/2):box(dark,0.18,0.1,0.3,x,0.05,z);
    o.rotation.y=H(i,20)*3; if(k===1) o.rotation.z=(H(i,21)-0.5)*0.4; W.add(o); if(k===0) o.add(box(yel,1.03,0.18,1.03,0,0.3,0)); }
  g.scale.setScalar(WRECK3D.size); U.wreck=true; U.top=1.2*WRECK3D.size; U.emit=[[U.crack,0.3,'#1e1c1b'],[U.pod,0.2,'#2a2826'],[U.nose,0.12,'#45413d'],[U.rearSmoke,0.08,'#55514c'],[U.wing,0.08,'#5e5a55'],...U.fires.map(f=>[f,0.22/U.fires.length,'#2a2826'])];   /* WRECK3D.size: as big as the 3D dropship (SHIP.size3d) */
  U.acc=0; U.eacc=0; return g; }
/* the ground under a crashed ship (Nov 2026): a scorched patch with a ragged soft edge, burn streaks thrown out, ash, and the furrow it
   ploughed (a gouge that widens towards the wreck, churned earth heaped along both lips, scrape marks); painted once per wreck into a
   canvas in the wreck's own frame, then laid into the 3D ground layer, so it lies on the terrain like footprints and fire do */
const WRECK_DECAL={ x0:-4.4, x1:2.8, z0:-2.8, z1:2.8, ppu:72 };
function v3WreckDecal(e){ const k='wreckDecal'+e.id; if(V3[k]) return V3[k]; const D=WRECK_DECAL, Wd=Math.round((D.x1-D.x0)*D.ppu), Hd=Math.round((D.z1-D.z0)*D.ppu);
  const c=document.createElement('canvas'); c.width=Wd; c.height=Hd; const x=c.getContext('2d',CPU2D), R=(i,s)=>hash2(e.id,i,s+70), P=(lx,lz)=>[(lx-D.x0)*D.ppu,(lz-D.z0)*D.ppu], u=D.ppu;
  const blob=(cx,cz,r,a,col='12,10,9')=>{ const [px,pz]=P(cx,cz), g=x.createRadialGradient(px,pz,0,px,pz,r*u); g.addColorStop(0,`rgba(${col},${a})`); g.addColorStop(0.55,`rgba(${col},${a*0.6})`); g.addColorStop(1,`rgba(${col},0)`); x.fillStyle=g; x.fillRect(px-r*u,pz-r*u,r*2*u,r*2*u); };
  /* the furrow: churned lips first, then the gouge, then scrape marks */
  const fx0=-4.1, fx1=-1.2, wAt=t=>0.12+0.3*t;   /* t 0 at the far end, 1 at the wreck */
  for(let i=0;i<70;i++){ const t=R(i,1), lx=fx0+(fx1-fx0)*t, sd=R(i,2)<0.5?-1:1, lz=sd*(wAt(t)+0.06+R(i,3)*0.12); blob(lx,lz,0.08+R(i,4)*0.12,0.35,R(i,5)<0.5?'78,70,62':'52,47,42'); }   /* heaped earth along the lips */
  x.beginPath(); for(let i=0;i<=24;i++){ const t=i/24, [px,pz]=P(fx0+(fx1-fx0)*t,-(wAt(t)+(R(i,6)-0.5)*0.05)); i?x.lineTo(px,pz):x.moveTo(px,pz); }
  for(let i=24;i>=0;i--){ const t=i/24, [px,pz]=P(fx0+(fx1-fx0)*t,wAt(t)+(R(i,7)-0.5)*0.05); x.lineTo(px,pz); } x.closePath();
  const [g0x]=P(fx0,0), [g1x]=P(fx1,0), gg=x.createLinearGradient(g0x,0,g1x,0); gg.addColorStop(0,'rgba(20,17,15,0)'); gg.addColorStop(0.25,'rgba(20,17,15,.55)'); gg.addColorStop(1,'rgba(14,12,11,.8)');
  x.save(); x.filter='blur(3px)'; x.fillStyle=gg; x.fill(); x.restore();
  x.lineCap='round'; for(let i=0;i<9;i++){ const lz=(R(i,8)-0.5)*0.4, t0=R(i,9)*0.4; x.strokeStyle=`rgba(${R(i,10)<0.5?'8,7,6':'92,84,74'},${0.25+R(i,11)*0.3})`; x.lineWidth=1+R(i,12)*2; x.beginPath(); const [a1,b1]=P(fx0+(fx1-fx0)*t0,lz*(0.4+t0)), [a2,b2]=P(fx1+0.1,lz*1.3); x.moveTo(a1,b1); x.lineTo(a2,b2); x.stroke(); }
  /* the scorched patch: many soft blobs make a ragged edge; streaks thrown outwards; a darker heart under the hull */
  for(let i=0;i<46;i++){ const a=R(i,13)*Math.PI*2, rr=Math.sqrt(R(i,14)), lx=-0.2+Math.cos(a)*rr*2.0, lz=Math.sin(a)*rr*1.45; blob(lx,lz,0.35+R(i,15)*0.55,0.22+0.2*(1-rr)); }
  blob(-0.1,0,1.3,0.5,'6,5,5'); blob(0.6,-0.2,0.8,0.35,'6,5,5');
  for(let i=0;i<22;i++){ const a=R(i,16)*Math.PI*2, r0=1.1+R(i,17)*0.5, r1=r0+0.6+R(i,18)*1.0, [ax,az]=P(-0.2+Math.cos(a)*r0,Math.sin(a)*r0*0.75), [bx,bz]=P(-0.2+Math.cos(a)*r1,Math.sin(a)*r1*0.75);
    const g=x.createLinearGradient(ax,az,bx,bz); g.addColorStop(0,'rgba(10,9,8,.45)'); g.addColorStop(1,'rgba(10,9,8,0)'); x.strokeStyle=g; x.lineWidth=3+R(i,19)*7; x.beginPath(); x.moveTo(ax,az); x.lineTo(bx,bz); x.stroke(); }   /* burn streaks */
  for(let i=0;i<120;i++){ const a=R(i,20)*Math.PI*2, rr=Math.sqrt(R(i,21))*1.9, [px,pz]=P(-0.2+Math.cos(a)*rr,Math.sin(a)*rr*0.8); x.fillStyle=R(i,22)<0.6?`rgba(150,145,138,${0.25+R(i,23)*0.3})`:`rgba(4,4,4,${0.4+R(i,23)*0.4})`; x.fillRect(px,pz,1+R(i,24)*3,1+R(i,25)*2); }   /* ash and cinders */
  for(let i=0;i<6;i++){ const a=R(i,26)*Math.PI*2, rr=0.4+R(i,27)*1.2; blob(-0.2+Math.cos(a)*rr,Math.sin(a)*rr*0.8,0.18+R(i,28)*0.2,0.3,'120,116,110'); }   /* grey ash drifts */
  return V3[k]=c; }
function v3WreckGround(){ for(const [e,g] of V3.objs){ const U=g.userData; if(!U.wreck||!g.visible) continue; const c=v3WreckDecal(e), D=WRECK_DECAL, k=WRECK3D.size*TILE/D.ppu;
  ctx.save(); ctx.imageSmoothingEnabled=true; ctx.translate(g.position.x*TILE,g.position.z*TILE); ctx.rotate(-U.siteYaw-g.rotation.y); ctx.scale(k,k); ctx.drawImage(c,D.x0*D.ppu,D.z0*D.ppu); ctx.restore(); } }
function v3WreckFx(now,dt,put,lights){ const W=WRECK3D, T=now/1000, w=V3._ww||(V3._ww=new THREE.Vector3()), k=W.size, ks=Math.sqrt(k);   /* ks: smoke, sparks and flames grow less than the ship */
  V3.sparks=V3.sparks||[];
  for(const [e,g] of V3.objs){ const U=g.userData; if(!U.wreck||!g.visible) continue;
    const fl=0.75+0.15*Math.sin(T*13+e.id)+0.1*Math.sin(T*31)+0.08*Math.random();
    U.emb.color.setRGB(1,0.3+0.18*fl,0.06);
    U.acc+=dt*W.smoke; let guard=0;
    while(U.acc>=1&&guard++<20){ U.acc--; let r=Math.random(), em=U.emit[0]; for(const E of U.emit){ if((r-=E[1])<=0){ em=E; break; } }
      em[0].getWorldPosition(w); V3.smoke.push({ x:w.x+rand(-0.12,0.12)*k, y:w.y+rand(0,0.1)*k, z:w.z+rand(-0.12,0.12)*k, t:0, sz:rand(0.75,1.25)*W.smokeSize*ks, col:Math.random()<0.5?em[2]:pick(['#2f2d2b','#3d3a37','#4f4b47']), a:0.72, rise:1.6, life:W.smokeLife*rand(0.8,1.15) }); }
    U.eacc+=dt*W.embers; guard=0;
    while(U.eacc>=1&&guard++<20){ U.eacc--; const r=Math.random(); (r<0.4?U.crack:r<0.6?U.pod:pick(U.fires)).getWorldPosition(w);
      V3.sparks.push({ x:w.x, y:w.y, z:w.z, vx:rand(-0.35,0.35)*ks, vy:rand(0.7,1.6)*ks, vz:rand(-0.35,0.35)*ks, t:0, life:rand(0.9,1.8), col:pick(['#ff8a2a','#ffd23f','#ff6a20']) }); }
    /* small open flames out of the bent pod: licking upwards */
    U.pod.getWorldPosition(w);
    const flame=(x,y,z,n,f,seed)=>{ for(let i=0;i<n;i++){ const ph=(T*2.2+i/n+seed*0.37)%1, s=f*ks*(0.42-ph*0.28)*(0.8+0.4*Math.random());
      put(x+(Math.sin(T*7+i*2+seed)*0.06+ph*0.12)*ks, y+(0.05+ph*0.55*f)*ks, z+Math.cos(T*6+i+seed)*0.06*ks, s, ph<0.3?'#ffe08a':ph<0.65?'#ff8a2a':'#c43c10', (1-ph)*0.9); } };
    if(W.flames>0) flame(w.x,w.y,w.z,6,W.flames,e.id);
    if(W.fires>0) U.fires.forEach((f,j)=>{ f.getWorldPosition(w); flame(w.x,w.y,w.z,4,W.fires*0.6*(0.8+0.25*Math.sin(T*1.3+j*2)),e.id+j*3.1); });   /* the small fires (Nov 2026) */
    U.pod.getWorldPosition(w);
    const pw={ x:w.x, y:w.y, z:w.z };
    /* the glow in the crack */
    U.crack.getWorldPosition(w);
    if(W.glow>0){ put(w.x,w.y-0.1*k,w.z,1.1*W.glow*fl*ks,'#ff5a1a',0.35); put(w.x,w.y-0.15*k,w.z,0.5*W.glow*fl*ks,'#ffb347',0.5); }
    if(W.light>0){ lights.push({ x:w.x, y:w.y+0.6*ks, z:w.z, i:W.light*fl, c:0xff7a30, d:W.lightReach*ks }); lights.push({ x:pw.x, y:pw.y+0.5*ks, z:pw.z, i:W.light*0.6*fl, c:0xff9a40, d:W.lightReach*0.7*ks }); } }
  for(const s of V3.sparks){ s.t+=dt; s.x+=(s.vx+0.2)*dt; s.y+=s.vy*dt; s.z+=s.vz*dt; s.vy-=0.25*dt; const k=s.t/s.life; put(s.x,s.y,s.z,0.06+0.03*Math.sin(s.t*20),s.col,(1-k)*(0.7+0.3*Math.sin(s.t*25))); }
  V3.sparks=V3.sparks.filter(s=>s.t<s.life); }
const HIVE3D={ sapSpeed:0.35, sap:2, spores:5, sporeRise:1.6, sway:0.1, sag:0.9 };
const HIVE3D_COL={ body:'#3a2448', fold:'#5c3e6e', hurt:'#2c2034', root:'#38243f', foldHurt:'#46344f', dead:'#55505a', sap:'#a6ff4a', bud:'#a6ff4a', budWeak:'#56692f', crack:'#2f5a18' };
/* a tube along points that tapers from r0 to r1 (one mesh: cheap) */
function v3Tube(pts,r0,r1,n=12,rad=6){ const c=new THREE.CatmullRomCurve3(pts), geo=new THREE.TubeGeometry(c,n,r0,rad,false), P=geo.attributes.position, p=new THREE.Vector3();
  for(let i=0;i<=n;i++){ c.getPointAt(i/n,p); const k=1+(r1/r0-1)*i/n; for(let j=0;j<=rad;j++){ const v=i*(rad+1)+j; P.setXYZ(v,p.x+(P.getX(v)-p.x)*k,p.y+(P.getY(v)-p.y)*k,p.z+(P.getZ(v)-p.z)*k); } }
  P.needsUpdate=true; geo.computeBoundingSphere(); geo.userData.curve=c; return geo; }
function v3Hive(e){
  const g=new THREE.Group(), U=g.userData, id=e.id||0, C=HIVE3D_COL, own=U.own=[], H=1.9, h=(i,s)=>hash2(id,i,s), V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const mesh=(geo,m)=>{ own.push(geo); const o=new THREE.Mesh(geo,m); o.castShadow=true; return o; };
  const tw=0.5+h(1,1)*0.5, lump=h(1,2)*6;
  const bulbR=(t,a)=>1.1*Math.pow(Math.max(0,Math.sin(Math.PI*t)),0.7)*(1-0.3*t)*(1+0.07*Math.cos(7*(a+tw*t))+0.03*Math.sin(3*a+lump)*Math.sin(Math.PI*t));
  const surf=(t,a,out=0)=>{ const r=bulbR(t,a)+out; return V(Math.sin(a)*r,t*H,Math.cos(a)*r); };
  const body=grp(); g.add(body); U.body=body; U.mats=[];
  /* the bulb: a lathe, then pushed out into seven folds */
  const prof=[]; for(let i=0;i<=24;i++){ const t=i/24; prof.push(new THREE.Vector2(Math.max(0.001,1.1*Math.pow(Math.sin(Math.PI*t),0.7)*(1-0.3*t)),t*H)); }
  const bg=new THREE.LatheGeometry(prof,56), P=bg.attributes.position;
  for(let v=0;v<P.count;v++){ const x=P.getX(v), y=P.getY(v), z=P.getZ(v), r=Math.hypot(x,z); if(r<1e-3) continue; const a=Math.atan2(x,z), k=bulbR(y/H,a)/r; P.setXYZ(v,x*k,y,z*k); }
  bg.computeVertexNormals(); const bulb=mesh(bg,shiny(C.body)); body.add(bulb); U.bulb=bulb;
  U.folds=[]; for(let k=0;k<7;k++){ const pts=[]; for(let s=0;s<=6;s++){ const t=0.12+s*0.125, a=k*Math.PI*2/7-tw*t; pts.push(surf(t,a,-0.01)); }
    const f=mesh(v3Tube(pts,0.05,0.025,14,5),shiny(C.fold)); body.add(f); U.folds.push(f); }
  /* the heart (as before) and the mouth at the foot: a dark slit between two fleshy lips */
  const heart=part(v3EyeGeo(),v3HiveEye(U,own),0.3,0.3,0.3,0,1.2,0.65); body.add(heart); U.heart=heart;   /* the green eye: cells swim in it (HIVE_EYE) */
  const mz=bulbR(0.2,0)-0.02; body.add(ball(glow('#2a0d33'),0.26,0.16,0.08,0,0.38,mz)); for(const k of [-1,1]) body.add(ball(shiny(C.fold),0.28,0.06,0.09,0,0.38+k*0.13,mz-0.01));
  /* cracks: dark seams with a green glow deep inside; a few open below 66%, all below 33% */
  U.cracks=[]; for(let k=0;k<8;k++){ const t0=0.3+h(k,30)*0.45, a0=h(k,31)*Math.PI*2, pts=[]; let t=t0, a=a0;
    for(let s=0;s<4;s++){ pts.push(surf(t,a,0.005)); t+=(h(k,32+s)-0.5)*0.12+0.04; a+=(h(k,40+s)-0.5)*0.35; }
    const c=mesh(v3Tube(pts,0.03,0.012,8,4),glow(C.crack)); c.visible=false; body.add(c); U.cracks.push(c); }
  /* the sprout: a curl with a fleshy bud that glows */
  const sp=grp(0,H-0.08,0); body.add(sp); U.sprout=sp; const spts=[], curl=1.6+h(2,1)*0.6, side=h(2,2)<0.5?-1:1;
  for(let s=0;s<=8;s++){ const q=s/8, an=q*curl; spts.push(V(side*(1-Math.cos(an))*0.28,Math.sin(an)*0.28+q*0.2,0)); }
  sp.add(mesh(v3Tube(spts,0.07,0.025,12,6),shiny(C.body))); U.sproutTube=sp.children[0];
  const tip=spts[8]; U.bud=ball(shiny(C.fold),0.07,0.07,0.07,tip.x,tip.y,tip.z); U.budGlow=ball(glow(C.bud),0.045,0.045,0.045,tip.x,tip.y+0.03,tip.z+0.03); sp.add(U.bud,U.budGlow);
  /* the roots: thick at the bulb, tapering into the ground, with a rootlet each; sap runs up them */
  U.roots=[]; for(let i=0;i<7;i++){ const a=i*Math.PI*2/7+h(i,3)*0.35, d=V(Math.sin(a),0,Math.cos(a)), pp=V(Math.cos(a),0,-Math.sin(a)), w=(h(i,4)-0.5)*0.45, L=h(i,5)*0.35;
    const b0=surf(0.12,a,-0.1), rg=grp(b0.x,b0.y,b0.z); g.add(rg);
    const at=(r,y,wig)=>V(d.x*r+pp.x*wig-b0.x,y-b0.y,d.z*r+pp.z*wig-b0.z);
    const pts=[at(bulbR(0.16,a)-0.12,b0.y,0),at(0.9,0.2,w*0.3),at(1.2+L*0.4,0.1,w),at(1.5+L*0.7,0.03,-w*0.5),at(1.8+L,-0.2,-w*0.2)];
    const geo=v3Tube(pts,0.19,0.035,16,7), root=mesh(geo,fung(C.root)); rg.add(root);
    const p2=pts[2], s2=h(i,6)<0.5?-1:1, lp=[p2.clone(),p2.clone().add(V(d.x*0.2+pp.x*s2*0.2,-0.04,d.z*0.2+pp.z*s2*0.2)),p2.clone().add(V(d.x*0.35+pp.x*s2*0.38,-0.22,d.z*0.35+pp.z*s2*0.38))];
    const twig=mesh(v3Tube(lp,0.06,0.015,6,5),fung(C.root)); rg.add(twig);
    const sap=[]; for(let s=0;s<Math.max(0,HIVE3D.sap|0);s++){ const b=ball(glow(C.sap),0.05,0.05,0.05,0,0,0); rg.add(b); sap.push(b); }
    U.roots.push({ g:rg, curve:geo.userData.curve, parts:[root,twig], sap, dead:false }); }
  /* mushrooms and spore puffs between the roots */
  U.puffs=[]; for(let i=0;i<9;i++){ const a=(i+0.5)*Math.PI*2/9+h(i,7)*0.3, r=0.8+h(i,8)*0.55, x=Math.sin(a)*r, z=Math.cos(a)*r;
    if(i%3===2){ const s=0.08+h(i,9)*0.05, pf=ball(fung('#7d6290'),s,s*0.85,s,x,s*0.7,z); g.add(pf); g.add(ball(glow('#c7f05a'),s*0.3,s*0.3,s*0.3,x,s*1.45,z)); U.puffs.push(V(x,s*1.5,z)); continue; }
    for(let k=0;k<1+(h(i,10)*3|0);k++){ const ox=x+(h(i,11+k)-0.5)*0.22, oz=z+(h(i,14+k)-0.5)*0.22, ht=0.1+h(i,17+k)*0.14, cr=0.06+h(i,20+k)*0.07, lean=(h(i,23+k)-0.5)*0.5;
      const m=grp(ox,0,oz); m.rotation.set(lean,0,lean*0.6); m.add(cyl(fung('#bcae90'),0.014+cr*0.15,ht,0.014+cr*0.15,0,ht/2,0));
      m.add(part(GEO.half,fung(k%2?'#bcae90':'#8a6a9a'),cr,cr*0.6,cr,0,ht,0)); g.add(m); } }
  if(!U.puffs.length) U.puffs.push(V(0.9,0.1,0));
  /* spores drifting up from the puffs */
  U.spores=[]; for(let k=0;k<Math.max(0,HIVE3D.spores|0);k++){ const s=ball(glow('#c7f05a'),0.03,0.03,0.03,0,0,0); s.userData.from=U.puffs[k%U.puffs.length]; s.userData.ph=h(k,50); g.add(s); U.spores.push(s); }
  /* the wounds (WOUNDS, 12-brood-director.js): dark torn lips round a glowing slit, hidden until the hive's health drops below their mark */
  U.wounds=WOUNDS.map((w,i)=>{ const a3=Math.atan2(Math.cos(w.a),Math.sin(w.a)), p=surf(0.15+w.t*0.6,a3,0.01), wg=grp(p.x,p.y,p.z); wg.lookAt(p.x*2,p.y,p.z*2);
    wg.add(ball(glow('#1d0f24'),0.32,0.18,0.07,0,0,0)); wg.add(ball(glow('#6b3a5c'),0.34,0.06,0.08,0,0.13,0.01)); const slit=ball(glow('#b8ff5a'),0.24,0.09,0.08,0,0,0.02); wg.add(slit); wg.visible=false; body.add(wg); return { g:wg, slit, w }; });
  /* the petals it folds over itself (HIVE_SHELL, 12-brood-director.js): flat on the ground and hidden until it shuts */
  U.petals=[]; for(let k=0;k<7;k++){ const a=(k+0.5)*Math.PI*2/7, pv=grp(Math.sin(a)*0.55,0.02,Math.cos(a)*0.55); pv.rotation.order='YXZ'; pv.rotation.y=a;
    const m=new THREE.Mesh(v3PetalGeo(),shiny(k%2?'#4a2f5a':'#5c3e6e',{ side:THREE.DoubleSide })); m.castShadow=true; pv.add(m); const vein=mesh(v3Tube([0.1,0.35,0.6,0.85].map(t=>{ const q=petalAt(t); return V(0,q.y,q.z+0.03); }),0.028,0.012,8,4),glow('#6fae35')); pv.add(vein); pv.visible=false; g.add(pv); U.petals.push(pv); }
  U.hive=true; U.hurt=0; U.top=2.2; return g; }
/* one petal, standing closed: t 0 foot … 1 tip, z outwards; the pivot lies 0.55 from the middle of the hive */
function petalAt(t){ return { y:t*2.15, z:1.3*Math.pow(Math.max(0,Math.sin(Math.PI*(0.12+0.88*t))),0.7)*(1-0.3*t)-0.55, w:0.66*Math.pow(Math.max(0,Math.sin(Math.PI*(0.2+0.8*t))),0.75) }; }
function v3PetalGeo(){ if(GEO.hivePetal) return GEO.hivePetal; const n=14, m=6, P=[], I=[];
  for(let i=0;i<=n;i++){ const q=petalAt(i/n); for(let j=0;j<=m;j++){ const s=j/m*2-1; P.push(s*q.w,q.y,q.z-s*s*q.w*0.42+0.05*(1-s*s)); } }
  for(let i=0;i<n;i++) for(let j=0;j<m;j++){ const a=i*(m+1)+j, b=a+m+1; I.push(a,a+1,b,a+1,b+1,b); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setIndex(I); g.computeVertexNormals(); return GEO.hivePetal=g; }
function v3HiveShell(e,U,T){ if(!U.petals) return; const k=e.shutT?shellK(e):0;
  U.petals.forEach((p,i)=>{ p.visible=k>0; if(!k) return; p.rotation.x=(1-k)*1.45+Math.sin(T*2.2+i)*0.012; p.scale.setScalar(0.3+0.7*k); }); }
function v3HiveWounds(e,U,T){ if(!U.wounds) return; const f=e.hp/e.maxHp, on=hiveAcidOn(e);
  for(const o of U.wounds){ o.g.visible=on&&f<o.w.at; if(o.g.visible) o.slit.scale.set(0.24,0.09*(0.7+0.6*Math.abs(Math.sin(T*3+o.w.a*3))),0.08); } }
/* the look for a hurt level (0 healthy, 1 below 66%, 2 below 33%), as in hiveDraw in 2D: which roots wither, cracks, sagging, dim bud */
function v3HiveHurt(g,hurt){ const U=g.userData, C=HIVE3D_COL; if(U.hurt===hurt) return; U.hurt=hurt;
  U.roots.forEach((r,i)=>{ const dead=hurt>0&&(i%3===0||(hurt>1&&i%3===1)); r.dead=dead; r.g.scale.setScalar(dead?0.6:1); for(const p of r.parts) p.material=dead?shiny(C.dead,{ specular:0x222222, shininess:10 }):fung(C.root); for(const s of r.sap) s.visible=!dead; });
  U.cracks.forEach((c,i)=>c.visible=hurt>1||(hurt>0&&i<3));
  U.bulb.material=shiny(hurt>1?C.hurt:C.body); for(const f of U.folds) f.material=shiny(hurt>1?C.foldHurt:C.fold);
  U.body.scale.y=hurt>1?HIVE3D.sag:1; U.budGlow.material=glow(hurt>1?C.budWeak:C.bud); U.sprout.rotation.x=hurt>1?0.5:0; }
function v3PoseHive(e,g,T){ const U=g.userData, f=clamp(e.hp/e.maxHp,0,1), hurt=f<0.33?2:f<0.66?1:0, rate=[1,0.75,0.5][hurt], D=HIVE3D, p=new THREE.Vector3();
  v3HiveHurt(g,hurt);
  U.sprout.rotation.z=Math.sin(T*1.3*rate+e.id)*D.sway; U.sprout.rotation.y=Math.sin(T*0.6+e.id)*D.sway*2;
  U.budGlow.scale.setScalar(0.045*(1+0.25*Math.sin(T*3*rate+e.id)));
  U.roots.forEach((r,i)=>{ if(r.dead) return; r.sap.forEach((s,k)=>{ const q=((T*D.sapSpeed*rate+i*0.23+k/r.sap.length)%1+1)%1; r.curve.getPointAt(1-q,p);   /* from the tip up to the bulb */
    const rad=0.19+(0.035-0.19)*(1-q); s.position.set(p.x,p.y+rad*0.75,p.z); s.scale.setScalar(0.03+0.03*Math.sin(q*Math.PI)); }); });
  U.spores.forEach(s=>{ const q=((T*0.22+s.userData.ph)%1), o=s.userData.from; s.position.set(o.x+Math.sin(T*1.7+s.userData.ph*9)*0.12*q,o.y+q*D.sporeRise,o.z+Math.cos(T*1.3+s.userData.ph*7)*0.12*q); s.scale.setScalar(0.03*Math.sin(q*Math.PI)); });
  v3HiveShell(e,U,T);   /* folded shut (HIVE_SHELL) */
  v3HiveWounds(e,U,T);   /* torn open as it is hurt (WOUNDS) */
  v3PoseEye(e,U,T,rate); }
/* ---------- the hive's eye (Nov 2026): the green heart on the front is an eye full of swimming cells ----------
   A canvas texture on the heart ball (planar uv: the front half shows the canvas as a disc). With nobody near, now and then a few
   loose cells with a wriggling tail swim across it. When an enemy unit comes within HIVE_EYE.watch tiles the cells swarm in and
   clump together into a dark pupil that follows him; when he is gone they scatter again. A hurt hive's cells move slower. */
const HIVE_EYE={ fps:15, swimEvery:2.5, swimMax:3, swarm:7, watch:8, pupil:0.15, look:0.17, speed:0.3, panic:16, panicSpeed:3 };
const EYE_S=128, EYE_TAU=Math.PI*2;
function v3EyeGeo(){ if(GEO.eye) return GEO.eye; const g=new THREE.SphereGeometry(1,28,20), P=g.attributes.position, uv=g.attributes.uv;
  for(let i=0;i<P.count;i++) uv.setXY(i,0.5+P.getX(i)*0.5,0.5+P.getY(i)*0.5); uv.needsUpdate=true; return GEO.eye=g; }
function v3HiveEye(U,own){ const c=document.createElement('canvas'); c.width=c.height=EYE_S; const x=c.getContext('2d',CPU2D), tex=new THREE.CanvasTexture(c);
  tex.minFilter=THREE.LinearFilter; tex.generateMipmaps=false; const m=new THREE.MeshBasicMaterial({ map:tex }); own.push(tex,m);
  const bg=x.createRadialGradient(EYE_S*0.42,EYE_S*0.4,2,EYE_S/2,EYE_S/2,EYE_S/2); bg.addColorStop(0,'#dfffa8'); bg.addColorStop(0.5,'#a6ff4a'); bg.addColorStop(1,'#6fc02a');
  U.eye={ c, x, tex, bg, swim:[], swarm:[], next:0.8, spawn:0, pupil:0, lx:0.5, ly:0.55, acc:0, T:null, tgt:null, scan:0 }; eyeDraw(U.eye); return m; }
function eyeTarget(h){ const f=h.faction||'swarm', W=HIVE_EYE.watch*TILE; let best=null, bd=W*W;
  for(const u of G.ents){ if(u.dead||u.kind!=='unit'||!hostile(f,u.faction)) continue; const d=(u.x-h.x)**2+(u.y-h.y)**2; if(d<bd){ bd=d; best=u; } } return best; }
function eyeSteer(c,tx,ty,turn,dt){ let d=Math.atan2(ty-c.y,tx-c.x)-c.a; while(d>Math.PI) d-=EYE_TAU; while(d<-Math.PI) d+=EYE_TAU;
  c.a+=Math.max(-turn*dt,Math.min(turn*dt,d)); c.x+=Math.cos(c.a)*c.v*dt; c.y+=Math.sin(c.a)*c.v*dt; c.ph+=dt*(6+c.v*25); }
function eyeCell(x,c){ const S=EYE_S, n=8, L=c.len, ca=Math.cos(c.a), sa=Math.sin(c.a); x.beginPath();
  for(let i=0;i<=n;i++){ const q=i/n, w=Math.sin(c.ph-i*0.75)*q*0.03, bx=c.x-ca*q*L-sa*w, by=c.y-sa*q*L+ca*w; if(i) x.lineTo(bx*S,by*S); else x.moveTo(bx*S,by*S); }
  x.stroke(); x.save(); x.translate(c.x*S,c.y*S); x.rotate(c.a); x.beginPath(); x.ellipse(0,0,c.s*1.3*S,c.s*S,0,0,EYE_TAU); x.fill(); x.restore(); }
function eyeDraw(E){ const x=E.x, S=EYE_S; x.fillStyle=E.bg; x.fillRect(0,0,S,S);
  if(E.pupil>0.02){ x.beginPath(); x.arc(E.lx*S,E.ly*S,HIVE_EYE.pupil*S*E.pupil,0,EYE_TAU); x.fillStyle='rgba(12,26,5,'+Math.min(0.9,0.9*E.pupil).toFixed(2)+')'; x.fill(); }
  x.strokeStyle=x.fillStyle='rgba(18,40,8,0.85)'; x.lineWidth=2.6; x.lineCap='round'; for(const c of E.swim) eyeCell(x,c); for(const c of E.swarm) eyeCell(x,c); if(E.flee) for(const c of E.flee) eyeCell(x,c);
  x.beginPath(); x.arc(S*0.4,S*0.36,4,0,EYE_TAU); x.fillStyle='rgba(255,255,255,0.35)'; x.fill(); E.tex.needsUpdate=true; }
function v3PoseEye(h,U,T,rate){ const E=U.eye, D=HIVE_EYE; if(!E) return; (V3.eyeOf||(V3.eyeOf=new Map())).set(h.id,E);   /* for its last scream (eyeCarry) */ let dt=E.T==null?0:T-E.T; E.T=T; if(!(dt>0&&dt<0.5)) dt=0;
  E.acc+=dt; if(E.acc<1/Math.max(1,D.fps)) return; dt=Math.min(E.acc,0.2)*rate; E.acc=0; const R=(a,b)=>a+Math.random()*(b-a);
  E.scan-=dt; if(E.scan<=0){ E.scan=0.4; E.tgt=G?eyeTarget(h):null; }
  const t=E.tgt&&!E.tgt.dead?E.tgt:null; E.watching=!!t;
  if(t){ const dx=t.x-h.x, dz=t.y-h.y, d=Math.hypot(dx,dz)||1, near=1-Math.min(1,d/(D.watch*TILE)), k=Math.min(1,dt*4);   /* looks his way, a bit lower as he comes closer */
    E.lx+=(0.5+dx/d*D.look-E.lx)*k; E.ly+=(0.42-(dz<0?0.06:0)+0.04*near-E.ly)*k; }   /* the camera looks down on it: keep the pupil on the upper front */
  const near=E.swarm.filter(c=>Math.hypot(c.x-E.lx,c.y-E.ly)<0.12).length/Math.max(1,D.swarm);   /* the pupil fills as the cells clump */
  E.pupil+=((t?Math.min(1,near*1.2):0)-E.pupil)*Math.min(1,dt*2);
  /* the swarm: comes in while he is near, scatters when he is gone */
  E.spawn-=dt; if(t&&E.swarm.length<D.swarm&&E.spawn<=0){ E.spawn=0.12; const a=R(0,EYE_TAU); E.swarm.push({ x:0.5+Math.cos(a)*0.5, y:0.5+Math.sin(a)*0.5, a:a+Math.PI, v:D.speed, ph:R(0,9), s:0.032, len:0.16, k:E.swarm.length }); }
  E.swarm.forEach((c,i)=>{ if(t){ const oa=T*1.6+i*EYE_TAU/Math.max(1,E.swarm.length), or=0.07+(1-E.pupil)*0.05, tx=E.lx+Math.cos(oa)*or, ty=E.ly+Math.sin(oa)*or;
      c.v=Math.hypot(tx-c.x,ty-c.y)>0.1?D.speed*1.3:D.speed*0.6; eyeSteer(c,tx,ty,7,dt); }
    else { const a=Math.atan2(c.y-0.5,c.x-0.5); c.v=D.speed*1.5; eyeSteer(c,0.5+Math.cos(a),0.5+Math.sin(a),6,dt); } });
  E.swarm=E.swarm.filter(c=>t||Math.hypot(c.x-0.5,c.y-0.5)<0.56);
  /* the loose swimmers: only while nobody is near */
  E.next-=dt; if(!t&&!E.swarm.length&&E.next<=0&&E.swim.length<D.swimMax){ E.next=D.swimEvery*R(0.4,1.4); const a0=R(0,EYE_TAU);
    E.swim.push({ x:0.5+Math.cos(a0)*0.56, y:0.5+Math.sin(a0)*0.56, a:a0+Math.PI+R(-0.6,0.6), v:D.speed*R(0.7,1.2), ph:0, bend:R(-0.4,0.4), s:R(0.03,0.04), len:R(0.13,0.2) }); }
  for(const c of E.swim){ c.a+=c.bend*dt; c.x+=Math.cos(c.a)*c.v*dt; c.y+=Math.sin(c.a)*c.v*dt; c.ph+=dt*9; }
  E.swim=E.swim.filter(c=>Math.hypot(c.x-0.5,c.y-0.5)<0.62);
  eyeDraw(E); }
/* the last scream: every cell flees outward, the pupil flares wide and sheds cells in all directions (HIVE_EYE.panic per second) until the cave-in */
function v3EyePanic(E,tt,scream){ const D=HIVE_EYE; let dt=E.T==null?0:tt-E.T; E.T=tt; if(!(dt>0&&dt<0.5)) dt=0;
  E.acc+=dt; if(E.acc<1/Math.max(1,D.fps)) return; dt=Math.min(E.acc,0.2); E.acc=0; const R=(a,b)=>a+Math.random()*(b-a);
  if(!E.flee){ E.flee=[...E.swim,...E.swarm]; E.swim=[]; E.swarm=[]; E.burst=0;
    for(const c of E.flee){ c.a=Math.atan2(c.y-0.5,c.x-0.5)+R(-0.4,0.4); c.v=D.speed*D.panicSpeed*R(0.8,1.2); } }
  E.lx+=(0.5-E.lx)*Math.min(1,dt*6); E.ly+=(0.45-E.ly)*Math.min(1,dt*6);
  E.pupil=scream?Math.min(2,E.pupil+dt*4)*(1-0.5*Math.min(1,tt/HIVE_DEATH.scream)):Math.max(0,E.pupil-dt*3);
  if(scream){ E.burst+=dt*D.panic; for(;E.burst>=1;E.burst--){ const a=R(0,EYE_TAU), r=R(0,0.05);
    E.flee.push({ x:E.lx+Math.cos(a)*r, y:E.ly+Math.sin(a)*r, a, v:D.speed*D.panicSpeed*R(0.7,1.3), ph:R(0,9), s:R(0.026,0.036), len:R(0.12,0.18), wig:R(-0.6,0.6) }); } }
  for(const c of E.flee){ c.a+=(c.wig||0)*dt; c.x+=Math.cos(c.a)*c.v*dt; c.y+=Math.sin(c.a)*c.v*dt; c.ph+=dt*22; }
  E.flee=E.flee.filter(c=>Math.hypot(c.x-0.5,c.y-0.5)<0.62); eyeDraw(E); }
/* a dying hive's eye goes on from the live one: the same cells, pupil and look */
function eyeCarry(E,id){ const M=V3.eyeOf, O=M&&M.get(id); if(!O||O===E) return false; M.delete(id); for(const k of ['swim','swarm','pupil','lx','ly']) E[k]=O[k]; eyeDraw(E); return true; }
/* ---------- the membrane: a living web that grows across a tunnel ----------
   Each tile sends a half sheet towards every neighbour that is membrane or rock, so the sheets of a whole wall meet edge to edge and
   hang between fleshy knots like tissue between fingers. The top edge follows the world position (neighbours agree where they meet), dips
   between the knots and climbs into rock. Tendons run across, glowing veins between them. It breathes (a wave through the wall), shudders
   when hit, tears open as it loses health; while its egg chambers live the veins burn bright and the sheet is taut, once it is weakened
   the veins dim and it hangs slack. The model is rebuilt when a neighbour dies (v3MembKey). */
const MEMB={ breathe:0.22, breatheSpeed:1.7, slackBreathe:0.3, slackSpeed:1.1, slackBulge:1.35, shudder:0.5, sag:0.34, opTaut:0.72, opSlack:0.55 };
const MEMB_COL={ col:'#7a5a8e', vein:'#a6ff4a', veinWeak:'#56692f', tendon:'#3a2448', root:'#5c3e6e' };
const MEMB_DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
function v3MembNb(e){ const S=membraneTiles(), W=G.map.w, out=[];
  for(const [dx,dy] of MEMB_DIRS){ const x=e.tx+dx, y=e.ty+dy; if(x<0||y<0||x>=W||y>=G.map.h){ out.push('r'); continue; } const k=y*W+x;
    out.push(S.has(k)?'m':!walkableT(x,y)?'r':'-'); } return out; }
function v3MembKey(e){ return v3MembNb(e).join(''); }
function membTop(wx,wz){ return 1.18+0.2*Math.sin(wx*2.7+wz*1.3)+0.14*Math.sin(wx*1.1-wz*3.3); }   /* the ragged top edge, the same for both sheets meeting at a point */
function v3MembSheet(e,dx,dy,rock,own,i){
  const cx=e.tx+0.5, cz=e.ty+0.5, NU=8, NV=9, sgn=hash2(e.tx*2+dx+7,e.ty*2+dy+7,3)<0.5?-1:1, bow=0.07+hash2(e.tx,e.ty,i)*0.05;
  const rockH=rock?tileH(G.map.tiles[(e.ty+dy)*G.map.w+e.tx+dx])*0.92:0;
  const top=u=>{ const wx=cx+dx*u*0.5, wz=cz+dy*u*0.5, h=membTop(wx,wz)*(1-MEMB.sag*Math.sin(u*Math.PI/2)); return rock?h+(Math.min(Math.max(h,rockH),h+0.35)-h)*u*u:h; };
  const surf=(u,v,lift=0)=>{ const z=(sgn*bow*Math.sin(Math.PI*u)*Math.sin(Math.PI*Math.min(1,v*1.1))+lift*sgn)*(rock?1-u*0.6:1);
    return new THREE.Vector3(u*0.5,v*top(u),z); };
  /* the sheet itself */
  const pos=[], idx=[]; for(let j=0;j<=NV;j++) for(let k=0;k<=NU;k++){ const p=surf(k/NU,j/NV); pos.push(p.x,p.y,p.z); }
  for(let j=0;j<NV;j++) for(let k=0;k<NU;k++){ const a=j*(NU+1)+k, b=a+1, c=a+NU+1, d=c+1; idx.push(a,c,b,b,c,d); }
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); geo.setIndex(idx); geo.computeVertexNormals(); own.push(geo);
  const half=new THREE.Group(); half.rotation.y=Math.atan2(-dy,dx);   /* local +x runs from the knot to the edge */
  const sheet=new THREE.Mesh(geo,MAT.membTaut); sheet.castShadow=true; sheet.renderOrder=1; half.add(sheet); half.userData.sheet=sheet;
  /* tendons: two dark cords across the sheet, a vein of light running beside each, and fine veins branching off */
  const cord=(pts,r,m,lift)=>{ const c=new THREE.CatmullRomCurve3(pts.map(([u,v])=>surf(u,v,lift))), tg=new THREE.TubeGeometry(c,10,r,5,false); own.push(tg); const o=new THREE.Mesh(tg,m); half.add(o); return o; };
  const h1=hash2(e.tx,e.ty,i+11), h2=hash2(e.tx,e.ty,i+23);
  cord([[0,0.15+h1*0.2],[0.35,0.4],[0.7,0.6+h2*0.15],[1,0.75]],0.022,MAT.membTendon,0.012);
  cord([[0,0.85],[0.4,0.62+h1*0.1],[0.8,0.35],[1,0.2+h2*0.15]],0.018,MAT.membTendon,0.012);
  half.userData.veins=[ cord([[0,0.3+h1*0.2],[0.3,0.5],[0.65,0.72],[1,0.88]],0.009,MAT.membVein,0.02),
    cord([[0.15,0.95],[0.45,0.7],[0.8,0.55],[1,0.45]],0.008,MAT.membVein,0.02),
    cord([[0.3,0.5],[0.42,0.32],[0.55,0.12]],0.006,MAT.membVein,0.02), cord([[0.65,0.72],[0.75,0.9]],0.006,MAT.membVein,0.02) ];
  /* fleshy roots along the foot and a thick rim along the top */
  for(let k=0;k<3;k++){ const u=0.2+k*0.3, w=0.1+hash2(e.tx,e.ty,i*5+k)*0.06; half.add(ball(MAT.membRoot,0.13,w,0.12+w*0.5,u*0.5,0.03,0)); }
  const rim=[]; for(let k=0;k<=5;k++) rim.push([k/5,0.985]); cord(rim,0.014,MAT.membTendon,0);
  /* tears: dark ragged holes that open as it loses health */
  half.userData.tears=[]; for(let k=0;k<2;k++){ const u=0.35+k*0.35*hash2(e.tx,e.ty,i+40+k)+0.05, v=0.3+0.35*hash2(e.tx,e.ty,i+50+k), r=0.07+0.05*hash2(e.tx,e.ty,i+60+k);
    const sh=new THREE.Shape(); for(let a=0;a<=12;a++){ const ang=a/12*Math.PI*2, rr=r*(0.6+0.7*hash2(e.tx*13+a,e.ty,i+k)); sh[a?'lineTo':'moveTo'](Math.cos(ang)*rr,Math.sin(ang)*rr*1.4); }
    const tg=new THREE.ShapeGeometry(sh); own.push(tg); const t=new THREE.Mesh(tg,MAT.membTear), p=surf(u,v,0.006); t.position.copy(p); t.visible=false;
    t.userData.at=0.75-k*0.3-0.1*hash2(e.tx,e.ty,i+70+k); half.add(t); half.userData.tears.push(t); }
  return half; }
function v3Membrane(e){
  if(!MAT.membTaut){ const sh=o=>v3Fogify(new THREE.MeshPhongMaterial({ color:MEMB_COL.col, emissive:'#2a1236', specular:0x8a7aa0, shininess:40, side:THREE.DoubleSide, transparent:true, depthWrite:false, ...o }));
    MAT.membTaut=sh({ opacity:MEMB.opTaut }); MAT.membSlack=sh({ opacity:MEMB.opSlack, color:'#6a4e78' });
    MAT.membTendon=shiny(MEMB_COL.tendon); MAT.membRoot=fung(MEMB_COL.root); MAT.membVein=glow(MEMB_COL.vein); MAT.membVeinWeak=glow(MEMB_COL.veinWeak);
    MAT.membTear=v3Fogify(new THREE.MeshBasicMaterial({ color:'#120816', side:THREE.DoubleSide })); }
  const g=new THREE.Group(), U=g.userData, own=[], nb=v3MembNb(e); U.own=own; U.memb=true; U.nkey=nb.join(''); U.halves=[];
  let dirs=MEMB_DIRS.map((d,i)=>[d,nb[i]]).filter(([d,n])=>n!=='-');
  if(!dirs.length) dirs=[[MEMB_DIRS[0],'-'],[MEMB_DIRS[1],'-']];   /* alone in the open: a single sheet across */
  dirs.forEach(([[dx,dy],n],i)=>{ const h=v3MembSheet(e,dx,dy,n==='r',own,i); g.add(h); U.halves.push(h); });
  /* the knot in the middle: a tendon column with a swelling at the top and a fleshy foot */
  const top=membTop(e.tx+0.5,e.ty+0.5), H=(k)=>hash2(e.tx,e.ty,90+k); U.knot=part(GEO.taper,MAT.membTendon,0.06,top,0.06,0,top/2,0); U.knot.rotation.set((H(1)-0.5)*0.15,0,(H(2)-0.5)*0.15); g.add(U.knot);
  for(let k=0;k<5;k++){ const y=0.08+k*top/5.2, w=0.1-k*0.012+H(k+3)*0.03; g.add(ball(MAT.membRoot,w,0.09+H(k+9)*0.05,w*0.9,(H(k+15)-0.5)*0.05,y,(H(k+21)-0.5)*0.05)); }   /* a lumpy, tapering knot of flesh */
  g.add(ball(MAT.membRoot,0.22,0.08,0.22,0,0.02,0)); g.add(ball(MAT.membTendon,0.045,0.07,0.045,0,top-0.02,0));
  U.bud=ball(MAT.membVein,0.035,0.035,0.035,(H(30)-0.5)*0.04,top*0.55,0.05); g.add(U.bud);   /* a glowing node half-way up the knot */
  U.top=top+0.2; U.phase=(e.tx+e.ty)*0.55; return g; }
function v3PoseMembrane(e,g,T){ const U=g.userData, weak=!e.invuln, f=clamp(e.hp/e.maxHp,0,1), hit=e.flash>0;
  const M=MEMB, br=weak?M.slackBulge+M.slackBreathe*Math.sin(T*M.slackSpeed+U.phase):1+M.breathe*Math.sin(T*M.breatheSpeed+U.phase), sh=hit?Math.sin(T*70)*M.shudder:0;
  MAT.membTaut.opacity=M.opTaut; MAT.membSlack.opacity=M.opSlack;
  const sm=weak?MAT.membSlack:MAT.membTaut, vm=weak?MAT.membVeinWeak:MAT.membVein;
  for(const h of U.halves){ h.scale.set(1,weak?0.93:1,br+sh); if(h.userData.sheet.material!==sm) h.userData.sheet.material=sm;
    for(const v of h.userData.veins) if(v.material!==vm) v.material=vm;
    for(const t of h.userData.tears) t.visible=f<t.userData.at; }
  U.bud.scale.setScalar(0.04*(1+(weak?0.1:0.5)*Math.max(0,Math.sin(T*2.4+U.phase)))); if(U.bud.material!==vm) U.bud.material=vm;
  g.rotation.z=hit?Math.sin(T*55)*0.015:0; }
/* The Seed's split husk (Nov 2026; crate flags heart+husk), at the back of the Matron's lair in The Matron: the bottom half of
   the bulb, hollow and dark inside, three shards of rind curled back outward, withered roots and a dried purple crust.
   Nothing glows, pulses or bobs. */
function v3SeedHusk(e){ const g=new THREE.Group(), U=g.userData, V=(x,y,z)=>new THREE.Vector3(x,y,z), UP=V(0,1,0);
  const seg=(m,r,a,b)=>{ const d=b.clone().sub(a), L=d.length(), o=part(GEO.cyl,m,r,L,r,0,0,0); o.position.copy(a).addScaledVector(d,0.5); o.quaternion.setFromUnitVectors(UP,d.normalize()); return o; };
  const rind=mat('#3d2f22'), rind2=mat('#4a3a2b'), dark=mat('#120c08'), crust=mat('#5a3a6a'), dead=mat('#2a2119');
  g.add(ball(rind,0.3,0.16,0.3,0,0.12,0));   /* the bottom of the bulb */
  g.add(ball(dark,0.24,0.06,0.24,0,0.27,0));   /* the hollow inside */
  for(const [a,tilt] of [[0.3,0.9],[2.4,1.0],[4.4,0.85]]){ const sh=new THREE.Group(); sh.position.set(Math.cos(a)*0.22,0.26,Math.sin(a)*0.22); sh.rotation.y=-a; g.add(sh);
    const p=part(GEO.lowball,rind2,0.06,0.26,0.16,0,0.12,0); p.rotation.z=-tilt; sh.add(p); }   /* the shards, curled back */
  g.add(ball(crust,0.32,0.012,0.22,0.16,0.012,0.06));   /* dried sap on the ground */
  for(let i=0;i<5;i++){ const a=i*1.25+0.4, L=0.42+0.08*(i%2), p0=V(Math.cos(a)*0.2,0.04,Math.sin(a)*0.2), p1=V(Math.cos(a+0.1)*L,0.012,Math.sin(a+0.1)*L);
    g.add(seg(dead,0.022,p0,p1)); }   /* withered roots */
  U.top=0.5; return g; }
/* ---------- The Matron's Seed (Nov 2026; crate flag `heart`) ----------
   A knot as big as a man, torn out of her roots: a bulb that narrows upward under a rind of bark plates, purple sap glowing
   through zigzag cracks, a bent tip with a green bud, torn root fibres splayed over the ground with beads of sap, a purple haze.
   It does not bob (it is rooted); the core pulses with the same double thump as in 2D (seedBeat in 31-rogue.js). */
function v3Seed(e){ const g=new THREE.Group(), U=g.userData, V=(x,y,z)=>new THREE.Vector3(x,y,z), UP=V(0,1,0), Z=V(0,0,1);
  const seg=(m,r,a,b)=>{ const d=b.clone().sub(a), L=d.length(), o=part(GEO.cyl,m,r,L,r,0,0,0); o.position.copy(a).addScaledVector(d,0.5); o.quaternion.setFromUnitVectors(UP,d.normalize()); return o; };
  const rind=mat('#4a3322'), rind2=mat('#5e4129'), dark=mat('#1e140d'), sap=glow('#c38bff'), RX=0.3, RY=0.34, CY=0.36;
  const body=new THREE.Group(); body.position.y=CY; g.add(body); U.body=body;
  body.add(ball(rind,RX,RY,RX,0,0,0)); body.add(ball(rind,0.17,0.2,0.17,0.01,0.28,0));   /* the bulb and its narrowing neck */
  const onSkin=(a,h,out)=>{ const q=Math.sqrt(Math.max(0,1-(h/RY)**2)), n=V(Math.cos(a)*q/RX,h/RY**2,Math.sin(a)*q/RX).normalize(); return { p:V(Math.cos(a)*RX*q*out,h*out,Math.sin(a)*RX*q*out), n }; };
  for(let i=0;i<11;i++){ const s=onSkin(i*2.4+0.3,-0.22+((i*7)%11)/11*0.42,1.0), o=part(GEO.lowball,i%3?rind2:dark,0.1+0.03*(i%2),0.12,0.04,s.p.x,s.p.y,s.p.z); o.quaternion.setFromUnitVectors(Z,s.n); body.add(o); }   /* bark plates */
  U.cracks=[];
  for(const a of [0.4,1.9,3.3,4.8]){ let prev=null; for(let j=0;j<5;j++){ const s=onSkin(a+(j%2?0.13:-0.08),0.24-j*0.11,1.02); if(prev){ const c=seg(sap,0.016,prev,s.p); body.add(c); U.cracks.push(c); } prev=s.p; } }   /* sap through the cracks */
  const tip=new THREE.Group(); tip.position.set(0.02,0.44,0); tip.rotation.z=-0.45; body.add(tip);
  tip.add(part(GEO.cone,rind,0.08,0.24,0.08,0,0.1,0)); U.bud=ball(glow('#a6ff4a'),0.035,0.035,0.035,0,0.23,0); tip.add(U.bud);
  U.beads=[];
  for(let i=0;i<7;i++){ const a=i*0.9+0.2, L=0.5+0.14*(i%3), w=(i%2?1:-1)*0.07, at=(f,y,o)=>V(Math.cos(a+o)*L*f,y,Math.sin(a+o)*L*f);
    const p0=at(0.2,0.04,0), p1=at(0.55,0.02,w), p2=at(0.82,0.015,-w*0.4), p3=at(1,0.01,w*0.6);
    g.add(seg(dark,0.035,p0,p1)); g.add(seg(dark,0.024,p1,p2)); g.add(seg(dark,0.014,p2,p3)); const bd=ball(sap,0.02,0.02,0.02,p1.x,p1.y+0.02,p1.z); g.add(bd); U.beads.push(bd); }   /* torn root fibres with beads of sap */
  U.halo=ball(glow('#c38bff',{ transparent:true, opacity:0.08, depthWrite:false }),0.45,0.42,0.45,0,CY,0); U.halo.castShadow=false; g.add(U.halo);
  U.seed=true; U.top=0.95; return g; }
function v3PoseSeed(U,T){ const k=seedBeat(T);
  U.body.scale.setScalar(1+0.03*k); U.halo.scale.set(0.45*(1+0.15*k),0.42*(1+0.15*k),0.45*(1+0.15*k));
  for(const c of U.cracks) c.scale.x=c.scale.z=0.016*(1+1.1*k);
  for(const b of U.beads) b.scale.setScalar(0.02*(1+0.6*k)); U.bud.scale.setScalar(0.035*(1+0.2*Math.sin(T*1.3))); }
/* a Mycelium shaft (Dec 2026): the black pit with a glow far below, ringed by a lumpy lip of hardened resin (overlapping lumps of their own
   size and height) in a ragged stain, dark hypha veins running out over the ground and light spots in the lip */
function v3ShaftLip(g,e){ const H=(i,k)=>hash2(i,k+(e.id%97)*13,64), V=(x,y,z)=>new THREE.Vector3(x,y,z), UP=V(0,1,0);
  const seg=(m,r,a,b)=>{ const d=b.clone().sub(a), L=d.length(), o=part(GEO.cyl,m,r,L,r,0,0,0); o.position.copy(a).addScaledVector(d,0.5); o.quaternion.setFromUnitVectors(UP,d.normalize()); return o; };
  for(let i=0;i<6;i++){ const a=H(i,0)*Math.PI*2, d=0.12+H(i,1)*0.18, st=part(GEO.disc,mat('#1c1520',{ transparent:true, opacity:0.55, depthWrite:false }),0.6+H(i,2)*0.35,1,0.5+H(i,3)*0.3,Math.cos(a)*d,0.01+i*0.001,Math.sin(a)*d); st.rotation.y=H(i,4)*3; st.castShadow=false; g.add(st); }   /* a stain with a ragged edge */
  g.add(part(GEO.disc,glow('#050507'),0.6,1,0.52,0,0.03,0)); g.add(part(GEO.disc,glow('#2c5214',{ transparent:true, opacity:0.3 }),0.16,1,0.11,0.04,0.031,0.03));   /* the pit, a faint glow far below */
  const res=[mat('#2a1d33'),mat('#341c3e'),mat('#22162b')], hi=mat('#46284f');
  for(let i=0;i<24;i++){ const a=i/24*Math.PI*2+(H(i,5)-0.5)*0.2, r=0.6+H(i,6)*0.14, s=0.07+H(i,7)*0.08;   /* the lip: overlapping lumps of resin, low and uneven */
    const l=part(GEO.ball,H(i,8)<0.2?hi:res[i%3],s*(1.2+H(i,9)*0.6),s*(0.45+H(i,10)*0.6),s,Math.cos(a)*r,s*0.15,Math.sin(a)*r*0.88); l.rotation.y=-a; g.add(l); }
  for(let i=0;i<8;i++){ const a=i/8*Math.PI*2+H(i,13)*0.5; let p=V(Math.cos(a)*0.7,0.012,Math.sin(a)*0.62), b=a;   /* veins wandering out over the ground */
    for(let k=0;k<5;k++){ b+=(H(i,k+14)-0.5)*0.9; const q=V(p.x+Math.cos(b)*0.12,0.01,p.z+Math.sin(b)*0.11); g.add(seg(res[k%3],0.012-k*0.0018,p,q)); p=q; } }
  for(let i=0;i<4;i++){ const a=H(i,20)*Math.PI*2; g.add(ball(glow('#8fd64a'),0.018,0.014,0.018,Math.cos(a)*0.66,0.09,Math.sin(a)*0.58)); } }
/* ---------- relics in 3D (Nov 2026; crates with `relic`, js/content/relics.js) ----------
   Every hidden item has its own small model, after its 2D sprite: the orange Flight Recorder with its reflective bands, the
   Station Chief's mug with frozen coffee, the scorched Survey Scuttler Core with its red eye, the half-rolled Colony Charter with
   its wax seal, Mira's plush rabbit with its name tag, the Convoy Cassette, the Fossil Shard with the claw pressed in, and the
   bleached Expedition Flag. They lie still on the ground (a little bigger than true size, so they read from the camera) and a
   glint flashes on them now and then, only while a soldier can see the spot. The flag and the rabbit's tag move in the wind.
   The four ancient eggs share a shape but each has its own stone, cracks and inner light (the colours of their 2D sprites); they
   beat slowly, faster and brighter while the Brood is hatching one, and two rings on the ground show how far a soldier has
   secured it (gold) and how far the Brood has hatched it (green), as in 2D. Tunables in RELIC3D. */
const RELIC3D = { scale:1.4, stayScale:2.1, eggScale:1.0, oldEggScale:1.2, glintEvery:3.2, glintTime:0.4, glintSize:0.55, wind:1, ringSecure:0.62, ringHatch:0.74 };
const RELIC_EGG3D = {
  'egg-maw':   { stone:'#5b544a', lit:'#776e60', glow:'#c97a24', core:'#ffd23f', crack:'#2a2620', seams:3 },
  'egg-mare':  { stone:'#4a4038', lit:'#62564a', glow:'#8a5a2a', core:'#e8a640', crack:'#211b16', seams:2, cupboard:true },
  'egg-convoy':{ stone:'#6a4a3a', lit:'#86604a', glow:'#ff5a1a', core:'#ffb347', crack:'#ff8a2a', seams:4, hot:true },
  'egg-depths':{ stone:'#2e2836', lit:'#43394f', glow:'#4fae22', core:'#a6ff4a', crack:'#120e16', seams:5, veins:true },
  'old-egg':   { stone:'#5b544a', lit:'#776e60', glow:'#a6ff4a', core:'#ffd23f', crack:'#2a2620', seams:3 } };   /* an Old Egg the Brood wakes into a nest (mission.oldEggs), as its 2D sprite */
function v3RelicHash(id,k){ let h=2166136261; const s=id+':'+k; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return ((h>>>0)%1000)/1000; }
function v3StarTex(){ if(V3.starTex) return V3.starTex; const c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d',CPU2D);
  const gr=x.createRadialGradient(32,32,0,32,32,14); gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=gr; x.fillRect(0,0,64,64);
  x.fillStyle='rgba(255,250,220,.95)'; x.beginPath(); x.moveTo(32,2); x.lineTo(35,29); x.lineTo(62,32); x.lineTo(35,35); x.lineTo(32,62); x.lineTo(29,35); x.lineTo(2,32); x.lineTo(29,29); x.closePath(); x.fill();
  return V3.starTex=new THREE.CanvasTexture(c); }
/* a part of an item: the model is built at true size around the origin, the group is scaled up by RELIC3D.scale */
function v3RelicItem(r,U){ const g=new THREE.Group(), H=k=>v3RelicHash(r.id,k), K=mat('#121418'), V=(x,y,z)=>new THREE.Vector3(x,y,z), UP=V(0,1,0);
  const seg=(m,rad,a,b)=>{ const d=b.clone().sub(a), L=d.length(), o=part(GEO.cyl,m,rad,L,rad,0,0,0); o.position.copy(a).addScaledVector(d,0.5); o.quaternion.setFromUnitVectors(UP,d.normalize()); return o; };
  switch(r.id){
  case 'blackbox': { /* the orange box with white reflective bands and a carry handle, dented, lying a little on its side */
    const b=new THREE.Group(); b.rotation.z=0.12; b.position.y=0.02; g.add(b); const or=mat('#e2661a'), wh=shiny('#eef0ee',{ specular:0xffffff, shininess:90 });
    b.add(box(or,0.3,0.2,0.2,0,0.1,0)); for(const x of [-0.08,0.08]) b.add(box(wh,0.04,0.205,0.205,x,0.1,0));
    b.add(box(mat('#b84a0a'),0.05,0.03,0.01,0.1,0.06,0.101)); b.add(box(mat('#b84a0a'),0.04,0.04,0.01,-0.11,0.14,-0.101));   /* dents */
    b.add(box(K,0.31,0.02,0.21,0,0.01,0));
    for(const x of [-0.06,0.06]) b.add(box(mat('#3a3f48'),0.02,0.06,0.03,x,0.23,0)); b.add(box(mat('#3a3f48'),0.14,0.02,0.03,0,0.26,0));   /* the handle */
    break; }
  case 'mug': { /* a white mug, red slogan band, coffee frozen on top with frost, the handle on the side */
    const wh=shiny('#f2f0ea',{ specular:0xffffff, shininess:60 }); g.add(cyl(wh,0.08,0.18,0.08,0,0.09,0)); g.add(cyl(mat('#c8322a'),0.082,0.05,0.082,0,0.1,0));
    g.add(cyl(mat('#3a2216'),0.07,0.01,0.07,0,0.176,0)); g.add(cyl(shiny('#9fb4c0',{ transparent:true, opacity:0.45, specular:0xffffff, shininess:120 }),0.05,0.004,0.05,0.01,0.18,-0.01)); for(let i=0;i<4;i++){ const a=i*1.6; g.add(ball(mat('#c8d6de'),0.006,0.003,0.006,Math.cos(a)*0.05,0.181,Math.sin(a)*0.05)); }   /* frost on the frozen coffee */
    const hd=new THREE.Mesh(GEO.torus,wh); hd.scale.set(0.045,0.045,0.06); hd.rotation.set(0,0,Math.PI/2); hd.position.set(0.09,0.1,0); hd.castShadow=true; g.add(hd);
    g.rotation.y=H('r')*6.3; break; }
  case 'drone': { /* a scorched metal sphere, half dug in, a red camera eye, two antennae (one bent), an ember */
    const s=new THREE.Group(); s.position.y=0.1; g.add(s); s.add(ball(shiny('#7d8ea2',{ specular:0xaab4bf, shininess:50 }),0.15,0.15,0.15,0,0,0));
    for(let i=0;i<5;i++){ const a=i*1.7, y=-0.05+((i*3)%5)*0.04; s.add(ball(mat('#2a2e34'),0.045,0.04,0.045,Math.cos(a)*0.118,y,Math.sin(a)*0.118)); }   /* scorch marks */
    s.add(rotX(cyl(K,0.06,0.03,0.06,0,0.02,0.135),Math.PI/2)); const eye=ball(glow('#e2463a'),0.035,0.035,0.02,0,0.02,0.155); s.add(eye); U.eye=eye;
    s.add(seg(mat('#aab4bf'),0.007,V(-0.07,0.11,0),V(-0.1,0.27,0))); s.add(seg(mat('#aab4bf'),0.007,V(0.07,0.11,0),V(0.11,0.2,0))); s.add(seg(mat('#aab4bf'),0.007,V(0.11,0.2,0),V(0.2,0.22,0.02)));
    U.ember=ball(glow('#ff8a2a'),0.015,0.015,0.015,0.1,-0.06,0.1); s.add(U.ember); g.rotation.y=H('r')*6.3; break; }
  case 'charter': { /* rolled parchment, half open, lines of writing, a red wax seal with two ribbon tails */
    const pa=mat('#d8c79a'), pa2=mat('#bfae82'); const roll=cyl(pa,0.045,0.3,0.045,0,0.045,-0.1); roll.rotation.z=Math.PI/2; g.add(roll);
    g.add(rotZ(cyl(pa2,0.02,0.302,0.02,0,0.045,-0.1),Math.PI/2)); g.add(box(pa,0.28,0.006,0.2,0,0.004,0.01));
    for(let j=0;j<4;j++) g.add(box(mat('#8a7a5a'),j===3?0.12:0.2,0.002,0.008,-0.02-(j===3?0.04:0),0.009,-0.04+j*0.035));
    g.add(cyl(mat('#b02a20'),0.03,0.012,0.03,0.08,0.012,0.07)); g.add(cyl(glow('#e2463a'),0.014,0.004,0.014,0.08,0.02,0.07));
    for(const k of [-1,1]){ const rb=box(mat('#b02a20'),0.012,0.003,0.06,0.08+k*0.012,0.006,0.115); rb.rotation.y=k*0.3; g.add(rb); }
    g.rotation.y=H('r')*6.3; break; }
  case 'rabbit': { /* a worn white toy rabbit, sitting: long ears (one flopped), pink nose, button eyes, a paper tag on a string */
    const F=mat('#e4e0d8'), S=mat('#b8b2a6'), P=mat('#e8a0a8'); g.add(ball(F,0.1,0.11,0.09,0,0.1,0)); g.add(ball(mat('#ffffff'),0.06,0.07,0.03,0,0.1,0.07));
    g.add(ball(F,0.075,0.07,0.07,0,0.24,0.01)); g.add(ball(P,0.012,0.01,0.01,0,0.24,0.08)); for(const x of [-0.03,0.03]) g.add(ball(K,0.011,0.011,0.008,x,0.26,0.066));
    for(const x of [-0.04,0.04]) g.add(ball(S,0.012,0.004,0.004,x*1.2,0.235,0.07));   /* whisker stitches */
    const e1=grp(-0.03,0.3,0); e1.add(ball(F,0.025,0.1,0.02,0,0.08,0)); e1.add(ball(P,0.012,0.07,0.01,0,0.08,0.012)); e1.rotation.z=0.15; g.add(e1);
    const e2=grp(0.035,0.3,0); e2.add(ball(F,0.025,0.1,0.02,0,0.08,0)); e2.rotation.set(0.3,0,-1.4); g.add(e2);   /* the flopped ear */
    for(const x of [-0.07,0.07]) g.add(ball(F,0.03,0.03,0.04,x,0.04,0.06)); for(const x of [-0.05,0.05]) g.add(ball(F,0.035,0.03,0.05,x,0.02,0.08));   /* paws and feet */
    const tag=grp(0.05,0.17,0.06); tag.add(seg(S,0.003,V(0,0,0),V(0,-0.06,0))); tag.add(box(mat('#e8d6a8'),0.05,0.035,0.004,0,-0.08,0)); tag.add(box(mat('#3a3020'),0.03,0.004,0.005,0,-0.08,0)); g.add(tag); U.tag=tag;
    g.rotation.y=H('r')*6.3; break; }
  case 'cassette': { /* a black tape: two reels behind a window, a hand-written label, a loop of tape pulled out */
    const c=new THREE.Group(); c.rotation.set(0.05,0,0.08); c.position.y=0.02; g.add(c); c.add(box(mat('#1c1d22'),0.26,0.03,0.17,0,0.015,0));
    c.add(box(mat('#e8dcc0'),0.22,0.004,0.06,0,0.032,-0.045)); c.add(box(mat('#2a3a7a'),0.16,0.002,0.006,-0.01,0.035,-0.05));   /* the label, HOLLOW LIGHT in pen */
    c.add(box(mat('#3a3e46'),0.13,0.004,0.05,0,0.032,0.035)); for(const x of [-0.04,0.04]){ c.add(cyl(mat('#e8e8e4'),0.022,0.006,0.022,x,0.034,0.035)); c.add(cyl(K,0.008,0.008,0.008,x,0.036,0.035)); }
    const tp=mat('#5a3a22'); c.add(seg(tp,0.004,V(-0.06,0.01,0.085),V(-0.1,0.003,0.18))); c.add(seg(tp,0.004,V(-0.1,0.003,0.18),V(0.02,0.003,0.2))); c.add(seg(tp,0.004,V(0.02,0.003,0.2),V(0.06,0.01,0.085)));
    g.rotation.y=H('r')*6.3; break; }
  case 'fossil': { /* a broken slab of rock with a long hooked claw pressed into it, and a smaller one beside it */
    const st=mat('#7a7166'), dk=mat('#2a2620'); const sl=part(GEO.lowball,st,0.2,0.07,0.15,0,0.05,0); sl.rotation.y=0.4; g.add(sl); g.add(part(GEO.lowball,mat('#958b7c'),0.12,0.04,0.1,0.06,0.08,-0.03));
    const c1=part(GEO.claw,dk,0.025,0.02,0.18,-0.06,0.1,-0.04); c1.rotation.set(-0.15,0.5,0); g.add(c1); const c2=part(GEO.claw,dk,0.018,0.015,0.1,0.07,0.1,0.05); c2.rotation.set(-0.15,0.9,0); g.add(c2);
    g.add(part(GEO.lowball,mat('#d8cfbd'),0.02,0.01,0.02,-0.1,0.1,0.05)); g.add(part(GEO.lowball,mat('#d8cfbd'),0.015,0.01,0.015,0.03,0.105,0.0));   /* pale chips */
    for(const [x,z,a] of [[-0.02,0.08,0.3],[0.1,-0.05,1.2],[-0.12,-0.06,2.1]]){ const c=box(mat('#3d3830'),0.004,0.012,0.07,x,0.09,z); c.rotation.y=a; g.add(c); }   /* cracks in the slab */
    for(let i=0;i<3;i++){ const a=i*2.1+0.5; g.add(part(GEO.lowball,i%2?st:mat('#5e564c'),0.04,0.025,0.035,Math.cos(a)*0.24,0.015,Math.sin(a)*0.2)); }   /* broken-off bits round it */
    g.rotation.y=H('r')*6.3; break; }
  case 'flag': { /* a bent pole, the cloth torn and bleached almost white, two bullet holes; the cloth moves in the wind */
    const pm=mat('#9aa0a8'); g.add(seg(pm,0.012,V(0,0,0),V(0.02,0.42,0))); g.add(seg(pm,0.012,V(0.02,0.42,0),V(0.09,0.62,0)));
    const cl=[mat('#ece8dc',{ side:THREE.DoubleSide }),mat('#d8d0c0',{ side:THREE.DoubleSide }),mat('#c9a8a0',{ side:THREE.DoubleSide })]; U.cloth=[];
    let parent=grp(0.07,0.56,0); parent.rotation.z=0.35; g.add(parent);   /* the cloth hangs from the bent top, as strips that each turn a little */
    for(let i=0;i<5;i++){ const w=0.07, h=i===4?0.13:0.21-(i===2?0.03:0), p=grp(i?w:0,0,0); p.add(box(cl[i===1?2:i%2],w,h,0.004,w/2,-h/2,0));
      if(i===1||i===3) p.add(box(K,0.012,0.012,0.006,w/2,-0.06-i*0.01,0)); parent.add(p); U.cloth.push(p); parent=p; }
    g.rotation.y=0; break; }   /* the cloth flies to the east (+x), Dec 2026 */
  default: g.add(box(mat('#3a3f48'),0.2,0.14,0.2,0,0.07,0)); g.add(ball(glow('#9ff0ff'),0.05,0.05,0.05,0,0.17,0)); }
  return g; }
/* an ancient egg: an upright stone oval, a lit side, cracks, glowing seams and an inner light; the mare egg stands in the
   miners' cupboard, the depths egg has lit veins */
function v3RelicEgg(r,U){ const O=RELIC_EGG3D[r.id]||RELIC_EGG3D['egg-maw'], g=new THREE.Group(), H=k=>v3RelicHash(r.id,k), V=(x,y,z)=>new THREE.Vector3(x,y,z), UP=V(0,1,0);
  const RX=0.2, RY=0.31, CY=0.31, seg=(m,rad,a,b)=>{ const d=b.clone().sub(a), L=d.length(), o=part(GEO.cyl,m,rad,L,rad,0,0,0); o.position.copy(a).addScaledVector(d,0.5); o.quaternion.setFromUnitVectors(UP,d.normalize()); return o; };
  const onSkin=(a,h)=>{ const q=Math.sqrt(Math.max(0,1-(h/RY)**2)); return V(Math.cos(a)*RX*q*1.02,CY+h*1.02,Math.sin(a)*RX*q*1.02); };
  const body=new THREE.Group(); g.add(body); U.body=body;
  body.add(ball(mat(O.stone),RX,RY,RX,0,CY,0)); body.add(ball(mat(O.lit),RX*0.8,RY*0.86,RX*0.8,-0.03,CY+0.04,0.035));   /* the stone and its lit side */
  body.add(ball(mat(O.crack),0.24,0.04,0.24,0,0.03,0));   /* where it sits in the dust */
  for(let i=0;i<6;i++){ let prev=null; const a=i*1.05+H('c'+i)*0.6; for(let j=0;j<3;j++){ const p=onSkin(a+(j%2?0.12:-0.06),0.18-i%3*0.06-j*0.07); if(prev) body.add(seg(mat(O.crack),0.008,prev,p)); prev=p; } }   /* dark cracks */
  U.seams=[]; const sm=glow(O.core,{ transparent:true, opacity:0.8 });
  for(let i=0;i<O.seams;i++){ let prev=null; const a=i*2.3+0.4; for(let j=0;j<4;j++){ const p=onSkin(a+(j%2?0.1:-0.08),0.1-j*0.07); if(prev){ const s=seg(sm,0.007,prev,p); body.add(s); U.seams.push(s); } prev=p; } }   /* seams with the inner light behind them */
  if(O.veins) for(let i=0;i<5;i++){ const a=i*1.25; let prev=onSkin(a,-0.24); for(let j=1;j<4;j++){ const p=onSkin(a+Math.sin(j*2+i)*0.2,-0.24+j*0.12); const s=seg(sm,0.006,prev,p); body.add(s); U.seams.push(s); prev=p; } }
  U.core=ball(glow(O.core,{ transparent:true, opacity:0.9 }),0.05,0.05,0.03,0.02,CY-0.08,RX*0.92); body.add(U.core);
  U.halo=ball(glow(O.glow,{ transparent:true, opacity:0.12, depthWrite:false }),0.34,0.44,0.34,0,CY,0); U.halo.castShadow=false; g.add(U.halo);
  if(O.cupboard&&!r.bare){ const wd=mat('#3a2a18'), wl=mat('#6b4c2c');   /* the miners' cupboard round its foot: back, sides, a shelf and a broken door */
    g.add(box(wd,0.56,0.3,0.03,0,0.15,-0.26)); for(const x of [-0.28,0.28]) g.add(box(wl,0.03,0.26,0.52,x,0.13,0)); g.add(box(wd,0.56,0.04,0.52,0,0.02,0));
    for(const x of [-0.28,0.28]) g.add(box(wd,0.04,0.32,0.04,x,0.16,-0.26)); g.add(box(wl,0.5,0.02,0.03,0,0.29,-0.26));
    const dr=grp(0.28,0,0.26); dr.add(box(wl,0.26,0.24,0.02,0.13,0.12,0)); dr.add(box(wd,0.26,0.02,0.025,0.13,0.18,0)); dr.rotation.y=-1.0; g.add(dr); }   /* the door hangs open */
  if(O.hot){ U.heat=[]; for(let i=0;i<3;i++){ const h=ball(glow('#ffb347',{ transparent:true, opacity:0, depthWrite:false }),0.06,0.06,0.06,0,0.6,0); h.castShadow=false; g.add(h); U.heat.push(h); } }   /* warm air rising: the drivers' stove */
  U.rings=[]; for(const [col,r] of [['#ffd23f',RELIC3D.ringSecure],['#a6ff4a',RELIC3D.ringHatch]]){ const m=new THREE.Mesh(GEO.ring,glow(col,{ transparent:true, opacity:0.9, depthWrite:false })); m.scale.setScalar(r); m.position.y=0.04; m.visible=false; m.castShadow=false; g.add(m); U.rings.push(m); }
  U.coreOp=0.9; g.rotation.y=H('r')*6.3; return g; }
function v3Relic(e){ const r=relicDef(e.relic)||{ id:'?', kind:e.egg?'egg':'item' }, g=new THREE.Group(), U=g.userData;
  if(r.site) return v3Site(e);   /* a rover, at true size (33f-view3d-rovers.js) */
  const m=e.egg?v3RelicEgg(e.shrine?{...r,bare:true}:r,U):v3RelicItem(r,U); m.scale.setScalar(e.egg?RELIC3D.eggScale*(e.shrine?1.25:1):r.stay?RELIC3D.stayScale:RELIC3D.scale);   /* a planted relic (the flag) stands taller */ g.add(m); U.inner=m;
  if(!e.egg){ const s=new THREE.Sprite(new THREE.SpriteMaterial({ map:v3StarTex(), transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, color:0xfff2c0 })); s.visible=false; s.position.y=0.35; g.add(s); U.glint=s; U.glintAt=v3RelicHash(r.id,'g')*RELIC3D.glintEvery; }
  U.relic=r.id; U.relicEgg=!!e.egg; U.top=e.egg?0.75:0.55; return g; }
/* an Old Egg (mission.oldEggs, Mycelium campaign): the ancient egg's model in its own stone and light, no crate; it beats slowly,
   faster and brighter while the Brood wakes it, with the green ring on the ground (e.wake against SWARM_PLAY.oldEgg.wake) */
function v3OldEgg(e){ const g=new THREE.Group(), U=g.userData, m=v3RelicEgg({ id:'old-egg', kind:'egg' },U);
  const own=new Map(), mine=o=>{ if(!own.has(o.material)) own.set(o.material,o.material.clone()); o.material=own.get(o.material); };   /* a mission can hold several Old Eggs: each beats on its own materials */
  U.seams.forEach(mine); mine(U.core); mine(U.halo); U.rings.forEach(mine);
  m.scale.setScalar(RELIC3D.oldEggScale); g.add(m); U.inner=m; U.relic='old-egg'; U.relicEgg=true; U.top=0.75*RELIC3D.oldEggScale; return g; }
/* per frame: the glint (only while the spot is in sight), the wind, the eye and the ember; an egg's beat, its seams and rings */
function v3PoseRelic(e,U,T){ const R=RELIC3D;
  if(U.site) return v3PoseSite(e,U,T);   /* the rovers (33f-view3d-rovers.js) */
  if(U.glint){ const i=Math.floor(e.y/TILE)*G.map.w+Math.floor(e.x/TILE), t=(T+U.glintAt)%R.glintEvery, on=!!G.vis[i]&&t<R.glintTime&&!(e.stay&&e.found);   /* a planted relic already found: no more glint */
    U.glint.visible=on; if(on){ const k=Math.sin(t/R.glintTime*Math.PI); U.glint.scale.setScalar(R.glintSize*k); U.glint.material.rotation=t*2; U.glint.position.x=0.06*Math.sin(U.glintAt*7); } }
  if(U.cloth) U.cloth.forEach((p,i)=>{ p.rotation.y=R.wind*(0.25+0.08*i)*Math.sin(T*3.1-i*0.9); p.rotation.x=R.wind*0.06*Math.sin(T*2.3-i*0.7); });
  if(U.tag) U.tag.rotation.z=R.wind*0.35*Math.sin(T*2.2)+0.1*Math.sin(T*5.3);
  if(U.eye) U.eye.visible=Math.sin(T*1.7)>-0.6||Math.random()<0.3;
  if(U.ember) U.ember.scale.setScalar(0.015*(0.6+0.6*Math.abs(Math.sin(T*4.1))));
  if(!U.relicEgg) return;
  const hatch=e.oldEgg?Math.min(1,(e.wake||0)/SWARM_PLAY.oldEgg.wake):(e.hatch||0), per=hatch>0?0.5:4, b=0.5+0.5*Math.sin(T*Math.PI*2/per), k=0.35+0.65*Math.max(b,hatch);
  U.body.scale.setScalar(1+0.015*b+0.03*hatch);
  for(const s of U.seams){ s.material.opacity=0.35+0.65*k; } U.core.material.opacity=0.5+0.5*k; U.core.scale.set(0.05*(1+0.4*k),0.05*(1+0.4*k),0.03);
  U.halo.material.opacity=0.06+0.14*k+0.12*hatch; U.halo.scale.set(0.36*(1+0.1*b),0.42*(1+0.1*b),0.36*(1+0.1*b));
  if(U.heat) U.heat.forEach((h,i)=>{ const f=((T*0.5+i/3)%1); h.position.y=0.55+f*0.6; h.material.opacity=0.12*Math.sin(f*Math.PI); h.scale.setScalar(0.05+f*0.08); });
  const vals=[e.secure||0,hatch], lift=v3CreepLift(e.x/TILE,e.y/TILE,RELIC3D.ringSecure)+0.04; U.rings.forEach((m,i)=>{ const v=vals[i]; m.visible=v>0.002; if(!m.visible) return; m.position.y=lift;   /* over the mycel crust */ const n=Math.max(1,Math.round(v*48)), key='relarc'+n;
    m.geometry=GEO[key]||(GEO[key]=new THREE.RingGeometry(0.86,1,48,1,Math.PI/2-Math.PI*2*n/48,Math.PI*2*n/48).rotateX(-Math.PI/2)); m.rotation.y=-U.inner.rotation.y; }); }
function v3Small(e){
  const g=new THREE.Group();
  if(e.kind==='body'&&e.fauna){ /* a grazer carcass: the grazer on its back, legs stiff in the air, head lolling to one side (as in 2D) */
    const c=v3Grazer({ id:e.id, type:'grazer' },false), U=c.userData; c.rotation.set(0,(e.id%7)*0.9,Math.PI); c.position.y=0.88; if(e.bull) v3Hide(c,U,false);
    U.neck.rotation.set(0.5,0.6,0); U.head.rotation.x=0.2; U.jaw.rotation.x=0.4; U.legs.forEach((l,i)=>{ l.rotation.set((i<2?-0.35:0.35),0,(i%2?0.25:-0.25)); l.userData.knee.rotation.x=i<2?0.5:-0.3; });
    U.tail.rotation.x=0.6; c.scale.setScalar(VIEW3D.unitScale); g.add(c); g.userData.top=0.6; return g; }
  if(e.kind==='body') return v3Fallen(e,g);
  if(e.rogue&&e.dna){ /* a DNA sample: an upright glass vial of glowing ichor with a steel cap, as in 2D (green, or purple from a hive) */
    const col=e.dna==='hive'?'#c38bff':'#8dff4a';
    g.add(ball(glow(col,{ transparent:true, opacity:0.18, depthWrite:false }),0.2,0.24,0.2,0,0.18,0));   /* its glow */
    g.add(cyl(glow(col),0.065,0.26,0.065,0,0.15,0)); g.add(cyl(mat('#d8eef4',{ transparent:true, opacity:0.35 }),0.085,0.36,0.085,0,0.2,0));
    g.add(cyl(shiny('#cfd8e0'),0.095,0.07,0.095,0,0.41,0)); g.add(box(glow('#e8ffd0'),0.018,0.12,0.01,-0.03,0.19,0.07));
    g.scale.setScalar(1.35); g.userData.top=0.75; g.userData.bob=true; return g; }   /* a bit bigger than true size, so it reads from the camera */
  if(e.rogue&&e.heart&&e.husk) return v3SeedHusk(e);   /* its split husk (The Matron) */
  if(e.rogue&&e.heart) return v3Seed(e);   /* the Matron's Seed */
  if(e.rogue){ /* a stabilizer case (blue with a cyan cross) or a loot case (brown with an orange cross), as in 2D */
    const c=e.stab?'#7fdfff':'#ffb347'; g.add(box(mat(e.stab?'#3a6f86':'#6b5a3a'),0.42,0.24,0.3,0,0.12,0));
    g.add(box(glow(c),0.07,0.02,0.24,0,0.245,0)); g.add(box(glow(c),0.26,0.02,0.07,0,0.245,0)); g.add(box(glow(c),0.07,0.16,0.01,0,0.12,0.151)); g.add(box(glow(c),0.2,0.05,0.01,0,0.13,0.151));
    g.userData.top=0.4; g.userData.bob=true; return g; }
  if(e.relic) return v3Relic(e);   /* its own model, or one of the four ancient eggs */
  if(e.oldEgg) return v3OldEgg(e);   /* an Old Egg: the egg itself, never a crate */
  if(e.kit){ /* a mission kit (Dust Landing's breaching kit): a dark red case with hazard-yellow bands and a glowing red lamp */
    g.add(box(mat('#6a2a22'),0.4,0.24,0.28,0,0.12,0)); g.add(box(mat('#f2c230'),0.41,0.04,0.29,0,0.07,0)); g.add(box(mat('#f2c230'),0.41,0.04,0.29,0,0.19,0));
    g.add(box(glow('#ff5a4f'),0.07,0.05,0.07,0,0.27,0)); g.userData.top=0.45; g.userData.bob=true; return g; }
  if(e.flarePack){ /* a pack of flares: a dark box with red sticks in it */
    g.add(box(mat('#2b3038'),0.36,0.2,0.24,0,0.1,0)); g.add(box(glow('#ff9a3c'),0.3,0.03,0.01,0,0.06,0.121)); for(let i=0;i<4;i++){ g.add(cyl(mat('#c0392b'),0.025,0.18,0.025,-0.12+i*0.08,0.24,0)); g.add(cyl(glow('#ffd7a0'),0.02,0.03,0.02,-0.12+i*0.08,0.34,0)); }
    g.userData.top=0.45; g.userData.bob=true; return g; }
  g.add(box(mat(e.supply?'#3a6a8a':'#5a4632'),0.36,0.26,0.28,0,0.13,0)); g.add(box(mat('#f2c230'),0.37,0.05,0.29,0,0.2,0)); g.userData.top=0.4; g.userData.bob=true; return g; }
/* ---------- the dropship (nose along +x): poses come from shipPoses in 22-squad-life.js, the same as in 2D ----------
   Nov 2026: shaped after the 2D sprite (ART.dropship, 56×40 px, 1 px = S units): a rounded, oval hull that tapers to a blunt nose and a
   narrower tail, swept wings with rounded edges, round engine pods on the wing tips, canted tail fins, a bubble canopy, the roof hatch,
   hazard stripes and panel seams, a ramp under the tail. Every solid part casts a shadow, so the shadow is the ship's own outline. */
const shipPx=0.072;   /* one pixel of the 2D sprite, in tiles (not a tunable: the shapes are built once) */
/* the hull profile (radius, x) of the 2D sprite's fuselage; v3HullGeo builds the whole hull or a piece of it (the wreck's two halves) */
const SHIP_PROF=[[0,-1.87],[0.34,-1.87],[0.47,-1.7],[0.58,-1.48],[0.645,-1.18],[0.66,-0.6],[0.66,0.3],[0.64,0.86],[0.59,1.12],[0.51,1.36],[0.4,1.56],[0.26,1.74],[0.12,1.85],[0,1.89]];
function v3HullGeo(lo=-9,hi=9){ const S=shipPx, X=px=>(px-28)*S, rAt=a=>{ const P=SHIP_PROF; for(let i=2;i<P.length;i++) if(a<=P[i][1]){ const [r0,a0]=P[i-1], [r1,a1]=P[i]; return r0+(r1-r0)*(a-a0)/(a1-a0); } return 0; };
  let prof=SHIP_PROF.filter(([r,a])=>a>lo&&a<hi); if(lo>-1.87) prof.unshift([rAt(lo),lo]); if(hi<1.89) prof.push([rAt(hi),hi]);   /* a cut end stays open */
  const hg=new THREE.LatheGeometry(prof.map(([r,a])=>new THREE.Vector2(r,a)),32); hg.rotateZ(-Math.PI/2); hg.scale(1,0.72,1); hg.computeVertexNormals();
  /* uv: x along the ship (tail 0 → nose 1), y round it (0 = right flank +z, 0.25 belly, 0.5 left flank, 0.75 roof): the hull textures are painted that way */
  const P=hg.attributes.position, UV=hg.attributes.uv, col=new Float32Array(P.count*3);
  for(let i=0;i<P.count;i++){ const x=P.getX(i), y=P.getY(i), z=P.getZ(i), r=Math.hypot(y/0.72,z)||1, up=y/0.72/r;
    /* light and shade over the paint: lit roof, dark belly, the panel seams of the sprite */
    let k=1; if(up>0.78) k+=0.12*Math.min(1,(up-0.78)/0.15); else if(up<-0.2) k-=0.5*Math.min(1,(-0.2-up)/0.5);
    if(Math.abs(x-X(18))<0.03||Math.abs(x-X(30))<0.03) k*=0.45;
    col[i*3]=col[i*3+1]=col[i*3+2]=k; const u=UV.getX(i); UV.setXY(i,(x+1.9)/3.8,u); }
  hg.setAttribute('color',new THREE.BufferAttribute(col,3)); return hg; }
/* digital (pixel) camouflage: blocky blobs of cells in a few blue-greys, wrapping round the edges so the tiles join */
function v3Camo(x,W,H,cw,ch,cols,seed){ const nx=Math.round(W/cw), ny=Math.round(H/ch); x.fillStyle=cols[0]; x.fillRect(0,0,W,H);
  for(let l=1;l<cols.length;l++){ x.fillStyle=cols[l]; const n=Math.round(nx*ny/(l===cols.length-1?60:26));
    for(let b=0;b<n;b++){ let cx=Math.floor(hash2(b,l,seed)*nx), cy=Math.floor(hash2(b,l,seed+1)*ny); const len=4+Math.floor(hash2(b,l,seed+2)*(l===cols.length-1?6:14));
      for(let k=0;k<len;k++){ const px=((cx%nx)+nx)%nx, py=((cy%ny)+ny)%ny; x.fillRect(px*cw,py*ch,cw,ch); if(hash2(b*31+k,l,seed+3)<0.5) x.fillRect(((px+1)%nx)*cw,py*ch,cw,ch);
        const d=hash2(b*17+k,l,seed+4); if(d<0.4) cx++; else if(d<0.6) cx--; else if(d<0.85) cy++; else cy--; } } } }
const CAMO_CORPS=['#4a596b','#3b4858','#5b6c80','#29313c'], CAMO_BURNT=['#3a4450','#2f3742','#46515e','#22282f'];
/* a small tile of the camouflage for wings, fins and pods (uv in tiles, repeating) */
function v3CamoTile(burnt){ const k='camoTile'+(burnt?'B':''); if(MAT[k]) return MAT[k]; const c=document.createElement('canvas'); c.width=c.height=256; const x=c.getContext('2d',CPU2D);
  v3Camo(x,256,256,12,12,burnt?CAMO_BURNT:CAMO_CORPS,burnt?71:67);
  if(burnt) for(let i=0;i<14;i++){ const px=hash2(i,1,5)*256, py=hash2(i,2,5)*256, r=30+hash2(i,3,5)*70, g=x.createRadialGradient(px,py,0,px,py,r); g.addColorStop(0,'rgba(12,10,9,.85)'); g.addColorStop(1,'rgba(12,10,9,0)'); x.fillStyle=g; x.fillRect(px-r,py-r,r*2,r*2); }
  const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=4; t.magFilter=THREE.NearestFilter; return MAT[k]=v3Fogify(new THREE.MeshLambertMaterial({ map:t })); }
/* stencil text on a hull texture: len along the ship (0 tail … 1 nose), u round it; the flips make it read right side up on each flank and the roof */
function v3Stencil(x,W,H,txt,len,u,px,face,col='#dfe4ea',a=0.85){ for(const yy of (u<0.02||u>0.98?[(1-u)*H,-u*H]:[(1-u)*H])){
  x.save(); x.globalAlpha=a; x.translate(len*W,yy); x.scale(face==='left'?-1:1,(face==='left'?1:-1)*0.575); x.fillStyle=col; x.textAlign='center'; x.textBaseline='middle';
  x.font=`bold ${px}px Impact, "Arial Black", sans-serif`; x.fillText(txt,0,0); x.restore(); } }
/* the hull texture of a ship: camouflage, serial number on both flanks and the roof; the wreck: burnt paint, soot, OSPREY and LC-13 */
function v3HullTex(kind){ const k='hullTex'+kind; if(MAT[k]) return MAT[k]; const W=1024, H=512, c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d',CPU2D), wreck=kind==='wreck';
  v3Camo(x,W,H,12,7,wreck?CAMO_BURNT:CAMO_CORPS,wreck?71:67);
  if(!wreck){ for(const [u,f] of [[0,'right'],[0.5,'left']]){ v3Stencil(x,W,H,'LC-71',0.665,f==='right'?0.935:0.565,62,f);   /* the serial in front of the pods, above the hazard stripes */
      v3Stencil(x,W,H,'ICARUS',0.19,u,44,f); v3Stencil(x,W,H,'LUNAR CORPS',0.19,f==='right'?u+0.07:u-0.07,22,f); }   /* her name near the tail, LUNAR CORPS under it */
    v3Stencil(x,W,H,'LC-71',0.64,0.75,80,'roof'); }   /* between the roof hatch and the canopy */
  else { const R=(a,b,s)=>hash2(a,b,s+31);
    for(const [u,f] of [[0,'right'],[0.5,'left']]){ v3Stencil(x,W,H,'OSPREY',0.24,u,48,f,'#aeb5bd',0.4); v3Stencil(x,W,H,'LC-13',0.7,u,56,f,'#c4cad1',0.45); v3Stencil(x,W,H,'LUNAR CORPS',0.7,f==='right'?u+0.07:u-0.07,22,f,'#c4cad1',0.4); }
    v3Stencil(x,W,H,'LC-13',0.7,0.75,70,'roof','#c4cad1',0.42);   /* faded stencils, the soot goes over them; the name only on the flanks (Nov 2026) */
    /* soot: clouds everywhere, worst at the crack in the middle and on the nose; streaks blown back; bare metal scratches */
    for(let i=0;i<46;i++){ const near=i<16, px=near?W*(0.5+(R(i,4,2)-0.5)*0.22):i<22?W*(0.85+R(i,4,2)*0.15):R(i,4,3)*W, py=R(i,5,2)*H, r=30+R(i,6,2)*90;
      const g=x.createRadialGradient(px,py,0,px,py,r); g.addColorStop(0,`rgba(12,10,9,${near?0.95:0.75})`); g.addColorStop(1,'rgba(12,10,9,0)'); x.fillStyle=g; x.fillRect(px-r,py-r,r*2,r*2); }
    for(let i=0;i<24;i++){ x.strokeStyle='rgba(10,9,8,.55)'; x.lineWidth=2+R(i,7,1)*5; const sy=R(i,8,1)*H, sx=R(i,9,1)*W; x.beginPath(); x.moveTo(sx,sy); x.lineTo(sx-60-R(i,10,1)*120,sy+(R(i,11,1)-0.5)*20); x.stroke(); }
    for(let i=0;i<50;i++){ x.fillStyle=`rgba(${130+R(i,12,1)*60|0},${140+R(i,13,1)*50|0},${150+R(i,14,1)*40|0},.5)`; x.fillRect(R(i,15,1)*W,R(i,16,1)*H,4+R(i,17,1)*12,1+(R(i,18,1)<0.3)); } }
  const t=new THREE.CanvasTexture(c); t.anisotropy=4; t.magFilter=THREE.NearestFilter;
  return MAT[k]=v3Fogify(new THREE.MeshLambertMaterial({ map:t, vertexColors:true, side:wreck?THREE.DoubleSide:THREE.FrontSide })); }
function v3ShipGeo(){ if(GEO.shipHull) return; const S=shipPx, X=px=>(px-28)*S, Z=py=>(py-20)*S;
  GEO.shipHull=v3HullGeo();
  /* the swept wing, as in the sprite (root inside the hull), extruded thin with a rounded edge; lies in xz, top at y=+half */
  const wing=(side)=>{ const pts=[[35,13.5],[29,2],[15,2],[21,13.5]].map(([a,b])=>[X(a),side<0?Z(b):Z(40-b)]); const sh=new THREE.Shape();
    pts.forEach(([x,z],i)=>i?sh.lineTo(x,-z):sh.moveTo(x,-z)); const g=new THREE.ExtrudeGeometry(sh,{ depth:0.04, bevelEnabled:true, bevelThickness:0.03, bevelSize:0.035, bevelSegments:3, curveSegments:4 });
    g.rotateX(-Math.PI/2); g.translate(0,-0.02,0); g.computeVertexNormals(); return g; };
  GEO.shipWingL=wing(-1); GEO.shipWingR=wing(1);
  /* a tail fin, side profile (x,y), extruded thin and rounded */
  const fs=new THREE.Shape(); fs.moveTo(X(11),0); fs.lineTo(X(3),0); fs.lineTo(X(1.5),0.5); fs.lineTo(X(5.5),0.5); fs.lineTo(X(11),0.08);
  const fg=new THREE.ExtrudeGeometry(fs,{ depth:0.02, bevelEnabled:true, bevelThickness:0.015, bevelSize:0.02, bevelSegments:2, curveSegments:3 }); fg.translate(0,0,-0.01); fg.computeVertexNormals(); GEO.shipFin=fg;
  GEO.shipSeam=new THREE.TorusGeometry(1,0.022,6,40).rotateY(Math.PI/2);   /* a ring round the x axis */
  GEO.shipNoz=new THREE.CylinderGeometry(1,0.8,1,16,1,true); GEO.shipPod=new THREE.CylinderGeometry(1,1,1,18); GEO.shipCap=new THREE.SphereGeometry(1,18,10); }
function v3Dropship(){ v3ShipGeo(); const g=new THREE.Group(), U=g.userData, S=shipPx, X=px=>(px-28)*S, Z=py=>(py-20)*S; g.rotation.order='YZX';
  const hullM=v3HullTex('corps'), wingM=v3CamoTile(), plate=mat('#4f5766'), lite=mat('#8d9db0'), dark=mat('#262a33'), black=mat('#0f1116'), yel=mat('#f2c230'),
        glass=shiny('#1c4f5a',{ emissive:0x072a33, specular:0x9fd8ee, shininess:120 });
  g.add(part(GEO.shipHull,hullM,1,1,1,0,0,0));
  /* panel seams round the hull (sprite x 18 and 30) and the nose ring */
  for(const [px,r] of [[18,0.665],[30,0.665],[44,0.6]]) g.add(part(GEO.shipSeam,dark,1,r*0.72,r,X(px),0,0));
  /* swept wings, a little below the middle, with a slight dihedral; a lighter strip along the leading edge */
  const wl=part(GEO.shipWingL,wingM,1,1,1,0,-0.08,0); wl.rotation.x=0.06; g.add(wl);
  const wr=part(GEO.shipWingR,wingM,1,1,1,0,-0.08,0); wr.rotation.x=-0.06; g.add(wr);
  /* canted tail fins (they read as the slanted plates at the back of the sprite) */
  for(const s of [-1,1]){ const f=part(GEO.shipFin,wingM,1,1,1,0,0.12,s*0.36); f.rotation.x=s*0.95; g.add(f); f.add(box(yel,0.05,0.03,0.03,X(2.2),0.49,0)); }
  /* the canopy: a glass bubble on the nose with a dark frame and a centre strut */
  g.add(part(GEO.shipCap,black,0.41,0.19,0.35,X(46.4),0.275,0)); g.add(part(GEO.shipCap,glass,0.4,0.2,0.33,X(46.5),0.285,0));
  for(const s of [-1,1]) g.add(part(GEO.shipCap,glass,0.16,0.07,0.04,X(43.5),0.14,s*0.55));   /* side windows */
  /* the roof hatch (rounded plate), its handle, a dorsal antenna and a sensor blister under the nose */
  g.add(part(GEO.shipPod,plate,0.3,0.1,0.27,X(24.5),0.45,Z(19))); g.add(part(GEO.shipPod,black,0.24,0.1,0.21,X(24.5),0.462,Z(19))); g.add(part(GEO.shipPod,dark,0.19,0.1,0.16,X(24.5),0.468,Z(19)));
  g.add(box(lite,0.12,0.03,0.03,X(24.5),0.53,Z(19)));
  g.add(cyl(dark,0.015,0.32,0.015,X(12),0.56,0)); g.add(ball(black,0.035,0.035,0.035,X(12),0.72,0));
  g.add(part(GEO.shipCap,black,0.16,0.09,0.14,X(47),-0.3,0));
  /* hazard stripes on both flanks (sprite x 33–41) and the markings near the tail */
  for(const s of [-1,1]){ for(let i=0;i<4;i++){ const st=box(i%2?black:yel,0.14,0.11,0.02,X(34+i*2),-0.06,s*0.663); st.rotation.y=s*-0.06; g.add(st); }
  }
  /* the engine pods on the wing tips (sprite: x 13–33, y 0–7 and 33–40): round body, cap at the front with the intake ring, flared nozzle at the back */
  U.pods=[]; for(const s of [-1,1]){ const pod=grp(X(23),0.03,s*Z(36.5)), R=0.25;
    pod.add(rotZ(part(GEO.shipPod,wingM,R,1.1,R,-0.05,0,0),Math.PI/2));
    pod.add(part(GEO.shipCap,plate,0.2,R,R,0.5,0,0));
    pod.add(rotZ(part(GEO.shipSeam,yel,1,R*1.02,R*1.02,0.42,0,0),0)); pod.add(rotZ(part(GEO.shipSeam,dark,1,R*1.02,R*1.02,-0.2,0,0),0));
    pod.add(part(GEO.shipCap,black,0.04,R*0.6,R*0.6,0.69,0,0));   /* the intake */
    const nz=rotZ(part(GEO.shipNoz,dark,R*0.85,0.18,R*0.85,-0.67,0,0),Math.PI/2); nz.material=mat('#20232b',{ side:THREE.DoubleSide }); pod.add(nz);
    pod.add(rotZ(part(GEO.shipPod,black,R*0.6,0.02,R*0.6,-0.6,0,0),Math.PI/2));
    pod.add(box(dark,0.5,0.1,0.06,0.05,-0.12,-s*0.2));   /* the pylon down to the wing */
    const fl=rotZ(part(GEO.cone,glow('#ffb35a',{ transparent:true, opacity:0.85, blending:THREE.AdditiveBlending, depthWrite:false }),0.17,1,0.17,-0.76,0,0),Math.PI/2);
    fl.geometry=GEO.flame||(GEO.flame=new THREE.ConeGeometry(1,1,10).translate(0,0.5,0)); fl.castShadow=false; pod.add(fl); pod.userData.flame=fl;
    const core=rotZ(part(GEO.flame,glow('#9ff8ff',{ transparent:true, opacity:0.9, blending:THREE.AdditiveBlending, depthWrite:false }),0.08,1,0.08,-0.76,0,0),Math.PI/2); core.castShadow=false; pod.add(core); pod.userData.core=core;
    g.add(pod); U.pods.push(pod); }
  /* landing legs with round feet */
  U.legs3=[]; for(const [x,z] of [[-0.9,-0.42],[-0.9,0.42],[0.8,-0.36],[0.8,0.36]]){ const l=grp(x,-0.32,z); l.add(cyl(dark,0.05,0.53,0.05,0,-0.265,0)); l.add(cyl(lite,0.07,0.12,0.07,0,-0.12,0)); l.add(part(GEO.shipPod,plate,0.13,0.04,0.13,0,-0.51,0)); g.add(l); U.legs3.push(l); }
  /* the ramp: hinged under the tail; shut it closes the back of the hull, open it reaches the ground */
  const ramp=grp(-1.55,-0.4,0); ramp.add(box(dark,0.62,0.05,0.5,-0.31,0,0)); ramp.add(box(plate,0.6,0.012,0.44,-0.31,0.03,0)); ramp.add(box(yel,0.05,0.06,0.5,-0.6,0,0)); g.add(ramp); U.ramp=ramp;
  /* navigation lights on the pods' outer sides: red to port, green to starboard */
  U.red=ball(glow('#ff5a4f'),0.06,0.06,0.06,X(23),0.03,-Z(36.5)-0.27); U.green=ball(glow('#5fe3b0'),0.06,0.06,0.06,X(23),0.03,Z(36.5)+0.27); U.red.castShadow=U.green.castShadow=false; g.add(U.red); g.add(U.green);
  g.traverse(o=>{ if(o.isMesh&&o.material.type!=='MeshBasicMaterial') o.receiveShadow=true; });
  U.dropship=true; return g; }
/* every ship gets its own copy of its materials, so it can fade on its own (the shared ones stay as they are) */
function v3ShipOwnMats(g){ const U=g.userData; U.mats=[]; g.traverse(o=>{ if(!o.isMesh) return; const m=o.material, c=m.clone(); if(m.type!=='MeshBasicMaterial') v3Fogify(c);
  c.userData={ op:m.opacity, tr:m.transparent, dw:m.depthWrite }; o.material=c; U.mats.push(c); }); }
function v3ShipOpacity(g,op){ const U=g.userData; if(Math.abs((U.opNow??1)-op)<0.004) return; U.opNow=op; const see=op<0.98;
  for(const m of U.mats){ const d=m.userData; m.opacity=d.op*(see?op:1); m.transparent=see||d.tr; m.depthWrite=see?false:d.dw; } }
function v3Ships(now,lights,put){ const T=now/1000, seen=new Set();
  for(const b of G.ents){ if(b.dead||!b.def||!b.def.reinforce) continue; const poses=shipPoses(b);
    poses.forEach((P,i)=>{ const key=b.id+':'+i; seen.add(key); let g=V3.ships.get(key); if(!g){ g=v3Dropship(); v3ShipOwnMats(g); V3.ships.set(key,g); V3.g.add(g); } g.visible=true; const U=g.userData;
      const k=SHIP.size3d, x=P.gx/TILE, z=P.gy/TILE, gy=v3H(b.x/TILE,b.y/TILE), y=Math.max(gy,v3H(x,z))+0.85*k+P.alt/TILE*0.55*(1+(k-1)*0.5);
      g.scale.setScalar(k); g.position.set(x,y,z); g.rotation.set(P.bank*0.6,-P.hd,P.pitch*0.45);
      /* see-through while your own soldiers stand under it (low over the pad), so they stay in sight and can be picked */
      const under=shipOverOwn(P);   /* 22-squad-life.js, the 2D ship uses it too */
      const dtf=Math.min(0.1,Math.max(0,(now-(U.tPrev||now))/1000)); U.tPrev=now; U.op=(U.op??1)+((under?SHIP.fade:1)-(U.op??1))*Math.min(1,dtf*6); v3ShipOpacity(g,U.op);
      U.hullP=P.hull; U.leftP=P.left; U.wx=x; U.wy=y+0.55*k; U.wz=z;
      for(const pod of U.pods){ pod.rotation.z=P.tilt*Math.PI/2; const L=(0.4+1.2*P.thrust*(0.85+0.15*Math.sin(T*40)))*(P.tilt>0.5?0.8:1.2); pod.userData.flame.scale.set(0.17,P.thrust>0.02?L:0.001,0.17); pod.userData.core.scale.set(0.08,P.thrust>0.02?L*0.6:0.001,0.08); }
      for(const l of U.legs3) l.scale.y=Math.max(0.01,P.legs);
      U.ramp.rotation.z=(1-P.ramp)*-0.62+P.ramp*0.78;   /* shut: along the underside of the tail; open: down to the ground */
      const blink=Math.floor(now/400)%2===0; U.red.visible=U.green.visible=blink;
      if(P.thrust>0.4&&P.alt<120) lights.push({x,y:y-0.6*k,z,i:2.2*P.thrust,c:0xffa860,d:4*k});
      if(P.beams>0){ const ahead=(SHIP.lightReach+P.alt*0.35)/TILE+1.9*(k-1); for(const side of [-1,1]){ const sw=Math.sin(now/520+side)*0.7, lx=x+Math.cos(P.hd)*ahead-Math.sin(P.hd)*(side*0.45*k+sw), lz=z+Math.sin(P.hd)*ahead+Math.cos(P.hd)*(side*0.45*k+sw);
        put(lx,v3H(lx,lz)+0.08,lz,1.6,'#fff0c8',0.35*P.beams); if(side>0) lights.push({x:lx,y:v3H(lx,lz)+1.2,z:lz,i:1.6*P.beams,c:0xfff0c8,d:5}); } } }); }
  for(const [k,g] of V3.ships) if(!seen.has(k)) g.visible=false; }

/* ---------- a hive's death in 3D: the last scream (HIVE_DEATH in 25-hive-life.js), the same story as drawHiveDeath in 2D ----------
   While it screams the hive shakes harder and harder, its heart races and green shriek rings fly out over the ground; the last of
   its brood scuttles away in every direction (only a picture). Then it caves in: it flattens, spreads and goes dark, a dark scar
   stays on the ground, dirt flies (the 'ember' fx) and smoke plumes rise until the end (drawn with the other fx in render3D).
   One model per G.fx entry (V3.dying), with its own materials so it can darken and fade; gone when the fx ends. */
const V3_DARK=typeof THREE!=='undefined'?new THREE.Color('#0a0b10'):null;
function v3HiveDeathModel(f){
  const g=new THREE.Group(), U=g.userData, own=U.own=[], D=HIVE_DEATH;
  const mine=m=>{ const c=m.clone(); if(m.onBeforeCompile) c.onBeforeCompile=m.onBeforeCompile; own.push(c); return c; };
  const hv=v3Building({ type:'hive', id:f.id||0, size:2 }); U.cols=[]; v3HiveHurt(hv,2); own.push(...hv.userData.own);   /* it dies in its worst look */
  hv.traverse(o=>{ if(o.isMesh){ o.material=mine(o.material); if(o.material.color) U.cols.push({ m:o.material, c:o.material.color.clone(), s:o.material.specular&&o.material.specular.clone() }); } });
  U.hive=hv; U.heart=hv.userData.heart; g.add(hv); if(hv.userData.eye) eyeCarry(hv.userData.eye,f.id);
  const scarM=new THREE.MeshBasicMaterial({ color:0x0a0b10, transparent:true, opacity:0.7, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2 }); own.push(scarM);
  U.scar=new THREE.Mesh(GEO.disc,scarM); U.scar.position.y=0.2;   /* above the bulge of the mycel */ U.scar.renderOrder=1; g.add(U.scar);
  U.rings=[]; for(let i=0;i<Math.max(1,D.rings);i++){ const m=new THREE.MeshBasicMaterial({ color:0xa6ff4a, transparent:true, depthWrite:false, side:THREE.DoubleSide }); own.push(m);
    const r=new THREE.Mesh(GEO.ring,m); r.renderOrder=2; g.add(r); U.rings.push(r); }
  U.brood=[]; for(let i=0;i<Math.max(0,D.brood);i++){   /* a little scuttler: dark shell, purple head, four legs */
    const bm=v3Fogify(new THREE.MeshPhongMaterial({ color:'#1a1420', specular:0x8a7aa0, shininess:60, transparent:true })), hm=v3Fogify(new THREE.MeshLambertMaterial({ color:'#7a5a8e', transparent:true })); own.push(bm,hm);
    const c=grp(); c.add(ball(bm,0.12,0.07,0.15,0,0.09,0)); c.add(ball(hm,0.06,0.05,0.06,0,0.1,0.15)); c.userData.legs=[];
    for(let k=0;k<4;k++){ const l=limb(bm,0.025,0.11,(k%2?1:-1)*0.1,0.1,k<2?0.06:-0.06); l.rotation.z=(k%2?1:-1)*0.9; c.add(l); c.userData.legs.push(l); }
    c.userData.mats=[bm,hm]; g.add(c); U.brood.push(c); }
  return g; }
function v3HiveDeathPose(f,g,T){ const D=HIVE_DEATH, tt=f.max-f.t, U=g.userData, x=f.x/TILE, z=f.y/TILE, gy=v3H(x,z);
  g.visible=!!G.seen[Math.floor(f.y/TILE)*G.map.w+Math.floor(f.x/TILE)]; if(!g.visible) return;
  g.position.set(x,gy,z);
  const scream=tt<D.scream, fall=clamp((tt-D.scream)/Math.max(0.01,D.fall),0,1), hv=U.hive;
  hv.visible=tt<D.scream+D.fall+0.2;
  const b0=D.scream-(D.beat||0), beat=D.beat>0&&tt>=b0&&scream?Math.sin(Math.PI*(tt-b0)/D.beat):0, race=tt<b0;   /* the last, heavy heartbeat (Dec 2026) */
  if(hv.visible){ const sh=race?Math.min(5,tt*2.8):0, k=Math.floor(tt*30);   /* shaking harder and harder, as in 2D (pixels → tiles) */
    hv.position.set((hdRnd(f.seed+k)-0.5)*sh*0.035,0,(hdRnd(f.seed+k+50)-0.5)*sh*0.035);
    const wob=race?Math.sin(tt*30):0, wide=(1+0.2*fall)*(1+0.04*wob+0.14*beat); hv.scale.set(wide,(1-0.8*fall)*(1+0.06*wob+0.18*beat),wide);
    const dark=Math.min(0.75,tt/D.scream*0.25+fall*0.55); for(const c of U.cols){ c.m.color.copy(c.c).lerp(V3_DARK,dark); if(c.s) c.m.specular.copy(c.s).multiplyScalar(Math.max(0,1-dark*1.8)); }   /* no wet shine left on a dead hive */
    if(hv.userData.eye) v3EyePanic(hv.userData.eye,tt,scream);   /* the cells flee the eye */
    if(U.heart) U.heart.scale.setScalar(0.3*(race?1+0.5*Math.pow(Math.max(0,Math.sin(tt*24)),2)+tt*0.15:scream?1+0.15*b0+0.9*beat:1-0.6*fall)); }   /* the heart races, then gives out */
  U.scar.visible=tt>=D.scream; if(U.scar.visible){ const r=0.7+0.6*fall; U.scar.scale.set(r*1.3,1,r); U.scar.material.opacity=0.7*Math.min(1,f.t/0.4); }
  U.rings.forEach((r,w)=>{ const t=tt-w*0.5; r.visible=scream&&t>=0&&t<=0.8; if(!r.visible) return; const R=(16+t*130)/TILE; r.scale.set(R,1,R); r.position.y=0.3+t*0.4; r.material.opacity=1-t/0.8; });
  U.brood.forEach((c,n)=>{ const t=tt-0.3-n*0.18; c.visible=t>=0&&t<=2.6; if(!c.visible) return;
    const a=hdRnd(f.seed+n+20)*Math.PI*2, d=(24+t*95)/TILE, bx=Math.cos(a)*d, bz=Math.sin(a)*d;
    c.position.set(bx,v3H(x+bx,z+bz)-gy+Math.abs(Math.sin(tt*24+n))*0.02,bz); c.rotation.y=Math.atan2(Math.cos(a),Math.sin(a));
    const leg=Math.floor(tt*12+n)%2; c.userData.legs.forEach((l,i)=>l.rotation.x=((i+leg)%2?0.6:-0.6));
    const op=Math.min(1,(2.6-t)*2); for(const m of c.userData.mats) m.opacity=op; }); }
function v3HiveDeaths(T){ const live=new Set();
  for(const f of G.fx){ if(f.k!=='hivedeath') continue; live.add(f); let g=V3.dying.get(f); if(!g){ g=v3HiveDeathModel(f); V3.dying.set(f,g); V3.g.add(g); } v3HiveDeathPose(f,g,T); }
  for(const [f,g] of V3.dying) if(!live.has(f)){ V3.g.remove(g); for(const m of g.userData.own) m.dispose(); V3.dying.delete(f); } }
/* Helmet lamps on one spot must not add up to a glare. n = how many lamps light this spot (a lamp counts less the farther its spot is,
   gone at lampOverlap tiles). Together they give 1 + (n-1)×lampStack lamps' worth, at most lampStackMax lamps (3 = full), shared out over them. */
function lampTotal(n){ const V=VIEW3D; return 1+(Math.min(n,V.lampStackMax)-1)*V.lampStack; }
function v3LampShare(ls){ const R=VIEW3D.lampOverlap;
  for(const l of ls){ let n=0; for(const o of ls){ const d=Math.hypot(o.x-l.x,o.z-l.z); if(d<R) n+=1-d/R; }
    const k=lampTotal(Math.max(1,n))/Math.max(1,n); l.i*=k; if(l.U) l.U.lampShare=k; } }
