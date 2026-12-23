'use strict';
/* ---------- 3D: slab rock and shallow pools (Dec 2026) ----------
   Every rock and pool of the map (m.relief, js/content/maps/_relief.js) gets a fine patch of ground with the terrain's own material (texture, fog of
   war, hypha, prints), in the shape of its height grid; the coarse terrain sinks out of sight under it. A pool also gets a sheet of water: a shader
   with small waves, rings where somebody wades (WAKES in 07b-relief.js), and per kind: the mirror pool reflects stars and the Earth, the sap pool
   glows, with veins and spots that light up. The patch and the water live in V3.fxg, so they stay out of the x-ray depth pass (else every boot
   in the water would show green). v3H (33-view3d.js) adds the same heights for whoever walks there. */
const RELIEF3D = {
  detail:24,          /* vertices per tile of a patch (fewer = lighter on a slow computer; next map load) */
  waves:1,            /* how high the small waves and the walkers' rings are */
  earth:1,            /* how bright the Earth shines in a mirror pool (0 = only stars) */
  glow:1,             /* how bright the sap's veins and spots are */
  darkWater:0.5       /* how bright the water is in dark missions (the sap's glow stays) */
};
const RF3_WAKES=14;
const RF3_VS=`varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const RF3_FS=`varying vec3 vW; uniform float uT,uLum,uWave,uEarth,uGlow; uniform vec4 uWk[${RF3_WAKES}]; uniform sampler2D uDep,v3Fog; uniform vec2 v3Size,uE; uniform vec3 uOrg;
 float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
 float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
 float fb(vec2 p){ return vn(p)*0.6+vn(p*2.3+4.0)*0.4; }
 float hh(vec2 p){ float s=0.012*fb(p*2.6+vec2(uT*0.35,uT*0.2))+0.007*fb(p*5.0-vec2(uT*0.5,0.0));
   for(int i=0;i<${RF3_WAKES};i++){ if(uWk[i].w<=0.0) continue; float a=uWk[i].z, q=(distance(p,uWk[i].xy)-a*0.75)/0.075; if(abs(q)<3.0) s+=uWk[i].w*0.022*exp(-a*1.7)*exp(-q*q); } return s*uWave; }
 void main(){ vec2 p=vW.xz; vec4 fog=texture2D(v3Fog,p/v3Size); float d=texture2D(uDep,(p-uOrg.xy)/uOrg.z).r*0.4; if(d<=0.001||fog.a>0.97) discard;
  float e=0.02,h0=hh(p); vec3 n=vec3(h0-hh(p+vec2(e,0.0)),e*0.55,h0-hh(p+vec2(0.0,e)));
  #ifdef MIRROR
  n.xz*=0.22;
  #endif
  n=normalize(n); vec3 v=normalize(cameraPosition-vW), r=reflect(-v,n);
  float fr=0.05+0.95*pow(1.0-max(dot(v,n),0.0),4.0), sp=pow(max(dot(r,normalize(vec3(-0.5,0.75,-0.28))),0.0),90.0), edge=1.0-smoothstep(0.0,0.035,d); vec3 c, g=vec3(0.0); float a;
  #ifdef MIRROR
  c=vec3(0.018,0.024,0.045); vec2 q=r.xz/max(r.y,0.15), sc=floor(q*26.0); g+=step(0.985,h1(sc))*0.5*vec3(0.8,0.88,1.0)*h1(sc+3.0);
  vec2 E=q-uE; float ed=length(E), disc=1.0-smoothstep(0.2,0.215,ed); vec3 ea=mix(vec3(0.12,0.33,0.72),vec3(0.85,0.92,1.0),smoothstep(0.45,0.7,fb(E*13.0+3.0)));
  c=mix(c,vec3(0.0),disc); g=mix(g,ea*(0.25+0.95*smoothstep(-0.12,0.16,E.x*0.8-E.y*0.4))*uEarth,disc); g+=vec3(0.2,0.4,0.9)*0.16*exp(-max(ed-0.2,0.0)*16.0)*uEarth;
  c+=vec3(0.3,0.34,0.45)*fr; a=0.94; c=mix(c,vec3(0.27,0.29,0.37),edge*0.6); g*=1.0-edge*0.6; c+=sp*vec3(1.0,0.93,0.8);
  #else
  float f=fb(p*3.0+vec2(uT*0.12,-uT*0.09)); c=mix(vec3(0.12,0.22,0.09),vec3(0.3,0.5,0.16),f);
  float ve=smoothstep(0.05,0.0,abs(fb(p*2.2+f*0.6-uT*0.04)-0.5)); g+=ve*vec3(0.38,0.95,0.3)*0.42; vec2 k=p*2.6,i=floor(k),o=vec2(h1(i),h1(i+7.0))*0.6+0.2;
  float on=pow(max(0.0,sin(uT*(0.6+h1(i+2.0))+h1(i)*6.28)),3.0); g+=smoothstep(0.16,0.0,distance(fract(k),o))*on*vec3(0.7,1.0,0.45)*0.8; g*=uGlow;
  c+=fr*vec3(0.35,0.25,0.42); a=0.82; c=mix(c,vec3(0.62,0.85,0.35),edge*0.6); c+=sp*0.7;
  #endif
  gl_FragColor=vec4((c*uLum+g)*(1.0-fog.a),min(a,1.0)*smoothstep(0.0,0.006,d)); }`;
/* built with the terrain, for each map once */
function v3ReliefBuild(){ V3.pools=[]; V3.hazeGeo=null; const L=G.map.relief; if(!L||!V3.terrain) return; const m=G.map, P=V3.terrain.geometry.attributes.position, S=clamp(Math.round(RELIEF3D.detail),4,32), sunk=new Uint8Array(P.count), ok=(x,y)=>{ for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++) if(!RELIEF_OK[tileAt(m,x+i,y+j)]) return false; return true; };
  const patches=[];
  for(const q of L){ const N=Math.round(q.half*2*S), n1=N+1, pos=new Float32Array(n1*n1*3), uv=new Float32Array(n1*n1*2), idx=new Uint32Array(N*N*6); let p=0;
    for(let j=0;j<=N;j++) for(let i=0;i<=N;i++){ const k=j*n1+i, x=q.x-q.half+2*q.half*i/N, z=q.y-q.half+2*q.half*j/N, rim=i===0||j===0||i===N||j===N;
      pos[k*3]=x; pos[k*3+1]=v3HBase(x,z)+(rim?-0.01:reliefGrid(q,q.H,x,z)+0.012); pos[k*3+2]=z; uv[k*2]=x/m.w; uv[k*2+1]=1-z/m.h; }
    for(let j=0;j<N;j++) for(let i=0;i<N;i++){ const a=j*n1+i, b=a+1, c=a+n1, d=c+1; idx[p++]=a; idx[p++]=c; idx[p++]=b; idx[p++]=b; idx[p++]=c; idx[p++]=d; }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); g.setAttribute('v3Pt',new THREE.BufferAttribute(new Float32Array(n1*n1).fill(1),1)); g.setIndex(new THREE.BufferAttribute(idx,1)); g.computeVertexNormals();
    { const A=g.attributes.normal, c2=v=>clamp(v,2,N-2); for(let j=0;j<=N;j++) for(let i=0;i<=N;i++) if(i<2||j<2||i>N-2||j>N-2){ const k=c2(j)*n1+c2(i); A.setXYZ(j*n1+i,A.getX(k),A.getY(k),A.getZ(k)); } }   /* the outer edge takes the light of the ground beside it: no line round the patch */
    const o=new THREE.Mesh(g,V3.terrain.material); o.receiveShadow=o.castShadow=true; o.raycast=()=>{}; o.name='relief'; V3.fxg.add(o); patches.push(q); if(q.liquid) v3PoolBuild(q); }
  /* the dust wisps and the hypha's mist are drawn on the coarse ground's shape: they get their own copy, over the rock and the water, not sunk under them */
  { const H=V3.terrain.geometry.clone(), A=H.attributes.position, B=new Float32Array(A.count); for(let k=0;k<A.count;k++){ const x=A.getX(k), z=A.getZ(k), q=reliefSpotAt(L,x,z); if(!q) continue; const h=reliefGrid(q,q.H,x,z); A.setY(k,A.getY(k)+Math.max(h,q.liquid?-RELIEF.level:0)); B[k]=clamp(Math.abs(h)/0.08,0,1); } H.setAttribute('aRel',new THREE.BufferAttribute(B,1)); V3.hazeGeo=H; }
  /* the coarse ground sinks away under the patches (a third of a tile inside their edge, and not next to rock walls) */
  for(let k=0;k<P.count;k++){ const x=P.getX(k), z=P.getZ(k); for(const q of patches) if(Math.abs(x-q.x)<q.half-0.36&&Math.abs(z-q.y)<q.half-0.36){ const a=Math.floor(x-0.01), b=Math.floor(x+0.01), c=Math.floor(z-0.01), d=Math.floor(z+0.01); if(ok(a,c)&&ok(b,c)&&ok(a,d)&&ok(b,d)) sunk[k]=1; break; } }
  for(let k=0;k<P.count;k++) if(sunk[k]) P.setY(k,P.getY(k)-0.7); P.needsUpdate=true; }
function v3PoolBuild(q){ const N=q.N, D=new Uint8Array(N*N*4); for(let k=0;k<N*N;k++){ D[k*4]=q.K[k]>0.6?0:clamp((-RELIEF.level-q.H[k])/0.4*255,0,255); D[k*4+3]=255; }
  const T=new THREE.DataTexture(D,N,N,THREE.RGBAFormat); T.magFilter=T.minFilter=THREE.LinearFilter; T.needsUpdate=true; const w=(N-1)/RELIEF_G*N/(N-1);   /* the grid's points are the texels' middles */
  const u={ uT:{value:0}, uLum:{value:1}, uWave:{value:1}, uEarth:{value:1}, uGlow:{value:1}, uWk:{value:Array.from({length:RF3_WAKES},()=>new THREE.Vector4())}, uDep:{value:T}, v3Fog:V3.u.fog, v3Size:V3.u.size, uE:{value:new THREE.Vector2()}, uOrg:{value:new THREE.Vector3(q.x-q.half-0.5/RELIEF_G,q.y-q.half-0.5/RELIEF_G,w)} };
  const mt=new THREE.ShaderMaterial({ uniforms:u, defines:q.liquid==='mirror'?{ MIRROR:1 }:{}, vertexShader:RF3_VS, fragmentShader:RF3_FS, transparent:true, depthWrite:false });
  const o=new THREE.Mesh(new THREE.PlaneGeometry(q.half*2-0.1,q.half*2-0.1).rotateX(-Math.PI/2),mt); o.position.set(q.x,v3HBase(q.x,q.y)-RELIEF.level,q.y); o.renderOrder=1; o.raycast=()=>{}; o.name='pool'; V3.fxg.add(o); V3.pools.push({ q, o, u });
  for(const R of reliefRoots(q)){ const pts=R.map(([x,z])=>new THREE.Vector3(q.x+x,v3HBase(q.x+x,q.y+z)+Math.max(reliefGrid(q,q.H,q.x+x,q.y+z),-RELIEF.level-0.03)+0.01,q.y+z)); if(R.some(([x,z])=>!RELIEF_OK[tileAt(G.map,Math.floor(q.x+x),Math.floor(q.y+z))])) continue;
    const t=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),22,0.032,6), A=t.attributes.position, c=new THREE.Vector3(), v=new THREE.Vector3(), curve=t.parameters.path;   /* thin at both ends */
    for(let i=0;i<=22;i++){ curve.getPointAt(i/22,c); const k=0.25+0.95*Math.sin(Math.PI*Math.min(1,0.12+i/22*0.88)); for(let j=0;j<=6;j++){ const n=i*7+j; v.fromBufferAttribute(A,n).sub(c).multiplyScalar(k).add(c); A.setXYZ(n,v.x,v.y,v.z); } }
    const r=new THREE.Mesh(t,shiny('#5a3560')); r.castShadow=true; r.raycast=()=>{}; V3.fxg.add(r); } }
/* every frame: time, light, the rings of the walkers, and where the Earth shines (it follows the camera half-way, so every mirror pool shows it from any side) */
function v3ReliefTick(now){ if(!V3.pools||!V3.pools.length) return; const C=RELIEF3D, cam=V3.cam.position, dark=!!G.mission.dark, look=V3.look||{x:cam.x,z:cam.z-1}, qOf=(x,z)=>{ const y=Math.max(1,cam.y); return [(x-cam.x)/y,(z-cam.z)/y]; }, ql=qOf(look.x,look.z);
  for(const {q,o,u} of V3.pools){ o.visible=Math.hypot(q.x-look.x,q.y-look.z)<VIEW3D.dist*2.2+q.half+6; if(!o.visible) continue;
    u.uT.value=(now/1000)%1000; u.uLum.value=dark?C.darkWater:1; u.uWave.value=C.waves; u.uEarth.value=C.earth*(dark?0.8:1); u.uGlow.value=C.glow; const k=qOf(q.x,q.y); u.uE.value.set(k[0]*0.65+ql[0]*0.35+(q.rock?0.16:0.03),k[1]*0.65+ql[1]*0.35+(q.rock?0.22:0));
    let n=0; for(let i=WAKES.length-1;i>=0&&n<RF3_WAKES;i--){ const w=WAKES[i], x=w.x/TILE, z=w.y/TILE, a=G.time-w.t; if(w.g!==G||a<0||Math.abs(x-q.x)>q.half||Math.abs(z-q.y)>q.half) continue; u.uWk.value[n++].set(x,z,a,w.k); }
    for(;n<RF3_WAKES;n++) u.uWk.value[n].w=0; } }
/* a ring on the ground lies on the highest point under it: over the rock's steps, and on top of the water */
function v3FlatLift(x,z,rad){ let l=v3CreepLift(x,z,rad); const q=V3.hv&&reliefSpotAt(G.map.relief,x,z); if(!q) return l; const h0=reliefH(x,z); let t=h0; for(let i=0;i<8;i++){ const a=i*Math.PI/4; for(const f of [0.6,1]) t=Math.max(t,reliefH(x+Math.cos(a)*rad*f,z+Math.sin(a)*rad*f)); }
  if(q.liquid&&h0<-RELIEF.level) t=Math.max(t,-RELIEF.level+0.01); return l+Math.min(0.5,t-h0); }
