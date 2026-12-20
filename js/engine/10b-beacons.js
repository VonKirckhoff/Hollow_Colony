'use strict';
/* ---------- 2i-b. uplink beacons that can be torn down (Dec 2026; High Ground and Signal in the Dark) ----------
   BUILDINGS.beacon (a mission asks for it with start.beacons:true, else start.uplinks are the old capture points, BUILDINGS.uplink: Hunted).
   Off (b.owned false): an Engineer sets it up. He stands within reach.eng tiles with none of the Brood within reach.foe, captureTime s in all
     (b.cap 0..1, the ring; its health grows along). The Brood leaves a beacon that is off alone (deadGen, 08-combat.js); standing at one half set up it
     undoes the work in loseTime s.
   On (b.owned true): it has health like a Relay Tower, the Brood attacks it, an Engineer mends it. Beaten down to nothing it is a wreck (b.wrecked):
     off, never gone (noDestroy), and an Engineer sets it up again, free, it only takes time.
   The beams (UPLINK_FX): two beacons that are on are joined by a beam; with all of them on the beams also meet in the middle and one beam goes up
     to the sky, carrying a message in Morse (mission.morse): the wave in the beam runs fast and bright on a dot or dash, slow and dim between them, and
     travels out from the beacons; the tone sounds softly near the beams. Nothing of it is saved but G.netAt (when the message began). */
const BEACON = { eng:2.5, foe:3.5 };
const UPLINK_FX = { on:true, unit:0.13, pause:12, speed:16, fade:1.2, bright:1, volume:1, height:6, sky:45, amp:0.16, text:'EARTH THIS IS DUST' };
const beacons=()=>G.ents.filter(e=>!e.dead&&e.type==='beacon');
function beaconOn(b){ b.cap=1; b.owned=true; b.wrecked=false; b.hp=b.maxHp; b.state='ours'; G.selDirty=true; }
function beaconFoes(b){ return G.ents.some(e=>!e.dead&&!e.hidden&&e.kind==='unit'&&e.faction==='swarm'&&dist(e,b)<BEACON.foe*TILE); }
function updateBeacon(b,dt){ const d=b.def, foes=beaconFoes(b);
  if(b.owned){ b.state=foes?'contested':'ours'; if(b.hp>1) return;
    b.owned=false; b.cap=0; b.wrecked=true; b.hp=1; b.state='theirs'; G.selDirty=true; SFX.play('boom',b.x,b.y); debrisBurst(b.x,b.y,14,['#8a8a90','#a3b4c6','#5d6f83']);
    G.fx.push({k:'boom',x:b.x,y:b.y,t:0.5,max:0.5,r:TILE*1.5}); addDecal(b.x,b.y,TILE,'rgba(10,10,12,.6)'); G.pings.push({x:b.x,y:b.y,t:0,col:G.side==='swarm'?'#a6ff4a':'#ff5a4f'});
    if(G.side==='swarm') say('The Mycelium',`${b.label||'The tower'} is down. It screams no more.`,'swarm'); else { SFX.play('alarm'); say('Alert',`${b.label||'Beacon'} has been torn down by the Mycelium's Brood!`,'alert'); }
    return; }
  const eng=G.ents.find(e=>!e.dead&&!e.downed&&!e.hidden&&!e.aboard&&e.kind==='unit'&&e.faction==='corps'&&e.def.builder&&dist(e,b)<BEACON.eng*TILE);
  b.state=eng&&foes?'contested':eng?'ours':foes?'theirs':'idle';
  if(b.state==='ours'){ b.cap=Math.min(1,(b.cap||0)+dt/d.captureTime*(hasPerk(eng)?PERKS.engineer.speed:1)); b.weldT=0.25;
    if(b.cap>=1){ beaconOn(b); SFX.play('complete',b.x,b.y); if(G.side==='corps') say('Uplink',`${b.label||'Beacon'} is online.`,'sys'); G.pings.push({x:b.x,y:b.y,t:0,col:'#5fe3b0'}); return; } }
  else if(b.state==='theirs') b.cap=Math.max(0,(b.cap||0)-dt/d.loseTime);
  b.hp=Math.max(1,b.maxHp*(b.cap||0)*0.99); }

