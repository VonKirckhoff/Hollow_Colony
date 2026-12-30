'use strict';
/* ---------- 3D view: the moon's own weather (meteorites and dust devils) ----------
   Part of the 3D view: settings, setup, terrain and the frame are in 33-view3d.js; this file only builds and poses models.
   Split out of 33-view3d.js in Dec 2026; plain globals as before, loaded right after it (see index.html). */
/* ---------- the moon's own weather in 3D (Nov 2026): meteorites and dust devils ----------
   The 2D sim makes them (meteorTick / devilTick in 25b); here they get a real shape.
   Meteorite: a glowing stone comes in at a slant, with a white-to-ice-blue streak and a thin smoke trail, lights the ground,
   hits with a flash, dust thrown out mostly on the far side, stones that hang in the low gravity, and leaves an impact crater (Dec 2026):
   a slanted bowl that stays in the ground (impactShape in 25b, same shape as the 2D scar), a glowing core and cracks that cool and smoulder.
   Dust devil: a turning funnel of dust, thin at the foot and wide at the top, with a collar of dust and grit that is sucked up and thrown out. */
const AMBIENT3D = {
  meteorHigh:9, meteorSlant:6, meteorSize:0.17, meteorTrail:18, meteorRocks:12, meteorLight:3, craterGlow:7, meteorLife:4.5, meteorGravity:2.2,   /* tiles, seconds; tiles/s² (stones hang in the low gravity) */
  devilHigh:2.8, devilWide:1.0, devilPuffs:18, devilGrit:12, devilLean:0.45
};
function v3Ambient(now,put,lights){ const A=AMBIENT3D; V3.meteors=V3.meteors||new Map();
  const dt=Math.max(0,Math.min(0.1,G.time-(V3.ambT??G.time))); V3.ambT=G.time;   /* game time: stands still in a pause, runs with the game speed */
  for(const f of G.fx) if(f.k==='meteor'&&!V3.meteors.has(f)) V3.meteors.set(f,{ f, t0:G.time-(f.max-f.t), ang:meteorAng(f), spin:new THREE.Vector3(rand(-9,9),rand(-9,9),rand(-9,9)) });
  for(const [f,M] of V3.meteors){ M.tt=G.time-M.t0;
    if(M.tt>A.meteorLife){ v3MeteorDone(M); V3.meteors.delete(f); continue; }
    v3Meteor(M,now,dt,put,lights); }
  v3Impacts(now,lights); V3.put=put; v3Devils(); }
const METEOR_HIT=0.55;   /* seconds of the fall, as in 2D (meteorFx) */
function v3MeteorDone(M){ if(M.g){ V3.fxg.remove(M.g); } }
function v3Meteor(M,now,dt,put,lights){ const A=AMBIENT3D, f=M.f, s=f.sz||1, R=A.meteorSize*s, ix=f.x/TILE, iz=f.y/TILE, gy=v3H(ix,iz);
  if(!G.seen[Math.floor(f.y/TILE)*G.map.w+Math.floor(f.x/TILE)]){ if(M.g) M.g.visible=false; return; }
  if(!M.g){ const g=M.g=new THREE.Group(); V3.fxg.add(g);
    M.head=new THREE.Mesh(GEO.lowball,glow('#fff1d6')); M.head.scale.set(R,R*0.8,R*1.2); g.add(M.head);
    M.rocks=[]; }
  M.g.visible=true; const tt=M.tt, dx=Math.cos(M.ang)*A.meteorSlant, dz=Math.sin(M.ang)*A.meteorSlant;
  const at=k=>({ x:ix-dx*(1-k), y:gy+A.meteorHigh*(1-k), z:iz-dz*(1-k) });   /* it flies along M.ang: the crater's far side is that way */
  if(tt<METEOR_HIT){ const k=tt/METEOR_HIT, p=at(k);
    M.head.visible=true; M.head.position.set(p.x,p.y,p.z); M.head.rotation.x+=M.spin.x*dt; M.head.rotation.y+=M.spin.y*dt; M.head.rotation.z+=M.spin.z*dt;
    put(p.x,p.y,p.z,0.75*s,'#ffb347',0.8); put(p.x,p.y,p.z,0.35*s,'#ffffff',1);
    const N=A.meteorTrail; for(let i=1;i<=N;i++){ const ki=k-i*0.022; if(ki<0) break; const q=at(ki), w=1-i/N;
      put(q.x,q.y,q.z,(0.08+0.3*w)*s,i<3?'#ffffff':i<6?'#ffe2a8':'#7ff6ff',w*0.9); }
    if(Math.random()<0.6) V3.smoke.push({ x:p.x, y:p.y, z:p.z, t:0, sz:0.14*s, col:'#a7a4a8', a:0.22, rise:0.2 });   /* a thin trail of smoke hangs behind it */
    lights.push({ x:p.x, y:p.y, z:p.z, i:(0.6+1.6*k)*s, c:0xffc080, d:(4+3*k)*(0.5+0.5*s) });
    return; }
  /* the hit */
  const h=tt-METEOR_HIT; M.head.visible=false;
  if(!M.hit){ M.hit=true; const n=Math.max(3,Math.round(A.meteorRocks*s)), far0=0.4+0.6*s;   /* a small one throws fewer, smaller stones, less far */
    for(let i=0;i<n;i++){ const a=M.ang+(Math.random()<0.75?rand(-1.1,1.1):rand(-Math.PI,Math.PI)), sp=far0*rand(0.5,1.7)*(0.75+0.45*Math.cos(a-M.ang)),   /* thrown out mostly on the far side */ m=new THREE.Mesh(GEO.lowball,mat(pick(['#6a5a48','#8a7a6a','#4e4034','#b0a28a'])));
      const k=rand(0.035,0.08)*far0; m.scale.set(k,k*0.8,k); m.castShadow=true; m.position.set(ix,gy+0.05,iz); M.g.add(m);
      M.rocks.push({ m, vx:Math.cos(a)*sp, vy:rand(1.2,2.6)*far0, vz:Math.sin(a)*sp, r:rand(-8,8), rest:false }); }
    for(let i=0;i<10;i++){ const a=i/10*Math.PI*2, far=(0.3+0.25*Math.max(0,Math.cos(a-M.ang)))*s; V3.smoke.push({ x:ix+Math.cos(a)*far, y:gy+0.1, z:iz+Math.sin(a)*far, t:0, sz:0.55*s, col:'#8a8276' }); } }
  const G3=A.meteorGravity;
  for(const r of M.rocks){ if(r.rest) continue; r.vy-=G3*dt; r.m.position.x+=r.vx*dt; r.m.position.y+=r.vy*dt; r.m.position.z+=r.vz*dt; r.m.rotation.x+=r.r*dt; r.m.rotation.z+=r.r*0.7*dt;
    const gh=v3H(r.m.position.x,r.m.position.z); if(r.m.position.y<=gh+0.02&&r.vy<0){ r.m.position.y=gh+0.02; r.rest=true; } }
  const fadeOut=Math.min(1,(A.meteorLife-tt)/0.8);
  for(const r of M.rocks) r.m.scale.y=r.m.scale.x*0.8*fadeOut+0.0001;
  if(h<0.25) put(ix,gy+0.5*s,iz,(2.4*(1-h/0.25)+0.4)*s,'#fff3c4',1-h/0.25);   /* the flash */
  if(h<0.5) lights.push({ x:ix, y:gy+0.8, z:iz, i:A.meteorLight*s*(1-h/0.5), c:0xffb070, d:7*(0.5+0.5*s) });
  for(let i=0;i<10&&h<1.6;i++){ const a=M.ang+(i/10-0.5)*Math.PI*1.5, far=0.6+0.4*Math.cos(a-M.ang), d=(0.3+1.7*far*Math.min(1,h/1.2))*s;   /* a fan of dust towards the far side */
    put(ix+Math.cos(a)*d,gy+(0.2+h*0.25)*s,iz+Math.sin(a)*d,(0.5+h*0.6)*s,'#9a9080',0.4*(1-h/1.6),true); }
  if(h<0.9) put(ix,gy+0.25*s,iz,0.9*s,'#ff9a40',0.6*(1-h/0.9)); }
