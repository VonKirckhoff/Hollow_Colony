'use strict';
/* ---------- 33j. 3D view: the foot of the high rock (Dec 2026) ----------
   The shape comes from maps/_rockfoot.js. v3RockHeight gives the ground's heights beside the edge (v3BuildTerrain asks for them), V3_ROCK_GLSL
   paints the rock face in the terrain shader (layers, cracks, dust climbing up from the ground) and v3RockStones puts the loose stones down. */
const ROCK3D = { foot:0.03, top:-0.4, shade:[0.2,0.2,0.235], dust:[0.27,0.278,0.32] };   /* where the face starts and ends (rockEdge distance), its colour, the colour of the dust on it */
/* h at a vertex beside the edge: rock and ground each at their own height, the face between them. null: not beside an edge */
function v3RockHeight(E,x,z,th,noise){ const tx=Math.floor(x), tz=Math.floor(z); let near=false; for(let j=-1;j<1&&!near;j++) for(let i=-1;i<1;i++) if(E.near(Math.floor(x+i*0.01+0.005),Math.floor(z+j*0.01+0.005))){ near=true; break; } if(!near) return null;
  let r=0, rn=0, g=0, gn=0; for(let j=-1;j<2;j++) for(let i=-1;i<2;i++){ const dx=Math.max(0,1.05-Math.abs(tx+i+0.5-x)), dz=Math.max(0,1.05-Math.abs(tz+j+0.5-z)), w=dx*dz; if(!w) continue; if(E.at(tx+i,tz+j)){ r+=th(tx+i,tz+j)*w; rn+=w; } else { g+=th(tx+i,tz+j)*w; gn+=w; } }
  if(!rn||!gn) return null; let pile=1; for(const a of [-0.02,0.02]) for(const b of [-0.02,0.02]){ const X=Math.floor(x+a), Z=Math.floor(z+b); if(!E.at(X,Z)&&!ROCK_FOOT_OK[E.get(X,Z)]) pile=0; }   /* no dust piled up on plating, pads and ramps */
  r/=rn; g/=gn; { const s=v3SlopeHeight(E,x,z); if(s) g=s.h; } const F=ROCK_FOOT, e=E.d(x,z), f=1-rfS(ROCK3D.top,ROCK3D.foot,e), ap=pile*F.apron*(1-rfS(-0.1,F.reach,E.out(x,z)))*(0.5+rfN(x*1.3,z*1.3,72));
  return { h:g+Math.max((r+noise*0.8-g)*f,ap*(1-f)+(r-g)*f), g }; }
/* h at a vertex on or beside a crater ring, ramp, cliff or plateau (_slopes.js); face: a cliff face, painted as rock from its foot g up */
function v3SlopeHeight(E,x,z){ const L=E.slope; if(!L.any) return null; const X=Math.floor(x+0.01), Z=Math.floor(z+0.01), X0=Math.floor(x-0.01), Z0=Math.floor(z-0.01); if(!(L.near(X,Z)||L.near(X0,Z)||L.near(X,Z0)||L.near(X0,Z0))) return null;
  const V=VIEW3D, p=L.A(3,x,z); let h=L.H(x,z,V); if([[X,Z],[X0,Z],[X,Z0],[X0,Z0]].some(q=>L.at(q[0],q[1])===7)) h=Math.min(h,0.02);   /* plating stays flat */ return { h, face:p>0.15&&p<0.95&&L.A(2,x,z)<0.3, g:L.A(1,x,z)>0.3?V.crater:0 }; }
