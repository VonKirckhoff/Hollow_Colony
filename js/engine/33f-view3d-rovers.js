'use strict';
/* ---------- 3D: the two rover relics and the Mesh Wheel (Dec 2026; relics.js, 29-relics.js) ----------
   The Lunar Roving Vehicle of 1972, at true size (a soldier is ~1.8 m = 1.17 tiles, so 0.65 tiles a metre): four wire-mesh wheels
   with titanium chevrons and spokes seen through the mesh, light fenders (the right rear one lost its extension), the open frame
   with two webbed seats and belts, the T-handle and the console, the relay unit under gold foil with its mirrors, the umbrella
   antenna on its mast pointing at the Earth, the low-gain helix, the TV camera still tilted up at the sky where it followed the
   lift-off, the tool pallet behind. It lies dead still; the sun catches the antenna, the foil or a mirror now and then. When a
   soldier finds it, it rocks on its springy wheels, the antennas wobble on and dust slides off.
   The Evacuation Rover of Block C: a white colony rover with an orange band, six balloon tyres, a cab with glass you can see
   through (Mira's drawing on the dashboard), the side hatch hanging open and creaking, the roof beacon, BLOCK C on its flanks,
   hazard stripes and a spare tyre behind. Its lights follow evacLight (29-relics.js): the one lamp still burning on a dying battery
   (a beam in the dark, a light on the ground, a glimmer over the fog from afar), the beacon blinking, and when it is found the cab
   light, the flare and then nothing.
   The Mesh Wheel lies tilted, half sunk in a stain of hypha. Hypha threads follow the weave over and under the wires all the way
   round; pulses run along them, light spots come and go in the stain, and thin threads reach from the rim into the ground and sway.
   They curl back in when a soldier comes close (e.curl, wheelTick) and the glow dims. Tunables in SITE3D and WHEEL3D. */
const SITE3D = { bounce:0.035, bounceTime:1.6, wobble:0.16, puffs:14, beam:0.28, lampLight:2.4, cabLight:1.6, beaconLight:1.2, door:0.05, glintEvery:2.6, glimmer:0.55 };
const WHEEL3D = { pulse:0.45, gap:3.2, sway:1, curlIn:0.85, spots:7, glow:1 };
function v3Rod(m,r,a,b){ const d=b.clone().sub(a), L=d.length(), o=part(GEO.cyl,m,r,L,r,0,0,0); o.position.copy(a).addScaledVector(d,0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()); return o; }
/* the woven wire of a mesh tyre: a diamond lattice with holes (alphaTest), repeated round the tyre */
function v3MeshTex(){ if(GEO.meshTex) return GEO.meshTex; const c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d',CPU2D);
  x.clearRect(0,0,64,64); x.strokeStyle='#c9ced6'; x.lineWidth=5; for(let i=-64;i<=128;i+=16){ x.beginPath(); x.moveTo(i,0); x.lineTo(i+64,64); x.stroke(); x.beginPath(); x.moveTo(i,64); x.lineTo(i+64,0); x.stroke(); }
  x.strokeStyle='#7d838b'; x.lineWidth=1.5; for(let i=-64;i<=128;i+=16){ x.beginPath(); x.moveTo(i+2,0); x.lineTo(i+66,64); x.stroke(); }
  const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; return GEO.meshTex=t; }
function v3MeshMat(rep){ const k='meshMat'+rep; if(MAT[k]) return MAT[k]; const t=v3MeshTex().clone(); t.needsUpdate=true; t.repeat.set(rep,1);
  return MAT[k]=v3Fogify(new THREE.MeshLambertMaterial({ map:t, alphaTest:0.4, side:THREE.DoubleSide, color:0xffffff })); }