/* ---------- impact craters in 3D (Dec 2026) ----------
   Every 'impact' decal (addImpact in 25b) gets a patch of ground: a radial mesh with the terrain's own material (texture, fog of war,
   hypha, 2D ground layer, the scar painted on it), sunk into the shape impactShape gives. The terrain has a hole there (V3.u.holes,
   discarded in its shader and its shadow pass), so the bowl shows. On top: the heat, a glowing core stone and cracks that cool
   (AMBIENT3D.craterGlow s), smoke while it is hot. The newest IMPACT.keep stay; an older one sinks back flat and the hole closes. */
function v3ImpClear(){ for(const c of (V3.imp||new Map()).values()) v3ImpDispose(c); V3.imp=new Map(); V3.impList=[]; if(V3.u&&V3.u.holes) for(const v of V3.u.holes.value) v.set(0,0,0,0); }
function v3ImpDispose(c){ if(c.g&&c.g.parent) c.g.parent.remove(c.g); c.geo.dispose(); c.heat.material.dispose(); c.coreMat.dispose(); }
function v3ImpBuild(d){ const F=impactShape(d), x0=d.x/TILE, z0=d.y/TILE, m=G.map, NR=30, NS=80, out=F.out*1.02;
  const n=1+NR*NS, pos=new Float32Array(n*3), uv=new Float32Array(n*2), base=new Float32Array(n), off=new Float32Array(n), q=new Float32Array(n), idx=[];
  const put=(k,x,z,qq)=>{ base[k]=v3HBase(x0+x,z0+z); off[k]=F.h(x,z); pos[k*3]=x; pos[k*3+1]=base[k]+off[k]; pos[k*3+2]=z; uv[k*2]=(x0+x)/m.w; uv[k*2+1]=1-(z0+z)/m.h; q[k]=qq; };
  put(0,0,0,0);
  for(let i=1;i<=NR;i++){ const r=out*Math.pow(i/NR,1.5); for(let j=0;j<NS;j++){ const th=j/NS*Math.PI*2; put(1+(i-1)*NS+j,Math.cos(th)*r,Math.sin(th)*r,r/F.Rth(th)); } }
  const V=(i,j)=>i===0?0:1+(i-1)*NS+(j%NS);
  for(let j=0;j<NS;j++) idx.push(0,V(1,j+1),V(1,j));   /* wound so the faces look up */
  for(let i=1;i<NR;i++) for(let j=0;j<NS;j++){ const a=V(i,j),b=V(i,j+1),c=V(i+1,j),e=V(i+1,j+1); idx.push(a,b,e,a,e,c); }
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(pos,3)); geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  geo.setAttribute('v3Pt',new THREE.BufferAttribute(new Float32Array(n).fill(1),1)); geo.setAttribute('q',new THREE.BufferAttribute(q,1)); geo.setIndex(idx); geo.computeVertexNormals();
  const g=new THREE.Group(); g.position.set(x0,0,z0);
  const patch=new THREE.Mesh(geo,V3.terrain.material); patch.receiveShadow=true; patch.castShadow=true; g.add(patch);
  const heat=new THREE.Mesh(geo,v3HeatMat(F)); heat.renderOrder=2; heat.frustumCulled=false; g.add(heat);
  if(!GEO.impCore){ const cg=new THREE.IcosahedronGeometry(1,1), p=cg.attributes.position, v=new THREE.Vector3();
    for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i); v.multiplyScalar(0.72+0.5*hash2(Math.round(v.x*9),Math.round(v.y*9+v.z*5),3)); p.setXYZ(i,v.x,v.y*0.7,v.z); } cg.computeVertexNormals(); GEO.impCore=cg; }
  const coreMat=v3Fogify(new THREE.MeshLambertMaterial({ color:'#2b2622', emissive:0xff5a10 })), core=new THREE.Mesh(GEO.impCore,coreMat);
  core.scale.set(0.085*F.sz,0.075*F.sz,0.08*F.sz); core.rotation.set(d.seed%3,d.seed%5,0); core.position.set(0,base[0]+off[0]+0.03*F.sz,0); core.castShadow=true; g.add(core);
  V3.fxg.add(g);
  return { d, F, g, geo, base, off, heat, core, coreMat, x:x0, z:z0, k:1, sinkAt:0 }; }
