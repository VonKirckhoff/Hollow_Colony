'use strict';
/* ---------- 3D view (prototype) ----------
   A second way to look at the same battle. The game itself does not change: same G, same rules, same orders.
   Only the drawing (THREE.js, js/vendor/three.min.js) and the mouse-to-ground mapping (toWorld) are swapped while the view is on.
   - Switch with F3 or the "2D / 3D" button in the top bar; the choice is remembered (hc-view3d).
   - Camera: mouse wheel zooms, middle mouse drag turns (left/right) and tilts (up/down), the ⟲ ⟳ buttons turn a quarter, Home sets it straight.
     Edge scroll, arrow keys, minimap and camera follow work as in 2D (turned along with the camera).
   - Rock stands up out of the ground and hides what is behind it from the camera. Your own soldiers behind rock show as an outline (xray).
   - What your units see is lit up a little; the ground animations of the 2D view (footprints, casings, acid, fire, drag trails …) are painted on the 3D ground.
   Tile = 1 unit in the 3D world: map x → world x, map y → world z, up is world y. */
/* the soldiers' natural gait in 3D (Dec 2026, with style C; toned down the same night): a little deeper knee bend, the foot rolling heel to toe, a slight forward lean,
   a small bob at mid-stride and hip sway. Every soldier walks his own pace (his own start, rate ± vary, stride ± ampVary), and eases into and out of the walk (ease, per second).
   on:false = the old walk */
const GAIT3D = { on:true, knee:0.72, roll:0.28, flat:0.4, lean:0.04, bob:0.014, sway:0.012, ease:5, rate:1, vary:0.09, ampVary:0.12 };
const VIEW3D = {
  pitch:56, dist:17, minDist:7, maxDist:42, fov:40, minPitch:32, maxPitch:84,   /* camera: degrees above the ground, distance to the point it looks at (tiles) */
  turnSpeed:0.35, tiltSpeed:0.25,                                                /* middle mouse drag: degrees per pixel */
  rock:2.0, highRock:2.9, crystal:1.9, rim:0.4, cliff:1.15, plateau:0.9, crater:-0.5, rockNoise:0.6,   /* terrain heights (tiles), taken when a mission starts */
  sun:1.15, ambient:0.68, darkSun:0.12, darkAmbient:0.22,                        /* light; dark: missions with mission.dark (Nov 2026: a bit less bright) */
  darkModels:0.4,                                                                /* dark missions (Dec 2026): units and buildings you see get this much of their own colour on top, so the Brood stands out from the dark ground */
  seenLift:0.2, seenAdd:0.036, darkSeenAdd:0.08,                                 /* what your units see right now: brighter (×1+lift, +add) */
  lamp:1.0, lamps:6, genLight:2.1,                                               /* helmet lamps in the dark (nearest the camera), running generators */
  lampStack:0.3, lampStackMax:3, lampOverlap:2.6,                                /* lamps on one spot do not add up: each extra lamp adds lampStack, at most lampStackMax lamps' worth (3 = full); lampOverlap: tiles within which two lamp spots count as one */
  beam:0.5,                                                                      /* how well you see the helmet lamp beam itself (0 = not at all) */
  unitScale:1.3, xray:0.4, shadows:true, groundAnims:true
};
/* the mycel in 3D (Nov 2026): a crusty dark skin with fine veinlets, raised light veins from every nest with green pulses running out,
   spots that glow up under the skin and go out again (each on its own clock), a low slow mist and spores that drift up */
const MYCEL3D = {
  crust:0.5, veinlets:0.35, spots:0.65, spotSize:1,                             /* the skin: how much it covers the ground (0 = the ground shows through, 1 = fully), how strong the fine veinlets are, how bright the glowing spots are (0 = none), their size */
  veins:true, branches:12, veinWidth:0.06, branchChance:0.09, pulseSpeed:2.4, pulseGap:6, pulse:0.9, veinAlpha:0.6,   /* raised veins: main veins per nest, thickness (tiles), chance to fork per step, pulse speed (tiles/s), gap between pulses (tiles), pulse brightness, how solid (0..1) */
  walls:1,                                                                       /* the hypha climbing the walls beside it: how high (0 = not at all) */
  mist:0.28, mistSpeed:1, spores:180, sporeRise:0.32, sporeSize:0.17              /* mist: how thick (0 = none), drift speed; spores: how many at once (0 = none), rise (tiles/s), size */
};
VIEW3D.dist=clamp(store.get('hc-dist3d',VIEW3D.dist),VIEW3D.minDist,VIEW3D.maxDist);   /* the camera height you chose last time (+ / − / wheel) */
const V3 = { on:store.get('hc-view3d',false), ok:false, g:null, mapId:null, objs:new Map(), dying:new Map(), frame:0, yaw:0 };

/* ---------- setup ---------- */
function v3Init(){
  if(V3.ok||V3.failed) return V3.ok;
  if(typeof THREE==='undefined'){ V3.failed=true; return false; }
  if(!v3MakeRenderer()){ V3.failed=true; if(!V3.lost){ V3.lost=performance.now(); V3.tries=0; V3.nextTry=V3.lost+LOST3D.every*1000; if(V3.on) toast('No 3D view right now. Playing in 2D, 3D comes when the browser allows it.'); } return false; }
  V3.scene=new THREE.Scene();
  V3.cam=new THREE.PerspectiveCamera(VIEW3D.fov,1,0.3,300);
  V3.hemi=new THREE.HemisphereLight(0xb8c6e4,0x2a2a33,VIEW3D.ambient); V3.scene.add(V3.hemi);
  const sun=V3.sun=new THREE.DirectionalLight(0xf0f4ff,VIEW3D.sun); sun.castShadow=!!VIEW3D.shadows; sun.shadow.mapSize.set(2048,2048);
  const sc=sun.shadow.camera; sc.left=-30; sc.right=30; sc.top=30; sc.bottom=-30; sc.near=1; sc.far=90; sun.shadow.bias=-0.0008; sun.shadow.normalBias=0.03;
  V3.scene.add(sun); V3.scene.add(sun.target);
  V3.lights=[]; for(let i=0;i<10;i++){ const l=new THREE.PointLight(0xffd690,0,9,1.5); l.position.set(0,-50,0); V3.scene.add(l); V3.lights.push(l); }
  V3.u={ fog:{value:null}, size:{value:new THREE.Vector2(1,1)}, lift:{value:new THREE.Vector2(0,0)}, dec:{value:null}, top:{value:null}, decR:{value:new THREE.Vector4(0,0,1,1)}, time:{value:0}, myc:{value:new THREE.Vector4(1,1,1,0.55)}, out:{value:new THREE.Vector4(0,8,0,6)}, rego:{value:null}, landCol:{value:new THREE.Color(1,1,1)}, rel:{value:1}, mlift:{value:0}, wallM:{value:1}, furn:{value:new THREE.Vector4(0.6,0.6,0,1)}, holes:{value:Array.from({length:8},()=>new THREE.Vector4())} };   /* out, rego, landCol: the rock border turning into the land outside (33d-view3d-scenery.js) */
  V3.ray=new THREE.Raycaster(); V3.ray.layers.enableAll();
  v3MakeShared();
  V3.ok=true; return true;
}
/* can the browser make a WebGL picture now? After a loss Chrome refuses the page for a while; asked with one small canvas, as three.js writes nine red lines a time */
function glAvailable(){ const c=document.createElement('canvas'); c.addEventListener('webglcontextcreationerror',e=>e.preventDefault()); let g=null; try{ g=c.getContext('webgl2')||c.getContext('webgl'); }catch(e){} if(!g||g.isContextLost()) return false; const x=g.getExtension('WEBGL_lose_context'); if(x) x.loseContext(); return true; }
/* the renderer and its canvas; also a fresh one after the old one died (v3Rescue): the scene stays, three.js uploads it again */
function v3MakeRenderer(){ if(!glAvailable()) return false; let r; try{ r=new THREE.WebGLRenderer({ antialias:true }); }catch(e){ return false; }
  const c=r.domElement, old=V3.r; if(r.getContext().isContextLost()){ r.dispose(); return false; }
  c.addEventListener('webglcontextlost',()=>{ if(V3.r===r) v3Lost(); }); c.addEventListener('webglcontextrestored',()=>{ if(V3.r===r) v3Restored(); });   /* three.js uploads everything again; the ground canvas needs repainting first */
  r.setClearColor(0x05060a); r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap;
  c.id='game3d'; c.style.cssText='position:fixed;left:0;top:0;display:none;pointer-events:none;';
  if(old){ old.domElement.remove(); try{ old.dispose(); }catch(e){} V3.w=V3.h=V3.dpr=null; }
  cv.parentNode.insertBefore(c,cv); c.style.filter=cv.style.filter;   /* the Brightness setting (34-settings.js) */
  try{ const gl=r.getContext(), x=gl.getExtension('WEBGL_debug_renderer_info'); V3.gpu=x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):''; }catch(e){}
  if(V3.low&&V3.sun){ const s=V3.sun.shadow; s.mapSize.set(1024,1024); if(s.map){ s.map.dispose(); s.map=null; } }   /* after a loss a lighter picture, until the page is opened again */
  V3.shadowT=V3.layerT=null; V3.r=r; return true; }
/* the big still meshes (the ground, the walls and pipes, the furniture, the mist) in pieces of CUT3D.size tiles, so what lies out of the picture is not drawn
   (Dec 2026: before, every piece on the map was drawn three times a frame wherever you looked, and the graphics card gave up on The Hollow Colony).
   The mesh itself stays, with its material and its visible, but draws nothing (no layers); its children share its vertices, each with its own triangles. */
const CUT3D = { size:12, min:2000, shadowMs:30, layerMs:30, fps:60 };
function v3Cut(o){ const g=o.geometry; if(!g||o.isInstancedMesh||o.userData.cut||!o.isMesh||Array.isArray(o.material)) return; const P=g.attributes.position, I=g.index, n=(I?I.count:P.count)/3; if(n<CUT3D.min) return; if(!g.boundingBox) g.computeBoundingBox(); const b=g.boundingBox, S=CUT3D.size; if(b.max.x-b.min.x<S*1.5&&b.max.z-b.min.z<S*1.5) return;
  const X=P.array, by=new Map(); for(let t=0;t<n;t++){ const a=I?I.getX(t*3):t*3, c=I?I.getX(t*3+1):t*3+1, d=I?I.getX(t*3+2):t*3+2, k=Math.floor((X[a*3]+X[c*3]+X[d*3])/3/S)*1000+Math.floor((X[a*3+2]+X[c*3+2]+X[d*3+2])/3/S); let L=by.get(k); if(!L) by.set(k,L=[]); L.push(a,c,d); }
  const v=new THREE.Vector3(), box=new THREE.Box3(); o.userData.cut=true;
  for(const L of by.values()){ const q=new THREE.BufferGeometry(); for(const k in g.attributes) q.setAttribute(k,g.attributes[k]); q.setIndex(new THREE.BufferAttribute(new Uint32Array(L),1)); box.makeEmpty(); for(const i of L) box.expandByPoint(v.fromBufferAttribute(P,i)); q.boundingSphere=box.getBoundingSphere(new THREE.Sphere()); q.boundingSphere.radius+=0.8;   /* the shaders lift the ground a little */
    const m=new THREE.Mesh(q,o.material); m.castShadow=o.castShadow; m.receiveShadow=o.receiveShadow; m.renderOrder=o.renderOrder; m.customDepthMaterial=o.customDepthMaterial; if(Object.prototype.hasOwnProperty.call(o,'raycast')) m.raycast=o.raycast; m.matrixAutoUpdate=false; m.userData.chunk=true; o.add(m); }
  o.layers.disableAll(); }