/* the ring round a beacon and its name, flat on the ground (2D, and the 3D top layer without the name) */
function drawBeaconRings(now,name){ for(const e of G.ents){ if(e.dead||e.type!=='beacon') continue; const r=e.size*TILE*0.72, col=e.state==='contested'?'#ff9a3c':e.owned?'#5fe3b0':e.state==='theirs'||e.wrecked?'#ff5a4f':'#ffb347';
    ctx.lineWidth=5; ctx.strokeStyle='rgba(0,0,0,.6)'; ctx.beginPath(); ctx.arc(e.x,e.y,r,0,Math.PI*2); ctx.stroke();
    ctx.strokeStyle=col; ctx.beginPath(); ctx.arc(e.x,e.y,r,-Math.PI/2,-Math.PI/2+Math.PI*2*(e.owned?1:e.cap||0)); ctx.stroke();
    if(name&&e.label){ ctx.font='10px Silkscreen, monospace'; ctx.textAlign='center'; ctx.fillStyle='#000'; ctx.fillText(e.label.toUpperCase(),e.x+1,e.y+r+15); ctx.fillStyle=col; ctx.fillText(e.label.toUpperCase(),e.x,e.y+r+14); } } }
/* a wreck in 2D: the disc, blackened, and its mast lying across it */
function drawBeaconWreck(b,x,y,w,h){ ctx.drawImage(ARTC.beaconwreck,x,y,w,h); if(Math.random()<0.06) G.fx.push({k:'spark',x:b.x+rand(-8,8),y:b.y-6,vx:rand(-30,30),vy:rand(-50,-10),t:0.4,max:0.4,col:'#9fd3ff'}); }