function v3HeatMat(F){ return new THREE.ShaderMaterial({ transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2,
  uniforms:{ cool:{value:0}, time:V3.u.time, seed:{value:(F.seed%50)}, fine:{value:1/F.sz}, v3Fog:V3.u.fog, v3Size:V3.u.size },
  vertexShader:`attribute float q; varying float vq; varying vec2 vw; void main(){ vq=q; vec4 w=modelMatrix*vec4(position+vec3(0.0,0.004,0.0),1.0); vw=w.xz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader:`uniform float cool,time,seed,fine; uniform sampler2D v3Fog; uniform vec2 v3Size; varying float vq; varying vec2 vw;
    vec2 h2(vec2 p){ p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))); return fract(sin(p+seed)*43758.5453); }
    float edges(vec2 p){ vec2 i=floor(p), f=fract(p); float d1=8.0,d2=8.0;
      for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); float d=length(g+h2(i+g)-f); if(d<d1){ d2=d1; d1=d; } else if(d<d2) d2=d; }
      return d2-d1; }
    vec3 ramp(float t){ return t>0.75? mix(vec3(1.0,0.55,0.15),vec3(1.0,0.95,0.7),(t-0.75)/0.25) : t>0.35? mix(vec3(0.7,0.12,0.02),vec3(1.0,0.55,0.15),(t-0.35)/0.4) : mix(vec3(0.0),vec3(0.7,0.12,0.02),t/0.35); }
    void main(){ if(cool>=1.0) discard; float e=edges(vw*14.0*fine)+0.35*edges(vw*31.0*fine), cr=1.0-smoothstep(0.0,0.09,e);   /* thin cracks on the edges of a cell noise */
      float hot=1.1*exp(-vq*vq*4.0)+1.25*cr*smoothstep(1.25,0.0,vq);
      float t=clamp(hot*(1.15-cool*1.25),0.0,1.0); t*=0.9+0.1*sin(time*9.0+vw.x*40.0);
      float dark=texture2D(v3Fog,vw/v3Size).a;
      gl_FragColor=vec4(ramp(t)*t*1.6*(1.0-dark*0.85),1.0); }` }); }
function v3Impacts(now,lights){ const A=AMBIENT3D, P=IMPACT; if(!V3.imp) v3ImpClear(); if(!V3.terrain) return;
  const list=G.decals.filter(d=>d.k==='impact'), live=new Set(list);
  for(const [d,c] of V3.imp) if(!live.has(d)){ v3ImpDispose(c); V3.imp.delete(d); }
  const keep=new Set(list.slice(-clamp(P.keep|0,0,8))), dt=Math.max(0,G.time-(V3.impT??G.time)); V3.impT=G.time;
  for(const d of list){ let c=V3.imp.get(d);
    if(!c){ if(!keep.has(d)) continue; c=v3ImpBuild(d); V3.imp.set(d,c); }
    if(!keep.has(d)){ c.k=Math.max(0,c.k-dt/Math.max(0.1,P.sink)); if(c.k<=0){ v3ImpDispose(c); V3.imp.delete(d); continue; }   /* an older one sinks back flat */
      const p=c.geo.attributes.position; for(let i=0;i<p.count;i++) p.array[i*3+1]=c.base[i]+c.off[i]*c.k; p.needsUpdate=true; c.geo.computeVertexNormals(); c.core.position.y=c.base[0]+c.off[0]*c.k+0.03*c.F.sz*c.k; c.core.scale.y=0.075*c.F.sz*c.k+0.001; }
    const age=G.time-(d.t??-1e9), hot=clamp(1-age/Math.max(0.1,A.craterGlow),0,1), grow=clamp(age/0.18,0,1);
    c.heat.visible=hot>0; c.heat.material.uniforms.cool.value=1-hot;
    c.coreMat.emissiveIntensity=hot*hot*1.6; c.coreMat.emissive.setRGB(1,0.25+0.5*hot,0.05*hot);
    c.g.scale.set(1,1,1); if(grow<1){ const p=c.geo.attributes.position; for(let i=0;i<p.count;i++) p.array[i*3+1]=c.base[i]+c.off[i]*grow; p.needsUpdate=true; if(grow===0||Math.random()<0.5) c.geo.computeVertexNormals(); c.grew=false; }
    else if(!c.grew&&keep.has(d)){ const p=c.geo.attributes.position; for(let i=0;i<p.count;i++) p.array[i*3+1]=c.base[i]+c.off[i]; p.needsUpdate=true; c.geo.computeVertexNormals(); c.grew=true; }
    if(hot>0&&G.seen[Math.floor(d.y/TILE)*G.map.w+Math.floor(d.x/TILE)]){ const gy=c.base[0]+c.off[0], s=c.F.sz;
      lights.push({ x:c.x, y:gy+0.35*s, z:c.z, i:0.7*hot*s, c:hot>0.6?0xffa040:0xff5a20, d:2.4*(0.5+0.5*s) });
      if(Math.random()<0.12*hot+0.03) V3.smoke.push({ x:c.x+rand(-0.15,0.15)*s, y:gy+0.08*s, z:c.z+rand(-0.15,0.15)*s, t:0, sz:0.16*s, col:'#8f8a86', a:0.25, rise:0.35 }); } }   /* it smoulders while hot */
  /* the holes in the ground and the heights units stand on */
  const H=V3.u.holes.value; let i=0; V3.impList=[];
  for(const c of V3.imp.values()){ if(i>=H.length) break; H[i++].set(c.x,c.z,c.F.out*0.97,1); V3.impList.push(c); }
  for(;i<H.length;i++) H[i].set(0,0,0,0); }
function devilPos(f){ const tt=f.max-f.t; return { x:f.x+tt*f.vx, y:f.y-Math.sin(tt*0.9+f.seed)*10, tt }; }   /* same as drawDevil (25b) */
/* the funnel itself: two open cones of streaky, turning dust (a shader), the axis bent so the top sways and lags */
function v3DevilMesh(){ const geo=new THREE.CylinderGeometry(1,0.12,1,28,10,true).translate(0,0.5,0), g=new THREE.Group(), U={ time:{value:0}, fade:{value:1}, lean:{value:new THREE.Vector2()}, H:{value:1}, W:{value:1} };
  const mk=(k,col,sp,op)=>{ const m=new THREE.ShaderMaterial({ transparent:true, depthWrite:false, side:THREE.DoubleSide,
      uniforms:{ ...U, col:{value:new THREE.Color(col)}, sp:{value:sp}, op:{value:op}, k:{value:k} },
      vertexShader:`uniform vec2 lean; uniform float H, W, k; varying float vh; varying float va; varying vec3 vn; varying vec3 vw;
        void main(){ vec3 p=position; vh=p.y; va=atan(p.z,p.x); float h=p.y; p.xz*=W*k; p.y*=H; p.x+=lean.x*h+lean.y*h*h; p.z+=0.15*sin(h*5.0+va)*h;
          vec4 w=modelMatrix*vec4(p,1.0); vw=w.xyz; vn=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader:`uniform float time, fade, sp, op; uniform vec3 col; varying float vh; varying float va; varying vec3 vn; varying vec3 vw;
        float hs(vec2 q){ return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453); }
        float n2(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.0-2.0*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }
        void main(){ float a=va/6.2831853, t=time*sp;
          float s=n2(vec2(a*7.0+t*(1.6-vh*0.7)-vh*2.5, vh*3.0-time*0.8))*0.65+n2(vec2(a*17.0+t*2.2-vh*5.0, vh*7.0-time*1.4))*0.35;
          float streak=smoothstep(0.3,0.8,s);
          float edge=pow(1.0-abs(dot(normalize(cameraPosition-vw),vn)),0.6);   /* thicker where you look along its side */
          float alpha=streak*(0.35+0.65*edge)*smoothstep(0.0,0.12,vh)*(1.0-smoothstep(0.65,1.0,vh))*op*fade;
          gl_FragColor=vec4(col*(0.8+0.3*s),alpha); }` });
    const o=new THREE.Mesh(geo,m); o.frustumCulled=false; o.renderOrder=3; return o; };
  g.add(mk(1.0,'#d2c2a2',7.0,1.0)); g.add(mk(0.7,'#a8977c',9.5,0.85));
  g.userData={ U, geo }; V3.fxg.add(g); return g; }
function v3Devils(){ V3.devils=V3.devils||new Map(); const live=new Set();
  for(const f of G.fx) if(f.k==='devil'){ live.add(f); v3Devil(f); }
  for(const [f,g] of V3.devils) if(!live.has(f)){ V3.fxg.remove(g); g.userData.geo.dispose(); g.children.forEach(o=>o.material.dispose()); V3.devils.delete(f); } }
function v3Devil(f){ const put=V3.put, A=AMBIENT3D, P=devilPos(f), tt=P.tt, cx=P.x/TILE, cz=P.y/TILE;
  let M=V3.devils.get(f); if(!M){ M=v3DevilMesh(); V3.devils.set(f,M); }
  if(!G.seen[Math.floor(P.y/TILE)*G.map.w+Math.floor(P.x/TILE)]){ M.visible=false; return; } M.visible=true;
  const gy=v3H(cx,cz), grow=Math.min(1,tt/1.2), die=Math.min(1,f.t/1.2), fade=Math.min(grow,die), H=A.devilHigh*(0.35+0.65*grow)*(0.6+0.4*die), W=A.devilWide*(1+(1-die)*0.8);
  const dir=Math.sign(f.vx||1), lean=t=>Math.sin(tt*1.3+f.seed)*A.devilLean*t-dir*t*t*0.35;   /* the top sways and lags behind the foot */
  { const U=M.userData.U, sw=Math.sin(tt*1.3+f.seed)*A.devilLean; M.position.set(cx,gy,cz); U.time.value=tt; U.fade.value=fade; U.H.value=H; U.W.value=W; U.lean.value.set(sw,-dir*0.35); }
  const N=A.devilPuffs; for(let i=0;i<N;i++){ const h=i/N, a=tt*(9-h*4)+i*2.39, r=0.08+Math.pow(h,1.4)*W, x=cx+lean(h)+Math.cos(a)*r, z=cz+Math.sin(a)*r*0.9;
    put(x,gy+0.1+h*H,z,0.2+h*0.45,i%3?'#b8a68a':'#d6c6a8',(0.45-h*0.3)*fade,true); }
  for(let i=0;i<7;i++){ const a=-tt*5+i*0.9, r=0.4+0.25*Math.sin(tt*3+i); put(cx+Math.cos(a)*r,gy+0.15,cz+Math.sin(a)*r,0.7,'#bfae92',0.5*fade,true); }   /* the collar of dust at its foot */
  const n=A.devilGrit; for(let j=0;j<n;j++){ const p=(tt*0.55+j/n)%1, a=tt*12+j*1.9, out=Math.max(0,p-0.82)/0.18, r=0.1+p*W*0.7+out*1.4;
    put(cx+lean(p)+Math.cos(a)*r,gy+0.08+p*H*0.9-out*out*H*0.7,cz+Math.sin(a)*r,0.07,'#3e352c',0.9*fade*(1-out*0.6),true); } }   /* grit sucked up, thrown out at the top */