/* a canvas texture with text or a picture, drawn once (cached by key) */
function v3CanvasTex(key,w,h,draw){ if(GEO[key]) return GEO[key]; const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d',CPU2D); draw(x,w,h); const t=new THREE.CanvasTexture(c); return GEO[key]=t; }
function v3TexMat(key,tex,o={}){ return MAT[key]||(MAT[key]=v3Fogify(new THREE.MeshLambertMaterial({ map:tex, ...o }))); }
function v3OwnGlow(col,o={}){ return new THREE.MeshBasicMaterial({ color:col, transparent:true, depthWrite:false, ...o }); }   /* one rover's own lit material (its light comes and goes) */
/* ---- the Lunar Roving Vehicle ---- */
function v3Lrv(U){ const g=new THREE.Group(), car=new THREE.Group(); g.add(car); U.car=car; const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const AL=shiny('#6e7378',{ specular:0x666666, shininess:40 }), ALd=mat('#4c5157'), K=mat('#16181c'), FEN=mat('#73766f'), DUST=mat('#5e5a50'), WEB=mat('#4f5d72'), BELT=mat('#7a6e4e'), WH=mat('#8c8c86');
  const WX=0.745, WZ=0.595, WR=0.266, WW=0.15;
  /* the wheels: mesh tyre, rims, chevrons, spokes seen through the mesh, the hub with its drive motor */
  U.wheels=[];
  for(const sx of [-1,1]) for(const sz of [-1,1]){ const w=grp(sx*WX,WR,sz*WZ); car.add(w); U.wheels.push(w);
    const ty=new THREE.Mesh(GEO.lrvTyre||(GEO.lrvTyre=new THREE.CylinderGeometry(WR,WR,WW,28,1,true).rotateX(Math.PI/2)),v3MeshMat(10)); ty.castShadow=true; w.add(ty);
    for(const e of [-1,1]){ const r=new THREE.Mesh(GEO.lrvRim||(GEO.lrvRim=new THREE.TorusGeometry(1,0.05,6,28)),ALd); r.scale.setScalar(WR); r.position.z=e*WW/2; r.castShadow=true; w.add(r); }
    for(let i=0;i<14;i++){ const a=i/14*Math.PI*2, ch=grp(Math.cos(a)*(WR+0.006),Math.sin(a)*(WR+0.006),0); ch.rotation.z=a;   /* a titanium chevron: a V across the tread */
      for(const e of [-1,1]){ const b=box(AL,0.012,0.05,0.085,0,0,e*0.035); b.rotation.x=e*0.55; ch.add(b); } w.add(ch); }
    for(let i=0;i<6;i++){ const a=i/6*Math.PI*2+0.3; w.add(v3Rod(ALd,0.008,V(Math.cos(a)*0.07,Math.sin(a)*0.07,0),V(Math.cos(a)*(WR-0.03),Math.sin(a)*(WR-0.03),0))); }   /* the bump-stop frame inside */
    w.add(rotX(cyl(AL,0.075,0.17,0.075,0,0,0),Math.PI/2)); w.add(rotX(cyl(K,0.05,0.2,0.05,0,0,-sz*0.04),Math.PI/2));   /* hub, drive motor */
    /* the fender: a light shell over the top of the wheel; the right rear one lost its rear extension on the way (Apollo 16) */
    const lost=sx<0&&sz>0, R=WR+0.05, a0=Math.PI*0.12, a1=lost?Math.PI*0.5:Math.PI*0.88;   /* angles from the front (+x) over the top to the back */
    for(let i=0;i<7;i++){ const a=a0+(a1-a0)*(i+0.5)/7, f=box(FEN,(a1-a0)/7*R*1.1,0.008,WW+0.05,Math.cos(a)*R,Math.sin(a)*R,0); f.rotation.z=a-Math.PI/2; w.add(f); }
    if(lost){ const tear=box(mat('#a8aaa4'),0.012,0.02,WW+0.05,Math.cos(a1)*R,Math.sin(a1)*R,0); tear.rotation.z=a1+0.3; w.add(tear); }   /* the torn edge where the extension broke off */
    /* suspension arms from the chassis to the hub */
    for(const dy of [0.03,-0.05]) car.add(v3Rod(ALd,0.012,V(sx*WX,WR+dy,sz*WZ-sz*0.08),V(sx*(WX-0.28),0.34+dy,sz*0.42)));
    car.add(v3Rod(K,0.018,V(sx*WX,WR+0.07,sz*WZ-sz*0.06),V(sx*(WX-0.2),0.44,sz*0.44))); }   /* the damper */
  /* the frame: two long tubes, cross tubes, the floor pan */
  for(const z of [-0.45,0.45]) car.add(v3Rod(AL,0.02,V(-1.0,0.36,z),V(1.0,0.36,z)));
  for(const x of [-1.0,-0.5,0.45,1.0]) car.add(v3Rod(AL,0.018,V(x,0.36,-0.45),V(x,0.36,0.45)));
  car.add(box(ALd,1.3,0.015,0.88,-0.05,0.34,0)); car.add(box(DUST,0.9,0.006,0.6,-0.1,0.352,0.05));   /* floor pan, dust on it */
  /* two seats: tubular frames with webbing, belts lying across */
  for(const z of [-0.24,0.24]){ const s=grp(-0.12,0.36,z); car.add(s);
    s.add(box(WEB,0.32,0.025,0.3,0,0.1,0)); const bk=box(WEB,0.025,0.34,0.3,-0.17,0.27,0); bk.rotation.z=0.18; s.add(bk);
    for(const e of [-1,1]){ s.add(v3Rod(AL,0.01,V(0.16,0.1,e*0.15),V(-0.17,0.1,e*0.15))); s.add(v3Rod(AL,0.01,V(-0.17,0.1,e*0.15),V(-0.2,0.44,e*0.15))); }
    for(const e of [-1,1]) s.add(v3Rod(AL,0.008,V(-0.05,0.2,e*0.155),V(0.12,0.2,e*0.155)));   /* armrests */
    const bt=box(BELT,0.04,0.006,0.3,0.03,0.116,0); bt.rotation.y=0.35; s.add(bt); s.add(box(BELT,0.03,0.16,0.006,-0.12,0.2,z<0?0.14:-0.14));
    s.add(box(DUST,0.2,0.004,0.18,0.03,0.116,0.02)); }
  car.add(box(ALd,0.12,0.02,0.7,0.36,0.37,0));   /* the footrest */
  /* the T-handle between the seats, the console in front of it */
  car.add(cyl(K,0.012,0.18,0.012,0.12,0.46,0)); car.add(rotX(cyl(K,0.01,0.09,0.01,0.12,0.555,0),Math.PI/2));
  { const cn=grp(0.42,0.62,0); cn.rotation.z=0.5; car.add(cn); cn.add(box(mat('#2a2e33'),0.05,0.2,0.3,0,0,0)); for(let i=0;i<4;i++) cn.add(rotZ(cyl(mat('#5a5e66'),0.018,0.01,0.018,0.027,-0.05+(i%2)*0.1,-0.09+Math.floor(i/2)*0.18),Math.PI/2));
    cn.add(cyl(AL,0.004,0.06,0.004,0.03,0.12,0)); car.add(v3Rod(ALd,0.012,V(0.42,0.36,0),V(0.42,0.55,0))); U.lamp=ball(mat('#5a2a24'),0.01,0.01,0.01,0.45,0.66,0.1); car.add(U.lamp); }   /* dials, the sun-shadow device, a dead warning lamp */
  /* the front deck: battery covers flipped open on their mirrors, the relay unit (LCRU) under white and gold blankets */
  for(const z of [-0.26,0.26]){ car.add(box(mat('#62676d'),0.26,0.06,0.2,0.62,0.4,z)); car.add(box(shiny('#4e6c84',{ specular:0xffffff, shininess:120 }),0.22,0.005,0.16,0.62,0.434,z));
    const cv=box(mat('#7a7e78'),0.24,0.008,0.2,0.62,0.53,z+(z<0?-0.1:0.1)); cv.rotation.x=z<0?1.2:-1.2; car.add(cv); }
  car.add(box(WH,0.22,0.17,0.26,0.84,0.52,0)); car.add(box(shiny('#a67c1c',{ specular:0xfff0b0, shininess:90 }),0.225,0.05,0.265,0.84,0.46,0)); car.add(box(shiny('#4e6c84',{ specular:0xffffff, shininess:120 }),0.18,0.006,0.2,0.84,0.607,0));
  /* the umbrella antenna on its mast, tilted up at the Earth */
  { const m=grp(0.7,0.42,-0.24); car.add(m); U.hga=m; m.add(v3Rod(ALd,0.014,V(0,0,0),V(0,0.62,0)));
    const d=grp(0,0.66,0); d.rotation.set(0.35,0,-0.55); m.add(d); U.dish=d;
    const um=new THREE.Mesh(GEO.lrvDish||(GEO.lrvDish=new THREE.ConeGeometry(0.3,0.09,16,1,true).translate(0,0.045,0).rotateX(Math.PI)),shiny('#8a8f94',{ side:THREE.DoubleSide, specular:0xcccccc, shininess:70 })); um.position.y=0.1; um.castShadow=true; d.add(um);
    for(let i=0;i<8;i++){ const a=i/8*Math.PI*2; d.add(v3Rod(ALd,0.005,V(0,0.01,0),V(Math.cos(a)*0.3,0.1,Math.sin(a)*0.3))); }
    d.add(v3Rod(ALd,0.008,V(0,0.01,0),V(0,0.2,0))); d.add(ball(K,0.02,0.02,0.02,0,0.2,0)); }
  /* the low-gain antenna: a white helix on a rod at the front right */
  { const l=grp(0.8,0.42,0.33); car.add(l); U.lga=l; l.add(v3Rod(WH,0.008,V(0,0,0),V(0,0.62,0))); for(let i=0;i<7;i++){ const r=new THREE.Mesh(GEO.lrvRim,WH); r.scale.setScalar(0.03); r.rotation.x=Math.PI/2+0.25; r.position.y=0.3+i*0.045; l.add(r); } }
  /* the TV camera on its mast, still tilted up at the sky where it followed the crew's lift-off */
  { const c=grp(0.95,0.44,0.1); car.add(c); c.add(v3Rod(ALd,0.014,V(0,0,0),V(0,0.36,0))); const h=grp(0,0.4,0); h.rotation.z=0.55; c.add(h); U.tv=h;
    h.add(box(WH,0.16,0.1,0.11,0.02,0,0)); h.add(box(WH,0.07,0.012,0.13,0.06,0.056,0)); h.add(rotZ(cyl(K,0.03,0.06,0.03,0.12,0,0),Math.PI/2)); h.add(rotZ(cyl(shiny('#3a5a78',{ specular:0xffffff, shininess:120 }),0.022,0.004,0.022,0.152,0,0),Math.PI/2)); }
  /* the tool pallet on the back: a gate with tongs, a rake, a scoop, a hammer, core tubes and sample bags */
  { const p=grp(-1.05,0.36,0); car.add(p); p.add(box(ALd,0.04,0.42,0.6,0,0.21,0)); p.add(box(mat('#5a5f66'),0.05,0.36,0.52,-0.01,0.22,0));
    p.add(v3Rod(mat('#d8c070'),0.008,V(-0.04,0.05,-0.2),V(-0.04,0.75,-0.18))); p.add(box(K,0.03,0.08,0.06,-0.04,0.76,-0.18));   /* tongs */
    p.add(v3Rod(ALd,0.008,V(-0.04,0.05,-0.08),V(-0.04,0.8,-0.06))); p.add(box(ALd,0.02,0.05,0.13,-0.04,0.82,-0.06));   /* rake */
    p.add(v3Rod(mat('#d8c070'),0.008,V(-0.04,0.05,0.06),V(-0.04,0.7,0.08))); p.add(box(AL,0.03,0.05,0.07,-0.04,0.72,0.08));   /* scoop */
    for(let i=0;i<3;i++) p.add(cyl(AL,0.012,0.3,0.012,-0.04,0.2,0.16+i*0.03));   /* core tubes */
    p.add(box(mat('#e8e4da'),0.1,0.12,0.08,0.06,0.48,0.2)); p.add(box(mat('#e8e4da'),0.08,0.1,0.07,0.06,0.47,-0.22)); }   /* sample bags */
  /* fifty-odd years of dust on the flat parts */
  for(let i=0;i<10;i++){ const H=k=>hash2(i,k,44); car.add(box(DUST,0.05+H(1)*0.1,0.004,0.04+H(2)*0.08,-0.9+H(3)*1.8,0.37,-0.4+H(4)*0.8)); }
  U.glintSpots=[[0.7,1.2,-0.4],[0.84,0.62,0],[0.62,0.45,0.26]];
  return g; }
/* ---- the Evacuation Rover of Block C ---- */
function v3Evac(U){ const g=new THREE.Group(), V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const HULL=mat('#a29d92'), HULLd=mat('#7f7a70'), OR=mat('#b8501a'), K=mat('#16181c'), RUB=mat('#2a2e34'), DUST=mat('#8a8274'), AL=shiny('#b8bcc0');
  /* six balloon tyres with ribs, hub caps */
  for(const x of [-1.0,-0.05,0.95]) for(const sz of [-1,1]){ const w=grp(x,0.3,sz*0.72); g.add(w); w.add(rotX(cyl(RUB,0.3,0.24,0.3,0,0,0),Math.PI/2)); w.add(rotX(cyl(mat('#3a3f48'),0.13,0.25,0.13,0,0,0),Math.PI/2));
    for(let i=0;i<12;i++){ const a=i/12*Math.PI*2, b=box(RUB,0.05,0.04,0.25,Math.cos(a)*0.3,Math.sin(a)*0.3,0); b.rotation.z=a; w.add(b); }
    w.add(rotX(cyl(AL,0.07,0.26,0.07,0,0,0),Math.PI/2)); }
  /* the hull: skirt, body, roof, the orange band, the cab with a sloped windscreen */
  g.add(box(mat('#4a4f58'),2.7,0.2,1.2,0,0.42,0));
  g.add(box(HULL,2.3,0.8,1.5,-0.3,0.88,0)); g.add(box(HULLd,2.32,0.12,1.52,-0.3,0.52,0)); g.add(box(HULL,2.1,0.1,1.36,-0.35,1.32,0));
  g.add(box(OR,2.32,0.1,1.52,-0.3,0.72,0)); g.add(box(mat('#b84a0a'),2.33,0.02,1.53,-0.3,0.67,0));
  g.add(box(HULL,0.6,0.38,1.5,1.15,0.67,0)); g.add(box(OR,0.6,0.1,1.52,1.15,0.72,0));   /* the cab's lower nose */
  { const cab=grp(0.95,0.86,0); g.add(cab); const gl=new THREE.MeshPhongMaterial({ color:0x1c2a38, specular:0xffffff, shininess:140, transparent:true, opacity:0.55 }); v3Fogify(gl);
    const ws=box(gl,0.04,0.62,1.36,0.3,0.2,0); ws.rotation.z=0.75; ws.castShadow=false; cab.add(ws); U.glass=ws;
    for(const z of [-0.751,0.751]){ const sw=box(gl,0.36,0.3,0.01,0.08,0.24,z); sw.castShadow=false; cab.add(sw); }
    cab.add(box(HULL,0.42,0.08,1.4,0.02,0.47,0));   /* the cab roof over the glass */
    cab.add(box(mat('#2a2622'),0.5,0.05,1.3,-0.05,-0.05,0)); cab.add(box(mat('#3a3f48'),0.16,0.08,1.2,0.26,0.02,0));   /* inside: floor, the dashboard */
    for(const z of [-0.35,0.35]){ cab.add(box(mat('#a8481a'),0.24,0.06,0.36,-0.1,0.0,z)); cab.add(box(mat('#a8481a'),0.06,0.32,0.36,-0.22,0.16,z)); }   /* two seats */
    const draw=new THREE.Mesh(GEO.evacNote||(GEO.evacNote=new THREE.PlaneGeometry(0.2,0.15)),v3TexMat('evacNote',v3CanvasTex('evacNoteTex',128,96,(x,w,h)=>{   /* Mira's drawing: a rover, a big moon, five stick figures waving */
      x.fillStyle='#f4eedc'; x.fillRect(0,0,w,h); x.fillStyle='#ffd23f'; x.beginPath(); x.arc(96,24,16,0,Math.PI*2); x.fill(); x.strokeStyle='#c89a20'; x.lineWidth=2; x.stroke();
      x.fillStyle='#e2661a'; x.fillRect(14,52,46,16); x.fillStyle='#2a6fd6'; x.fillRect(48,54,10,7); x.fillStyle='#333'; for(const a of [22,36,52]){ x.beginPath(); x.arc(a,70,5,0,Math.PI*2); x.fill(); }
      x.strokeStyle='#2a2a2a'; x.lineWidth=2; for(let i=0;i<5;i++){ const px=70+i*11, py=70-(i===4?6:0), s=i===4?0.7:1; x.beginPath(); x.arc(px,py-14*s,3*s,0,Math.PI*2); x.moveTo(px,py-11*s); x.lineTo(px,py-3*s); x.moveTo(px,py-3*s); x.lineTo(px-3,py+2); x.moveTo(px,py-3*s); x.lineTo(px+3,py+2); x.moveTo(px,py-9*s); x.lineTo(px-4,py-14*s); x.moveTo(px,py-9*s); x.lineTo(px+4,py-6*s); x.stroke(); }
      x.fillStyle='#7a3a9a'; x.font='bold 14px sans-serif'; x.fillText('MIRA',8,90); }),{ side:THREE.DoubleSide }));
    draw.position.set(0.25,0.1,-0.2); draw.rotation.set(0,Math.PI/2,0.5); cab.add(draw);
    U.cabGlow=ball(v3OwnGlow('#ffd68a',{ opacity:0 }),0.22,0.14,0.5,-0.05,0.25,0); U.cabGlow.castShadow=false; cab.add(U.cabGlow); }
  /* the side hatch on the left (-z), hanging open, and the dark doorway behind it */
  g.add(box(mat('#141210'),0.62,0.7,0.02,0.05,0.88,-0.752)); g.add(box(mat('#3a3a40'),0.66,0.04,0.12,0.05,0.5,-0.82));   /* doorway, step */
  { const hg=grp(0.37,0.88,-0.76); g.add(hg); U.door=hg; hg.add(box(HULL,0.62,0.7,0.05,-0.31,0,-0.025)); hg.add(box(OR,0.62,0.1,0.055,-0.31,-0.16,-0.025)); hg.add(box(mat('#5a5e66'),0.06,0.04,0.02,-0.52,0.0,-0.06)); hg.rotation.y=-1.25; }
  U.doorGlow=box(v3OwnGlow('#ffcf7a',{ opacity:0, blending:THREE.AdditiveBlending }),0.5,0.6,0.01,0.05,0.9,-0.765); U.doorGlow.castShadow=false; g.add(U.doorGlow);   /* light falling out of the hatch */
  /* the flanks: BLOCK C · EVAC 04 */
  const side=v3TexMat('evacSide',v3CanvasTex('evacSideTex',256,48,(x,w,h)=>{ x.fillStyle='#a29d92'; x.fillRect(0,0,w,h); x.fillStyle='#22262c'; x.font='bold 30px sans-serif'; x.fillText('BLOCK C',8,36); x.fillStyle='#b8501a'; x.fillText('· 04',150,36); }));
  for(const z of [-0.756,0.756]){ const pl=new THREE.Mesh(GEO.evacSidePl||(GEO.evacSidePl=new THREE.PlaneGeometry(0.62,0.12)),side); pl.position.set(z<0?-0.7:-0.4,1.03,z); pl.rotation.y=z<0?Math.PI:0; g.add(pl); }
  /* the rear: hazard stripes, a spare tyre, a ladder */
  { const hz=v3TexMat('evacHaz',v3CanvasTex('evacHazTex',64,16,(x,w,h)=>{ x.fillStyle='#e8c03a'; x.fillRect(0,0,w,h); x.fillStyle='#1b1d23'; for(let i=-16;i<w;i+=12){ x.beginPath(); x.moveTo(i,h); x.lineTo(i+6,h); x.lineTo(i+16,0); x.lineTo(i+10,0); x.fill(); } }));
    g.add(box(hz,0.04,0.14,1.4,-1.47,0.5,0)); g.add(rotZ(cyl(RUB,0.26,0.2,0.26,-1.55,0.9,0.3),Math.PI/2)); g.add(rotZ(cyl(AL,0.1,0.21,0.1,-1.55,0.9,0.3),Math.PI/2));
    for(let i=0;i<5;i++) g.add(box(AL,0.03,0.02,0.3,-1.47,0.6+i*0.15,-0.4)); for(const z of [-0.55,-0.25]) g.add(box(AL,0.03,0.8,0.02,-1.47,0.95,z)); }
  /* the roof: beacon, antenna, hatch, a radiator, dust lying on it */
  { U.beacon=new THREE.Mesh(GEO.half,v3OwnGlow('#5a3a10',{ opacity:0.9 })); U.beacon.scale.set(0.09,0.12,0.09); U.beacon.position.set(0.2,1.37,0); g.add(U.beacon); g.add(cyl(K,0.1,0.04,0.1,0.2,1.38,0));
    g.add(v3Rod(K,0.01,V(-0.9,1.37,0.45),V(-0.9,1.95,0.45))); g.add(box(mat('#7d8288'),0.36,0.05,0.36,-0.4,1.39,-0.25)); g.add(box(shiny('#5f7f98',{ specular:0xffffff, shininess:120 }),0.5,0.03,0.4,-0.9,1.385,-0.2));
    for(let i=0;i<8;i++){ const H=k=>hash2(i,k,45); g.add(box(DUST,0.12+H(1)*0.25,0.006,0.08+H(2)*0.2,-1.3+H(3)*2.0,1.374,-0.6+H(4)*1.2)); } }
  /* two lamps on the nose: the left one (the hatch side) still burns; the right one is dead and cracked */
  g.add(rotZ(cyl(K,0.09,0.05,0.09,1.46,0.62,-0.5),Math.PI/2)); g.add(rotZ(cyl(K,0.09,0.05,0.09,1.46,0.62,0.5),Math.PI/2));
  U.lens=rotZ(cyl(v3OwnGlow('#fff3c4',{ opacity:1 }),0.07,0.02,0.07,1.49,0.62,-0.5),Math.PI/2); g.add(U.lens); g.add(rotZ(cyl(mat('#5a5e60'),0.07,0.02,0.07,1.49,0.62,0.5),Math.PI/2)); g.add(box(K,0.005,0.1,0.01,1.5,0.62,0.5));
  { const b=grp(1.5,0.62,-0.5); b.userData.noXray=true; U.beam=b; U.beamMats=[];
    for(const [r,o] of [[0.55,1],[1.0,0.45]]){ const m=new THREE.MeshBasicMaterial({ color:0xfff0c8, transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide });
      const c=new THREE.Mesh(GEO.evacBeam||(GEO.evacBeam=new THREE.ConeGeometry(1,1,18,1,true).translate(0,-0.5,0).rotateX(-Math.PI/2).rotateY(Math.PI/2)),m); c.scale.set(3.4,r,r); c.userData.noXray=true; c.userData.op=o; c.raycast=()=>{}; c.castShadow=false; b.add(c); U.beamMats.push(m); }
    b.rotation.z=-0.17; b.visible=false; g.add(b); }
  U.glintSpots=[[1.25,1.1,0],[0.2,1.48,0],[-1.47,0.7,0.3]];
  return g; }
/* the model of a site relic, facing along its track (e.face); built at true size */
function v3Site(e){ const r=relicDef(e.relic)||{}, site=e.site||r.site, g=new THREE.Group(), U=g.userData, inner=new THREE.Group(); g.add(inner); U.inner=inner;
  const model=site==='evac'?v3Evac(U):v3Lrv(U); model.scale.setScalar(RELIC_SITE[site].scale||1); inner.add(model); U.k=RELIC_SITE[site].scale||1;   /* the old rover 1.3× true size, as the soldiers */ inner.rotation.y=e.site?-(e.face||0):0.6;   /* in Intel (no e.site) it stands nose to the right, turned a little towards the viewer, as its 2D picture */
  const s=new THREE.Sprite(new THREE.SpriteMaterial({ map:v3StarTex(), transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, color:0xfff2c0 })); s.visible=false; s.raycast=()=>{}; inner.add(s); U.glint=s; U.glintAt=v3RelicHash(r.id||'s','g')*SITE3D.glintEvery;
  U.relic=r.id; U.site=site; U.top=site==='evac'?1.6:1.3*U.k; U.foundSeen=e.foundAt; return g; }
/* per frame: the glint, the evacuation rover's lights and creaking hatch, the old rover rocking when it is found */
function v3PoseSite(e,U,T){ const C=SITE3D, vis=G&&G.vis&&G.map?!!G.vis[Math.floor(e.y/TILE)*G.map.w+Math.floor(e.x/TILE)]:true;
  { const t=(T+U.glintAt)%C.glintEvery, on=vis&&t<0.4, sp=U.glintSpots[Math.floor((T+U.glintAt)/C.glintEvery)%U.glintSpots.length]; U.glint.visible=on; if(on){ U.glint.position.set(sp[0]*(U.k||1),sp[1]*(U.k||1),sp[2]*(U.k||1)); U.glint.scale.setScalar(0.6*Math.sin(t/0.4*Math.PI)); U.glint.material.rotation=t*2; } }
  const since=e.foundAt!=null&&G&&G.time!=null?G.time-e.foundAt:-1;
  if(U.site==='lrv'){ const k=since>=0&&since<C.bounceTime*2.5?since:-1, damp=k>=0?Math.exp(-k/C.bounceTime*2.2):0;
    U.car.position.y=-C.bounce*damp*Math.abs(Math.sin(k*9)); U.car.rotation.x=C.bounce*0.6*damp*Math.sin(k*7.3); U.car.rotation.z=C.bounce*0.3*damp*Math.sin(k*6.1);   /* it rocks on its wire wheels */
    const w=k>=0?Math.exp(-k/C.bounceTime)*C.wobble:0; U.hga.rotation.set(w*Math.sin(k*5.2),0,w*0.7*Math.sin(k*4.3+1)); U.lga.rotation.set(w*1.4*Math.sin(k*6.7),0,w*1.2*Math.sin(k*5.9+0.5));   /* the antennas wobble on */
    if(U.foundSeen!==e.foundAt&&e.foundAt!=null){ U.foundSeen=e.foundAt; U.puff=C.puffs; } return; }
  /* the evacuation rover */
  const L=evacLight(e,T), dk=!!(G&&G.mission&&G.mission.dark), intel=!!(G&&G.map&&G.map.id==='intel3d');
  U.lens.material.color.setRGB(Math.min(1,0.35+0.65*L.lamp),Math.min(1,0.33+0.62*L.lamp),Math.min(1,0.28+0.5*L.lamp));
  U.beam.visible=L.lamp>0.05&&(dk||intel); U.beamMats.forEach((m,i)=>m.opacity=C.beam*Math.min(1.3,L.lamp)*U.beam.children[i].userData.op);
  U.cabGlow.material.opacity=0.55*L.cab; U.doorGlow.material.opacity=0.35*L.cab;
  U.beacon.material.color.set(L.beacon>0?'#ffb347':'#5a3a10');
  const swing=since>=0&&since<6?Math.exp(-since*0.9)*Math.sin(since*3.2)*0.35:0; U.door.rotation.y=-1.25-C.door*Math.sin(T*0.7+e.id)+0.03*Math.sin(T*1.9)-swing; }   /* the hatch creaks to and fro; the finder's hand swings it */
/* lights and dust for the rovers (called with the other 3D effects): the lamp, cab and beacon lights, dust sliding off the old rover,
   and the lamp seen from afar over the fog in the dark */
function v3RelicSiteFx(now,dt,put,lights){ const T=now/1000, C=SITE3D;
  for(const [e,g] of V3.objs){ const U=g.userData; if(!U.site||e.dead) continue; const p=g.position, a=-(e.face||0), ca=Math.cos(e.face||0), sa=Math.sin(e.face||0), at=(lx,ly,lz)=>({ x:p.x+lx*ca-lz*sa, y:p.y+ly, z:p.z+lx*sa+lz*ca });
    if(U.site==='lrv'){ if(U.puff>0&&g.visible){ for(let i=0;i<3&&U.puff>0;i++,U.puff--){ const k=U.k||1, q=at(rand(-0.9,0.9)*k,rand(0.4,0.7)*k,rand(-0.5,0.5)*k); V3.smoke.push({ x:q.x,y:q.y,z:q.z,t:0,life:1.6,sz:0.25,col:'#9a9488',a:0.45,rise:0.25 }); } } continue; }
    const L=evacLight(e,T), dk=!!G.mission.dark;
    if(g.visible){ if(L.lamp>0.05){ const q=at(2.2,0.4,-0.5); lights.push({ x:q.x,y:q.y,z:q.z,i:C.lampLight*Math.min(1.3,L.lamp)*(dk?1:0.4),c:0xfff0c8,d:4.5 }); }
      if(L.cab>0.05){ const q=at(0.9,1.0,-0.6); lights.push({ x:q.x,y:q.y,z:q.z,i:C.cabLight*L.cab,c:0xffd68a,d:3 }); }
      if(L.beacon>0){ const q=at(0.2,1.5,0); lights.push({ x:q.x,y:q.y,z:q.z,i:C.beaconLight,c:0xffa040,d:3 }); put(q.x,q.y,q.z,0.5,'#ffb347',0.8); } }
    else if(dk&&L.lamp>0.2&&G.side==='corps'){ const q=at(1.5,0.62,-0.5); if(G.ents.some(u=>u.kind==='unit'&&!u.dead&&u.faction==='corps'&&Math.hypot(u.x/TILE-q.x,u.y/TILE-q.z)<RELIC_SITE.evac.glimmer)) put(q.x,q.y,q.z,C.glimmer*(0.7+0.3*Math.sin(T*1.7)),'#fff0c8',0.7*L.lamp); } } }   /* the glimmer over the fog */
/* ---- the Mesh Wheel ---- */
function v3WheelThreadMat(sway){ return v3MycShader(
  `uniform float uSway; uniform float uCurl; varying float vU; varying vec3 vN;
   void main(){ vU=uv.x; vN=normalMatrix*normal; vec3 p=position; float w=uSway*vU*vU;
     p.x+=sin(v3Time*1.4+position.z*9.0)*0.02*w; p.z+=cos(v3Time*1.1+position.x*7.0)*0.02*w; p.y+=uCurl*w*0.05;
     vec4 wp=modelMatrix*vec4(p,1.0); vW=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }`,
  `uniform float uClk; uniform float uGap; uniform float uCurl; uniform float uGlow; uniform float uSway; varying float vU; varying vec3 vN;
   void main(){ if(uSway>0.5&&vU>1.0-uCurl*0.8) discard;   /* a reaching thread drawn back in */
     vec3 g=vec3(0.62,1.0,0.27), pu=vec3(0.45,0.25,0.6); float k=uSway>0.5?smoothstep(0.1,0.9,vU):0.5+0.5*sin(vU*40.0); vec3 c=mix(g*0.55,pu,k);
     float x=fract(vU*uGap-uClk), band=smoothstep(0.0,0.05,x)*(1.0-smoothstep(0.05,0.25,x));
     float d=0.55+0.45*max(dot(normalize(vN),normalize(vec3(0.3,0.8,0.5))),0.0);
     vec3 col=c*d+vec3(0.8,1.0,0.5)*band*uGlow*(1.0-uCurl*0.6);
     vec4 f=texture2D(v3Fog,vW.xz/v3Size); gl_FragColor=vec4(col*(1.0+0.2*f.g)*(1.0-f.a),1.0); }`,
  { uClk:{value:0}, uGap:{value:WHEEL3D.gap}, uCurl:{value:0}, uGlow:{value:1}, uSway:{value:sway?1:0} }); }
/* built at true size divided by RELIC3D.scale (v3Relic scales items up): a 0.82 m wheel */
function v3WheelRelic(g,U){ const R=0.19, W=0.11, V=(x,y,z)=>new THREE.Vector3(x,y,z), AL=shiny('#b8bcc0',{ specular:0xffffff, shininess:60 }), ALd=mat('#7d838b'), K=mat('#16181c');
  /* the stain of hypha it lies in: a dark crust, raised veins */
  { const st=new THREE.Mesh(GEO.disc,mat('#2e1c3c',{ transparent:true, opacity:0.9, depthWrite:false })); st.scale.set(0.42,1,0.36); st.position.y=0.004; g.add(st);
    const s2=new THREE.Mesh(GEO.disc,mat('#3d2a4c',{ transparent:true, opacity:0.8, depthWrite:false })); s2.scale.set(0.26,1,0.23); s2.position.set(0.02,0.006,-0.02); g.add(s2); }
  for(let i=0;i<7;i++){ const a=i/7*Math.PI*2+0.3, L=0.18+hash2(i,1,46)*0.16; g.add(v3Rod(mat('#5a3a70'),0.006,V(Math.cos(a)*0.12,0.012,Math.sin(a)*0.11),V(Math.cos(a)*(0.12+L),0.006,Math.sin(a)*(0.11+L*0.9)))); }
  const wh=grp(0,0.06,0); wh.rotation.set(0,0.6,0.32); g.add(wh); U.wheelBody=wh;   /* tilted, half sunk */
  wh.add(new THREE.Mesh(GEO.wheelTyre||(GEO.wheelTyre=new THREE.CylinderGeometry(R,R,W,28,1,true)),v3MeshMat(9))); wh.children[0].castShadow=true;
  for(const e of [-1,1]){ const r=new THREE.Mesh(GEO.lrvRim||(GEO.lrvRim=new THREE.TorusGeometry(1,0.05,6,28)),ALd); r.scale.setScalar(R); r.rotation.x=Math.PI/2; r.position.y=e*W/2; r.castShadow=true; wh.add(r); }
  for(let i=0;i<12;i++){ const a=i/12*Math.PI*2, ch=grp(Math.cos(a)*(R+0.005),0,Math.sin(a)*(R+0.005)); ch.rotation.y=-a;   /* chevrons */
    for(const e of [-1,1]){ const b=box(AL,0.01,0.06,0.035,0,e*0.026,0); b.rotation.x=e*0.6; ch.add(b); } wh.add(ch); }
  const inner=new THREE.Mesh(GEO.lrvRim,ALd); inner.scale.setScalar(R*0.72); inner.rotation.x=Math.PI/2; wh.add(inner);   /* the bump-stop ring */
  for(let i=0;i<5;i++){ const a=i/5*Math.PI*2+0.2; wh.add(v3Rod(ALd,0.006,V(Math.cos(a)*0.05,0,Math.sin(a)*0.05),V(Math.cos(a)*R*0.72,0,Math.sin(a)*R*0.72))); }
  wh.add(cyl(mat('#6a7076'),0.06,0.07,0.06,0,0.01,0)); wh.add(cyl(K,0.03,0.09,0.03,0,0.02,0));   /* the hub, the torn axle */
  for(let i=0;i<5;i++){ const a=i/5*Math.PI*2, b=box(mat('#8a8f96'),0.03,0.012,0.012,Math.cos(a)*0.07,0.05,Math.sin(a)*0.07); b.rotation.set(hash2(i,2,47),a,hash2(i,3,47)); wh.add(b); }   /* the torn flange */
  /* the hypha woven through: two threads follow the weave over and under the wires, on most of the way round */
  const weave=new THREE.Mesh(new THREE.BufferGeometry(),v3WheelThreadMat(false)); U.weaveMat=weave.material;
  { const geos=[]; for(const ph of [0,1]) for(const [a0,a1] of [[0.2,2.6],[3.0,5.9]]){ const pts=[]; for(let i=0;i<=90;i++){ const a=a0+(a1-a0)*i/90, n=12, tri=2*Math.abs(((a*n/(Math.PI*2)+ph*0.5)%1)-0.5)*2-1, rr=R*(1.0+0.035*Math.cos(a*n*2+ph*Math.PI)); pts.push(V(Math.cos(a)*rr,tri*W*0.42,Math.sin(a)*rr)); }
      geos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),180,0.0055,4,false)); }
    weave.geometry=v3MergeGeos(geos); }
  wh.add(weave);
  /* threads reaching from the rim down into the ground: they sway and curl back (the shader draws them shorter) */
  const reach=new THREE.Mesh(new THREE.BufferGeometry(),v3WheelThreadMat(true)); U.reachMat=reach.material;
  { const geos=[]; for(let i=0;i<7;i++){ const a=i/7*Math.PI*2+hash2(i,4,47)*0.5, L=0.12+hash2(i,5,47)*0.2, bend=(hash2(i,6,47)-0.5)*1.6, pts=[];   /* from the rim, down, then creeping over the ground with a wander */
      for(let j=0;j<=6;j++){ const t=j/6, r=R*0.98+L*t, aa=a+bend*t*t+Math.sin(t*7+i)*0.06; pts.push(V(Math.cos(aa)*r,j===0?0.05:j===1?0.022:0.007+0.004*Math.sin(t*9+i),Math.sin(aa)*r)); }
      geos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),30,0.0042,4,false)); }
    reach.geometry=v3MergeGeos(geos); }
  g.add(reach);
  /* light spots in the stain that come and go */
  U.spots=[]; for(let i=0;i<WHEEL3D.spots;i++){ const a=hash2(i,7,47)*Math.PI*2, r=0.1+hash2(i,8,47)*0.15, s=ball(v3OwnGlow(i%2?'#c58cff':'#a6ff4a',{ opacity:0 }),0.012,0.008,0.012,Math.cos(a)*r,0.02,Math.sin(a)*r); s.castShadow=false; g.add(s); U.spots.push(s); }
  U.wheel=true; U.glintY=0.2; return g; }