/* ---------- Morse ---------- */
const MORSE={A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..'};
let _morse={};
/* { ev:[[start,length]…] in units, bits:Uint8Array per unit, n: units in all, the pause included }: a dot 1, a dash 3, gaps 1 / 3 / 7 */
function morseOf(text,pause){ const key=text+'|'+pause; if(_morse.key===key) return _morse; const ev=[]; let t=0;
  for(const word of text.toUpperCase().split(/\s+/)){ for(const ch of word){ const c=MORSE[ch]; if(!c) continue; for(const s of c){ const L=s==='.'?1:3; ev.push([t,L]); t+=L+1; } t+=2; } t+=4; }
  const n=Math.max(8,t+Math.round(pause)), bits=new Uint8Array(n); for(const [a,L] of ev) for(let i=a;i<a+L;i++) bits[i]=255;
  return _morse={ key, ev, bits, n }; }
function netMorse(){ return morseOf(G.mission.morse||UPLINK_FX.text,UPLINK_FX.pause/Math.max(0.02,UPLINK_FX.unit)); }
/* the key (0..1, soft edges) at t seconds into the message; nothing is sent before 0 */
function morseKey(M,t){ if(t<0) return 0; const u=t/Math.max(0.02,UPLINK_FX.unit), at=q=>q<0?0:M.bits[Math.floor(q)%M.n]/255; return (at(u-0.2)+at(u+0.2))/2; }

/* ---------- the net of beams ---------- */
const NET={ g:null, seg:{}, t:0 };
/* pts: the beacons; mid: where the beams meet; segs: { id, a, b, want } (mid = 'm') */
function netPlan(){ const p=beacons(); if(p.length<2) return null; const all=p.length>2&&p.every(b=>b.owned), mid={ x:p.reduce((s,b)=>s+b.x,0)/p.length, y:p.reduce((s,b)=>s+b.y,0)/p.length }, segs=[];
  for(let i=0;i<p.length;i++) for(let j=i+1;j<p.length;j++) segs.push({ id:i+'-'+j, a:p[i], b:p[j], want:p[i].owned&&p[j].owned });
  if(p.length>2){ p.forEach((b,i)=>segs.push({ id:i+'-m', a:b, b:null, want:all })); segs.push({ id:'up', up:true, want:all }); }
  return { p, all, mid, segs, reach:Math.max(...p.map(b=>Math.hypot(b.x-mid.x,b.y-mid.y)))/TILE }; }
const netFade=id=>NET.g===G?NET.seg[id]||0:0;
function netTime(){ return G.netAt==null?-1:G.time-G.netAt; }
function beaconNetTick(dt){ if(NET.g!==G){ NET.g=G; NET.seg={}; NET.t=0; } const N=UPLINK_FX.on?netPlan():null; if(!N){ NET.seg={}; return; }
  for(const s of N.segs){ const v=NET.seg[s.id]||0, k=dt/Math.max(0.05,UPLINK_FX.fade); NET.seg[s.id]=s.want?Math.min(1,v+k):Math.max(0,v-k*2); }
  if(!N.all){ G.netAt=null; NET.t=0; return; } if(G.netAt==null){ G.netAt=G.time+UPLINK_FX.fade; NET.t=0; }
  /* the tone: one soft beep per dot and dash, as loud as you are close to a beam */
  const M=netMorse(), u=netTime()/Math.max(0.02,UPLINK_FX.unit); if(u<0||UPLINK_FX.volume<=0){ NET.t=u; return; }
  const c=viewCenter(); let near=null, nd=Infinity; for(const s of N.segs){ if(s.up) continue; const a=s.a, b=s.b||N.mid, dx=b.x-a.x, dy=b.y-a.y, k=clamp(((c.x-a.x)*dx+(c.y-a.y)*dy)/Math.max(1,dx*dx+dy*dy),0,1), q={x:a.x+dx*k,y:a.y+dy*k}, d=Math.hypot(q.x-c.x,q.y-c.y); if(d<nd){ nd=d; near=q; } }
  const base=Math.floor(u/M.n)*M.n, prev=Math.max(NET.t,u-2);
  for(const [a,L] of M.ev){ const s=base+a; if(s>prev&&s<=u) SFX.play(L>1?'morseDah':'morseDit',near.x,near.y); }
  NET.t=u; }

/* 2D: over the fog, for they are light in the sky */
function drawBeaconNet(now){ const N=UPLINK_FX.on?netPlan():null; if(!N||!N.segs.some(s=>netFade(s.id)>0)) return; const M=netMorse(), T=netTime(), tt=now/1000, F=UPLINK_FX;
  const top=b=>({x:b.x,y:b.y-26}), mid={x:N.mid.x,y:N.mid.y-70}, vx0=G.cam.x-60, vy0=G.cam.y-60, vx1=G.cam.x+viewW()+60, vy1=G.cam.y+viewH()+60;
  ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.lineCap='round'; ctx.lineJoin='round';
  for(const s of N.segs){ const al=netFade(s.id)*F.bright; if(al<=0) continue; const a=s.up?mid:top(s.a), b=s.up?{x:mid.x,y:mid.y-520}:s.b?top(s.b):mid, dx=b.x-a.x, dy=b.y-a.y, L=Math.hypot(dx,dy), nx=-dy/L, ny=dx/L, step=4;
    let run=[]; const flush=()=>{ if(run.length>1) for(const [w,c,o] of [[9,'60,210,170',0.10],[4,'95,227,176',0.28],[1.6,'225,255,244',0.85]]){ /* the runs are cut where the key changes, so a dot or dash is brighter and thicker */
        const k=run[0].k, f=run[0].f; ctx.lineWidth=w*(0.7+0.6*k); ctx.strokeStyle=`rgba(${c},${(o*al*f*(0.35+0.65*k)).toFixed(3)})`; ctx.beginPath(); run.forEach((q,i)=>i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y)); ctx.stroke(); } };
    for(let d=0;d<=L;d+=step){ const bx=a.x+dx*d/L, by=a.y+dy*d/L; if(bx<vx0||bx>vx1||by<vy0||by>vy1){ flush(); run=[]; continue; }
      const far=(s.up?N.reach+d/TILE:(s.b?Math.min(d,L-d):d)/TILE), k=N.all?morseKey(M,T-far/F.speed):0, env=Math.min(1,d/40,s.up?1:(L-d)/40);
      const o=env*F.amp*TILE*((1-k)*Math.sin(d*0.055-tt*3)+k*0.9*Math.sin(d*0.42-tt*26)), f=s.up?Math.pow(1-d/L,0.8):1, qk=Math.round(k*2)/2, q={x:bx+nx*o,y:by+ny*o,k:qk,f};
      const last=run[run.length-1]; if(last&&(last.k!==qk||(s.up&&run.length>8))){ flush(); run=[{...last,k:qk,f}]; } run.push(q); } flush(); }
  const gl=(p,r,c,o)=>{ if(o<=0||p.x<vx0-r||p.x>vx1+r||p.y<vy0-r||p.y>vy1+r) return; const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r); g.addColorStop(0,`rgba(${c},${o})`); g.addColorStop(1,`rgba(${c},0)`); ctx.fillStyle=g; ctx.fillRect(p.x-r,p.y-r,r*2,r*2); };
  for(const b of N.p) if(b.owned) gl(top(b),18+8*(N.all?morseKey(M,T):0),'140,255,215',0.6*F.bright);
  const um=netFade('up')*F.bright; if(um>0) gl(mid,40+26*morseKey(M,T-N.reach/F.speed),'170,255,225',0.75*um);
  ctx.restore(); }