function render3D(now){
  if(V3.forG!==G||V3.mapId!==G.map.id) v3Reset();
  const dt=clamp((now-(V3.last||now))/1000,0,0.1); V3.last=now;
  v3Size(); v3Camera(dt); v3SceneryTick(now,dt); if(typeof v3KitTick==='function') v3KitTick(now,dt); v3SkyTick(now); v3ReliefTick(now);   /* after the sky: the pools mirror it from where the camera really stands */
  paintFog(); v3Fog(); V3.frame++; V3.u.time.value=now/1000;
  const T=now/1000, sel=new Set(G.sel), lights=[];
  for(const e of G.ents){ if(!v3Shown(e)) continue;
    let g=V3.objs.get(e); if(!g){ g=v3Model(e); V3.objs.set(e,g); V3.g.add(g); if(e.faction===G.side&&e.kind==='unit') g.traverse(o=>{ if(!o.userData.noXray) o.layers.set(1); }); }
    if(g.userData.memb&&(V3.frame+e.id)%20===0&&v3MembKey(e)!==g.userData.nkey){ V3.g.remove(g); for(const o of g.userData.own||[]) o.dispose(); g=v3Model(e); V3.objs.set(e,g); V3.g.add(g); }   /* a neighbour died: grow anew */
    g.visible=true; g.userData.f=V3.frame; v3Pose(e,g,T);
    if(e.kind==='unit'&&G.mission.dark&&e.faction===G.side&&e.def.bio&&!e.downed) lights.push({x:g.position.x+Math.sin(g.userData.yaw)*1.4,y:g.position.y+1.1,z:g.position.z+Math.cos(g.userData.yaw)*1.4,i:VIEW3D.lamp,c:0xe4ecff,d:7,lamp:1,U:g.userData});
    if(e.calf&&pepperLit(e)) lights.push({x:g.position.x+Math.sin(g.userData.yaw)*0.45,y:g.position.y+0.55,z:g.position.z+Math.cos(g.userData.yaw)*0.45,i:VIEW3D.lamp*0.55,c:0xffdf9a,d:PEPPER.lamp*1.7});   /* his little lamp */
    if(e.kind==='building'&&e.def.generator&&e.powered) lights.push({x:g.position.x,y:g.position.y+1.7,z:g.position.z,i:VIEW3D.genLight*(0.92+0.08*Math.sin(now/90+e.id)),c:0xffd690,d:(e.def.light||8)*1.1}); }
  for(const [e,g] of V3.objs){ if(g.userData.f!==V3.frame){ g.visible=false; if(e.dead||V3.frame-g.userData.f>600){ V3.g.remove(g); for(const o of g.userData.own||[]) o.dispose(); V3.objs.delete(e); } } }
  v3HiveDeaths(T); v3HuskBits(dt);
  /* selection rings */
  let n=0; const ring=pool(V3.ringPool,()=>{ const r=new THREE.Mesh(GEO.ring,new THREE.MeshBasicMaterial({ transparent:true, opacity:0.9, depthWrite:false })); r.renderOrder=2; return r; });
  for(const e of sel){ if(e.dead||!v3Shown(e)||e.def&&e.def.ground) continue; const r=ring(n++), rad=e.kind==='building'?(e.size||1)*0.72:(e.r/TILE)*1.5+0.12, x=e.x/TILE, z=e.y/TILE;
    const hv=isHovered(e), pu=0.5+0.5*Math.sin(now/140), k=hv?1.35+pu*0.25:1;   /* hovered in the selection panel: a bigger, pulsing yellow ring, as in 2D */
    r.scale.set(rad*k,1,rad*k); r.position.set(x,v3H(x,z)+v3FlatLift(x,z,rad*k)+0.04,z); r.material.color.set(hv?(Math.floor(now/250)%2?'#ffd23f':'#fff3b0'):e.faction===G.side?'#5fe3b0':'#ff5a4f'); r.material.opacity=hv?1:0.9; }
  hidePool(V3.ringPool,n);
  n=0; const ping=pool(V3.pingPool,()=>new THREE.Mesh(GEO.ring,new THREE.MeshBasicMaterial({ transparent:true, depthWrite:false })));
  for(const p of G.pings){ const r=ping(n++), rad=(10+p.t*28)/TILE, x=p.x/TILE, z=p.y/TILE; r.scale.set(rad,1,rad); r.position.set(x,v3H(x,z)+v3FlatLift(x,z,rad)+0.06,z); r.material.color.set(p.col); r.material.opacity=Math.max(0,1-p.t/3); }
  { const sw=G.side==='swarm'; for(const p of proxPingList()){ const k=(G.time-p.t)/PROX_PING.life, x=p.x/TILE, z=p.y/TILE;   /* dark pings (22-squad-life.js): a growing ring and a small core */
    for(const [rad,col,op] of [[(4+k*PROX_PING.grow)/TILE,sw?'#c38bff':'#5fe3b0',0.9*(1-k)],[0.12,sw?'#ff5a4f':'#beffd7',1-k]]){ const r=ping(n++); r.scale.set(rad,1,rad); r.position.set(x,v3H(x,z)+v3FlatLift(x,z,rad)+0.07,z); r.material.color.set(col); r.material.opacity=op; } } }
  for(const f of G.fx){ if(f.k!=='order') continue; const k=1-f.t/f.max, r=ping(n++), rad=(6+k*22)/TILE, x=f.x/TILE, z=f.y/TILE; r.scale.set(rad,1,rad); r.position.set(x,v3H(x,z)+v3FlatLift(x,z,rad)+0.06,z); r.material.color.set('rgb('+f.col+')'); r.material.opacity=1-k; }
  for(const s of G.shots){ if(s.k!=='grenade'||s.t<0) continue; const k=s.t/s.dur, r=ping(n++), rad=s.splash*(1.1-0.3*k)/TILE, x=s.tx/TILE, z=s.ty/TILE; r.scale.set(rad,1,rad); r.position.set(x,v3H(x,z)+v3FlatLift(x,z,rad)+0.06,z); r.material.color.set('#ff5a4f'); r.material.opacity=0.35+0.5*k; }   /* where a grenade will land, as in 2D */
  hidePool(V3.pingPool,n);
  n=0; const shot=pool(V3.shotPool,()=>new THREE.Mesh(GEO.ball,new THREE.MeshBasicMaterial({ color:0x4fae22 })));
  for(const s of G.shots){ if(s.t<0) continue; const t=s.t/s.dur, x=(s.sx+(s.tx-s.sx)*t)/TILE, z=(s.sy+(s.ty-s.sy)*t)/TILE, egg=s.k==='egglob'||s.k==='broodlob', arc=s.k==='plasma'?0:Math.sin(t*Math.PI)*(egg?2.2:1.3);
    const o=shot(n++); o.position.set(x,v3H(x,z)+0.6+arc,z); o.material.color.set(s.k==='plasma'?'#7ff6ff':s.k==='grenade'?(Math.floor(s.t*14)%2?'#ff5a4f':'#6f8240'):egg?'#6d5a3e':'#a6ff4a'); o.scale.setScalar(egg?0.14:s.k==='grenade'?0.16:s.k==='sporelob'?0.13:0.09); }   /* a grenade: big, olive, its fuse light blinking red */
  hidePool(V3.shotPool,n);
  /* effects in the air */
  let nt=0; const P=V3.tracerPos, Cc=V3.tracerCol; n=0; const fx=pool(V3.fxPool,v3Sprite);
  let cap=400; const put=(x,y,z,sz,col,a,normal)=>{ if(n>=cap) return; const s=fx(n++); s.material.blending=normal?THREE.NormalBlending:THREE.AdditiveBlending; s.position.set(x,y,z); s.scale.setScalar(sz); s.material.color.set(col); s.material.opacity=a; };
  for(const f of G.fx){ const a=Math.max(0,f.t/f.max);
    if(f.k==='tracer'&&nt<400){ const x1=f.x1/TILE, z1=f.y1/TILE, x2=f.x2/TILE, z2=f.y2/TILE, c=new THREE.Color('#ffe2a8').multiplyScalar(a);
      P.set([x1,v3H(x1,z1)+0.6,z1,x2,v3H(x2,z2)+0.5,z2],nt*6); Cc.set([c.r,c.g,c.b,c.r,c.g,c.b],nt*6); nt++; continue; }
    if(f.x==null||f.wr) continue; const x=f.x/TILE, z=f.y/TILE, gy=v3H(x,z);
    switch(f.k){
      case 'flash': put(x,gy+0.6,z,0.4,'#fff3c4',1); break;
      case 'spark': case 'ember': put(x,gy+(f.air?f.air*(0.3+0.7*a):0.35+(1-a)*0.5),z,0.13,f.col||'#ffb347',a); break;
      case 'flame': put(x,gy+0.35+(1-a)*0.6,z,0.28+(1-a)*0.5,a>0.6?'#ffe08a':a>0.3?'#ff8a2a':'#783214',a); break;
      case 'fuel': for(const q of volFire(f)) put(x+q.x,gy+q.y+q.sz*0.1,z+q.z,q.sz*1.25,q.col,q.a,q.soot); break;   /* 10c-volatile.js */
      case 'boom': put(x,gy+0.45,z,(f.r/TILE)*2.2*(1-a*0.6),f.col||'#ffa03c',a*0.9); break;
      case 'nsmoke': put(x,gy+0.6+f.h*1.3,z,0.12+(1-a)*0.18,'#9a9aa2',a*0.45,true); break;   /* a flying grenade's smoke trail, at the height of its arc as the shot is drawn */
      case 'nade': { const k=1-a, R=f.r/TILE; if(k<0.3){ const q=1-k/0.3; put(x,gy+0.7,z,R*3.6*(0.5+k*2),'#fff6dc',q); put(x,gy+0.7,z,R*1.6,'#ffffff',q); }   /* a grenade's blast: a white flash, a fireball that rises, a ring of light over the ground */
        put(x,gy+0.5+k*0.9,z,R*(1.0+1.3*k),a>0.5?'#ff9a2a':'#7a3a14',a*0.85,true); put(x,gy+0.55+k*0.9,z,R*(1.6+2*k),a>0.5?'#ffd23f':'#ff8a2a',a);
        for(let i=0;i<14;i++){ const an=i/14*Math.PI*2, rr=R*(0.3+1.2*k); put(x+Math.cos(an)*rr,gy+0.15,z+Math.sin(an)*rr,0.5,'#ffe2a8',a); } break; }
      case 'dust': put(x,gy+0.3+(f.lift?(1-a)*f.lift:0),z,(f.r0+(1-a)*f.r1)/TILE*2,f.col||'#777',a*(f.lift?0.5:0.35),true); break;   /* f.lift: dust whipped up by a dust devil rises */
      case 'hivedeath': { const D=HIVE_DEATH, tt=f.max-f.t; if(!G.seen[Math.floor(f.y/TILE)*G.map.w+Math.floor(f.x/TILE)]) break;
        if(tt<D.scream) put(x,gy+1.1,z,1.4+0.5*Math.abs(Math.sin(tt*24)),'#a6ff4a',0.25+0.2*tt/D.scream);   /* the heart's glow while it screams */
        for(let k=0;k<D.smoke;k++){ const t=tt-0.3-k*0.22; if(t<0||t>2.2) continue;   /* smoke plumes, as in 2D */
          put(x+((hdRnd(f.seed+k)-0.5)*56+Math.sin(t*3+k)*5)/TILE,gy+0.3+t*46/TILE,z+(hdRnd(f.seed+k+40)-0.5)*40/TILE,(4+t*9)*4.5/TILE,'#34323a',Math.max(0,0.8-t*0.3),true);   /* darker than in 2D: the 3D ground is lighter */ }
        break; }
      case 'mlight': put(x,gy+0.6,z,1.0,'#ffd690',a*0.5); break;
      case 'acidDrop': { const p=acidDropAt(f), dx=p.x/TILE, dz=p.y/TILE, dy=v3H(dx,dz)+0.25+p.h/TILE*1.4; put(dx,dy,dz,f.sz*0.13,'#a6ff4a',0.6); put(dx,dy,dz,f.sz*0.06,'#e4ffb0',1); break; }   /* a hive's acid blood in flight */
      case 'slash': put(x,gy+0.6,z,0.5,'#ffffff',a*0.8); break; } }
  for(let i=nt*6;i<(V3.lastNt||0)*6;i++){ P[i]=0; Cc[i]=0; } V3.lastNt=nt;
  V3.tracers.geometry.setDrawRange(0,nt*2); V3.tracers.geometry.attributes.position.needsUpdate=true; V3.tracers.geometry.attributes.color.needsUpdate=true;
  /* on units: burning, acid, a Spitter winding up, the heal beam */
  for(const [e,g] of V3.objs){ if(!g.visible||e.kind!=='unit') continue; const p=g.position, top=g.userData.top;
    if(e.burnT>0) for(let i=0;i<2;i++) put(p.x+rand(-0.15,0.15),p.y+rand(0.2,top),p.z+rand(-0.15,0.15),rand(0.15,0.3),Math.random()<0.5?'#ff8a2a':'#ffe08a',0.8);
    if(e.acidT>0) put(p.x+rand(-0.15,0.15),p.y+rand(0.2,top*0.8),p.z+rand(-0.15,0.15),0.14,'#a6ff4a',0.7);
    if(e.eatT>0){ const k=Math.min(1,e.eatT/0.6); for(let i=0;i<4;i++){ const ph=(now/1000*0.8+i*0.25+e.id*0.13)%1; put(p.x+Math.sin(ph*5+i)*0.15,p.y+top*0.5+ph*0.9,p.z+Math.cos(i*2)*0.12,0.15+ph*0.35,'#a9b49a',(0.5-ph*0.45)*k,true); }   /* acid blood eats into him: smoke and green flames */
      for(let i=0;i<3;i++){ const f=0.5+0.5*Math.sin(now/45+i*2.3+e.id); put(p.x+(i-1)*0.12,p.y+0.08+f*0.12,p.z+rand(-0.06,0.06),0.12+f*0.1,'#b4ff50',(0.5+0.5*f)*k); } }
    if(e.chargeT>0) put(p.x+Math.sin(g.userData.yaw)*0.35,p.y+top*0.75,p.z+Math.cos(g.userData.yaw)*0.35,0.25+0.15*Math.sin(now/40),'#c7f05a',0.9);
    if(e.beam&&!e.beam.dead){ const b=V3.objs.get(e.beam); if(b) for(let k=1;k<6;k++){ const t=((k/6)+now/900)%1; put(p.x+(b.position.x-p.x)*t,p.y+0.6+(b.position.y-p.y)*t,p.z+(b.position.z-p.z)*t,0.12,'#78ffbe',0.8); } } }
  for(const [e,g] of V3.objs) if(g.visible&&g.userData.opening>0){ const p=g.userData.opening; for(let i=0;i<3;i++){ const d=(now/900+i/3+e.id*0.13)%1, a=i*2.4+now/700; put(g.position.x+Math.cos(a)*d*0.4*p,g.position.y+0.4+d*0.8*p,g.position.z+Math.sin(a)*d*0.4*p,0.1,i%2?'#a6ff4a':'#c58cff',(1-d)*0.9); } }   /* an egg breathing out spores */
  v3WreckFx(now,dt,put,lights); v3SentryFx(now,dt,put,lights); v3HqFx(now,dt,put,lights); v3RelicSiteFx(now,dt,put,lights); if(typeof v3WallFx==='function') v3WallFx(now,put,lights); v3TownFx(now,put,lights); v3FurnFx(now,dt,put,lights); v3Anim4(now,dt,put,lights); v3BeaconFx(now,dt,put,lights);   /* the fourth round of animations (25c-animations4.js) */
  for(const s of V3.smoke){ const k=s.t/(s.life||2.5), z=s.sz||1, up=s.rise??1.8; put(s.x+k*0.6*z,s.y+k*up*z,s.z,(0.4+k*1.2)*z,s.col||'#3a3a3a',(s.a??0.5)*(1-k),true); }   /* s.a, s.rise: a faint trail that hangs (a meteorite's) */   /* s.sz, s.col: small puffs (a Brute's breath, a band breaking off) */
  V3.smoke=V3.smoke.filter(s=>(s.t+=dt)<(s.life||2.5));   /* s.life: a wreck's plumes hang longer */
  for(const mk of G.markers){ const x=mk.x/TILE, z=mk.y/TILE; put(x,v3H(x,z)+2+Math.sin(now/250)*0.1,z,0.7,mk.col||'#ffb347',0.9); }
  v3PetGifts(now,put);   /* moonflowers the pets brought (33a) */
  for(const f of G.flareList||[]) if(flareLit(f)){ const x=f.x/TILE, z=f.y/TILE, m=v3PetMouth(f); if(m){ put(m.x,m.y,m.z,0.3,'#fff2d0',0.95); put(m.x,m.y,m.z,0.8,'#ff5040',0.6); } else put(x,v3H(x,z)+0.3,z,1.2,'#ff6040',0.8); }
  for(const f of G.flareList||[]) if(flareFlying(f)){   /* burning in the hand and in the air: the tip, a glowing streak behind it */
    const P=v3FlarePos(f,f.fly), fl=0.85+0.15*Math.sin(now/30); put(P.x,P.y,P.z,0.55*fl,'#fff2d0',0.95); put(P.x,P.y,P.z,1.1,'#ff5040',0.7);
    if(f.fly>0) for(let i=1;i<=7;i++){ const Q=v3FlarePos(f,Math.max(0,f.fly-SQUAD.flare.trail*i/7)), a=1-i/8; put(Q.x,Q.y,Q.z,0.25+0.35*a,'#ff5a40',0.55*a); } }
  v3ScenerySmoke(now,put); v3Ships(now,lights,put); cap=n+140; v3Ambient(now,put,lights);   /* the meteorite and dust devil always get their own room */
  hidePool(V3.fxPool,n);
  for(const f of G.flareList||[]) if(flareLit(f)){ const x=f.x/TILE, z=f.y/TILE; const m=v3PetMouth(f); lights.push({x,y:(m?m.y+0.25:v3H(x,z)+0.6),z,i:2,c:0xff6a50,d:(SQUAD.flare.light||6)*1.1}); }
  for(const f of G.flareList||[]) if(flareFlying(f)){ const P=v3FlarePos(f,f.fly), L=flareGlow(f); lights.push({x:P.x,y:P.y+0.2,z:P.z,i:2*Math.max(0.4,L.k),c:0xff6a50,d:(SQUAD.flare.light||6)*1.1*Math.max(0.4,L.k)}); }   /* the light flies along */
  const near=l=>Math.hypot(l.x-V3.look.x,l.z-V3.look.z); lights.sort((a,b)=>near(a)-near(b));
  let lampsUsed=0; const use=lights.filter(l=>!l.lamp||lampsUsed++<VIEW3D.lamps);
  v3LampShare(lights.filter(l=>l.lamp));
  V3.lights.forEach((l,i)=>{ const L=use[i]; if(L){ l.position.set(L.x,L.y,L.z); l.intensity=L.i; l.color.setHex(L.c); l.distance=L.d; } else l.intensity=0; });
  if(ui.placing){ const d=BUILDINGS[ui.placing.type], s=placementSpot(), cx=s.tx+d.size/2, cz=s.ty+d.size/2; V3.ghost.visible=true; V3.ghost.scale.set(d.size,0.9,d.size); V3.ghost.position.set(cx,v3H(cx,cz)+0.45,cz); V3.ghost.material.color.set(s.ok?'#5fe3b0':'#ff5a4f'); }
  else V3.ghost.visible=false;
  v3GroundLayer(now); v3Mycel3D(now/1000,dt);
  /* draw: 1. everything; 2. the depth of the ground and buildings alone; 3. your own soldiers in outline where that stands in front of them (xray) */
  const R=V3.r, C=V3.cam, sh=SKY.shot||V3.shadowT==null||now<V3.shadowT||now-V3.shadowT>=CUT3D.shadowMs||V3.shadowG!==G; if(sh){ V3.shadowT=now; V3.shadowG=G; } R.shadowMap.autoUpdate=!!sh; R.info.autoReset=false; R.info.reset(); R.autoClear=true; C.layers.set(0); C.layers.enable(1); R.render(V3.scene,C);
  MAT.xray.opacity=VIEW3D.xray;
  if(VIEW3D.xray>0&&!SKY.shot){ R.autoClear=false;   /* not during the opening/closing shot: the low camera sees much behind rock */ R.shadowMap.autoUpdate=false; V3.fxg.visible=false;
    R.clearDepth(); V3.scene.overrideMaterial=MAT.depth; C.layers.set(0); R.render(V3.scene,C);
    V3.scene.overrideMaterial=MAT.xray; C.layers.set(1); R.render(V3.scene,C);
    V3.scene.overrideMaterial=null; V3.fxg.visible=true; R.autoClear=true; }
  V3.cost={ tri:R.info.render.triangles, calls:R.info.render.calls };
  v3Overlay(now);
}
/* The ground animations of the 2D view (footprints, drag trails, acid pools, burning ground, decals, zones, capture rings, the
   building you are placing …) are drawn by the 2D code onto the game canvas, copied into a texture and laid on the 3D ground. */