function v3CutAll(root){ const L=[]; root.traverse(o=>L.push(o)); for(const o of L) v3Cut(o); }
/* The graphics card dropped the 3D picture (Dec 2026: the canvas then shows plain white, and Chrome does not always give it back).
   The game goes on in 2D at once (v3Want), and 3D returns by itself: when the browser restores the context, or else with a new renderer (v3Rescue).
   Lost LOST3D.max times within LOST3D.span s: this computer cannot keep up, it stays in 2D until you press F3. */
const LOST3D = { wait:3, every:20, tries:20, max:3, span:600, low:true };
/* what the graphics card had to do when it gave up: in the console, for the hunt after the cause */
function v3LostInfo(){ const I=V3.r.info, ms=V3.ms||[], b=(G&&G.blown||[]).length; return JSON.stringify({ gpu:V3.gpu, mission:G&&G.mission.id, time:G&&Math.round(G.time), size:V3.r.domElement.width+'x'+V3.r.domElement.height, kTriangles:Math.round((V3.cost||{}).tri/1e3), calls:(V3.cost||{}).calls, models:I.memory.geometries, textures:I.memory.textures, effects:G&&G.fx.length, blownUp:b, sinceBlast:V3.blastAt?Math.round((performance.now()-V3.blastAt)/100)/10+' s':'none', worstFrameMs:Math.round(Math.max(0,...ms)) }); }
function v3Swap(f){ const c=G?viewCenter():null; f(); if(c) centerOn(c.x,c.y); }   /* the same spot stays in the middle */
function v3Lost(){ if(V3.lost) return; const now=performance.now(); console.warn('3D view lost its WebGL context: playing on in 2D.', v3LostInfo());
  if(typeof SKY!=='undefined'&&SKY.shot){ SKY.shot.endDue=true; skyDone(); }   /* an opening or closing shot would hold the game */
  V3.lostAt=(V3.lostAt||[]).filter(t=>now-t<LOST3D.span*1000); V3.lostAt.push(now); const often=V3.lostAt.length>=LOST3D.max, was=v3Want();
  v3Swap(()=>{ V3.lost=now; V3.low=!!LOST3D.low; V3.tries=0; V3.nextTry=now+LOST3D.wait*1000; if(often) V3.on=false; }); v3Label();   /* not stored: the next visit starts in 3D again */
  if(was) toast(often?'The graphics card keeps dropping the 3D view. Playing on in 2D, F3 tries 3D again.':'The graphics card dropped the 3D view. Playing on in 2D until it is back.'); }
function v3Back(){ if(!V3.lost) return; v3Swap(()=>{ V3.lost=0; }); if(v3Want()) toast('3D view is back.',true); }
function v3Rescue(now){ if(!V3.lost||!V3.on||now<V3.nextTry||V3.tries>=LOST3D.tries) return; V3.tries++; V3.nextTry=now+LOST3D.every*1000;
  if(!V3.ok){ V3.failed=false; if(v3Init()) v3Back(); return; }   /* there was no 3D at all yet: the page was opened while the browser still refused it */
  if(v3MakeRenderer()) v3Restored(); else if(V3.tries>=LOST3D.tries) toast('3D view is not available right now. Reload the page (F5) to try again.'); }
function v3Restored(){ refreshAllGrounds(); v3Back(); }
/* what a finished game leaves on the graphics card: three.js never frees it by itself (Dec 2026: 70 MB per start of The Hollow Colony).
   Something shared that is freed along is simply uploaded again when it is next drawn. */
function v3Free(root){ const keep=new Set(Object.values(MAT)), done=new Set(), once=o=>!done.has(o)&&!!done.add(o);
  root.traverse(o=>{ if(o.isInstancedMesh) o.dispose(); if(o.geometry&&once(o.geometry)) o.geometry.dispose();
    for(const m of [].concat(o.material||[])) if(!keep.has(m)&&once(m)) for(const k in m){ const t=m[k]; if(t&&t.isTexture&&once(t)) t.dispose(); } }); }
function v3GroundChanged(m){ if(V3.terrain&&G&&G.map===m&&V3.terrain.material.map) V3.terrain.material.map.needsUpdate=true; }
const GEO={}, MAT={};
/* every material: darkened by the fog of war, lit up where your units see; the ground also gets the mycel and the painted 2D animations.
   Only the ground is tinted by the mycel: soldiers, buildings and rings keep their own colours on it (Nov 2026). */
function v3Fogify(m,decal,wall){   /* wall: 1 = the hypha climbs it (V3_WALL_GLSL), 2 = a thread of hypha on a wall, only there as far as the hypha reaches; 3 4 5 = furniture, threads and film on it (33l) */
  const furn=wall>2?wall:0; if(furn) wall=0;
  m.customProgramCacheKey=()=>decal?'v3dec':furn?'v3furn'+furn:wall?'v3wall'+wall:'v3';   /* the two variants differ only inside the closure: without this three.js may hand the ground the program without decals (or a hull the one with) */
  m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,{ v3Fog:V3.u.fog, v3Size:V3.u.size, v3Lift:V3.u.lift, v3Dec:V3.u.dec, v3Top:V3.u.top, v3DecR:V3.u.decR });
    sh.uniforms.v3Time=V3.u.time; sh.uniforms.v3Myc=V3.u.myc; sh.uniforms.v3Out=V3.u.out; sh.uniforms.v3Rego=V3.u.rego; sh.uniforms.v3LandCol=V3.u.landCol; sh.uniforms.v3Rel=V3.u.rel; sh.uniforms.v3MLift=V3.u.mlift; sh.uniforms.v3WallM=V3.u.wallM; if(furn){ sh.uniforms.v3Furn=V3.u.furn; sh.uniforms.v3Old={ value:m.userData.fu||new THREE.Vector2(0,0) }; } sh.uniforms.v3Holes=V3.u.holes; if(decal){ sh.uniforms.v3RockA={ value:new THREE.Vector4(...ROCK3D.shade,ROCK_FOOT.dust) }; sh.uniforms.v3RockB={ value:new THREE.Vector3(...ROCK3D.dust) }; }
    sh.vertexShader=(decal?'#define V3_DECAL\nattribute float v3Pt; varying float v3Pv; attribute vec2 v3Rk; varying vec2 v3Rkv; varying vec3 v3Rn;\n':'')+sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 v3W; uniform sampler2D v3Fog; uniform vec2 v3Size;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef V3_DECAL\n v3Pv=v3Pt; v3Rkv=v3Rk; v3Rn=normal; { vec4 wp0=modelMatrix*vec4(transformed,1.0); transformed.y+=texture2D(v3Fog,wp0.xz/v3Size).r*0.16; }\n#endif')
      .replace('#include <project_vertex>','#include <project_vertex>\n#ifdef USE_INSTANCING\n v3W=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;\n#else\n v3W=(modelMatrix*vec4(transformed,1.0)).xyz;\n#endif');
    if(furn) sh.vertexShader=sh.vertexShader.replace('varying vec3 v3W;','varying vec3 v3W; varying vec3 v3Fn; varying vec2 v3Fu;').replace('#include <project_vertex>','#include <project_vertex>\n v3Fn=mat3(modelMatrix)*normal; v3Fu=uv;');
    sh.fragmentShader=(decal?'#define V3_DECAL\n':furn?'#define V3_FURN '+furn+'\n':'')+(furn?sh.fragmentShader.replace('#include <map_fragment>',V3_FURN_MAP):sh.fragmentShader).replace('#include <common>','#include <common>\nvarying vec3 v3W; uniform sampler2D v3Fog; uniform vec2 v3Size; uniform vec2 v3Lift; uniform sampler2D v3Dec; uniform sampler2D v3Top; uniform vec4 v3DecR; uniform float v3Time; uniform vec4 v3Out; uniform sampler2D v3Rego; uniform vec3 v3LandCol; uniform float v3Rel; uniform float v3MLift;'+(wall?V3_MYC_GLSL+V3_WALL_GLSL:furn?V3_MYC_GLSL+V3_FURN_GLSL:'')+(decal?V3_MYC_GLSL+V3_ROCK_GLSL+'\nvarying float v3Pv; uniform vec4 v3Holes[8];':''))
      .replace('#include <map_fragment>','#include <map_fragment>\n#ifdef V3_DECAL\n if(v3Pv<0.5){ for(int i=0;i<8;i++){ if(v3Holes[i].z>0.0&&distance(v3W.xz,v3Holes[i].xy)<v3Holes[i].z) discard; } }   /* an impact crater lies here: its own patch shows the bowl (33c) */\n { vec2 o2=max(vec2(0.0),max(-v3W.xz,v3W.xz-v3Size)); float ko=smoothstep(0.3,v3Out.w,length(o2))*v3Out.z; if(ko>0.0) diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(v3Rego,v3W.xz/7.0).rgb*v3LandCol,ko); }\n diffuseColor.rgb=v3Rock(diffuseColor.rgb,v3W);\n#endif')
      .replace('#include <dithering_fragment>',`#include <dithering_fragment>
 vec4 v3f=texture2D(v3Fog,v3W.xz/v3Size);
 #ifdef V3_DECAL
 { vec2 o2=max(vec2(0.0),max(-v3W.xz,v3W.xz-v3Size)); float ko=smoothstep(0.0,v3Out.y,length(o2))*v3Out.z; v3f.a=mix(v3f.a,v3Out.x,ko); v3f.rg*=1.0-ko; gl_FragColor.rgb=mix(gl_FragColor.rgb,max(vec3(0.0),(gl_FragColor.rgb-0.3)*v3Rel+0.3),ko); }   /* the rock border outside the map: from the map's own darkness to that of the land outside */
 vec2 v3d=(v3W.xz-v3DecR.xy)/v3DecR.zw;
 if(v3d.x>0.0&&v3d.y>0.0&&v3d.x<1.0&&v3d.y<1.0){ vec4 dc=texture2D(v3Dec,vec2(v3d.x,1.0-v3d.y)); dc.a*=1.0-smoothstep(0.55,1.0,v3W.y-v3Rkv.y)*smoothstep(0.3,0.9,v3Rkv.x); gl_FragColor.rgb=mix(gl_FragColor.rgb,dc.rgb,dc.a); }   /* the painted layer stops part way up a rock face (it would be drawn out into stripes) */
 #endif
 gl_FragColor.rgb=gl_FragColor.rgb*(1.0+v3Lift.x*v3f.g)+v3Lift.y*v3f.g;
 #ifndef V3_DECAL
 gl_FragColor.rgb+=diffuseColor.rgb*v3MLift*v3f.g;   /* dark missions: models in sight a little lighter than the ground */
 #endif
 #ifdef V3_DECAL
 gl_FragColor.rgb=v3Mycel(gl_FragColor.rgb,v3W.xz,v3f.r);   /* the hypha: crust, veinlets, glowing spots (MYCEL3D) */
 if(v3d.x>0.0&&v3d.y>0.0&&v3d.x<1.0&&v3d.y<1.0){ vec4 tc=texture2D(v3Top,vec2(v3d.x,1.0-v3d.y)); gl_FragColor.rgb=mix(gl_FragColor.rgb,tc.rgb,tc.a); }   /* rings, ranges, markers: on top of the hypha */
 #endif
${wall?` gl_FragColor.rgb=v3WallMyc(gl_FragColor.rgb,v3W,${wall===2?'true':'false'});
`:''} gl_FragColor.rgb*=1.0-v3f.a;`); };
  return m; }
