'use strict';
/* ---------- 3D: slab rock and shallow pools (Dec 2026) ----------
   Every rock and pool of the map (m.relief, js/content/maps/_relief.js) gets a fine patch of ground with the terrain's own material (texture, fog of
   war, hypha, prints), in the shape of its height grid; the coarse terrain sinks out of sight under it. A pool also gets a sheet of water: a shader
   with small waves, rings where somebody wades (WAKES in 07b-relief.js), and per kind: the mirror pool reflects the sky of this mission's opening and closing shot (rf3Sky: the same Earth, stars and Milky Way), the sap pool
   glows, with veins and spots that light up. The patch and the water live in V3.fxg, so they stay out of the x-ray depth pass (else every boot
   in the water would show green). v3H (33-view3d.js) adds the same heights for whoever walks there. */
const RELIEF3D = {
  detail:24,          /* vertices per tile of a patch (fewer = lighter on a slow computer; next map load) */
  shore:44,           /* pixels per tile of the shore's own picture (fewer = quicker to load) */
  waves:1,            /* how high the small waves and the walkers' rings are */
  earth:1.2,          /* how bright the sky shines in a mirror pool (0 = plain black water) */
  skyDeg:44, skyScale:42,   /* the piece of sky it shows: how wide (degrees), and how large (degrees per unit: less = a larger Earth) */
  glow:1,             /* how bright the sap's veins and spots are */
  darkWater:0.5       /* how bright the water is in dark missions (the sap's glow stays) */
};
const RF3_WAKES=14;
const RF3_VS=`varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const RF3_FS=`varying vec3 vW; uniform float uT,uLum,uWave,uEarth,uGlow; uniform vec4 uWk[${RF3_WAKES}]; uniform sampler2D uDep,v3Fog,uSky; uniform vec2 v3Size,uE; uniform vec4 uRt; uniform float uSpan; uniform vec4 uShot; uniform vec3 uOrg;
 float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
 float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
 float fb(vec2 p){ return vn(p)*0.6+vn(p*2.3+4.0)*0.4; }
 float hh(vec2 p){ float s=0.012*fb(p*2.6+vec2(uT*0.35,uT*0.2))+0.007*fb(p*5.0-vec2(uT*0.5,0.0));
   for(int i=0;i<${RF3_WAKES};i++){ if(uWk[i].w<=0.0) continue; float a=uWk[i].z, q=(distance(p,uWk[i].xy)-a*0.75)/0.075; if(abs(q)<3.0) s+=uWk[i].w*0.022*exp(-a*1.7)*exp(-q*q); } return s*uWave; }
 void main(){ vec2 p=vW.xz; vec4 fog=texture2D(v3Fog,p/v3Size); float d=texture2D(uDep,(p-uOrg.xy)/uOrg.z).r*0.4; if(d<=0.001||fog.a>0.97) discard;
  float e=0.02,h0=hh(p); vec3 n=vec3(h0-hh(p+vec2(e,0.0)),e*0.55,h0-hh(p+vec2(0.0,e)));
  #ifdef MIRROR
  n.xz*=0.12;   /* calm: you must recognise the sky in it */
  #endif
  n=normalize(n); vec3 v=normalize(cameraPosition-vW), r=reflect(-v,n);
  float fr=0.05+0.95*pow(1.0-max(dot(v,n),0.0),4.0), sp=pow(max(dot(r,normalize(vec3(-0.5,0.75,-0.28))),0.0),90.0), edge=1.0-smoothstep(0.0,0.035,d); vec3 c, g=vec3(0.0); float a;
  #ifdef MIRROR
  c=vec3(0.018,0.024,0.045); vec2 E=r.xz/max(r.y,0.15)-uE, S=vec2(dot(E,uRt.xy),dot(E,uRt.zw))/uSpan;   /* the piece of sky this drop of water shows: across, and up (towards you) */
  float far=1.0-smoothstep(0.8,1.0,max(abs(S.x),abs(S.y))); vec3 sk=texture2D(uSky,S*0.5+0.5).rgb*far;
  if(uShot.x>0.0){ float az=uShot.y-atan(r.x,r.z); az=atan(sin(az),cos(az)); vec2 A=vec2(az,asin(clamp(r.y,-1.0,1.0))-uShot.z)/uShot.w;   /* the opening and closing shot: a true mirror of the sky that stands behind it */
    sk=mix(sk,texture2D(uSky,A*0.5+0.5).rgb*(1.0-smoothstep(0.8,1.0,max(abs(A.x),abs(A.y)))),uShot.x); fr*=1.0-0.85*uShot.x; } g+=sk*uEarth; c*=1.0-min(1.0,max(sk.r,max(sk.g,sk.b))*2.0);
  c+=vec3(0.3,0.34,0.45)*fr; a=0.94; c=mix(c,vec3(0.27,0.29,0.37),edge*0.6); g*=1.0-edge*0.6; c+=sp*vec3(1.0,0.93,0.8);
  #else
  float f=fb(p*3.0+vec2(uT*0.12,-uT*0.09)); c=mix(vec3(0.12,0.22,0.09),vec3(0.3,0.5,0.16),f);
  float ve=smoothstep(0.05,0.0,abs(fb(p*2.2+f*0.6-uT*0.04)-0.5)); g+=ve*vec3(0.38,0.95,0.3)*0.42; vec2 k=p*2.6,i=floor(k),o=vec2(h1(i),h1(i+7.0))*0.6+0.2;
  float on=pow(max(0.0,sin(uT*(0.6+h1(i+2.0))+h1(i)*6.28)),3.0); g+=smoothstep(0.16,0.0,distance(fract(k),o))*on*vec3(0.7,1.0,0.45)*0.8; g*=uGlow;
  c+=fr*vec3(0.35,0.25,0.42); a=0.82; c=mix(c,vec3(0.62,0.85,0.35),edge*0.6); g+=edge*vec3(0.35,0.62,0.15)*0.45*uGlow; c+=sp*0.7;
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
    const o=new THREE.Mesh(g,V3.terrain.material); o.receiveShadow=o.castShadow=true; o.raycast=()=>{}; o.name='relief'; V3.fxg.add(o); patches.push(q); if(q.liquid){ v3PoolBuild(q); v3ShoreBuild(q,o); } }
  /* the dust wisps and the hypha's mist are drawn on the coarse ground's shape: they get their own copy, over the rock and the water, not sunk under them */
  { const H=V3.terrain.geometry.clone(), A=H.attributes.position, B=new Float32Array(A.count); for(let k=0;k<A.count;k++){ const x=A.getX(k), z=A.getZ(k), q=reliefSpotAt(L,x,z); if(!q) continue; const h=reliefGrid(q,q.H,x,z); A.setY(k,A.getY(k)+Math.max(h,q.liquid?-RELIEF.level:0)); B[k]=clamp(Math.abs(h)/0.08,0,1); } H.setAttribute('aRel',new THREE.BufferAttribute(B,1)); V3.hazeGeo=H; }
  /* the coarse ground sinks away under the patches (a third of a tile inside their edge, and not next to rock walls) */
  for(let k=0;k<P.count;k++){ const x=P.getX(k), z=P.getZ(k); for(const q of patches) if(Math.abs(x-q.x)<q.half-0.36&&Math.abs(z-q.y)<q.half-0.36){ const a=Math.floor(x-0.01), b=Math.floor(x+0.01), c=Math.floor(z-0.01), d=Math.floor(z+0.01); if(ok(a,c)&&ok(b,c)&&ok(a,d)&&ok(b,d)) sunk[k]=1; break; } }
  for(let k=0;k<P.count;k++) if(sunk[k]) P.setY(k,P.getY(k)-0.7); P.needsUpdate=true; RF3_GROUND=null; }