const V3_GROUND_FX=new Set(['tendril','melt','stomp','bulge','shaftspit','helmet','topple']);   /* lie in the mycel */
const V3_TOP_FX=new Set(['shock','landring','screech']);   /* rings: on top of the mycel */
function v3GroundLayer(now){ if(V3.layerT!=null&&now>=V3.layerT&&now-V3.layerT<CUT3D.layerMs&&V3.layerG===G) return; V3.layerT=now; V3.layerG=G;   /* 8 MB to the graphics card each time: 30 times a second is plenty */
  const on=VIEW3D.groundAnims; if(!on){ V3.u.decR.value.set(-1e4,-1e4,1,1); return; }
  const side=Math.max(ui.vw,ui.vh)+256, x0=G.cam.x+ui.vw/2-side/2, y0=G.cam.y+(ui.vh-ui.hudH)/2-side/2, W=cv.width, H=cv.height, sx=W/side, sy=H/side;
  const vx0=x0, vy0=y0, vx1=x0+side, vy1=y0+side, inView=e=>e.x>vx0&&e.x<vx1&&e.y>vy0&&e.y<vy1;
  const begin=()=>{ ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,W,H); ctx.setTransform(sx,0,0,sy,-x0*sx,-y0*sy); ctx.imageSmoothingEnabled=false; };
  const copy=(dc,tex)=>{ ctx.setTransform(1,0,0,1,0,0); dc.clearRect(0,0,1024,1024); dc.drawImage(cv,0,0,W,H,0,0,1024,1024); tex.needsUpdate=true; };
  const fxOnly=set=>{ const all=G.fx; G.fx=all.filter(f=>set.has(f.k)); try{ drawFx(); } finally { G.fx=all; } };
  /* 1. what lies in the ground: under the mycel crust */
  begin();
  try{
    for(const d of G.decals){ if(inView(d)) drawDecal(d,true); }
    { const vv=MYCEL.veins; MYCEL.veins=vv&&!MYCEL3D.veins; try{ drawMycel(now,vx0,vy0,vx1,vy1); } finally { MYCEL.veins=vv; } } drawCreepLife(now,vx0,vy0,vx1,vy1); drawPools(now); drawAcidBlood(now); v3WreckGround(); drawRelicGround(); drawDrags(); drawPrints(); drawFires(now);
    for(const e of G.ents){ if(e.dead||!e.def||!e.def.ground||!inView(e)) continue; if(e.wall){ drawTunnel(e,now); continue; } if(e.def.mend) continue; const a=ARTC[e.def.art]; if(a){ ctx.globalAlpha=0.9; ctx.drawImage(a,e.tx*TILE,e.ty*TILE,e.size*TILE,e.size*TILE); ctx.globalAlpha=1; } }
    fxOnly(V3_GROUND_FX);
  }catch(err){ if(!V3.layerErr){ V3.layerErr=true; console.warn('3D ground layer:',err); } }
  copy(V3.decCtx,V3.u.dec.value);
  /* 2. what lies on top of it: capture rings, selection, rally lines, orders, ranges, zones, a choir pod's progress */
  begin();
  try{
    for(const e of G.ents){ if(e.dead||!e.def||!e.def.ground||e.wall||!inView(e)) continue; if(e.def.mend){ drawMendSite(e,now); continue; }
      if(e.def.capture){ const r=e.size*TILE*0.62, col=e.state==='contested'?'#ff9a3c':e.owned?'#5fe3b0':e.state==='theirs'?'#ff5a4f':'#ffb347';
        ctx.lineWidth=5; ctx.strokeStyle='rgba(0,0,0,.6)'; ctx.beginPath(); ctx.arc(e.x,e.y,r,0,Math.PI*2); ctx.stroke(); ctx.strokeStyle=col; ctx.beginPath(); ctx.arc(e.x,e.y,r,-Math.PI/2,-Math.PI/2+Math.PI*2*(e.cap||0)); ctx.stroke(); }
      if(e.flight){ ctx.strokeStyle=`rgba(255,179,71,${0.4+0.4*Math.sin(now/150)})`; ctx.lineWidth=2; ctx.strokeRect(e.tx*TILE+2,e.ty*TILE+2,e.size*TILE-4,e.size*TILE-4); }
      if(G.sel.includes(e)){ ctx.strokeStyle='#5fe3b0'; ctx.lineWidth=3; ctx.strokeRect(e.tx*TILE,e.ty*TILE,e.size*TILE,e.size*TILE); } }
    for(const b of G.ents){ if(b.dead||b.type!=='choirpod'||b.quiet||!(b.quietP>0)||!inView(b)) continue; const r=TILE*1.15;   /* how quiet a choir pod is: a purple ring that fills */
      ctx.lineWidth=8; ctx.strokeStyle='rgba(0,0,0,.7)'; ctx.beginPath(); ctx.arc(b.x,b.y,r,0,Math.PI*2); ctx.stroke();
      ctx.lineWidth=5; ctx.strokeStyle='#e4c8ff'; ctx.beginPath(); ctx.arc(b.x,b.y,r,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,b.quietP)); ctx.stroke(); }
    drawBeaconRings(now,false);
    if(ui.placing&&BUILDINGS[ui.placing.type].needsSite) for(const s of relaySites()){ ctx.strokeStyle='rgba(255,179,71,.75)'; ctx.lineWidth=2; ctx.setLineDash([4,4]); ctx.strokeRect(s.x*TILE+2,s.y*TILE+2,TILE*2-4,TILE*2-4); ctx.setLineDash([]); }
    for(const e of G.sel){ if(e.kind==='building'&&e.rally){ ctx.strokeStyle='rgba(95,227,176,.6)'; ctx.lineWidth=2; ctx.setLineDash([3,5]); ctx.beginPath(); ctx.moveTo(e.x,e.y); ctx.lineTo(e.rally.x,e.rally.y); ctx.stroke(); ctx.setLineDash([]); } }
    drawAnim4Ground();   /* scorched hypha, puddles, a dead hive's veins, tendrils, shock rings: on top of the crust (25c-animations4.js) */
    fxOnly(V3_TOP_FX);
    if(G.side==='swarm'){ drawSwarmOrders(now); }
    drawPlacement(); for(const z of G.rings||[]) drawRing(z,now); drawFlareGround(now);
  }catch(err){ if(!V3.layerErr){ V3.layerErr=true; console.warn('3D ground layer:',err); } }
  copy(V3.topCtx,V3.u.top.value);
  V3.u.decR.value.set(x0/TILE,y0/TILE,side/TILE,side/TILE); }