/* 3D: one tube per beam, its wave and light worked out in the shader from the same Morse bits */
const NET_V=`uniform float uT,uMsg,uUnit,uN,uSpeed,uLen,uFrom,uBoth,uAmp,uAll; uniform sampler2D uBits; attribute float aD; attribute vec3 aN; varying float vK; varying float vD;
float bit(float q){ return q<0.0?0.0:texture2D(uBits,vec2((mod(floor(q),uN)+0.5)/uN,0.5)).r; }
void main(){ float far=uFrom+(uBoth>0.5?min(aD,uLen-aD):aD), u=(uMsg-far/uSpeed)/uUnit; vK=uAll*(uMsg-far/uSpeed<0.0?0.0:(bit(u-0.2)+bit(u+0.2))*0.5); vD=aD/uLen;
  float env=min(1.0,min(aD,uBoth>-0.5?uLen-aD:1.0)/1.2), w=(1.0-vK)*sin(aD*1.76-uT*3.0)+vK*0.9*sin(aD*13.4-uT*26.0);
  vec3 p=position+aN*w*uAmp*max(env,0.0); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0); }`;
const NET_F=`uniform vec3 uC; uniform float uA,uUp; varying float vK; varying float vD; void main(){ gl_FragColor=vec4(uC*(0.45+0.95*vK),uA*(0.35+0.65*vK)*(uUp>0.5?pow(1.0-vD,0.8):1.0)); }`;
function netTube(a,b,lift,r){ const A=new THREE.Vector3(a.x,a.y,a.z), B=new THREE.Vector3(b.x,b.y,b.z), C=A.clone().lerp(B,0.5); C.y+=lift*2;
  const cv3=new THREE.QuadraticBezierCurve3(A,C,B), L=cv3.getLength(), n=Math.min(1400,Math.max(40,Math.ceil(L*14))), R=5, geo=new THREE.TubeGeometry(cv3,n,r,R,false), cnt=geo.attributes.position.count, D=new Float32Array(cnt), N=new Float32Array(cnt*3);
  const h=new THREE.Vector3(B.x-A.x,0,B.z-A.z), side=h.length()<0.01?new THREE.Vector3(1,0,0):new THREE.Vector3(-h.z,0,h.x).normalize(), up=h.length()<0.01?new THREE.Vector3(0,0,1):new THREE.Vector3(0,1,0);
  for(let i=0;i<cnt;i++){ D[i]=Math.floor(i/(R+1))/n*L; N[i*3]=side.x*0.7+up.x*0.7; N[i*3+1]=side.y*0.7+up.y*0.7; N[i*3+2]=side.z*0.7+up.z*0.7; }
  geo.setAttribute('aD',new THREE.BufferAttribute(D,1)); geo.setAttribute('aN',new THREE.BufferAttribute(N,3)); return { geo, L }; }