/* the mycel on the ground (only in the terrain shader): v3Myc = (crust cover, spot brightness, spot size, veinlet strength) */
const V3_MYC_GLSL=`
uniform vec4 v3Myc;
float v3h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec2 v3h2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
float v3vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(v3h1(i),v3h1(i+vec2(1,0)),f.x),mix(v3h1(i+vec2(0,1)),v3h1(i+vec2(1,1)),f.x),f.y); }
float v3fbm(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<4;i++){ s+=a*v3vn(p); p=p*2.03+vec2(1.7,9.2); a*=0.5; } return s; }
vec3 v3Worley(vec2 p){ vec2 i=floor(p); float best=9.0; vec2 id=vec2(0); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 c=i+vec2(x,y); float d=length(c+v3h2(c)-p); if(d<best){ best=d; id=c; } } return vec3(best,id); }
vec3 v3Mycel(vec3 col,vec2 p,float cr){
  float m=smoothstep(0.18,0.75,cr+(v3fbm(p*0.9)-0.5)*0.35); if(m<=0.0) return col;
  float lum=dot(col,vec3(0.3,0.5,0.2));
  float f=v3fbm(p*2.5), crack=smoothstep(0.07,0.0,abs(v3fbm(p*1.6+3.1)-0.5)), vl=smoothstep(0.03,0.0,abs(v3fbm(p*3.4+7.7)-0.5))*v3Myc.w;
  vec3 crust=mix(vec3(0.15,0.09,0.17),vec3(0.31,0.21,0.29),f); crust=mix(crust,vec3(0.05,0.025,0.06),crack*0.85); crust=mix(crust,vec3(0.46,0.24,0.5),vl);
  crust*=0.4+1.5*lum; crust=mix(crust,col*vec3(0.78,0.68,0.84),0.3);   /* keeps a little of the ground's own colour */
  vec3 c=mix(col,crust,m*v3Myc.x);
  /* glowing spots under the skin: each cell has its own clock */
  vec2 q=p*0.9/max(0.2,v3Myc.z); vec3 w=v3Worley(q); float ph=v3h1(w.yz)*6.283, sp=0.35+0.5*v3h1(w.yz+4.0);
  float on=pow(max(0.0,sin(v3Time*sp+ph)),4.0), spot=smoothstep(0.22+0.3*v3h1(w.yz+9.0),0.0,w.x)*on;
  vec2 q2=p*2.3/max(0.2,v3Myc.z)+5.0; float spot2=smoothstep(0.18,0.0,v3Worley(q2).x)*pow(max(0.0,sin(v3Time*0.9+v3h1(floor(q2))*6.283)),6.0)*0.6;
  vec3 gc=mix(vec3(0.25,1.0,0.55),vec3(0.35,0.85,1.0),v3h1(w.yz+2.0));
  return c+gc*(spot+spot2)*m*v3Myc.y; }
`;
/* the hypha on the walls (Dec 2026): from the hypha on the ground beside a wall it climbs the face, over the top and down the other side; no rules, only looks.
   It follows G.creep through the fog texture, so it grows, withers and burns away with the hypha on the ground. v3WallM = MYCEL3D.walls, 0 on a map with wallHypha:false */
const V3_WALL_GLSL=`
uniform float v3WallM;
vec3 v3WallMyc(vec3 col,vec3 w,bool thread){
  vec3 n=normalize(cross(dFdx(w),dFdy(w))); if(dot(n,cameraPosition-w)<0.0) n=-n;
  float here=texture2D(v3Fog,w.xz/v3Size).r, cr;
  if(thread||n.y>0.55) cr=max(here,max(max(texture2D(v3Fog,(w.xz+vec2(0.8,0.0))/v3Size).r,texture2D(v3Fog,(w.xz-vec2(0.8,0.0))/v3Size).r),max(texture2D(v3Fog,(w.xz+vec2(0.0,0.8))/v3Size).r,texture2D(v3Fog,(w.xz-vec2(0.0,0.8))/v3Size).r)));
  else cr=max(here,texture2D(v3Fog,(w.xz+normalize(n.xz+vec2(0.0001))*0.8)/v3Size).r);
  cr*=v3WallM; if(cr<0.03){ if(thread) discard; return col; }
  float u=abs(n.x)>abs(n.z)?w.z:w.x; if(thread) u=w.x+w.z;
  vec2 q=n.y>0.55?w.xz*1.3:vec2(u*1.3,w.y*1.1+3.0);
  float e=cr*(0.75+2.2*v3fbm(vec2((w.x+w.z)*1.3,5.0)))-w.y*0.85;   /* how far above this point the hypha reaches */
  float pulse=pow(max(0.0,sin(w.y*3.2+(w.x+w.z)*1.7-v3Time*1.6)),10.0);
  if(thread){ if(e<0.0) discard; return mix(col,vec3(0.35,1.0,0.5),pulse*0.55); }
  e+=(v3fbm(q*3.0)-0.47)*0.55; float m=smoothstep(0.0,0.4,e), lum=dot(col,vec3(0.3,0.5,0.2));
  vec3 c=mix(col,v3Mycel(col,q,1.0),m); c=mix(c,vec3(0.2,0.1,0.23)*(0.35+1.7*lum),m*0.45);
  float s=u*2.6+(v3fbm(vec2(u*1.9,w.y*1.7))-0.5)*2.2, l=abs(fract(s)-0.5), st=smoothstep(0.11,0.03,l)*smoothstep(-0.22,0.12,e)*(n.y>0.55?0.6:1.0);   /* strands that run up ahead of the skin */
  c=mix(c,vec3(0.62,0.36,0.7)*(0.3+1.3*lum),st*0.8); return c+vec3(0.12,0.5,0.22)*pulse*st*0.6; }
`;
function mat(col,o={}){ const k='l'+col+JSON.stringify(o); return MAT[k]||(MAT[k]=v3Fogify(new THREE.MeshLambertMaterial({ color:col, ...o }))); }
function shiny(col,o={}){ const k='p'+col+JSON.stringify(o); return MAT[k]||(MAT[k]=v3Fogify(new THREE.MeshPhongMaterial({ color:col, specular:0x8a7aa0, shininess:70, ...o }))); }   /* wet chitin, visors */
function glow(col,o={}){ const k='g'+col+JSON.stringify(o); return MAT[k]||(MAT[k]=new THREE.MeshBasicMaterial({ color:col, ...o })); }
function v3MakeShared(){
  GEO.box=new THREE.BoxGeometry(1,1,1); GEO.ball=new THREE.SphereGeometry(1,16,12); GEO.lowball=new THREE.IcosahedronGeometry(1,0);
  GEO.cyl=new THREE.CylinderGeometry(1,1,1,12); GEO.taper=new THREE.CylinderGeometry(0.6,1,1,10); GEO.cone=new THREE.ConeGeometry(1,1,8); GEO.ring=new THREE.RingGeometry(0.86,1,40).rotateX(-Math.PI/2);
  GEO.disc=new THREE.CircleGeometry(1,32).rotateX(-Math.PI/2); GEO.torus=new THREE.TorusGeometry(1,0.12,8,24).rotateX(Math.PI/2); GEO.half=new THREE.SphereGeometry(1,16,8,0,Math.PI*2,0,Math.PI/2);
  GEO.claw=new THREE.ConeGeometry(1,1,5).translate(0,0.5,0).rotateX(Math.PI/2);   /* points along +z from its base */
  MAT.xray=new THREE.MeshBasicMaterial({ color:0x5fe3b0, transparent:true, opacity:VIEW3D.xray, depthFunc:THREE.GreaterDepth, depthWrite:false });
  MAT.depth=new THREE.MeshBasicMaterial({ colorWrite:false });
  const gc=document.createElement('canvas'); gc.width=gc.height=64; const gx=gc.getContext('2d',CPU2D), gr=gx.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(0.35,'rgba(255,255,255,.55)'); gr.addColorStop(1,'rgba(255,255,255,0)'); gx.fillStyle=gr; gx.fillRect(0,0,64,64);
  V3.glowTex=new THREE.CanvasTexture(gc);
  V3.fxPool=[]; V3.shotPool=[]; V3.ringPool=[]; V3.pingPool=[];
  const tg=new THREE.BufferGeometry(); V3.tracerPos=new Float32Array(400*6); V3.tracerCol=new Float32Array(400*6);
  tg.setAttribute('position',new THREE.BufferAttribute(V3.tracerPos,3)); tg.setAttribute('color',new THREE.BufferAttribute(V3.tracerCol,3));
  V3.tracers=new THREE.LineSegments(tg,new THREE.LineBasicMaterial({ vertexColors:true, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false })); V3.tracers.frustumCulled=false;
  V3.ghost=new THREE.Mesh(GEO.box,new THREE.MeshBasicMaterial({ color:0x5fe3b0, transparent:true, opacity:0.3, depthWrite:false }));
  /* the painted ground layer (2D ground animations), redrawn every frame around the point the camera looks at */
  V3.dec=document.createElement('canvas'); V3.dec.width=V3.dec.height=1024; V3.decCtx=V3.dec.getContext('2d');
  const dt=new THREE.CanvasTexture(V3.dec); dt.minFilter=THREE.LinearFilter; dt.generateMipmaps=false; V3.u.dec.value=dt;
  /* the same, for what lies on top of the mycel (rings, ranges, markers): mixed in after the mycel so the crust never covers it */
  V3.top=document.createElement('canvas'); V3.top.width=V3.top.height=1024; V3.topCtx=V3.top.getContext('2d');
  const tt=new THREE.CanvasTexture(V3.top); tt.minFilter=THREE.LinearFilter; tt.generateMipmaps=false; V3.u.top.value=tt;
}