/* the shore (Dec 2026): a fine sheet over the bank with its own sharp picture (grit, damp ground, a dried line of minerals; round the sap a glowing slimy
   edge), so the water does not end in the ground's big square pixels, and the stones or bubbles that lie there, all in one mesh per pool */
/* the ground's pixels, read once per map from a copy (reading the ground canvas itself slows it down) */
let RF3_GROUND=null;
function rf3Ground(m){ if(RF3_GROUND&&RF3_GROUND.m===m) return RF3_GROUND.d; const c=document.createElement('canvas'); c.width=m.ground.width; c.height=m.ground.height; const x=c.getContext('2d',CPU2D); x.drawImage(m.ground,0,0); RF3_GROUND={ m, d:x.getImageData(0,0,c.width,c.height).data }; return RF3_GROUND.d; }
function v3ShorePic(q){ if(q.pic&&q.picS===RELIEF3D.shore) return q.pic; const m=G.map, S=RELIEF3D.shore, N=Math.ceil(q.half*2*S), c=document.createElement('canvas'); c.width=c.height=N; const x=c.getContext('2d',CPU2D), im=x.createImageData(N,N), D=im.data, sap=q.liquid==='sap', lv=RELIEF.level;
  /* the colour of the ground round the pool, per direction (regolith on one side, dust on the other) */
  const A=48, gs=m.ground.width/m.w, src=rf3Ground(m), ring=[];
  for(let i=0;i<A;i++){ const a=i/A*Math.PI*2; let r=0,g=0,b=0,n=0; for(let R=q.r;R<q.half*1.35;R+=0.07) for(let t=-1;t<=1;t++){ const X=q.x+Math.cos(a+t*0.05)*R, Y=q.y+Math.sin(a+t*0.05)*R, tx=Math.floor(X), ty=Math.floor(Y); if(!'.,o'.includes(tileAt(m,tx,ty))||(Math.abs(X-q.x)<q.half&&Math.abs(Y-q.y)<q.half&&reliefGrid(q,q.D,X,Y)<0.4)) continue; const p=(Math.floor(Y*gs)*m.ground.width+Math.floor(X*gs))*4; r+=src[p]; g+=src[p+1]; b+=src[p+2]; n++; } ring.push(n>3?[r/n,g/n,b/n]:null); }
  const any=ring.filter(Boolean), mean=any.length?[0,1,2].map(k=>any.reduce((s,v)=>s+v[k],0)/any.length):[70,72,82]; let cols=ring.map(v=>v||mean); for(let pass=0;pass<2;pass++) cols=cols.map((v,i)=>[0,1,2].map(k=>(cols[(i+A-1)%A][k]+v[k]*2+cols[(i+1)%A][k])/4));
  for(let j=0;j<N;j++) for(let i=0;i<N;i++){ const wx=q.x-q.half+(i+0.5)/S, wy=q.y-q.half+(j+0.5)/S, d=reliefGrid(q,q.D,wx,wy), f=(j*N+i)*4; if(d>0.8) continue; const h=reliefGrid(q,q.H,wx,wy), up=h+lv, rk=q.rock?reliefGrid(q,q.K,wx,wy):0; if(rk>0.45||up<-0.13) { if(up<-0.13&&rk<=0.45){ D[f]=26; D[f+1]=28; D[f+2]=30; D[f+3]=255; } continue; }
    const f1=rfF(wx*9,wy*9,3), al=(1-rfS(0.32,0.62,d+(f1-0.5)*0.3))*(1-rfS(0.2,0.45,rk)); if(al<=0) continue;
    const ang=(Math.atan2(wy-q.y,wx-q.x)/(Math.PI*2)*A+A)%A, a0=Math.floor(ang)%A, a1=(a0+1)%A, at=ang-Math.floor(ang), f3=rfN(wx*2.3,wy*2.3,5), top=0.07+0.08*f3, wet=1-rfS(top*0.4,top*1.25,up);
    let l=0.82+0.3*f1+0.12*(rfN(wx*30,wy*30,4)-0.5)+0.1*(hash2(i,j,6)-0.5); const v=rfW(wx*17,wy*17,7), v2=rfW(wx*8+3,wy*8,27);   /* grit, and here and there a flat pebble */
    if(v[1]>0.7) l*=1+(v[1]-0.7)*rfS(0.05,0.25,v[0]); else if(v[1]<0.16) l*=0.8; if(v2[1]>0.86) l*=1+0.28*rfS(0.08,0.3,v2[0])-0.3*(1-rfS(0,0.1,v2[0])); if(up<0) l*=Math.max(0.35,1+up*5);
    const o=sap?(1-rfS(0,0.09+0.08*f3,up))*0.75:0, t=sap?Math.exp(-Math.pow((up-0.012)/0.008,2))*(0.4+0.6*f1):Math.exp(-Math.pow((up-top*1.15)/0.006,2))*(0.25+0.6*rfN(wx*5,wy*5,8));
    for(let k=0;k<3;k++){ let z=(cols[a0][k]*(1-at)+cols[a1][k]*at)*l; z*=1-wet*(1-(sap?RF3_DAMP.sap:RF3_DAMP.mirror)[k]); z=z*(1-o)+[52,62,30][k]*(0.7+0.6*f1)*o; z+=t*(sap?[70,120,30]:[52,54,60])[k]; D[f+k]=Math.max(0,Math.min(255,z)); } D[f+3]=255*al; }
  x.putImageData(im,0,0); q.pic=c; q.picS=S; return c; }