/* screen position of a world point (px, from the top-left of the window) */
const _v=typeof THREE!=='undefined'?new THREE.Vector3():null;
function v3Screen(wx,wy,up){ const x=wx/TILE, z=wy/TILE; _v.set(x,v3H(x,z)+(up||0),z).project(V3.cam); return { x:(_v.x+1)/2*V3.w, y:(1-_v.y)/2*V3.h, ok:_v.z<1&&_v.z>-1 }; }
/* the flat layer on top: health bars, rank marks, barks, labels, marker arrows, the drag box, the motion tracker */
function v3Overlay(now){
  ctx.setTransform(ui.dpr,0,0,ui.dpr,0,0); ctx.clearRect(0,0,ui.vw,ui.vh); ctx.imageSmoothingEnabled=false;
  ctx.font='10px Silkscreen, monospace'; ctx.textAlign='center';
  const label=(txt,col,p)=>{ ctx.fillStyle='#000'; ctx.fillText(txt,p.x+1,p.y+1); ctx.fillStyle=col; ctx.fillText(txt,p.x,p.y); };
  /* a dropship waiting for a pickup: its hull and the seconds it still waits (as in 2D) */
  for(const g of (V3.ships||new Map()).values()){ const U=g.userData; if(!g.visible||U.hullP==null) continue; _v.set(U.wx,U.wy,U.wz).project(V3.cam); if(_v.z>1||_v.z<-1) continue;
    const px=(_v.x+1)/2*V3.w, py=(1-_v.y)/2*V3.h, bw=70, x0=Math.round(px-bw/2), y0=Math.round(py);
    ctx.fillStyle='#000'; ctx.fillRect(x0-1,y0-1,bw+2,6); ctx.fillStyle='#3a1512'; ctx.fillRect(x0,y0,bw,4); ctx.fillStyle=U.hullP>0.5?'#5fe3b0':U.hullP>0.25?'#ffb347':'#ff5a4f'; ctx.fillRect(x0,y0,Math.round(bw*U.hullP),4);
    label(`LIFT-OFF ${Math.ceil(U.leftP)}s`,U.leftP<SHIP.warnAt?'#ff5a4f':'#ffd690',{x:px,y:y0-4}); }
  for(const [e,g] of V3.objs){ if(!g.visible||e.kind==='crate'||e.kind==='body'||!e.maxHp||e.ospTunnel) continue;
    const crew=e.crew&&e.vet&&isRogue(), show=G.sel.includes(e)||e.hp<e.maxHp||(e.kind==='building'&&(!e.built||e.packing>0))||crew; if(!show||(e.def&&e.def.ground&&!G.sel.includes(e))) continue;
    const p=v3Screen(e.x,e.y,(g.userData.top||1)+0.25); if(!p.ok) continue; const w=e.kind==='building'?Math.min(70,(e.size||1)*26):26, x=Math.round(p.x-w/2), y=Math.round(p.y);
    ctx.fillStyle='#000'; ctx.fillRect(x-1,y-1,w+2,5); ctx.fillStyle='#3a1512'; ctx.fillRect(x,y,w,3);
    const f=clamp(e.hp/e.maxHp,0,1); ctx.fillStyle=e.faction!==G.side?'#ff5a4f':hpColor(f); ctx.fillRect(x,y,Math.round(w*f),3);
    if(e.kind==='building'&&!e.built){ ctx.fillStyle='#000'; ctx.fillRect(x-1,y+4,w+2,4); ctx.fillStyle='#ffb347'; ctx.fillRect(x,y+5,Math.round(w*(e.progress||0)),2); }
    else if(e.packing>0&&e.packing<1){ ctx.fillStyle='#000'; ctx.fillRect(x-1,y+4,w+2,4); ctx.fillStyle='#ffb347'; ctx.fillRect(x,y+5,Math.round(w*e.packing),2); }   /* being folded up or taken apart */
    if(e.type==='cocoon'){ ctx.fillStyle='#a6ff4a'; ctx.fillRect(x,y+4,Math.round(w*(1-e.hatchT/(e.hatchMax||BUILDINGS.cocoon.hatch))),2); }
    try{ if(crew) drawTaintBar(e,x,y,w,now); if(e.osprey) ospreyBarMark(e,x,y,w); }catch(err){} }
  for(const [e,g] of V3.objs){ if(!g.visible||e.type!=='choirpod'||e.quiet||!(e.quietP>0)) continue; const p=v3Screen(e.x,e.y,(g.userData.top||1)+0.35); if(!p.ok) continue;   /* how quiet a choir pod is, over its head (as in 2D) */
    const x=Math.round(p.x-17), y=Math.round(p.y); ctx.fillStyle='#000'; ctx.fillRect(x,y,34,5); ctx.fillStyle='#c38bff'; ctx.fillRect(x+1,y+1,Math.round(32*Math.min(1,e.quietP)),3); }
  for(const [e,g] of V3.objs){ if(!g.visible||e.kind!=='unit') continue; const p=v3Screen(e.x,e.y,(g.userData.top||1)+0.25); if(!p.ok) continue;
    if(e.vet&&e.vet.rank>0&&RANKS[e.vet.rank].mark) label(RANKS[e.vet.rank].mark,e.vet.rank>=5?'#ffd23f':'#e8ecf2',{x:p.x,y:p.y-4});
    if(e.vet&&e.vet.hero){ ctx.fillStyle='#000'; ctx.fillRect(Math.round(p.x)-3,p.y-21,7,7); ctx.fillStyle='#ffd23f'; ctx.fillRect(Math.round(p.x)-1,p.y-20,3,5); }
    if(isHovered(e)){ const b=Math.round(p.y-30-(0.5+0.5*Math.sin(now/140))*6), x=Math.round(p.x);   /* hovered in the selection panel: the bouncing yellow marker above his head, as in 2D */
      ctx.fillStyle='#000'; ctx.beginPath(); ctx.moveTo(x-10,b-2); ctx.lineTo(x+10,b-2); ctx.lineTo(x,b+12); ctx.fill();
      ctx.fillStyle='#ffd23f'; ctx.beginPath(); ctx.moveTo(x-8,b); ctx.lineTo(x+8,b); ctx.lineTo(x,b+9); ctx.fill(); }
    if(G.sel.includes(e)){ if(e.order&&e.order.type==='hold'){ ctx.fillStyle='#ffb347'; ctx.fillRect(Math.round(p.x)-3,p.y+6,6,2); } if(e.stance==='attack'){ ctx.fillStyle='#ff5a4f'; ctx.fillRect(Math.round(p.x)-3,p.y+6,6,2); } if(e.quiet){ ctx.fillStyle='#9fd3ff'; ctx.fillRect(Math.round(p.x)-3,p.y+9,6,2); } } }
  for(const e of G.ents){ if(e.dead||!e.status) continue; const g=V3.objs.get(e); if(!g||!g.visible) continue; const p=v3Screen(e.x,e.y,(g.userData.top||1)+0.7); if(!p.ok) continue; const z=e.status.size||10; ctx.font=z+'px Silkscreen, monospace'; label(e.status.txt,e.status.col,p); ctx.font='10px Silkscreen, monospace'; }
  for(const e of G.ents){ if(e.dead||!e.label||!e.def||!e.def.capture) continue; const p=v3Screen(e.x,e.y,0); if(p.ok) label(e.label.toUpperCase(),'#ffe2a8',{x:p.x,y:p.y+30}); }
  for(const f of G.fx){ if(f.k!=='text') continue; const a=Math.max(0,f.t/f.max), p=v3Screen(f.x,f.y,1+(1-a)*0.6); if(p.ok) label(f.txt,f.col,p); }
  /* barks: speech bubbles over the soldier's head */
  ctx.font='11px "Chakra Petch", sans-serif';
  for(const b of G.barks){ const u=b.u, g=V3.objs.get(u); if(!g||!g.visible) continue; const p=v3Screen(u.x,u.y,(g.userData.top||1)+(u.downed?0.25:0.55)); if(!p.ok) continue; if(u.downed) p.y-=62;   /* a fallen soldier's bark goes above his marks */
    const y=Math.round(p.y), w=Math.ceil(ctx.measureText(b.text).width)+12, x=Math.round(p.x-w/2), a=Math.min(1,b.t/0.4);
    ctx.globalAlpha=a; ctx.fillStyle='rgba(10,12,18,.85)'; ctx.fillRect(x,y-13,w,18); ctx.fillStyle='#5fe3b0'; ctx.fillRect(x,y-13,2,18);
    ctx.beginPath(); ctx.moveTo(p.x-4,y+5); ctx.lineTo(p.x+4,y+5); ctx.lineTo(p.x,y+10); ctx.fillStyle='rgba(10,12,18,.85)'; ctx.fill();
    ctx.fillStyle='#e8ecf2'; ctx.fillText(b.text,p.x+1,y); ctx.globalAlpha=1; }
  for(const [e,g] of V3.objs){ if(!g.visible||e.kind!=='unit'||!e.downed||e.dead) continue; const p=v3Screen(e.x,e.y,(g.userData.top||1)+0.25); if(!p.ok) continue; p.y-=16;   /* just above his health bar. A fallen soldier: the same bleed-out ring, Medic ring, red cross and heart line as in 2D */
    ctx.save(); try{ drawDownedMark(e,Math.round(p.x),Math.round(p.y),now); }catch(err){} ctx.restore(); }
  ctx.font='10px Silkscreen, monospace';
  /* markers: a label over the spot, or an arrow at the screen edge when it is off screen */
  const top=48, bottom=ui.vh-ui.hudH-12;
  for(const mk of G.markers){ const p=v3Screen(mk.x,mk.y,2.5); if(p.ok&&p.x>0&&p.x<ui.vw&&p.y>top&&p.y<bottom){ label(mk.label.toUpperCase(),'#ffe2a8',p); continue; }
    const q=v3Screen(mk.x,mk.y,0), cx=ui.vw/2, cy=(top+bottom)/2; let dx=q.x-cx, dy=q.y-cy; if(!q.ok){ dx=-dx; dy=-dy; } const a=Math.atan2(dy,dx);
    const k=Math.min((ui.vw/2-30)/Math.abs(Math.cos(a)||1e-6),((bottom-top)/2-30)/Math.abs(Math.sin(a)||1e-6)), ax=cx+Math.cos(a)*k, ay=cy+Math.sin(a)*k;
    ctx.save(); ctx.translate(ax,ay); ctx.rotate(a); ctx.fillStyle='#0a0b10'; ctx.beginPath(); ctx.moveTo(16,0); ctx.lineTo(-10,-12); ctx.lineTo(-10,12); ctx.fill();
    ctx.fillStyle=mk.col||'#ffb347'; ctx.beginPath(); ctx.moveTo(12,0); ctx.lineTo(-7,-9); ctx.lineTo(-7,9); ctx.fill(); ctx.restore();
    label(mk.label.toUpperCase(),'#ffe2a8',{x:clamp(ax-Math.cos(a)*34,50,ui.vw-50),y:clamp(ay-Math.sin(a)*24,top+14,bottom-6)}); }
  v3FlareAim(now);   /* aiming a flare: its arc (22-squad-life.js) */
  if(ui.rdrag&&Math.hypot(ui.rdrag.x1-ui.rdrag.x0,ui.rdrag.y1-ui.rdrag.y0)>18){ const r=ui.rdrag; ctx.strokeStyle='#5fe3b0'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(r.x0,r.y0); ctx.lineTo(r.x1,r.y1); ctx.stroke();
    const d=Math.atan2(r.y1-r.y0,r.x1-r.x0); ctx.save(); ctx.translate(r.x1,r.y1); ctx.rotate(d); ctx.fillStyle='#5fe3b0'; ctx.beginPath(); ctx.moveTo(8,0); ctx.lineTo(-6,-7); ctx.lineTo(-6,7); ctx.fill(); ctx.restore(); }
  if(ui.drag&&ui.drag.box){ const d=ui.drag, x=Math.min(d.x0,d.x1), y=Math.min(d.y0,d.y1), w=Math.abs(d.x1-d.x0), h=Math.abs(d.y1-d.y0);
    ctx.strokeStyle='#5fe3b0'; ctx.lineWidth=1; ctx.fillStyle='rgba(95,227,176,.08)'; ctx.fillRect(x,y,w,h); ctx.strokeRect(x+.5,y+.5,w,h); }
  const g=ctx.createRadialGradient(ui.vw/2,ui.vh/2,Math.min(ui.vw,ui.vh)*0.5,ui.vw/2,ui.vh/2,Math.max(ui.vw,ui.vh)*0.85); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,.25)'); ctx.fillStyle=g; ctx.fillRect(0,0,ui.vw,ui.vh);
  try{ v3Anim4Overlay(); drawHurtEdge(); drawTracker(now); }catch(err){}
  if(G.paused&&!G.over&&$('#s-settings').hidden){ ctx.fillStyle='rgba(0,0,0,.35)'; ctx.fillRect(0,0,ui.vw,ui.vh); }
}