/* ---------- terrain ---------- */
const V3B=8, V3S=3;   /* border of rock round the map (tiles), vertices per tile */
function tileH(ch){ const V=VIEW3D; return ch==='#'?V.rock:ch==='^'?V.highRock:ch==='*'?V.crystal:ch===')'?V.rim:ch==='%'?V.cliff:ch==='&'?V.plateau:ch==='_'?V.crater:0; }
function v3BuildTerrain(){
  const m=G.map, W=m.w+V3B*2, H=m.h+V3B*2, NX=W*V3S+1, NZ=H*V3S+1;
  const th=new Float32Array(W*H), at=(tx,ty)=>tileAt(m,tx,ty);
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){ const tx=x-V3B, ty=y-V3B, ch=at(tx,ty); let h=tileH(ch);
    if(ch===':'){ let s=0,n=0; for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++){ const c=at(tx+i,ty+j); if(c!==':'&&TILE_DEF[c]&&TILE_DEF[c].walk){ s+=tileH(c); n++; } } h=n?s/n:0; }
    th[y*W+x]=h; }
  const hv=new Float32Array(NX*NZ), rockish=c=>c==='#'||c==='^'||c==='*'||c==='%', E=m.edge, rk=new Float32Array(NX*NZ*2);
  for(let j=0;j<NZ;j++) for(let i=0;i<NX;i++){
    const cs=i%V3S?[Math.floor(i/V3S)]:[i/V3S-1,i/V3S], rs=j%V3S?[Math.floor(j/V3S)]:[j/V3S-1,j/V3S];
    let s=0,n=0,allRock=true;
    for(const y of rs) for(const x of cs){ const xx=clamp(x,0,W-1), yy=clamp(y,0,H-1); s+=th[yy*W+xx]; n++; if(!rockish(at(xx-V3B,yy-V3B))) allRock=false; }
    let h=s/n; if(allRock) h+=(hash2(i,j,11)-0.35)*VIEW3D.rockNoise;
    if(m.craters&&m.craters.length){ let flat=true; for(const y of rs) for(const x of cs) if(CRATER_GROUND[at(clamp(x,0,W-1)-V3B,clamp(y,0,H-1)-V3B)]!==1) flat=false;   /* the bigger craters sink the ground a little (_craters.js) */
      if(flat) h+=craterDip(m.craters,i/V3S-V3B,j/V3S-V3B); }
    const sl=E&&v3SlopeHeight(E,i/V3S-V3B,j/V3S-V3B); if(sl){ h=sl.h; if(sl.face){ rk[(j*NX+i)*2]=2; rk[(j*NX+i)*2+1]=sl.g; } }   /* crater rings, ramps, cliffs (33j) */
    const re=E&&v3RockHeight(E,i/V3S-V3B,j/V3S-V3B,(tx,ty)=>th[clamp(ty+V3B,0,H-1)*W+clamp(tx+V3B,0,W-1)],(hash2(i,j,11)-0.35)*VIEW3D.rockNoise); if(re){ h=re.h; rk[(j*NX+i)*2]=1; rk[(j*NX+i)*2+1]=re.g; }   /* the foot of the rock (33j) */
    hv[j*NX+i]=h; }
  V3.hv=hv; V3.NX=NX; V3.NZ=NZ;
  const pos=new Float32Array(NX*NZ*3), uv=new Float32Array(NX*NZ*2);
  for(let j=0;j<NZ;j++) for(let i=0;i<NX;i++){ const k=j*NX+i, x=i/V3S-V3B, z=j/V3S-V3B;
    pos[k*3]=x; pos[k*3+1]=hv[k]; pos[k*3+2]=z; uv[k*2]=x/m.w; uv[k*2+1]=1-z/m.h; }
  const idx=new Uint32Array((NX-1)*(NZ-1)*6); let p=0;
  for(let j=0;j<NZ-1;j++) for(let i=0;i<NX-1;i++){ const a=j*NX+i, b=a+1, c=a+NX, d=c+1; idx[p++]=a; idx[p++]=c; idx[p++]=b; idx[p++]=b; idx[p++]=c; idx[p++]=d; }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); g.setIndex(new THREE.BufferAttribute(idx,1)); g.computeVertexNormals();
  g.setAttribute('v3Rk',new THREE.BufferAttribute(rk,2));   /* beside a rock face (1), and how high the ground at its foot is */
  g.setAttribute('v3Pt',new THREE.BufferAttribute(new Float32Array(NX*NZ),1));   /* 0: the ground itself (it gets holes where an impact crater lies), 1: a crater's patch */
  const tex=new THREE.CanvasTexture(m.ground); tex.magFilter=THREE.NearestFilter; tex.anisotropy=4; tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;
  const mesh=new THREE.Mesh(g,v3Fogify(new THREE.MeshLambertMaterial({ map:tex }),true)); mesh.receiveShadow=true; mesh.castShadow=true;
  mesh.customDepthMaterial=v3HoleDepthMat();   /* no shadow from the ground over a crater's bowl */
  V3.terrain=mesh; V3.g.add(mesh);
  const cr=[]; for(let y=0;y<m.h;y++) for(let x=0;x<m.w;x++) if(m.tiles[y*m.w+x]==='*') cr.push([x,y]);
  if(cr.length){ const n=cr.length*3, im=new THREE.InstancedMesh(GEO.cone,v3Fogify(new THREE.MeshPhongMaterial({ color:0x9a7ef0, emissive:0x3a2a90, shininess:90 })),n), o=new THREE.Object3D(); let k=0;
    for(const [x,y] of cr) for(let q=0;q<3;q++){ const px=x+0.2+hash2(x,y,q)*0.6, pz=y+0.2+hash2(y,x,q+5)*0.6, hh=0.6+hash2(x+q,y,3)*1.0;
      o.position.set(px,v3H(px,pz)+hh*0.4,pz); o.rotation.set((hash2(x,y,q+9)-0.5)*0.6,hash2(x,y,q)*6,(hash2(y,x,q+2)-0.5)*0.6); o.scale.set(0.15+hash2(x,y,q+4)*0.1,hh,0.15); o.updateMatrix(); im.setMatrixAt(k++,o.matrix); }
    im.castShadow=true; V3.g.add(im); }
  v3RockStones(m);
  V3.fogData=new Uint8Array(m.w*m.h*4); const ft=new THREE.DataTexture(V3.fogData,m.w,m.h,THREE.RGBAFormat); ft.magFilter=ft.minFilter=THREE.LinearFilter; ft.needsUpdate=true;
  V3.u.fog.value=ft; V3.u.size.value.set(m.w,m.h);
}
function v3HoleDepthMat(){ const dm=new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking });
  dm.onBeforeCompile=sh=>{ sh.uniforms.v3Holes=V3.u.holes;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 v3Hw;').replace('#include <project_vertex>','#include <project_vertex>\n v3Hw=(modelMatrix*vec4(transformed,1.0)).xz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 v3Hw; uniform vec4 v3Holes[8];').replace('void main() {','void main() {\n for(int i=0;i<8;i++){ if(v3Holes[i].z>0.0&&distance(v3Hw,v3Holes[i].xy)<v3Holes[i].z) discard; }'); };
  return dm; }
/* the ground's height, impact craters included (units stand in the bowl) */
function v3H(x,z){ const b=v3HBase(x,z)+(V3.hv&&G.map.relief?reliefH(x,z):0)+(V3.hv?structLift(G.map.struct,x,z):0) /* on a fallen wall */, L=V3.impList; if(!L||!L.length) return b; let h=b;
  for(const c of L){ const dx=x-c.x, dz=z-c.z; if(dx*dx+dz*dz<c.F.out*c.F.out) h+=c.F.h(dx,dz)*c.k; } return h; }
function v3HBase(x,z){ const NX=V3.NX, NZ=V3.NZ; if(!V3.hv) return 0;
  const gx=clamp((x+V3B)*V3S,0,NX-1.001), gz=clamp((z+V3B)*V3S,0,NZ-1.001), i=Math.floor(gx), j=Math.floor(gz), fx=gx-i, fz=gz-j, h=V3.hv;
  return (h[j*NX+i]*(1-fx)+h[j*NX+i+1]*fx)*(1-fz)+(h[(j+1)*NX+i]*(1-fx)+h[(j+1)*NX+i+1]*fx)*fz; }
/* how high the mycel crust lifts the ground (the decal shader: +R*0.16) at its highest within rad of x,z: rings lie on top of it, not in it */
function v3CreepLift(x,z,rad){ const d=V3.fogData, m=G.map; if(!d||!G.creep) return 0; let r=0;
  for(let j=Math.floor(z-rad-1);j<=Math.ceil(z+rad);j++) for(let i=Math.floor(x-rad-1);i<=Math.ceil(x+rad);i++){ if(i<0||j<0||i>=m.w||j>=m.h) continue; r=Math.max(r,d[(j*m.w+i)*4]); }
  return r/255*0.16; }
/* how high the mycel crust lifts the ground right here (the terrain shader raises it by the fog texture's R * 0.16, linearly filtered):
   units and bodies stand on top of it, else a low creature like the Crawler sinks out of sight in it (Nov 2026) */
function v3CreepAt(x,z){ const d=V3.fogData, m=G.map; if(!d||!G.creep) return 0; const u=x-0.5, v=z-0.5, i0=Math.floor(u), j0=Math.floor(v), fu=u-i0, fv=v-j0;
  const r=(i,j)=>{ i=clamp(i,0,m.w-1); j=clamp(j,0,m.h-1); return d[(j*m.w+i)*4]; };
  return ((r(i0,j0)*(1-fu)+r(i0+1,j0)*fu)*(1-fv)+(r(i0,j0+1)*(1-fu)+r(i0+1,j0+1)*fu)*fv)/255*0.16; }
/* fog texture: R creep, G seen right now, A darkness */
function v3Fog(){ const m=G.map, d=V3.fogData, seenA=Math.min(250,Math.round((G.mission.dark?232:140)*(ui.fogDark??1))), C=G.creep;
  for(let i=0;i<m.w*m.h;i++){ d[i*4]=C?Math.min(255,(C[i]||0)*300):0; d[i*4+1]=G.vis[i]?255:0; d[i*4+3]=G.vis[i]?0:(G.seen[i]?seenA:250); }
  V3.u.fog.value.needsUpdate=true; }

/* ---------- the mycel: raised light veins, mist, spores (all in V3.fxg, so they stay out of the xray depth pass) ---------- */
function v3MycShader(vs,fs,uni){ return new THREE.ShaderMaterial({ uniforms:Object.assign({ v3Fog:V3.u.fog, v3Size:V3.u.size, v3Time:V3.u.time },uni||{}),
  vertexShader:'uniform sampler2D v3Fog; uniform vec2 v3Size; uniform float v3Time; varying vec3 vW;\n'+vs,
  fragmentShader:'uniform sampler2D v3Fog; uniform vec2 v3Size; uniform float v3Time; varying vec3 vW;\n'+fs }); }