const RF3_DAMP={ mirror:[0.36,0.38,0.44], sap:[0.42,0.4,0.36] };
function v3ShoreBuild(q,patch){ const c=v3ShorePic(q), S=RELIEF3D.shore, w=c.width/S, T=new THREE.CanvasTexture(c); T.flipY=false; T.anisotropy=4; if(V3.terrain.material.map.colorSpace) T.colorSpace=V3.terrain.material.map.colorSpace;
  const g=patch.geometry.clone(), P=g.attributes.position, uv=new Float32Array(P.count*2); for(let i=0;i<P.count;i++){ uv[i*2]=(P.getX(i)-q.x+q.half)/w; uv[i*2+1]=(P.getZ(i)-q.y+q.half)/w; P.setY(i,P.getY(i)+0.004); } g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); g.deleteAttribute('v3Pt');
  const o=new THREE.Mesh(g,v3Fogify(new THREE.MeshLambertMaterial({ map:T, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1 }))); o.receiveShadow=true; o.renderOrder=0.5; o.raycast=()=>{}; o.name='shore'; V3.fxg.add(o);
  const L=reliefShore(q).filter(s=>RELIEF_OK[tileAt(G.map,Math.floor(s.x),Math.floor(s.y))]); if(!L.length) return; const sap=q.liquid==='sap', B=(sap?new THREE.SphereGeometry(1,8,6).toNonIndexed():new THREE.IcosahedronGeometry(1,0)), bp=B.attributes.position, bn=B.attributes.normal, n=bp.count, pos=new Float32Array(L.length*n*3), nor=new Float32Array(L.length*n*3), cl=new Float32Array(L.length*n*3), M=new THREE.Matrix4(), NM=new THREE.Matrix3(), v=new THREE.Vector3(), e=new THREE.Euler(), Q=new THREE.Quaternion(), sc=new THREE.Vector3(), C=new THREE.Color();
  L.forEach((s,i)=>{ const y=v3HBase(s.x,s.y)+(sap?-RELIEF.level:reliefGrid(q,q.H,s.x,s.y)), k=RELIEF_STONE[s.c]; Q.setFromEuler(e.set(sap?0:s.k*0.5,s.r,sap?0:s.w*0.3)); M.compose(v.set(s.x,y+(sap?0:s.s*0.1),s.y),Q,sc.set(s.s*(sap?1:s.w),s.s*(sap?0.8:s.k),s.s)); NM.getNormalMatrix(M); C.setRGB(k[0]/255,k[1]/255,k[2]/255); if(C.convertSRGBToLinear&&V3.terrain.material.map.colorSpace) C.convertSRGBToLinear();
    for(let j=0;j<n;j++){ const f=(i*n+j)*3; v.fromBufferAttribute(bp,j).applyMatrix4(M); pos[f]=v.x; pos[f+1]=v.y; pos[f+2]=v.z; v.fromBufferAttribute(bn,j).applyMatrix3(NM).normalize(); nor[f]=v.x; nor[f+1]=v.y; nor[f+2]=v.z; cl[f]=C.r; cl[f+1]=C.g; cl[f+2]=C.b; } });
  const G2=new THREE.BufferGeometry(); G2.setAttribute('position',new THREE.BufferAttribute(pos,3)); G2.setAttribute('normal',new THREE.BufferAttribute(nor,3)); if(!sap) G2.setAttribute('color',new THREE.BufferAttribute(cl,3));
  const st=new THREE.Mesh(G2,v3Fogify(sap?new THREE.MeshPhongMaterial({ color:'#7fae3c', emissive:'#2c4a10', shininess:90, transparent:true, opacity:0.75 }):new THREE.MeshLambertMaterial({ vertexColors:true }))); st.castShadow=!sap; st.receiveShadow=true; st.renderOrder=sap?1.5:0; st.raycast=()=>{}; st.name=sap?'bubbles':'stones'; V3.fxg.add(st); }