const V3_ROCK_GLSL=`
varying vec2 v3Rkv; varying vec3 v3Rn; uniform vec4 v3RockA; uniform vec3 v3RockB;
vec3 v3Rock(vec3 col,vec3 p){ vec3 n=normalize(v3Rn); float w=smoothstep(0.02,0.35,v3Rkv.x)*smoothstep(0.2,0.42,1.0-n.y); if(w<=0.0) return col;
  p=(floor(p*22.0)+0.5)/22.0; float a=abs(n.x)/(abs(n.x)+abs(n.z)+0.001), y=p.y-v3Rkv.y; a=smoothstep(0.3,0.7,a);
  float big=mix(v3fbm(vec2(p.x,y)*1.3),v3fbm(vec2(p.z,y)*1.3+4.0),a), fine=mix(v3fbm(vec2(p.x*5.0,y*7.0)),v3fbm(vec2(p.z*5.0,y*7.0)+3.0),a);
  float bed=y*2.3+big*4.2+fine*0.5, lay=fract(bed), k=0.62+0.75*fine+0.22*v3h1(vec2(floor(bed),3.0)); k*=1.0-0.26*smoothstep(0.2,0.0,lay); k+=0.12*smoothstep(0.7,1.0,lay);
  float cr=mix(abs(v3fbm(vec2(p.x*1.9,y*0.7)+8.0)-0.47),abs(v3fbm(vec2(p.z*1.9,y*0.7)+2.0)-0.47),a); k*=1.0-0.4*smoothstep(0.016,0.0,cr);
  vec3 c=v3RockA.rgb*k*(1.0+0.75*clamp(v3Rkv.x-1.0,0.0,1.0));   /* a cliff is paler than the dark rock */ float hi=v3RockA.a*(0.35+2.1*big*big*2.0); float du=1.0-smoothstep(hi*0.35,hi,y+(fine-0.5)*0.35); du=max(du,smoothstep(0.75,1.0,lay)*0.35*(1.0-smoothstep(hi,hi*2.5,y)));   /* dust: thick at the foot, a little on the ledges above */
  c=mix(c,v3RockB*(0.86+0.28*fine),du); return mix(col,c,w); }
`;
let ROCK3D_GEO=null;
function v3RockGeos(){ if(ROCK3D_GEO) return ROCK3D_GEO; const jag=(g,s,k)=>{ g=g.index?g.toNonIndexed():g; const P=g.attributes.position; for(let i=0;i<P.count;i++){ const x=P.getX(i), y=P.getY(i), z=P.getZ(i), q=(a)=>1+(hash2(Math.round(x*50),Math.round(y*50)*7+Math.round(z*50),s+a)-0.5)*k; P.setXYZ(i,x*q(0),y*q(1),z*q(2)); } g.computeVertexNormals(); return g; };
  return ROCK3D_GEO={ boulder:[0,1,2].map(i=>jag(new THREE.IcosahedronGeometry(1,i===2?1:0),80+i*5,0.5)), slab:[0,1].map(i=>jag(new THREE.CylinderGeometry(0.8,1,0.42,5+i),95+i*5,0.35)) }; }
function v3RockStones(m){ const G3=v3RockGeos(), sh=((G.mission.start||{}).shafts||[]).filter(s=>s.wall), sets={}; for(const s of m.stones||[]){ if(sh.some(q=>Math.hypot(q.x+0.5-s.x,q.y+0.5-s.y)<1.7)) continue;   /* the mouth of an old shaft stays clear */
    const k=s.k==='slab'?'slab':'boulder', v=k==='slab'?Math.floor(s.s*1.99):s.k==='pebble'?0:Math.floor(s.s*2.99); (sets[k+v]=sets[k+v]||{ g:G3[k][v], L:[] }).L.push(s); }
  const M=v3Fogify(new THREE.MeshLambertMaterial({ color:0xffffff })), o=new THREE.Object3D(), c=new THREE.Color();
  for(const q of Object.values(sets)){ const im=new THREE.InstancedMesh(q.g,M,q.L.length); q.L.forEach((s,i)=>{ const y=v3HBase(s.x,s.y), slab=s.k==='slab'; o.rotation.order='YXZ';
      if(slab){ o.position.set(s.x,Math.min(y,0.5)+s.r*0.22,s.y); o.rotation.set((s.tone-0.3)*0.7,Math.PI/2-s.a,(s.s-0.5)*0.4); o.scale.set(s.r*1.25,s.r*(0.6+s.s*0.5),s.r*0.95); }
      else { o.position.set(s.x,y+s.r*0.22,s.y); o.rotation.set(s.s*6,s.tone*6,s.s*3); o.scale.set(s.r*(0.9+s.tone*0.3),s.r*(0.65+s.s*0.35),s.r); }
      o.updateMatrix(); im.setMatrixAt(i,o.matrix); const v=s.pale?0.27+s.tone*0.08:0.2+s.tone*0.11; im.setColorAt(i,c.setRGB(v,v,v*1.1)); });
    im.castShadow=im.receiveShadow=true; im.frustumCulled=false; V3.g.add(im); } }