function v3MycSetup(){ const M=V3.myc={ veins:new Map() };
  M.veinMat=v3MycShader(`attribute float aS; attribute float aPh; varying float vS; varying float vPh; varying vec3 vN;
    void main(){ vS=aS; vPh=aPh; vN=normal; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    `uniform vec3 uP; uniform float uA; varying float vS; varying float vPh; varying vec3 vN;
    void main(){ vec4 f=texture2D(v3Fog,vW.xz/v3Size); if(f.r<0.3) discard;
      float d=max(dot(normalize(vN),normalize(vec3(0.4,0.9,0.3))),0.0); vec3 c=vec3(0.2,0.075,0.24)*(0.4+0.8*d);
      float x=fract((vS-v3Time*uP.x)/uP.y+vPh); x=min(x,1.0-x)*uP.y; c+=vec3(0.55,1.0,0.25)*exp(-x*x*7.0)*uP.z;
      gl_FragColor=vec4(c*(1.0+0.2*f.g)*(1.0-f.a),uA*smoothstep(0.3,0.7,f.r)); }`,{ uP:{ value:new THREE.Vector3(2.4,6,1.5) }, uA:{ value:0.6 } });
  M.veinMat.transparent=true; M.veinMat.depthWrite=false;
  const mistVs=`uniform float uLift; attribute float aRel; varying float vRel; void main(){ vRel=aRel; vec3 p=position; p.y+=uLift; vec4 w=modelMatrix*vec4(p,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const mistFs=`varying float vRel; uniform float uL; uniform vec2 uM;
    float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
    float fbm(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<4;i++){ s+=a*vn(p); p*=2.1; a*=0.5; } return s; }
    void main(){ vec4 f=texture2D(v3Fog,vW.xz/v3Size); float m=smoothstep(0.3,0.75,f.r);
      if(vRel>0.01&&m<1.0){ float o=0.0; for(int i=0;i<8;i++){ float a=float(i)*0.7854; vec2 d=vec2(cos(a),sin(a)); o+=smoothstep(0.2,0.75,texture2D(v3Fog,(vW.xz+d*1.3)/v3Size).r)+smoothstep(0.2,0.75,texture2D(v3Fog,(vW.xz+d*2.6)/v3Size).r); } m=max(m,min(1.0,o/6.0)*vRel); }   /* slab rock and pools (aRel, 33i) carry no hypha: the mist of the hypha beside them drifts over */
      if(m<=0.0) discard;
      float t=v3Time*uM.y, n=smoothstep(0.35,0.85,fbm(vW.xz*0.45+vec2(t*0.05+uL*3.0,t*0.03)));
      gl_FragColor=vec4(mix(vec3(0.45,0.32,0.55),vec3(0.45,0.7,0.4),uL*0.6),n*m*uM.x*(1.0-f.a)); }`;
  M.mist=[0,1,2].map(L=>{ const m=v3MycShader(mistVs,mistFs,{ uLift:{value:0.28+L*0.2}, uL:{value:L/3}, uM:{value:new THREE.Vector2(0.45,1)} });
    m.transparent=true; m.depthWrite=false; const o=new THREE.Mesh(V3.hazeGeo||V3.terrain.geometry,m); o.renderOrder=3; o.raycast=()=>{}; V3.fxg.add(o); v3Cut(o); return o; });
  const N=400, g=new THREE.BufferGeometry(); M.sp=new Float32Array(N*3); M.sc=new Float32Array(N*3); M.life=[];
  for(let i=0;i<N;i++) M.life.push({ t:0, max:0, v:0, ph:Math.random()*6 });
  g.setAttribute('position',new THREE.BufferAttribute(M.sp,3)); g.setAttribute('color',new THREE.BufferAttribute(M.sc,3));
  M.spores=new THREE.Points(g,new THREE.PointsMaterial({ size:0.2, map:V3.glowTex, vertexColors:true, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false }));
  M.spores.frustumCulled=false; M.spores.raycast=()=>{}; V3.fxg.add(M.spores); }
/* the vein network of one nest: grown once, seeded by the nest, as tubes laid on the ground (only shown where there is mycel) */
function v3VeinKey(h){ const C=MYCEL3D; return Math.max(3,hiveOpt(h,'creep',CREEP.max))+'|'+C.branches+'|'+C.veinWidth+'|'+C.branchChance; }
function v3NestVeins(h){ const C=MYCEL3D, R=Math.max(3,hiveOpt(h,'creep',CREEP.max)), hx=h.x/TILE, hz=h.y/TILE, g=new THREE.Group(), geos=[];
  let n=0; const rnd=()=>{ const x=Math.sin((h.id*131+(n++))*12.9898)*43758.5453; return x-Math.floor(x); };
  const grow=(x,z,a,len,w,depth,s0,ph)=>{ const pts=[]; let s=s0;
    for(let i=0;i<len;i++){ a+=(rnd()-0.5)*0.5; x+=Math.cos(a)*0.32; z+=Math.sin(a)*0.32; s+=0.32; if(Math.hypot(x-hx,z-hz)>R) break;
      const ch=tileAt(G.map,Math.floor(x),Math.floor(z)); if(!TILE_DEF[ch]||!TILE_DEF[ch].walk) break;
      pts.push(new THREE.Vector3(x,v3H(x,z)+0.13+w*0.45,z));
      if(depth<3&&rnd()<C.branchChance) grow(x,z,a+(rnd()<0.5?0.8:-0.8),(len*0.55)|0,w*0.62,depth+1,s,ph); }
    if(pts.length<3) return; const curve=new THREE.CatmullRomCurve3(pts), geo=new THREE.TubeGeometry(curve,pts.length*2,w,6,false), cnt=geo.attributes.position.count, uv=geo.attributes.uv;
    const aS=new Float32Array(cnt), aP=new Float32Array(cnt).fill(ph), L=pts.length*0.32; for(let k=0;k<cnt;k++) aS[k]=s0+uv.getX(k)*L;
    geo.setAttribute('aS',new THREE.BufferAttribute(aS,1)); geo.setAttribute('aPh',new THREE.BufferAttribute(aP,1));
    const o=new THREE.Mesh(geo,V3.myc.veinMat); o.raycast=()=>{}; g.add(o); geos.push(geo); };
  const B=Math.max(1,C.branches|0); for(let i=0;i<B;i++){ const a=i/B*Math.PI*2+rnd()*0.5; grow(hx+Math.cos(a)*0.6,hz+Math.sin(a)*0.6,a,Math.ceil(R/0.32),C.veinWidth,0,0.6,rnd()); }
  g.userData={ geos, key:v3VeinKey(h) }; return g; }
function v3Mycel3D(T,dt){ const C=MYCEL3D; if(!V3.myc) v3MycSetup(); const M=V3.myc;
  V3.u.myc.value.set(clamp(C.crust,0,1),C.spots,C.spotSize,C.veinlets);
  /* veins: one network per nest, dropped when the nest is gone */
  M.veinMat.uniforms.uP.value.set(C.pulseSpeed,Math.max(0.5,C.pulseGap),C.pulse); M.veinMat.uniforms.uA.value=clamp(C.veinAlpha,0,1);
  const live=new Set(C.veins&&G.creep&&G.creepAny?nests():[]);
  for(const [h,g] of M.veins) if(!live.has(h)||g.userData.key!==v3VeinKey(h)){ V3.fxg.remove(g); for(const q of g.userData.geos) q.dispose(); M.veins.delete(h); }
  for(const h of live) if(!M.veins.has(h)){ const g=v3NestVeins(h); M.veins.set(h,g); V3.fxg.add(g); }
  /* mist */
  for(const o of M.mist){ o.visible=C.mist>0&&!!G.creepAny; o.material.uniforms.uM.value.set(C.mist,C.mistSpeed); }
  /* spores: spawned on mycel your units see, near the point the camera looks at */
  const N=Math.min(M.life.length,Math.max(0,C.spores|0)), P=M.sp, Cc=M.sc, m=G.map, cr=G.creep;
  M.spores.material.size=C.sporeSize;
  for(let i=0;i<M.life.length;i++){ const l=M.life[i];
    if(i>=N||!cr){ Cc[i*3]=Cc[i*3+1]=Cc[i*3+2]=0; l.max=0; continue; }
    if(l.max>0) l.t+=dt; if(l.max<=0||l.t>=l.max){ l.max=0; Cc[i*3]=Cc[i*3+1]=Cc[i*3+2]=0; if(l.t<0){ l.t+=dt; continue; }
      for(let k=0;k<4;k++){ const x=V3.look.x+(Math.random()-0.5)*36, z=V3.look.z+(Math.random()-0.5)*28, tx=Math.floor(x), tz=Math.floor(z);
        if(tx<0||tz<0||tx>=m.w||tz>=m.h) continue; const j=tz*m.w+tx; if(!(cr[j]>0.45)||!G.vis[j]) continue;
        P[i*3]=x; P[i*3+1]=v3H(x,z)+0.15; P[i*3+2]=z; l.t=0; l.max=4+Math.random()*5; l.v=C.sporeRise*(0.5+Math.random()); break; }
      if(!l.max){ l.t=-Math.random()*2; continue; } }   /* nothing found: try again a little later */
    P[i*3+1]+=l.v*dt; P[i*3]+=Math.sin(T*0.7+l.ph)*0.12*dt; P[i*3+2]+=Math.cos(T*0.5+l.ph)*0.12*dt;
    const k=l.t/l.max, a=Math.min(1,k*4)*Math.min(1,(1-k)*3)*0.85; Cc[i*3]=0.6*a; Cc[i*3+1]=0.8*a; Cc[i*3+2]=0.4*a; }
  M.spores.geometry.attributes.position.needsUpdate=true; M.spores.geometry.attributes.color.needsUpdate=true; }

/* ---------- model parts ---------- */
function part(geo,m,w,h,d,x,y,z){ const o=new THREE.Mesh(geo,m); o.scale.set(w,h,d); o.position.set(x,y,z); o.castShadow=true; return o; }
const box=(m,w,h,d,x,y,z)=>part(GEO.box,m,w,h,d,x,y,z), ball=(m,w,h,d,x,y,z)=>part(GEO.ball,m,w,h,d,x,y,z), cyl=(m,w,h,d,x,y,z)=>part(GEO.cyl,m,w,h,d,x,y,z);
const grp=(x=0,y=0,z=0,...kids)=>{ const g=new THREE.Group(); g.position.set(x,y,z); for(const k of kids) g.add(k); return g; };
/* a limb hanging down from a pivot (rotate the pivot to swing it) */
function limb(m,w,len,x,y,z,d=w){ const p=grp(x,y,z); p.add(box(m,w,len,d,0,-len/2,0)); return p; }
function rotX(o,a){ o.rotation.x=a; return o; } function rotZ(o,a){ o.rotation.z=a; return o; }
function claws(m,n,len,r,spread){ const g=new THREE.Group(); for(let i=0;i<n;i++){ const c=part(GEO.claw,m,r,r,len,(i-(n-1)/2)*spread,0,0); c.rotation.y=(i-(n-1)/2)*0.25; g.add(c); } return g; }

/* ---------- which entities show (as in 2D) ---------- */
function v3Shown(e){ const m=G.map;
  if(e.hidden&&!e.dead&&e.bossState&&e.bossState.burrow&&e.def.burrowTime-e.bossState.burrow.t<0.9) return isVisible(e);   /* the Matron sinking into the ground */
  if(e.dead||e.hidden||e.ospTunnel||(e.under&&!e.heir)) return false;   /* e.under: a tunnel under a living hive */
  if(e.kind==='body'&&e.carrier) return isVisible(e.carrier);
  const i=Math.floor(e.y/TILE)*m.w+Math.floor(e.x/TILE);
  if(e.kind==='crate'||e.kind==='body') return !!G.seen[i];
  if(e.def&&(e.def.ground||e.type==='beacon')) return true;
  if(e.faction===G.side) return true;
  if(e.kind==='building'&&e.type!=='cocoon') return !!G.seen[i];
  return isVisible(e); }

/* ---------- frame ---------- */
function v3Size(){ const w=ui.vw, h=Math.max(100,ui.vh-ui.hudH); if(V3.w!==w||V3.h!==h||V3.dpr!==ui.dpr){ V3.w=w; V3.h=h; V3.dpr=ui.dpr; V3.r.setPixelRatio(Math.min(ui.dpr,V3.low?1:1.5)); V3.r.setSize(w,h); V3.cam.aspect=w/h; V3.cam.updateProjectionMatrix(); } }
function v3Reset(){ if(V3.g){ V3.scene.remove(V3.g); v3Free(V3.g); if(V3.u.fog.value) V3.u.fog.value.dispose(); } V3.g=new THREE.Group(); V3.scene.add(V3.g); V3.objs.clear(); V3.forG=G; V3.mapId=G.map.id;
  V3.fxPool.length=V3.shotPool.length=V3.ringPool.length=V3.pingPool.length=0; V3.smoke=[]; V3.sparks=[]; V3.bits=[]; V3.meteors=new Map(); if(typeof v3ImpClear==='function') v3ImpClear(); V3.devils=new Map(); V3.ambT=null; V3.ships=new Map(); V3.myc=null; for(const g of (V3.dying||new Map()).values()) for(const m of g.userData.own) m.dispose(); V3.dying=new Map(); V3.eyeOf=new Map();
  V3.fxg=new THREE.Group(); V3.g.add(V3.fxg); V3.fxg.add(V3.tracers); V3.fxg.add(V3.ghost); v3BuildTerrain(); v3ReliefBuild(); if(typeof v3KitBuild==='function') v3KitBuild(); v3SceneryBuild(); v3Cut(V3.terrain); if(V3.scen&&V3.scen.wisp) v3Cut(V3.scen.wisp); if(V3.kit&&V3.kit.g.parent) v3CutAll(V3.kit.g); }   /* the map's pipes and walls: 33g */   /* the moon round the map: 33d-view3d-scenery.js */
function v3Camera(dt){ const V=VIEW3D, tx=(G.cam.x+ui.vw/2)/TILE, tz=(G.cam.y+(ui.vh-ui.hudH)/2)/TILE, ty=Math.max(0,v3H(tx,tz)), sh=shakeAmt()*0.3;
  let d=V3.yaw*Math.PI/180-(V3.yawR||0); d=Math.atan2(Math.sin(d),Math.cos(d)); V3.yawR=(V3.yawR||0)+d*Math.min(1,dt*8);
  V.pitch=clamp(V.pitch,V.minPitch,V.maxPitch); const p=V.pitch*Math.PI/180, hd=V.dist*Math.cos(p), a=V3.yawR;
  if(V3.cam.fov!==V.fov){ V3.cam.fov=V.fov; V3.cam.updateProjectionMatrix(); }
  V3.cam.position.set(tx+hd*Math.sin(a)+(sh?rand(-sh,sh):0),ty+V.dist*Math.sin(p),tz+hd*Math.cos(a)); V3.cam.lookAt(tx,ty,tz);
  V3.sun.castShadow=!!VIEW3D.shadows; const dark=!!G.mission.dark; V3.sun.intensity=dark?V.darkSun:V.sun; V3.hemi.intensity=dark?V.darkAmbient:V.ambient;
  V3.u.lift.value.set(V.seenLift,dark?V.darkSeenAdd:V.seenAdd); V3.u.mlift.value=dark?V.darkModels:0;
  V3.sun.position.set(tx-16,ty+24,tz-9); V3.sun.target.position.set(tx,ty,tz); V3.sun.target.updateMatrixWorld(); V3.look={x:tx,z:tz}; }
function pool(arr,make){ return i=>{ if(!arr[i]){ arr[i]=make(); V3.fxg.add(arr[i]); } const o=arr[i]; o.visible=true; return o; }; }
function hidePool(arr,n){ for(let i=n;i<arr.length;i++) arr[i].visible=false; }
function v3Sprite(){ return new THREE.Sprite(new THREE.SpriteMaterial({ map:V3.glowTex, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false })); }
/* animate one entity's model */
function v3Pose(e,g,T){ const U=g.userData, x=e.x/TILE, z=e.y/TILE; let y=v3H(x,z)+(e.kind==='unit'?v3CreepAt(x,z):0);   /* on top of the mycel crust */
  if(e.emergeAt!=null&&G.time!=null){ const k=(G.time-e.emergeAt)/SPIT.rise; if(k>=0&&k<1) y-=(1-k)*(1-k)*SPIT.riseDepth; }   /* torn out of its mound: it rises out of the ground (Dec 2026) */
  if(e.kind==='unit'&&U.brute) return v3PoseBrute(e,g,U,T,x,y,z);
  if(e.kind==='unit'){ const dx=e.x-U.px, dy=e.y-U.py, tg=e.target&&!e.target.dead?e.target:null, fight=!!tg&&Math.hypot(tg.x-e.x,tg.y-e.y)<(e.def.range||1.5)*TILE+40;
    if(fight) U.want=Math.atan2(tg.x-e.x,tg.y-e.y); else if(Math.hypot(dx,dy)>0.4) U.want=Math.atan2(dx,dy);
    if(e.lookHd!=null) U.want=e.lookHd;   /* petting, or looking up at her friend (09b-pets.js) */
    if(U.want!=null){ let d=U.want-U.yaw; d=Math.atan2(Math.sin(d),Math.cos(d)); U.yaw+=d*0.25; }
    U.px=e.x; U.py=e.y; g.rotation.order='XYZ'; g.rotation.set(0,U.yaw,0);
    const mv=e.moving&&!e.downed, gait=U.soldier&&!U.risen&&GAIT3D.on, rate=e.def.speed>80?14:10; let ph=T*rate+e.id, wk=mv?1:0, amp=1;
    if(gait){ const G3=GAIT3D, dt=Math.min(0.1,Math.max(0,T-(U.gt??T))), h=U.gh??(U.gh=((e.id*7919)%997)/997), h2=((e.id*104729)%991)/991; U.gt=T;   /* each soldier his own pace: his own start, rate and stride */
      U.gw=(U.gw||0)+(wk-(U.gw||0))*Math.min(1,dt*G3.ease); wk=U.gw;   /* he eases into the walk and out of it */
      U.gp=(U.gp??h*Math.PI*2)+dt*rate*G3.rate*(1-G3.vary+2*G3.vary*h)*(0.4+0.6*wk); ph=U.gp; amp=1-G3.ampVary+2*G3.ampVary*h2; }
    const sw=Math.sin(ph)*0.55*wk*amp;
    U.legs.forEach((l,i)=>{ const b=l.userData.bx??(l.userData.bx=l.rotation.x), s=i%2?sw:-sw; l.rotation.x=b+s; if(l.userData.knee){ const k=l.userData.knee; k.rotation.x=(k.userData.kb||0)+Math.max(0,Math.sin(ph+(i%2?Math.PI:0)))*(gait?GAIT3D.knee*amp:0.6)*wk;
      const bt=k.userData.boot; if(bt) bt.rotation.x=gait?-s*GAIT3D.roll-(k.rotation.x-(k.userData.kb||0))*GAIT3D.flat:0; } });   /* the natural gait (Dec 2026): the foot rolls from heel to toe and stays flat under a bent knee */
    if(gait&&wk>0.002&&!e.downed&&!(e.stunT>0)){ g.rotation.order='YXZ'; g.rotation.set(GAIT3D.lean*wk,U.yaw,Math.sin(ph)*GAIT3D.sway*wk); }   /* leaning into the walk (around his own side axis) and a slight sway of the hips */
    U.arms.forEach((a,i)=>{ const b=a.userData.base||0; a.rotation.x=U.gun?b+Math.sin(ph)*0.06*wk:b+(e.lunge>0?-0.9:(mv?(i%2?sw:-sw)*0.6:Math.sin(T*1.5+e.id+i)*0.08)); });
    if(U.tail) U.tail.rotation.y=Math.sin(T*2.2+e.id)*0.35;
    if(U.tents&&!U.matron) v3PoseTentacles(e,U,T,mv);   /* the Seedling's tentacles; the Matron's tendrils (also U.tents) move in v3PoseMatron (Dec 2026: this used to override them every frame) */
    if(U.feelers) U.feelers.forEach((f,i)=>f.rotation.z=Math.sin(T*2+i)*0.25);
    if(U.head&&!mv) U.head.rotation.y=Math.sin(T*0.7+e.id*1.3)*0.3;
    if(U.sac){ const beat=(e.type==='broodmother'||e.type==='heir')?Math.pow(Math.max(0,Math.sin(T*3.2)),12)*0.07:0.05*Math.sin(T*(e.chargeT>0?14:3)+e.id); U.sac.scale.setScalar(1+beat); }
    if(U.torso){ const b=U.torso.userData.by??(U.torso.userData.by=U.torso.position.y); U.torso.position.y=b+Math.sin(T*2+e.id)*0.01; }
    if(U.spin&&fight) U.spin.rotation.z+=0.6;
    if(U.pilot) U.pilot.scale.setScalar(0.025*(0.8+Math.random()*0.5)*(fight?2:1));
    if(U.blink) U.blink.visible=Math.floor(T*2+e.id)%2===0;
    if(U.risen){ const p=0.5+0.5*Math.sin(T*3.8+e.id); U.risen.material.opacity=0.32+0.3*p; U.risen.scale.set(0.85+0.1*p,1.15+0.1*p,1);
      g.rotation.z=(mv?Math.sin(ph*0.5)*0.16:Math.sin(T*0.9+e.id)*0.05)+U.lean*(e.id%2?1:-1);   /* the shamble: a lurching sway, always leaning to one side */
      if(U.arms[0]&&!e.downed) U.arms[0].rotation.x=U.arms[0].userData.base*0.3+(mv?Math.sin(ph*0.5)*0.2:0);   /* one arm hangs loose */
      if(Math.random()<0.05) G.fx.push({k:'spark',x:e.x+rand(-6,6),y:e.y-rand(4,20),vx:rand(-8,8),vy:rand(-40,-20),t:0.8,max:0.8,col:'#9dff6a'}); }
    if(U.beam){ const on=!!G.mission.dark&&e.faction===G.side&&!e.downed&&VIEW3D.lamp>0, b=U.beam; b.visible=on&&VIEW3D.beam>0;
      U.lampBulb.material=on?(MAT.lampOn||(MAT.lampOn=glow('#fff6dc'))):U.lampBulbOff; if(on) U.lampBulb.scale.set(0.034,0.034,0.016); else U.lampBulb.scale.set(0.026,0.026,0.012);
      if(b.visible){ const s=g.scale.x||1, len=Math.hypot(1.4/s,1.0)*1.02, a=VIEW3D.beam*Math.min(1.5,VIEW3D.lamp)*Math.sqrt(U.lampShare??1);   /* aim at the lit spot, 1.4 tiles ahead on the ground */
        b.rotation.set(Math.atan2(b.position.y,1.4/s-b.position.z),0,0); for(const c of b.children){ c.scale.z=len; c.material.opacity=0.26*a*c.userData.op; } }
      U.lampHalo.visible=on&&VIEW3D.beam>0; if(on) U.lampHalo.material.opacity=Math.min(1,0.9*VIEW3D.beam*Math.min(1.5,VIEW3D.lamp)); }
    if(U.weld) U.weld.visible=!!(e.order&&/repair|build/.test(e.order.type))&&Math.random()<0.7;
    if(U.grazer){ v3PoseGrazer(e,U,T,mv); y+=v3PetGrazer(e,g,U,T,mv); y+=v3PetTricks(e,g,U,T,mv); } else if(U.husk) v3PoseHusk(e,g,U,T,mv,fight); else if(U.matron) y+=v3PoseMatron(e,g,U,T,mv,fight,ph); else if(U.centi) v3PoseCentipede(e,U,T,mv,fight,ph);
    if((mv||gait)&&!U.centi) y+=Math.abs(gait?Math.cos(ph):Math.sin(ph))*(gait?GAIT3D.bob*wk:0.025);   /* natural gait: highest when the legs pass each other */   /* the centipede glides, its legs do the work */
    if(e.downed){ if(e.dragHd!=null){ g.rotation.order='YXZ'; g.rotation.y=e.dragHd; } g.rotation.x=-Math.PI/2*0.92; y+=0.12; }   /* dragHd: the calf drags him, head first (calfRescue) */ else if(e.knock){ const lie=knockLie(e); g.rotation.order='YXZ'; g.rotation.set(-Math.PI/2*0.9*lie,U.yaw,0); y+=0.12*lie; }   /* knocked flying by a Brute (BRUTE_CHARGE): in the air, lying, getting up */ else if(e.stunT>0) g.rotation.z=Math.sin(T*9)*0.25;
    if(e.leap){ const k=e.leap.k; g.rotation.x=(k-0.5)*0.9; } y+=v3Lift4(e);   /* a leaping Scuttler (LEAP): nose up, then down onto its prey */
    const lg=e.lunge>0?0.15:0; g.position.set(x+Math.sin(U.yaw)*lg,y,z+Math.cos(U.yaw)*lg);
    if(U.soldier&&(e.dragHd!=null||U.dragK>0)){ const on=e.downed&&e.dragHd!=null; U.dragK=(U.dragK||0)+((on?1:0)-(U.dragK||0))*0.15; if(U.dragK<0.01) U.dragK=0; if(on) U.dragA=e.dragHd; g.position.x+=Math.sin(U.dragA||0)*0.62*U.dragK; g.position.z+=Math.cos(U.dragA||0)*0.62*U.dragK; }   /* his shoulders at the calf's mouth */
    if(U.soldier&&(e.carry||U.load)) v3Load(e,g,U);   /* a folded Sentry Gun or Barricade on his back (33b) */
    if(U.soldier&&(e.petK>0||U.petOn)) v3PetSoldier(e,g,U,T);   /* petting a grazer (33a) */
    const s0=U.s0||(U.s0=g.scale.x), fl=e.flash>0?1.06:1; if(U.fl!==fl){ U.fl=fl; g.scale.setScalar(s0*fl); } return; }
  if(U.fallen){ v3PoseFallen(e,g,T,x,z); if(e.spored||e.claim>0||U.turn) v3BodyTurn(e,g,T); if(e.pulling||U.pull) v3BodyPull(e,g,T); return; }
  if(e.kind!=='building'&&U.bob) y+=0.05+Math.sin(T*3+e.id)*0.04;
  if(U.seed) v3PoseSeed(U,T);
  if(U.relic) v3PoseRelic(e,U,T);
  g.position.set(x,y,z);
  if(e.kind==='body'&&(e.spored||e.claim>0||U.turn)) v3BodyTurn(e,g,T);   /* a grazer carcass being turned */
  if(e.kind==='body'&&(e.pulling||U.pull)) v3BodyPull(e,g,T);   /* a carcass dragged by the hypha */
  if(e.kind!=='building') return;
  if(U.mound){ v3PoseMound(e,U,T); return; }
  g.scale.y=(!e.built&&e.progress!=null)?Math.max(0.08,e.progress):e.packing>0&&!U.sentry?1-0.7*Math.min(1,e.packing):1;
  if(U.blink) U.blink.visible=Math.floor(T*1.6+e.id)%2===0;
  if(U.lamps) U.lamps.forEach((l,i)=>l.visible=Math.floor(T*3-i*0.5)%2===0);
  if(U.heart){ const f=e.hp/e.maxHp; U.heart.scale.setScalar(0.3*(1+0.2*Math.max(0,Math.sin(T*(2+f*2)+e.id)))); g.scale.set(1+0.02*Math.sin(T*2+e.id),1+0.03*Math.sin(T*2+e.id),1); }
  if(U.hive) v3PoseHive(e,g,T);
  if(U.sentry) v3PoseSentry(e,U,T);
  if(U.hq) v3PoseHq(e,U,T);
  if(U.pulse) U.pulse.scale.set(0.24,0.34*(1+0.06*Math.sin(T*7+e.id)),0.24);
  if(U.core) U.core.visible=!!e.powered&&Math.random()>0.03;
  if(U.memb) v3PoseMembrane(e,g,T);
  if(e.type==='egg'){ const p=e.openT!=null?1-e.openT/1.4:0; g.scale.setScalar(1+Math.sin(T*2+e.id)*0.04+0.15*p); U.opening=p; } }
/* the Brute walks like a heavy beast (BRUTE3D): its heading turns at a limited rate with inertia (and follows u.hd, the heading
   the movement code gives it, see BRUTE_WALK), its steps come from the distance walked and from turning on the spot, so it never
   spins on its legs. A diagonal gait (left fore with right hind), the head looks into the turn before the body follows, the body
   leans into bends and pitches as it speeds up or slows down, the bands ripple, the tail flicks.
   Fighting: before each blow it lowers its head and paws the ground with a forehoof, the blow is a short charge with the head
   down. One band breaks off below 50% health, a second below 25% (the seams glow brighter); steam from the nostrils at rest. */
const BRUTE3D = { turnRate:2.6, turnAccel:8, stride:1.5, turnStride:1.1, swing:0.5, lean:0.09, look:0.9, ramTime:0.7, reach:0.35, windup:0.45 };
function v3PoseBrute(e,g,U,T,x,y,z){ const ease=k=>k<0?0:k>1?1:k*k*(3-2*k);
  const B=BRUTE3D, dt=Math.min(0.1,Math.max(0,T-(U.lt??T))); U.lt=T; const s0=U.s0||(U.s0=g.scale.x);
  const dx=e.x-U.px, dy=e.y-U.py, moved=Math.hypot(dx,dy)/TILE; U.px=e.x; U.py=e.y;
  const tg=e.target&&!e.target.dead?e.target:null, fight=!!tg&&Math.hypot(tg.x-e.x,tg.y-e.y)<(e.def.range||1.5)*TILE+40, mv=e.moving&&!e.downed;
  let want=null; if(fight) want=Math.atan2(tg.x-e.x,tg.y-e.y); else if(mv&&e.hd!=null) want=e.hd; else if(moved>0.01) want=Math.atan2(dx,dy);
  const err=want==null?0:Math.atan2(Math.sin(want-U.yaw),Math.cos(want-U.yaw));
  const wT=clamp(err*3,-B.turnRate,B.turnRate); U.w=(U.w||0)+clamp(wT-(U.w||0),-B.turnAccel*dt,B.turnAccel*dt); U.yaw+=U.w*dt;
  if(dt>0) U.v=(U.v||0)+(moved/dt-(U.v||0))*Math.min(1,dt*8);
  const vmax=(e.def.speed||50)/TILE, vn=clamp((U.v||0)/vmax,0,1), wn=clamp(Math.abs(U.w)/B.turnRate,0,1), turnOnly=wn*(1-vn);
  U.amp=(U.amp||0)+(clamp(vn*1.05+turnOnly*0.55,0,1)-(U.amp||0))*Math.min(1,dt*6); U.tAmp=(U.tAmp||0)+(turnOnly-(U.tAmp||0))*Math.min(1,dt*6); if(Math.abs(U.w)>0.05) U.tsg=Math.sign(U.w);
  U.ph=(U.ph??e.id)+((U.v||0)/(B.stride*s0)+Math.abs(U.w)*(1-vn)/B.turnStride)*Math.PI*2*dt;
  if(U.amp<0.04) U.ph+=(Math.round(U.ph/Math.PI)*Math.PI-U.ph)*Math.min(1,dt*2);   /* settle the legs when it stops */
  U.look=(U.look||0)+(clamp(err,-0.7,0.7)-(U.look||0))*Math.min(1,dt*5);
  U.lean=(U.lean||0)+(-U.w*vn*B.lean-(U.lean||0))*Math.min(1,dt*4);
  const acc=dt>0?((U.v||0)-(U.lv||0))/dt:0; U.lv=U.v; U.pitch=(U.pitch||0)+(clamp(acc*0.035,-0.07,0.07)-(U.pitch||0))*Math.min(1,dt*4);
  /* the blow: e.lunge is set when it strikes; play a short charge from there. Before the next blow: head down, paw the ground */
  if(e.lunge>0&&!U.lungeSeen){ U.lungeSeen=true; U.ram=0; } if(!(e.lunge>0)) U.lungeSeen=false;
  if(U.ram!=null){ U.ram+=dt/B.ramTime; if(U.ram>=1) U.ram=null; }
  const r=U.ram, hitK=r!=null?(r<0.2?ease(r/0.2):1-ease((r-0.2)/0.8)):0, wind=fight&&r==null&&e.cd<B.windup?1-Math.max(0,e.cd)/B.windup:0;
  const p=U.ph, a=U.amp, t=U.tAmp*(U.tsg||1);
  for(const F of U.fore){ const q=p+F.off, lift=Math.max(0,Math.cos(q)); let sx=-0.15-Math.sin(q)*B.swing*a, ex=lift*0.95*a;
    if(wind&&F.k>0){ const paw=Math.sin(T*16); sx+=(-0.2-paw*0.35)*wind; ex+=Math.max(0,paw)*0.8*wind; }
    F.sh.rotation.x=sx-hitK*0.5; F.el.rotation.x=ex+hitK*0.55; F.sh.rotation.z=Math.sin(q)*0.22*t; }
  for(const H of U.hind){ const q=p+H.off, lift=Math.max(0,Math.cos(q));
    H.hip.rotation.x=-0.45-Math.sin(q)*B.swing*0.85*a+hitK*0.35; H.kn.rotation.x=0.95+lift*0.55*a-hitK*0.2; H.ft.rotation.x=-0.5-lift*0.5*a; H.hip.rotation.z=-Math.sin(q)*0.15*t; }
  const body=U.torso; body.position.y=0.78-Math.abs(Math.cos(p))*0.045*a+0.02*a-wind*0.05+Math.sin(T*1.7+e.id)*0.008*(1-a);
  body.rotation.x=-wind*0.06+hitK*0.14+U.pitch; body.rotation.z=Math.sin(p)*0.035*a+U.lean;
  U.bands.forEach((b,i)=>{ b.position.y=b.userData.by+Math.sin(p*2-i*0.9)*0.013*a+Math.sin(T*1.7-i*0.5)*0.004; });
  U.head.rotation.y=U.look*B.look; U.head.rotation.x=Math.sin(p*2+0.6)*0.05*a+wind*0.45+hitK*0.55+(e.flash>0?-0.2:0);
  U.jaw.rotation.x=hitK*0.3+Math.max(0,Math.sin(T*0.9+e.id))*0.05;
  if(U.tail){ U.tail.rotation.y=Math.sin(T*2.4+e.id)*0.25*(1-a)+Math.sin(p)*0.3*a; U.tail.rotation.x=-0.55-hitK*0.5-wind*0.3+Math.max(0,Math.sin(T*0.7+e.id))**12*0.6; }   /* a flick now and then, up when it charges */
  /* wounds: bands break off, the seams glow brighter */
  const f=e.hp/e.maxHp, broke=f<0.25?2:f<0.5?1:0;
  if(U.broke!==broke){ const was=U.broke||0; U.broke=broke; const gone=[1+e.id%2,4+e.id%2].slice(0,broke);
    U.bands.forEach((b,i)=>b.visible=!gone.includes(i)); U.seams.forEach(m=>m.material=broke?glow('#a6ff4a'):glow('#3f6a1e'));
    if(broke>was&&V3.smoke){ const w=U.bands[gone[broke-1]].getWorldPosition(V3._w||(V3._w=new THREE.Vector3())); for(let i=0;i<3;i++) V3.smoke.push({x:w.x+rand(-0.2,0.2),z:w.z+rand(-0.2,0.2),y:w.y,t:0,sz:0.3,col:'#8f8268'}); } }
  if(a<0.1&&!fight&&V3.smoke&&Math.random()<0.006){ const w=U.snout.getWorldPosition(V3._w||(V3._w=new THREE.Vector3())); for(let i=0;i<2;i++) V3.smoke.push({x:w.x,z:w.z,y:w.y,t:i*0.3,sz:0.16,col:'#b4b4c0'}); }
  /* place it: the charge carries it forward along its facing */
  g.rotation.set(0,U.yaw,0); if(e.stunT>0) g.rotation.z=Math.sin(T*9)*0.25;
  const lg=hitK*B.reach-wind*0.05; g.position.set(x+Math.sin(U.yaw)*lg,y,z+Math.cos(U.yaw)*lg);
  const fl=e.flash>0?1.06:1; if(U.fl!==fl){ U.fl=fl; g.scale.setScalar(s0*fl); } }
/* ---------- switching, the camera controls, and the hooks into 2D drawing and input ---------- */
function v3Want(){ return !!(V3.on&&!V3.lost&&G&&(ui.mode==='game'||ui.mode==='pause'||ui.mode==='end')); }
function v3Active(){ return v3Want()&&V3.ok; }
function v3Label(){ const b=$('#btn-view'); if(b) b.textContent=V3.on?'3D':'2D'; for(const id of ['btn-turn-l','btn-turn-r']){ const t=$('#'+id); if(t){ t.style.display=''; t.style.visibility=V3.on?'':'hidden'; } }   /* hidden, not removed: the top bar keeps its places */ }
function toggleView3D(){
  if(!V3.on&&!V3.lost&&!v3Init()&&!V3.lost){ toast('3D view is not available in this browser (no WebGL).'); return; }
  if(!V3.on&&V3.lost){ V3.tries=0; V3.nextTry=0; V3.lostAt=[]; }   /* asked for it: try again now */
  const c=G?viewCenter():null; V3.on=!V3.on; store.set('hc-view3d',V3.on); v3Label(); if(G) centerOn(c.x,c.y);   /* the same spot stays in the middle */
  toast(V3.on?'3D view. Middle mouse turns the camera, the wheel or + and − zoom, F3 back to 2D.':'2D view.',true); }
function turnView3D(deg){ if(!v3Active()) return; V3.yaw=(V3.yaw+deg)%360; }
const render2D=render;
render=function(now){ v3Rescue(now); const on=v3Want()&&v3Init();
  if(V3.r) V3.r.domElement.style.display=on?'block':'none';
  if(!on){ render2D(now); return; }
  render3D(now); };
/* in 3D the camera may look at any point of the map (the 2D limits keep a whole screen of map in view) */
const clampCam2D=clampCam;
clampCam=function(){ if(!v3Active()) return clampCam2D(); const W=G.map.w*TILE, H=G.map.h*TILE, vh=ui.vh-ui.hudH;
  G.cam.x=clamp(G.cam.x,-ui.vw/2,W-ui.vw/2); G.cam.y=clamp(G.cam.y,-vh/2,H-vh/2); };
/* edge scroll and arrow keys move along the turned camera */
const updateCamera2D=updateCamera;
updateCamera=function(dt){ if(!v3Active()||!V3.yawR||!G||!(ui.mode==='game'||ui.mode==='end'&&afterDefeat())) return updateCamera2D(dt);
  let vx=0, vy=0; const sp=760*dt;
  if(ui.keys.ArrowLeft) vx-=sp; if(ui.keys.ArrowRight) vx+=sp; if(ui.keys.ArrowUp) vy-=sp; if(ui.keys.ArrowDown) vy+=sp;
  { const e=edgeScroll(dt,V3.rot), es=EDGE.speed*dt; vx+=e.x*es; vy+=e.y*es; }   /* calm edge scrolling, as in 2D (EDGE in 20-input.js) */
  if(!vx&&!vy){ const t=EDGE_ST.t; updateCamera2D(dt); EDGE_ST.t=t; return; }   /* the 2D path must not count the edge time twice */
  const a=V3.yawR; stopFollow(); G.cam.x+=vx*Math.cos(a)+vy*Math.sin(a); G.cam.y+=-vx*Math.sin(a)+vy*Math.cos(a); clampCam();
  const w=toWorld(ui.mouse.x,ui.mouse.y); ui.mouse.wx=w.x; ui.mouse.wy=w.y; };
const toWorld2D=toWorld;
toWorld=function(sx,sy){ if(!v3Active()||!V3.hv) return toWorld2D(sx,sy); return v3Pick(sx,sy,!ui.placing); };
/* mouse → map: first a soldier, creature or building under the cursor, else where the ray meets the ground (rock tops included) */
function v3Pick(sx,sy,ents){
  const nd=new THREE.Vector2(sx/V3.w*2-1,-(sy/V3.h)*2+1); V3.ray.setFromCamera(nd,V3.cam);
  if(ents){ const roots=[]; for(const g of V3.objs.values()) if(g.visible&&!(g.userData.ent.def&&g.userData.ent.def.ground&&!g.userData.ent.def.mend)&&!g.userData.wreck) roots.push(g);   /* the big wreck is scenery: a click on it goes to the ground below */
    const hit=V3.ray.intersectObjects(roots,true)[0]; if(hit){ let o=hit.object; while(o&&!o.userData.ent) o=o.parent; if(o&&!o.userData.ent.dead) return { x:Math.round(o.userData.ent.x), y:Math.round(o.userData.ent.y) }; } }
  const O=V3.ray.ray.origin, D=V3.ray.ray.direction; let a=0, b=-1;
  for(let t=0;t<260;t+=0.2){ const x=O.x+D.x*t, y=O.y+D.y*t, z=O.z+D.z*t; if(y<=v3H(x,z)){ b=t; break; } a=t; }
  if(b<0){ const t=D.y<0?-O.y/D.y:0; return { x:Math.round((O.x+D.x*t)*TILE), y:Math.round((O.z+D.z*t)*TILE) }; }
  for(let k=0;k<10;k++){ const m=(a+b)/2, y=O.y+D.y*m; if(y<=v3H(O.x+D.x*m,O.z+D.z*m)) b=m; else a=m; }
  return { x:Math.round((O.x+D.x*b)*TILE), y:Math.round((O.z+D.z*b)*TILE) }; }
/* middle mouse in 3D turns and tilts the camera (in 2D it pans, as before) */
window.addEventListener('pointerdown',e=>{ if(!v3Active()||e.button!==1||e.target!==cv) return; e.preventDefault(); e.stopPropagation(); V3.rot={ x:e.clientX, y:e.clientY, yaw:V3.yaw, pitch:VIEW3D.pitch }; },true);
window.addEventListener('pointermove',e=>{ const r=V3.rot; if(!r) return; V3.yaw=r.yaw-(e.clientX-r.x)*VIEW3D.turnSpeed; V3.yawR=V3.yaw*Math.PI/180; VIEW3D.pitch=clamp(r.pitch+(e.clientY-r.y)*VIEW3D.tiltSpeed,VIEW3D.minPitch,VIEW3D.maxPitch); });
/* box select and right-drag facing in 3D (these run before the 2D handler, which then finds nothing left to do) */
window.addEventListener('pointerup',e=>{ if(V3.rot){ V3.rot=null; return; } if(!v3Active()||!G||ui.mode!=='game') return;
  const r=ui.rdrag; if(r&&Math.hypot(r.x1-r.x0,r.y1-r.y0)>18){ ui.rdrag=null; const a=toWorld(r.x0,r.y0), b=toWorld(r.x1,r.y1); moveFacing(r.wx,r.wy,Math.atan2(b.y-a.y,b.x-a.x)); return; }
  const d=ui.drag; if(!d||!d.box||d.touch) return; ui.drag=null;
  const x0=Math.min(d.x0,d.x1), x1=Math.max(d.x0,d.x1), y0=Math.min(d.y0,d.y1), y1=Math.max(d.y0,d.y1);
  const inBox=G.ents.filter(en=>{ if(en.dead||en.faction!==G.side) return false; const g=V3.objs.get(en), p=v3Screen(en.x,en.y,g?(g.userData.top||1)*0.5:0.4); return p.ok&&p.x>=x0&&p.x<=x1&&p.y>=y0&&p.y<=y1; });
  const units=inBox.filter(en=>en.kind==='unit'); selectEntities(units.length?units:inBox.filter(en=>en.kind==='building').slice(0,1),d.shift); },true);
cv.addEventListener('wheel',e=>{ if(!v3Active()) return; e.preventDefault(); VIEW3D.dist=clamp(VIEW3D.dist*(e.deltaY>0?1.1:1/1.1),VIEW3D.minDist,VIEW3D.maxDist); store.set('hc-dist3d',VIEW3D.dist); },{ passive:false });
window.addEventListener('keydown',e=>{ if(e.key==='F3'){ e.preventDefault(); if(ui.mode==='game'||ui.mode==='pause') toggleView3D(); }
  else if(e.key==='Home'&&v3Active()){ e.preventDefault(); V3.yaw=0; VIEW3D.pitch=56; } });
{ const b=$('#btn-view'); if(b) b.addEventListener('click',toggleView3D);
  const l=$('#btn-turn-l'), r=$('#btn-turn-r'); if(l) l.addEventListener('click',()=>turnView3D(-90)); if(r) r.addEventListener('click',()=>turnView3D(90)); v3Label(); }