function v3PoolBuild(q){ const N=q.N, D=new Uint8Array(N*N*4); for(let k=0;k<N*N;k++){ D[k*4]=q.K[k]>0.6?0:clamp((-RELIEF.level-q.H[k])/0.4*255,0,255); D[k*4+3]=255; }
  const T=new THREE.DataTexture(D,N,N,THREE.RGBAFormat); T.magFilter=T.minFilter=THREE.LinearFilter; T.needsUpdate=true; const w=(N-1)/RELIEF_G*N/(N-1);   /* the grid's points are the texels' middles */
  const u={ uT:{value:0}, uLum:{value:1}, uWave:{value:1}, uEarth:{value:1}, uGlow:{value:1}, uWk:{value:Array.from({length:RF3_WAKES},()=>new THREE.Vector4())}, uDep:{value:T}, v3Fog:V3.u.fog, v3Size:V3.u.size, uE:{value:new THREE.Vector2()}, uSky:{value:null}, uRt:{value:new THREE.Vector4(1,0,0,1)}, uSpan:{value:1}, uShot:{value:new THREE.Vector4(0,0,0,1)}, uOrg:{value:new THREE.Vector3(q.x-q.half-0.5/RELIEF_G,q.y-q.half-0.5/RELIEF_G,w)} };
  const mt=new THREE.ShaderMaterial({ uniforms:u, defines:q.liquid==='mirror'?{ MIRROR:1 }:{}, vertexShader:RF3_VS, fragmentShader:RF3_FS, transparent:true, depthWrite:false });
  const o=new THREE.Mesh(new THREE.PlaneGeometry(q.half*2-0.1,q.half*2-0.1).rotateX(-Math.PI/2),mt); o.position.set(q.x,v3HBase(q.x,q.y)-RELIEF.level,q.y); o.renderOrder=1; o.raycast=()=>{}; o.name='pool'; V3.fxg.add(o); V3.pools.push({ q, o, u });
  for(const R of reliefRoots(q)){ const pts=R.map(([x,z])=>new THREE.Vector3(q.x+x,v3HBase(q.x+x,q.y+z)+Math.max(reliefGrid(q,q.H,q.x+x,q.y+z),-RELIEF.level-0.03)+0.01,q.y+z)); if(R.some(([x,z])=>!RELIEF_OK[tileAt(G.map,Math.floor(q.x+x),Math.floor(q.y+z))])) continue;
    const t=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),22,0.032,6), A=t.attributes.position, c=new THREE.Vector3(), v=new THREE.Vector3(), curve=t.parameters.path;   /* thin at both ends */
    for(let i=0;i<=22;i++){ curve.getPointAt(i/22,c); const k=0.25+0.95*Math.sin(Math.PI*Math.min(1,0.12+i/22*0.88)); for(let j=0;j<=6;j++){ const n=i*7+j; v.fromBufferAttribute(A,n).sub(c).multiplyScalar(k).add(c); A.setXYZ(n,v.x,v.y,v.z); } }
    const r=new THREE.Mesh(t,shiny('#5a3560')); r.castShadow=true; r.raycast=()=>{}; V3.fxg.add(r); } }