/* several tube geometries as one (one draw call); keeps position, normal and uv */
function v3MergeGeos(list){ let n=0, ni=0; for(const g of list){ n+=g.attributes.position.count; ni+=g.index?g.index.count:0; }
  const pos=new Float32Array(n*3), nor=new Float32Array(n*3), uv=new Float32Array(n*2), idx=new Uint32Array(ni); let o=0, oi=0;
  for(const g of list){ pos.set(g.attributes.position.array,o*3); nor.set(g.attributes.normal.array,o*3); uv.set(g.attributes.uv.array,o*2); if(g.index){ const a=g.index.array; for(let i=0;i<a.length;i++) idx[oi+i]=a[i]+o; oi+=a.length; } o+=g.attributes.position.count; g.dispose(); }
  const m=new THREE.BufferGeometry(); m.setAttribute('position',new THREE.BufferAttribute(pos,3)); m.setAttribute('normal',new THREE.BufferAttribute(nor,3)); m.setAttribute('uv',new THREE.BufferAttribute(uv,2)); m.setIndex(new THREE.BufferAttribute(idx,1)); m.computeBoundingSphere(); return m; }
function v3PoseWheel(e,U,T){ const D=WHEEL3D, c=e.curl||0, k=1-c;
  for(const m of [U.weaveMat,U.reachMat]){ m.uniforms.uClk.value=T*D.pulse; m.uniforms.uCurl.value=c*D.curlIn; m.uniforms.uGlow.value=D.glow*(0.8+0.2*Math.sin(T*1.3)); }
  U.reachMat.uniforms.uSway.value=D.sway>0?1:0;
  U.spots.forEach((s,i)=>{ const ph=(T*0.45+hash2(i,9,47))%1; s.material.opacity=Math.max(0,Math.sin(ph*Math.PI))*0.9*(0.3+0.7*k); s.scale.setScalar(0.012*(0.7+0.6*Math.sin(ph*Math.PI))); }); }