function v3NetDrop(){ const X=V3.net; if(!X) return; if(X.g.parent) X.g.parent.remove(X.g); for(const m of X.ms){ m.geometry.dispose(); m.material.dispose(); } X.tex.dispose(); V3.net=null; }
function v3BeaconFx(now,dt,put,lights){ const F=UPLINK_FX, N=F.on?netPlan():null;
  for(const [e,g] of V3.objs){ const U=g.userData; if(e.type!=='beacon'||!U.mast) continue; const q=1-Math.exp(-(dt||0.016)*5); U.fall=(U.fall==null?(e.wrecked?1:0):U.fall+((e.wrecked?1:0)-U.fall)*q); U.mast.rotation.z=U.fall*1.25; U.mast.position.y=0.3-0.05*U.fall;
    U.lamp.material=e.owned?U.lampOn:U.lampOff; if(!g.visible) continue;
    if(e.owned) lights.push({x:g.position.x,y:g.position.y+2.4,z:g.position.z,i:0.9,c:0x7fffd0,d:5});
    else if(e.wrecked&&Math.random()<(dt||0.016)*2){ V3.smoke.push({ x:g.position.x+rand(-0.3,0.3), y:g.position.y+0.5, z:g.position.z+rand(-0.3,0.3), t:0, sz:rand(0.4,0.7), col:pick(['#2a2725','#3a3633']), a:0.6, rise:1.3, life:rand(1.6,2.4) }); } }
  if(!N){ v3NetDrop(); return; }
  const M=netMorse(), key=N.p.map(b=>b.id).join()+M.key+F.height+F.sky; if(V3.net&&(V3.net.key!==key||V3.net.g.parent!==V3.g)) v3NetDrop();
  const tp=b=>({x:b.x/TILE,y:v3H(b.x/TILE,b.y/TILE)+2.45,z:b.y/TILE}), mx=N.mid.x/TILE, mz=N.mid.y/TILE, mid={x:mx,y:Math.max(0,v3H(mx,mz))+F.height,z:mz};
  if(!V3.net){ const g=new THREE.Group(), tex=new THREE.DataTexture(new Uint8Array([...M.bits].flatMap(v=>[v,v,v,255])),M.n,1,THREE.RGBAFormat); tex.magFilter=tex.minFilter=THREE.NearestFilter; tex.needsUpdate=true; const ms=[];
    for(const s of N.segs) for(const [r,c,o] of [[0.035,'#e6fff6',0.95],[0.11,'#5fe3b0',0.32],[0.26,'#3fd0a6',0.11]]){ const a=s.up?mid:tp(s.a), b=s.up?{x:mx,y:mid.y+F.sky,z:mz}:s.b?tp(s.b):mid, t=netTube(a,b,s.b?2.2:0,r);
      const mt=new THREE.ShaderMaterial({ uniforms:{ uT:{value:0},uMsg:{value:-1},uUnit:{value:F.unit},uN:{value:M.n},uSpeed:{value:F.speed},uLen:{value:t.L},uFrom:{value:s.up?N.reach:0},uBoth:{value:s.up?-1:s.b?1:0},uAmp:{value:F.amp},uAll:{value:0},uBits:{value:tex},uC:{value:new THREE.Color(c)},uA:{value:0},uUp:{value:s.up?1:0} },
        vertexShader:NET_V, fragmentShader:NET_F, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending }), m=new THREE.Mesh(t.geo,mt); m.frustumCulled=false; m.renderOrder=8; m.userData={ id:s.id, o }; g.add(m); ms.push(m); }
    V3.g.add(g); V3.net={ key, g, tex, ms }; }
  const T=netTime(); for(const m of V3.net.ms){ const U=m.material.uniforms, a=netFade(m.userData.id); m.visible=a>0; U.uA.value=a*m.userData.o*F.bright; U.uT.value=now/1000%1000; U.uMsg.value=T; U.uAll.value=N.all?1:0; U.uUnit.value=Math.max(0.02,F.unit); U.uSpeed.value=F.speed; U.uAmp.value=F.amp; }
  for(const b of N.p) if(b.owned){ const q=tp(b); put(q.x,q.y,q.z,0.55+0.35*(N.all?morseKey(M,T):0),'#9fffe0',0.7*F.bright); }
  const um=netFade('up')*F.bright; if(um>0){ const k=morseKey(M,T-N.reach/F.speed); put(mid.x,mid.y,mid.z,1.4+1.1*k,'#b8ffe8',0.75*um); lights.push({x:mid.x,y:mid.y,z:mid.z,i:(0.5+0.8*k)*um,c:0x9fffe0,d:12}); } }
/* the model: a drum on three feet, a mast with a ring and a dish, the emitter on top (U.mast topples when it is torn down) */
function v3Beacon(g,U,metal,plate,dark,yel,steel){ g.add(cyl(dark,0.85,0.12,0.85,0,0.06,0)); g.add(cyl(metal,0.6,0.3,0.6,0,0.22,0));
  for(let i=0;i<6;i++){ const a=i/6*Math.PI*2; g.add(box(i%2?yel:dark,0.14,0.08,0.14,Math.cos(a)*0.74,0.14,Math.sin(a)*0.74)); }
  const m=U.mast=grp(0,0.3,0); m.add(cyl(plate,0.09,1.7,0.09,0,0.85,0)); for(let i=0;i<3;i++){ const a=i/3*Math.PI*2, l=cyl(metal,0.04,1.0,0.04,Math.cos(a)*0.25,0.42,Math.sin(a)*0.25); l.rotation.z=Math.cos(a)*0.5; l.rotation.x=-Math.sin(a)*0.5; m.add(l); }
  for(const y of [1.0,1.35]) m.add(cyl(steel,0.2,0.05,0.2,0,y,0)); m.add(rotX(part(GEO.half,steel,0.4,0.14,0.4,0,1.62,0.05),-0.8)); m.add(cyl(dark,0.05,0.4,0.05,0,1.9,0));
  U.lampOn=glow('#9fffe0'); U.lampOff=mat('#4a2420'); U.lamp=ball(U.lampOff,0.12,0.12,0.12,0,2.15,0); m.add(U.lamp); g.add(m); return 2.6; }