/* the sky in the mirror pools (Dec 2026): the piece of sky round the Earth as the opening and closing shot of this mission shows it (SKY_VIEWS in 33e: half
   Earth, crescent or eclipse, the same stars and Milky Way in the same place), drawn once per kind of sky from the pictures the shots use. Under rock
   (caves) there is no sky: plain black water. While those pictures are not ready yet they are finished a few ms per frame (null meanwhile) */
const RF3_SKY={};
function rf3Sky(){ const key=skyViewKey(); if(!key) return null; const v=SKY_VIEWS[key], ecl=v.earth==='eclipse', id=[key,RELIEF3D.skyDeg,SKY3D.milky,SKY3D.stars].join(); if(RF3_SKY[id]) return RF3_SKY[id];
  if(!SKY.tex||!SKY.stars||!SKY.pic[v.earth]||(ecl&&!(SKY.pic.corona&&SKY.pic.flames1&&SKY.pic.burst))){ const t0=performance.now(); while(SKY.jobs.length&&performance.now()-t0<4) if(SKY.jobs[0].next().done) SKY.jobs.shift(); return null; }
  const N=1024, c=document.createElement('canvas'); c.width=c.height=N; const x=c.getContext('2d'), D=Math.PI/180, W=RELIEF3D.skyDeg, px=N/W, el0=(v.el+4)*D;   /* +4: the skyline usually stands a few degrees up */
  /* skyPlace turns the star sphere so that the Milky Way crosses the horizon 0.45 rad left of the picture's middle: th0 = where the Earth then stands on that sphere */
  const ca=Math.atan2(-0.35,0.79), th0=Math.atan2(Math.cos(ca),Math.sin(ca))-v.az*D-0.45, T=SKY.tex.image, tw=T.width, th=T.height, u0=((th0+Math.PI/2)/(Math.PI*2)%1+1)%1;
  x.fillStyle='#000'; x.fillRect(0,0,N,N); x.imageSmoothingEnabled=true; const mk=Math.min(2,v.milky*SKY3D.milky);
  /* the band: on that sphere the angle falls to the right, so the strip is turned round; near the horizon a flat cut-out is close enough */
  const sw=W/360*tw, sh=W/180*th, sx=u0*tw-sw/2, sy=(0.5-el0/Math.PI)*th-sh/2; x.save(); x.translate(N,0); x.scale(-1,1); for(let pass=mk;pass>0.01;pass-=1){ x.globalAlpha=Math.min(1,pass); x.globalCompositeOperation='lighter'; for(const o of [-tw,0,tw]) x.drawImage(T,0,0,tw,th,(o-sx)/sw*N,-sy/sh*N,tw/sw*N,th/sh*N); } x.restore();
  x.globalCompositeOperation='lighter'; SKY.stars.forEach((a,i)=>{ for(let k=0;k<a.length;k+=6){ const el=Math.asin(a[k+1])-el0; if(Math.abs(el)>W*D/2) continue; let d=th0-Math.atan2(a[k],a[k+2]); d=Math.atan2(Math.sin(d),Math.cos(d)); if(Math.abs(d)>W*D/2) continue;
      x.globalAlpha=Math.min(1,SKY3D.stars); x.fillStyle=`rgb(${a[k+3]*255|0},${a[k+4]*255|0},${a[k+5]*255|0})`; const r=[1.6,2.4,3.6][i]; x.beginPath(); x.arc(N/2+d/D*px,N/2-el/D*px,r,0,7); x.fill(); } });
  const R=v.size*px, put=(P,share,r=R,X=N/2,Y=N/2)=>{ const s=r/share; x.drawImage(P,X-s/2,Y-s/2,s,s); };   /* share: the Earth's radius in that picture, as a share of its width */
  if(ecl){ x.globalAlpha=0.8; put(SKY.pic.corona,SKY_ECL.corona); } x.globalAlpha=1; x.globalCompositeOperation='source-over'; put(SKY.pic[v.earth],0.42);
  if(ecl){ x.globalCompositeOperation='lighter'; x.globalAlpha=0.75; put(SKY.pic.flames1,SKY_ECL.flames); if(SKY.pic.flames2){ x.globalAlpha=0.5; put(SKY.pic.flames2,SKY_ECL.flames); } x.globalAlpha=0.85; put(SKY.pic.burst,1,R*1.6,N/2+Math.cos(-0.75)*R,N/2+Math.sin(0.75)*R); }
  const t=new THREE.CanvasTexture(c); t.key=key; t.generateMipmaps=true; t.minFilter=THREE.LinearMipmapLinearFilter; return RF3_SKY[id]=t; }
/* every frame: time, light, the rings of the walkers, and where the Earth shines (it follows the camera half-way, so every mirror pool shows it from any side) */
function v3ReliefTick(now){ if(!V3.pools||!V3.pools.length) return; const C=RELIEF3D, cam=V3.cam.position, dark=!!G.mission.dark, look=V3.look||{x:cam.x,z:cam.z-1}, qOf=(x,z)=>{ const y=Math.max(1,cam.y); return [(x-cam.x)/y,(z-cam.z)/y]; }, ql=qOf(look.x,look.z), sky=V3.pools.some(p=>p.q.liquid==='mirror')?rf3Sky():null, ax=cam.x-look.x, az=cam.z-look.z, al=Math.hypot(ax,az)||1, sx=ax/al, sz=az/al, low=SKY.shot&&SKY.dir&&SKY.group&&SKY.group.visible?clamp((38-Math.atan2(cam.y,al)*180/Math.PI)/14,0,1):0, fire=sky&&sky.key==='C'?0.92+0.08*Math.sin(now/1000*1.3)+0.04*Math.sin(now/1000*11):1;
  for(const {q,o,u} of V3.pools){ o.visible=Math.hypot(q.x-look.x,q.y-look.z)<VIEW3D.dist*2.2+q.half+6; if(!o.visible) continue;
    u.uT.value=(now/1000)%1000; u.uLum.value=dark?C.darkWater:1; u.uWave.value=C.waves; u.uSky.value=sky; if(low) u.uShot.value.set(low,Math.atan2(SKY.dir.x,SKY.dir.z),Math.asin(SKY.dir.y),C.skyDeg/2*Math.PI/180); else u.uShot.value.x=0; u.uEarth.value=sky?C.earth*fire:0; u.uSpan.value=C.skyDeg/2/C.skyScale; u.uRt.value.set(sz,-sx,sx,sz);   /* across and towards the camera: the Earth stands upside down in the water, as in a real mirror, from any side */ u.uGlow.value=C.glow; const k=qOf(q.x,q.y); const oa=q.rock?0.16:0.03, ot=q.rock?0.22:0;   /* beside the rock, on the right in front, however you turn the camera */ u.uE.value.set(k[0]*0.65+ql[0]*0.35+oa*sz+ot*sx,k[1]*0.65+ql[1]*0.35-oa*sx+ot*sz);
    let n=0; for(let i=WAKES.length-1;i>=0&&n<RF3_WAKES;i--){ const w=WAKES[i], x=w.x/TILE, z=w.y/TILE, a=G.time-w.t; if(w.g!==G||a<0||Math.abs(x-q.x)>q.half||Math.abs(z-q.y)>q.half) continue; u.uWk.value[n++].set(x,z,a,w.k); }
    for(;n<RF3_WAKES;n++) u.uWk.value[n].w=0; } }
/* a ring on the ground lies on the highest point under it: over the rock's steps, and on top of the water */
function v3FlatLift(x,z,rad){ let l=v3CreepLift(x,z,rad); if(V3.hv&&G.map.struct&&G.map.struct.fallen.length){ const S=G.map.struct, h0=structLift(S,x,z); let t=h0; for(let i=0;i<8;i++){ const a=i*Math.PI/4; for(const f of [0.6,1]) t=Math.max(t,structLift(S,x+Math.cos(a)*rad*f,z+Math.sin(a)*rad*f)); } l+=t-h0+(t?0.05:0); }   /* over a fallen wall */
  const q=V3.hv&&reliefSpotAt(G.map.relief,x,z); if(!q) return l; const h0=reliefH(x,z); let t=h0; for(let i=0;i<8;i++){ const a=i*Math.PI/4; for(const f of [0.6,1]) t=Math.max(t,reliefH(x+Math.cos(a)*rad*f,z+Math.sin(a)*rad*f)); }
  if(q.liquid&&h0<-RELIEF.level) t=Math.max(t,-RELIEF.level+0.01); return l+Math.min(0.5,t-h0); }
