'use strict';
/* ---------- 3D: the colonists' furniture (Dec 2026) and the hypha over it ----------
   The pieces themselves are the lines in js/content/maps/_furniture.js (FURNITURE); here the kit K makes three.js shapes of them.
   Built from v3KitBuild (33g) for every piece in m.struct.furn: what stands still goes into the bag with the walls (one mesh per material on the
   whole map), what moves (found by running the piece's own K.tick lines a few times) stays its own model.
   v3Fogify(m,false,3): the material of furniture: rust, stains, worn edges and moon dust by place, so no two pieces are the same, and the hypha
   that climbs it from the floor beside it (V3_FURN_GLSL in this file). 4: a thread or mushroom on it, only as far as the hypha reaches. 5: the film.
   The film: a skin stretched over a piece like a tent (its heights are measured on the model, then the skin is let down over them), with holes.
   All of it follows G.creep through the fog texture, like the hypha on the walls: it grows, withers and burns away with the hypha on the ground. */
const FURN3D = {
  wear:1,                                                       /* how weathered: 0 = new, 1 = as proposed */
  skin:0.62, film:0.6, threads:2.2, reach:1.05,                 /* the hypha over it: how solid the skin on the piece, how solid the film, threads per tile of width, how high it climbs */
  lights:2, near:12 };                                          /* lamps and screens that light up their surroundings: at most so many at once, within so many tiles of the middle of the view */
const V3_FURN_GLSL=`
uniform float v3WallM; uniform vec2 v3Old; uniform vec4 v3Furn; varying vec3 v3Fn; varying vec2 v3Fu;
float v3fC(vec2 p){ return texture2D(v3Fog,p/v3Size).r; }
float v3FuCr(vec2 p){ float c=v3fC(p); c=max(c,max(max(v3fC(p+vec2(0.9,0.0)),v3fC(p-vec2(0.9,0.0))),max(v3fC(p+vec2(0.0,0.9)),v3fC(p-vec2(0.0,0.9))))); c=max(c,0.9*max(max(v3fC(p+vec2(1.5,0.0)),v3fC(p-vec2(1.5,0.0))),max(v3fC(p+vec2(0.0,1.5)),v3fC(p-vec2(0.0,1.5))))); return c*v3WallM; }
vec3 v3FuSkin(vec3 col,vec3 w,vec3 n){ float g=v3FuCr(w.xz); if(g<0.03) return col; vec3 b=abs(n);
  vec2 q=b.y>0.55?w.xz:b.x>b.z?vec2(w.z,w.y+3.0):vec2(w.x,w.y+3.0);
  float e=(g*(1.1+1.5*v3fbm(vec2((w.x+w.z)*1.5,5.0))))*v3Furn.w-w.y*0.95+(v3fbm(q*3.2)-0.47)*0.8; float m=smoothstep(0.0,0.4,e); if(m<=0.0) return col;
  float lum=dot(col,vec3(0.3,0.5,0.2)), f=v3fbm(q*3.5), crack=smoothstep(0.06,0.0,abs(v3fbm(q*2.4+3.1)-0.5)), vl=smoothstep(0.035,0.0,abs(v3fbm(q*5.0+7.7)-0.5));
  vec3 c=mix(vec3(0.16,0.09,0.18),vec3(0.36,0.22,0.36),f); c=mix(c,vec3(0.05,0.02,0.06),crack*0.8); c=mix(c,vec3(0.6,0.34,0.66),vl*0.8); c*=0.35+1.35*lum;
  float pul=pow(max(0.0,sin(w.y*3.2+(w.x+w.z)*1.7-v3Time*1.6)),12.0)*vl, thin=smoothstep(0.34,0.6,v3fbm(q*1.7+13.0));
  return mix(col,c,m*v3Furn.x*mix(1.0,0.35,thin))+vec3(0.12,0.6,0.28)*pul*m*0.6; }
`;
const V3_FURN_MAP=`#include <map_fragment>
 #if V3_FURN == 3
 if(v3Old.y>0.0){ vec3 n=normalize(v3Fn), b=abs(n); vec2 q=b.y>0.6?v3W.xz:b.x>b.z?v3W.zy:v3W.xy; vec3 c=diffuseColor.rgb; float l=dot(c,vec3(0.3,0.55,0.15));
  c=mix(c,l*vec3(1.0,0.93,0.8),0.3)*0.86; c*=0.62+0.62*v3fbm(q*3.0+4.0);                                       /* faded, stained */
  float run=b.y<0.6?smoothstep(0.5,0.75,v3vn(vec2(q.x*16.0,q.y*1.3)))*smoothstep(0.35,0.7,v3fbm(q*vec2(3.0,1.0))):0.0; c*=1.0-0.45*run;   /* streaks running down */
  vec2 gx=dFdx(v3Fu), gy=dFdy(v3Fu); float wp=length(dFdx(v3W))+length(dFdy(v3W)); vec2 ed=min(v3Fu,1.0-v3Fu)/max(abs(gx)+abs(gy),vec2(1e-6))*wp;   /* from the edge of a face, in tiles */
  float nz=v3fbm(q*11.0), edge=smoothstep(0.05,0.0,min(ed.x,ed.y)-nz*0.045+0.012), ru=smoothstep(0.55,0.64,v3fbm(q*4.2+20.0)+edge*0.13+run*0.06);
  c=mix(c,mix(vec3(0.17,0.075,0.035),vec3(0.42,0.2,0.085),v3fbm(q*19.0)),ru*v3Old.x); c=mix(c,c*0.45+0.05,edge*(1.0-ru)*0.75);   /* rust, worn edges */
  c*=mix(0.5,1.0,smoothstep(0.0,0.35,v3W.y+0.12*nz));                                                         /* grime by the floor */
  float du=n.y>0.35?smoothstep(0.3,0.8,n.y)*(0.42+0.7*smoothstep(0.34,0.66,v3fbm(v3W.xz*3.5+2.0))):0.1*nz;    /* moon dust on whatever faces up */
  c=mix(c,vec3(0.36,0.335,0.31)*(0.75+0.5*nz),clamp(du,0.0,0.94)*v3Old.y); diffuseColor.rgb=mix(diffuseColor.rgb,c,v3Old.y);
  if(diffuseColor.a<0.95) diffuseColor.a=min(0.95,diffuseColor.a+v3Old.y*(0.34*smoothstep(0.42,0.7,v3fbm(q*4.0))+0.25*smoothstep(0.45,0.0,v3W.y-0.3)*nz)); }
 diffuseColor.rgb=v3FuSkin(diffuseColor.rgb,v3W,normalize(v3Fn));
 #elif V3_FURN == 4
 { float g=v3FuCr(v3W.xz), e=g*(1.0+1.6*v3fbm(vec2((v3W.x+v3W.z)*1.3,5.0)))*v3Furn.w-v3W.y*0.85; if(g<0.03||e<0.0) discard;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.3,1.0,0.5),0.6*pow(max(0.0,sin(v3W.y*3.2+(v3W.x+v3W.z)*1.7-v3Time*1.6)),10.0)); }
 #else
 { float g=v3FuCr(v3W.xz), reach=g*2.4*v3Furn.w-v3W.y*1.15-0.25+(v3fbm(v3W.xz*2.6+v3W.y*1.5)-0.5)*1.1, m=smoothstep(0.0,0.35,reach); if(g<0.03||m<=0.01) discard; float gp=v3Fu.x;
   vec2 q=v3W.xz*2.4+vec2(v3W.y*1.1,-v3W.y*0.7); float n=v3fbm(q*1.4+3.0), web=smoothstep(0.05,0.0,abs(v3fbm(q*1.5)-0.5)), web2=smoothstep(0.03,0.0,abs(v3fbm(q*3.1+9.0)-0.5));
   float hole=smoothstep(0.43,0.54,n+0.18*(reach-0.9)), a=mix(0.04,0.6,gp)*hole; a=max(a,web*mix(0.4,1.0,gp)); a=max(a,web2*0.5*hole);
   vec3 c=mix(vec3(0.24,0.13,0.27),vec3(0.46,0.3,0.46),n); c=mix(c,vec3(0.6,0.38,0.63),max(web,web2*0.6)); diffuseColor=vec4(c,a*m*v3Furn.y); }
 #endif`;
/* ---- the materials, made once ---- */
const FUM={};
function furnMats(){ if(FUM.ok) return FUM; k3Mats(); const L=o=>new THREE.MeshLambertMaterial(o), P=o=>new THREE.MeshPhongMaterial({shininess:50,specular:'#30363c',...o}), F=(m,rust=0,old=1)=>{ m.userData.fu=new THREE.Vector2(rust,old); m.userData.old=old; return v3Fogify(m,false,3); };
  const tex=(c,rust=0.25)=>k3Tex(c,rust,0.3), pic=(w,h,draw)=>{ const [c,x]=pxCtx(w,h,true); draw(x,w,h); return new THREE.CanvasTexture(c); }, scr=draw=>v3Fogify(new THREE.MeshBasicMaterial({map:pic(128,80,(x,w,h)=>{ x.fillStyle='#04120d'; x.fillRect(0,0,w,h); draw(x,w,h); })})), lamp=c=>v3Fogify(new THREE.MeshBasicMaterial({color:c}));
  Object.assign(FUM,{ ok:true, white:F(P({map:tex('#c9ced1')}),0.75), enamel:F(P({map:tex('#aeb6ba',0.5)}),0.9), steel:F(P({map:tex('#7d8790',0.4)}),1), dark:F(L({map:tex('#3a4048',0.3)}),0.9), black:F(P({color:'#15181c'})), rub:F(L({color:'#22262b'})), orange:F(L({map:tex('#c07a2c',0.5)}),0.8), blue:F(L({map:tex('#4c6079',0.2)}),0.9), green:F(L({map:tex('#5f7458',0.4)}),0.8), red:F(L({color:'#a8322b'}),0.6),
    cloth:F(L({map:tex('#6f7a6c',0)})), mat:F(L({map:tex('#a7a08f',0)})), skin:F(L({color:'#7d6a4c'})), paper:F(L({color:'#d9d4c4',side:THREE.DoubleSide})), soil:F(L({color:'#3b2d22',flatShading:true})), leafD:F(L({color:'#6d6236',side:THREE.DoubleSide})), leaf:F(L({color:'#5c8443',side:THREE.DoubleSide}),0,0.15), myc:F(P({color:'#5b3570',shininess:80}),0,0.15), bone:F(L({color:'#cfc6b0',flatShading:true})), ice:F(L({color:'#dff3fb',emissive:'#355a68',flatShading:true}),0,0.35), dust:F(L({color:'#524e50'})), haz:F(L({map:k3Hazard()}),0.7),
    glass:F(new THREE.MeshPhongMaterial({color:'#bfe4ee',transparent:true,opacity:0.2,side:THREE.DoubleSide,shininess:120,specular:'#8a9296',depthWrite:false})), liq:F(new THREE.MeshPhongMaterial({color:'#58d98a',emissive:'#1d7a48',transparent:true,opacity:0.42,depthWrite:false}),0,0.35),
    lampG:lamp('#8cffb4'), lampP:lamp('#d58cff'), lampW:lamp('#eaf6ff'), lampR:lamp('#ff4a36'), lampA:lamp('#ffb050'),
    s1:scr((x,w,h)=>{ x.strokeStyle='#5fe3a0'; x.beginPath(); for(let i=0;i<w;i++) x.lineTo(i,h/2+Math.sin(i*0.2)*10*Math.sin(i*0.05)); x.stroke(); x.fillStyle='#5fe3a0'; for(let i=0;i<5;i++) x.fillRect(8,6+i*5,20+hash2(i,1,1)*50,2); }),
    s2:scr((x,w,h)=>{ x.strokeStyle='#d58cff'; for(let i=0;i<7;i++){ x.beginPath(); let a=i*0.9,X=w/2,Y=h/2; x.moveTo(X,Y); for(let j=0;j<8;j++){ a+=(hash2(i,j,2)-0.5); X+=Math.cos(a)*7; Y+=Math.sin(a)*5; x.lineTo(X,Y); } x.stroke(); } x.fillStyle='#ffb050'; x.fillRect(6,h-10,60,3); }),
    draw:F(L({side:THREE.DoubleSide,map:pic(128,96,x=>{ x.fillStyle='#e8e2d0'; x.fillRect(0,0,128,96); x.lineWidth=4; x.strokeStyle='#4c79b8'; x.beginPath(); x.arc(96,24,14,0,7); x.stroke(); x.strokeStyle='#c07a2c'; x.strokeRect(18,50,34,26); x.beginPath(); x.moveTo(14,50); x.lineTo(35,30); x.lineTo(56,50); x.stroke(); x.strokeStyle='#3f7d45'; for(const X of [72,88]){ x.beginPath(); x.arc(X,56,5,0,7); x.moveTo(X,61); x.lineTo(X,76); x.stroke(); } })})),
    crack:v3Fogify(L({transparent:true,depthWrite:false,side:THREE.DoubleSide,map:pic(256,160,x=>{ x.strokeStyle='rgba(235,245,250,.85)'; for(let i=0;i<13;i++){ let a=i/13*6.28,X=150,Y=70; x.lineWidth=0.6+hash2(i,1,3)*1.6; x.beginPath(); x.moveTo(X,Y); for(let j=0;j<9;j++){ a+=(hash2(i,j,4)-0.5)*0.7; X+=Math.cos(a)*17; Y+=Math.sin(a)*17; x.lineTo(X,Y); } x.stroke(); } x.fillStyle='rgba(8,8,10,.9)'; x.beginPath(); x.moveTo(140,62); x.lineTo(160,56); x.lineTo(172,78); x.lineTo(150,90); x.fill(); })})),
    board:F(new THREE.MeshPhongMaterial({transparent:true,side:THREE.DoubleSide,shininess:100,specular:'#555c60',depthWrite:false,map:pic(512,300,x=>{ x.fillStyle='rgba(150,190,205,.28)'; x.fillRect(0,0,512,300); x.strokeStyle='#eafaff'; x.fillStyle='#eafaff'; x.lineWidth=3; x.beginPath(); x.arc(120,150,46,0,7); x.stroke();   /* Maas's last notes; a corner is gone */
      for(let i=0;i<11;i++){ let a=i/11*6.28,X=120+Math.cos(a)*46,Y=150+Math.sin(a)*46; x.beginPath(); x.moveTo(X,Y); for(let j=0;j<5;j++){ a+=(hash2(i,j,4)-0.5)*0.9; X+=Math.cos(a)*12; Y+=Math.sin(a)*10; x.lineTo(X,Y); } x.stroke(); }
      x.font='700 24px "Chakra Petch",sans-serif'; ['IT LISTENS','host > 40 min','heat? NO. light?','block C: lost'].forEach((t,i)=>x.fillText(t,255,60+i*44)); x.strokeStyle='#ff6a55'; x.lineWidth=5; x.beginPath(); x.ellipse(318,52,82,26,-0.05,0,7); x.stroke();
      x.lineWidth=1.2; x.strokeStyle='rgba(240,250,255,.8)'; for(let i=0;i<7;i++){ x.beginPath(); x.moveTo(470-i*9,215+i*10); let X=470-i*9,Y=215+i*10; for(let j=0;j<8;j++){ X-=20+hash2(i,j,7)*22; Y+=(hash2(i,j,8)-0.62)*34; x.lineTo(X,Y); } x.stroke(); }
      x.globalCompositeOperation='destination-out'; x.fillStyle='#000'; x.beginPath(); x.moveTo(512,150); x.lineTo(470,205); x.lineTo(430,212); x.lineTo(392,300); x.lineTo(512,300); x.fill(); })}),0,0.6),
    drift:v3Fogify(L({color:'#6a645d',map:pic(64,64,x=>{ const g=x.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,'rgba(255,255,255,.9)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,64,64); }),transparent:true,depthWrite:false,opacity:0.8,polygonOffset:true,polygonOffsetFactor:-1})), rubble:F(L({color:'#5f5b58',flatShading:true})),
    dRed:F(P({map:tex('#a3402c',0.6)}),0.9), dBlue:F(P({map:tex('#3f6a8c',0.6)}),0.9), dYel:F(P({map:tex('#c79a2c',0.6)}),0.9), dGrn:F(P({map:tex('#5d7a4c',0.6)}),0.9), cont:F(P({map:tex('#8c4f34',0.8)}),0.9), tarp:F(L({color:'#5b6650',side:THREE.DoubleSide})), wood:F(L({color:'#7c6347'}),0,0.8), copper:F(P({color:'#b06a35'}),0.2,0.5), hole:v3Fogify(new THREE.MeshBasicMaterial({color:'#070809'})), frost:F(P({map:tex('#cfdde2',0.2)}),0.3,0.5),
    flame:v3Fogify(new THREE.MeshBasicMaterial({color:'#ff8a2a',transparent:true,opacity:0.6,depthWrite:false,blending:THREE.AdditiveBlending})), flameHot:v3Fogify(new THREE.MeshBasicMaterial({color:'#ffd27a',transparent:true,opacity:0.75,depthWrite:false,blending:THREE.AdditiveBlending})), dropM:v3Fogify(new THREE.MeshPhongMaterial({color:'#14121c',shininess:120})), ringM:v3Fogify(new THREE.MeshBasicMaterial({color:'#8d93b8',transparent:true,opacity:0.5,depthWrite:false})),
    oil:v3Fogify(new THREE.MeshPhongMaterial({transparent:true,depthWrite:false,shininess:160,specular:'#8f9ac0',polygonOffset:true,polygonOffsetFactor:-2,map:pic(256,256,x=>{ const im=x.createImageData(256,256), n=(a,b)=>{ const i=Math.floor(a),j=Math.floor(b),f=a-i,g=b-j,u=f*f*(3-2*f),v=g*g*(3-2*g); return (hash2(i,j,3)*(1-u)+hash2(i+1,j,3)*u)*(1-v)+(hash2(i,j+1,3)*(1-u)+hash2(i+1,j+1,3)*u)*v; };   /* a pool with a ragged edge and a dull shine */
      for(let j=0;j<256;j++) for(let i=0;i<256;i++){ const dx=(i-128)/128, dy=(j-128)/128, a=Math.atan2(dy,dx), r=Math.hypot(dx,dy)+0.45*(n(3+Math.cos(a)*1.7,3+Math.sin(a)*1.7)-0.5)+0.12*(n(i/16,j/16)-0.5), k=clamp((0.72-r)*14,0,1), s=n(i/22+9,j/30), q=(j*256+i)*4; im.data[q]=14+26*s*s; im.data[q+1]=13+16*s*s; im.data[q+2]=20+34*s*s; im.data[q+3]=235*k; } x.putImageData(im,0,0); })})),
    thread:v3Fogify(P({color:'#5e3a6c',shininess:30}),false,4), cap:v3Fogify(P({color:'#b79bb8',shininess:30}),false,4), film:v3Fogify(new THREE.MeshPhongMaterial({color:'#ffffff',transparent:true,side:THREE.DoubleSide,depthWrite:false,shininess:25,specular:'#2e2536'}),false,5) });
  for(const k of ['thread','cap','film','oil','flame','flameHot','ringM']) FUM[k].userData.noShadow=true; return FUM; }
/* ---- the kit: the shapes of a piece as three.js meshes in a group ---- */
function furnKit3(s){ const M=furnMats(), root=new THREE.Group(), T=[], lights=[], mists=[], jets=[];
  const add=(k,h,g,m,x,y,z,rx=0,ry=0,rz=0,par)=>{ const o=new THREE.Mesh(g,m); o.k=k; o.h=h; o.position.set(x,y,z); o.rotation.set(rx,ry,rz); (par||root).add(o); return o; };
  const K={ M, root, T, lights, mists, jets, tick:f=>T.push(f), grp:(x,y,z,ry=0,rx=0,rz=0)=>{ const g=new THREE.Group(); g.position.set(x,y,z); g.rotation.set(rx,ry,rz); root.add(g); return g; }, sub:g=>{ const o=new THREE.Group(); g.add(o); return o; },
    box:(m,w,h,d,x,y,z,o={})=>add('box',h,new THREE.BoxGeometry(w,h,d),m,x,y,z,o.rx,o.ry,o.rz,o.p), cyl:(m,r,h,x,y,z,o={})=>add('cyl',h,new THREE.CylinderGeometry(o.r2??r,r,h,o.n||14,1,!!o.open),m,x,y,z,o.rx,o.ry,o.rz,o.p), ball:(m,r,x,y,z,o={})=>{ const b=add('ball',r*2,new THREE.SphereGeometry(r,o.n||12,o.n?Math.max(4,o.n-1):8),m,x,y,z,0,0,0,o.p); if(o.s) b.scale.set(...o.s); return b; },
    tube:(m,pts,r,o={})=>add('tube',0,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),o.n||Math.max(6,pts.length*3),r,o.k||6,false),m,0,0,0,0,0,0,o.p), plane:(m,w,h,x,y,z,o={})=>add('plane',h,new THREE.PlaneGeometry(w,h),m,x,y,z,o.rx,o.ry,o.rz,o.p), sten:(t,c)=>k3Stencil(t,c),
    tet:(r,m,x,y,z,rx,ry,rz,p)=>add('tet',r,new THREE.TetrahedronGeometry(r),m,x,y,z,rx,ry,rz,p), dode:(r,m,x,y,z,rx,ry,rz,p)=>add('dode',r,new THREE.DodecahedronGeometry(r),m,x,y,z,rx,ry,rz,p), torus:(R,r,m,x,y,z)=>add('torus',r,new THREE.TorusGeometry(R,r,8,18),m,x,y,z), cone:(r,h,m,x,y,z,rx,ry,rz,p)=>add('cone',h,new THREE.ConeGeometry(r,h,14),m,x,y,z,rx,ry,rz,p),
    shell:(m,r,h,x,y,z)=>{ const g=new THREE.CylinderGeometry(r,r,h,28,1,true), p=g.attributes.position; for(let j=0;j<p.count;j++) if(p.getY(j)>0) p.setY(j,h/2-0.42*hash2(j%28,3,3)); g.computeVertexNormals(); return add('shell',h,g,m,x,y,z); },
    leaf:(m,h,live,x,y,z,ry)=>{ const g=new THREE.PlaneGeometry(0.045,h,1,3), p=g.attributes.position; for(let q=0;q<p.count;q++){ const v=(p.getY(q)+h/2)/h; p.setXYZ(q,p.getX(q)*(1-v*0.7),v*h*(live?1:0.7),v*v*h*(live?0.5:1.1)); } g.computeVertexNormals(); return add('leaf',h,g,m,x,y,z,0,ry,0); },
    glow:(c,i)=>{ const m=new THREE.MeshPhongMaterial({color:c,emissive:c,emissiveIntensity:i}); m.userData.own=1; return v3Fogify(m); }, lamp:c=>{ const m=new THREE.MeshBasicMaterial({color:c}); m.userData.own=1; return v3Fogify(m); },
    canvas:(w,h)=>{ const [c,x]=pxCtx(w,h,true), t=new THREE.CanvasTexture(c), m=v3Fogify(new THREE.MeshBasicMaterial({map:t})); m.userData.own=1; return { m, x, done(){ t.needsUpdate=true; } }; },
    mist:(x,y,z,col)=>mists.push({x,y,z,col,acc:0}), light:(c,i,d,x,y,z)=>{ const l={c,i,d,x,y,z,intensity:i}; lights.push(l); return l; },
    slick:(x,z,w,d,ry=0)=>add('slick',0,new THREE.PlaneGeometry(w,d),M.oil,x,0.012,z,-Math.PI/2,0,ry),
    /* a sheet that waves: f(u,v,t) gives the place of the point (u,v) of a w × d sheet */
    cloth:(m,w,d,x,y,z,f)=>{ const g=new THREE.PlaneGeometry(w,d,14,13), p=g.attributes.position, B=Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i)]), o=add('cloth',0.9,g,m,x,y,z), run=t=>{ B.forEach((b,i)=>p.setXYZ(i,...f(b[0],b[1],t))); p.needsUpdate=true; g.computeVertexNormals(); }; o.mv=true; run(0); T.push(run); },
    /* what drips, burns, sparks (small shapes on the clock) and steams (puffs from v3FurnFx) */
    fx:(k,x,y,z,o={})=>{ const mv=q=>{ q.mv=true; return q; };
      if(k==='drip'){ const b=mv(K.ball(M.dropM,0.017,x,y,z,{n:7})), r=mv(add('ring',0,new THREE.RingGeometry(0.8,1,20),M.ringM,x,0.018,z,-Math.PI/2)); T.push(t=>{ const q=(t/o.every)%1, f=q<0.6?0:Math.min(1,(q-0.6)/0.22), w=Math.max(0,(q-0.82)/0.18); b.position.y=y-f*f*(y-0.02); b.scale.set(1,q<0.6?0.3+q*1.4:1.3,1); b.visible=q<0.82; r.visible=w>0; r.scale.setScalar(0.02+w*0.13); }); }
      else if(k==='fire'){ const L=[]; for(let i=0;i<11;i++) L.push(mv(add('flame',0,new THREE.ConeGeometry(0.5,1,7,1,true),i%3?M.flame:M.flameHot,x,y,z))); T.push(t=>L.forEach((q,i)=>{ const h=(t*(0.9+0.5*hash2(i,1,61))+i/11)%1, w=(1-h)*o.s*0.3; q.position.set(x+Math.sin(i*2.4+t*3)*w*0.6,y+h*o.s*(i%3?1:0.6),z+Math.cos(i*1.9+t*2.3)*w*0.6); q.scale.set(o.s*0.34*(1-h)*Math.min(1,h*6+0.2),o.s*0.75*(1-h*0.6),o.s*0.34*(1-h)*Math.min(1,h*6+0.2)); q.rotation.set(0.15*Math.sin(t*5+i),t+i,0.15*Math.cos(t*4+i*2)); }));
        const E=[]; for(let i=0;i<6;i++) E.push(mv(K.ball(M.lampA,0.009,x,y,z,{n:5}))); T.push(t=>E.forEach((q,i)=>{ const h=(t*(0.35+0.3*hash2(i,2,61))+hash2(i,3,61))%1; q.position.set(x+Math.sin(i*3+h*5)*0.16*(0.4+h),y+h*1.3,z+Math.cos(i*2+h*4)*0.16*(0.4+h)); q.visible=h<0.85; })); jets.push({x,y:y+o.s*0.7,z,dx:0,dz:0,col:'#1c1a1c',sz:0.3,rise:0.9,rate:4,acc:0}); }
      else if(k==='sparks'){ const L=[], l=K.light('#bfe0ff',0,2.2,x,y+0.2,z+0.45); for(let i=0;i<8;i++) L.push(mv(K.ball(M.lampW,0.009,x,y,z,{n:5}))); T.push(t=>{ const c=Math.floor(t/o.every), q=(t/o.every)%1*o.every/0.6, on=q<1; l.intensity=on&&q<0.35?1.6*(hash2(Math.floor(t*30),c,63)>0.4?1:0.15):0; L.forEach((s,i)=>{ s.visible=on; const a=hash2(i,c,64)*6.28, v=0.25+0.5*hash2(i,c,65); s.position.set(x+Math.cos(a)*v*q*0.7,Math.max(0.015,y+v*q*0.9-1.5*q*q*0.75),z+Math.sin(a)*v*q*0.7); }); }); }
      else jets.push({x,y,z,rate:5,acc:0,...o}); },
    kids:f=>root.children.filter(o=>o.isMesh&&f(o)), groups:()=>root.children.filter(o=>o.isGroup),
    tilt:(ok,px,py,a)=>{ const c=Math.cos(a), n=Math.sin(a), R=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),a); for(const o of [...root.children]) if(ok(o)){ const x=o.position.x-px, y=o.position.y-py; o.position.x=px+x*c-y*n; o.position.y=py+x*n+y*c; o.quaternion.premultiply(R); } } };
  return furnKit(K,s); }
/* a piece round (0,0,0), aged: nothing stands quite straight, grit on and round it, dust blown up against its foot */
function furnModel(f){ const D=FURNITURE[f.k], s=Object.keys(FURNITURE).indexOf(f.k), K=furnKit3(s), M=K.M, q=f.x*7+f.y*13; D.make(K);
  K.root.children.forEach((o,i)=>{ if(o.k!=='box') return; const p=o.geometry.parameters, k=Math.max(p.width,p.height,p.depth)>0.9?0.006:0.035; o.rotation.x+=(hash2(i,q,51)-0.5)*k; o.rotation.y+=(hash2(i,q,52)-0.5)*k*1.6; o.rotation.z+=(hash2(i,q,53)-0.5)*k; });
  const b=new THREE.Box3().setFromObject(K.root); D.old(K); const w=b.max.x-b.min.x, d=b.max.z-b.min.z;
  if(f.k!=='play') for(let i=0;i<10;i++){ const u=hash2(i,q,61), e=i%4, o=K.plane(M.drift,1,1,e<2?b.min.x+w*u:e===2?b.min.x-0.02:b.max.x+0.02,0.006+i*0.0012,e===0?b.max.z+0.02:e===1?b.min.z:b.min.z+d*u,{rx:-Math.PI/2,rz:u*6}); o.scale.set(0.7+0.7*hash2(i,q,62),0.45+0.4*hash2(i,q,64),1); }
  for(let i=0;i<22;i++){ const r=0.012+0.03*Math.pow(hash2(i,q,71),2); K.tet(r*1.4,i%4?M.rubble:M.enamel,b.min.x-0.2+(w+0.4)*hash2(i,q,72),r*0.5,b.min.z-0.1+(d+0.4)*hash2(i,q,73),i,i*2,i*3); }
  const g=new THREE.Group(), o=D.o||[0,0]; g.add(K.root); K.root.position.set(o[0],0,o[1]); K.root.scale.setScalar(D.s||1); g.rotation.y=-f.r*Math.PI/2; g.position.set(f.cx,0,f.cz); K.g=g; return K; }

/* ---- how high the piece is, measured on its triangles; the film let down over it; threads across it. (x,z) = the map ---- */
function furnFilm(f,tris){ const Q=14, W=Math.ceil((f.w+1.6)*Q), H=Math.ceil((f.h+1.6)*Q), x0=f.cx-W/2/Q, z0=f.cz-H/2/Q, h=new Float32Array(W*H);
  for(const A of tris) for(let i=0;i+8<A.length;i+=9){ const ax=(A[i]-x0)*Q-0.5, az=(A[i+2]-z0)*Q-0.5, bx=(A[i+3]-x0)*Q-0.5, bz=(A[i+5]-z0)*Q-0.5, cx=(A[i+6]-x0)*Q-0.5, cz=(A[i+8]-z0)*Q-0.5, de=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz); if(Math.abs(de)<1e-6) continue;
    const X0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))), X1=Math.min(W-1,Math.floor(Math.max(ax,bx,cx))), Y0=Math.max(0,Math.ceil(Math.min(az,bz,cz))), Y1=Math.min(H-1,Math.floor(Math.max(az,bz,cz)));
    for(let Y=Y0;Y<=Y1;Y++) for(let X=X0;X<=X1;X++){ const u=((bz-cz)*(X-cx)+(cx-bx)*(Y-cz))/de, v=((cz-az)*(X-cx)+(ax-cx)*(Y-cz))/de; if(u<0||v<0||u+v>1) continue; const y=u*A[i+1]+v*A[i+4]+(1-u-v)*A[i+7]; if(y>h[Y*W+X]) h[Y*W+X]=y; } }
  /* thin arms and cables hold up no tent: leave out what is smaller than three cells */
  const pass=(S,f0,start)=>{ const o=new Float32Array(W*H); for(let j=1;j<H-1;j++) for(let i=1;i<W-1;i++){ let m=start; for(let b=-1;b<2;b++) for(let a=-1;a<2;a++) m=f0(m,S[(j+b)*W+i+a]); o[j*W+i]=m; } return o; }, o=pass(pass(h,Math.min,9),Math.max,0);
  let F=o.slice(), N=new Float32Array(W*H); for(let k=0;k<38;k++){ for(let j=1;j<H-1;j++) for(let i=1;i<W-1;i++){ const p=j*W+i, v=(F[p-1]+F[p+1]+F[p-W]+F[p+W])/4-0.0095; N[p]=v>o[p]?v:o[p]; } [F,N]=[N,F]; }
  const own=new Set(f.room.map(c=>c.join())), free=(x,z)=>{ const X=Math.floor(x), Z=Math.floor(z); return own.has(X+','+Z)||TILE_DEF[tileAt(G.map,X,Z)].walk===1; };
  const P=[], U=[], I=[], id=new Int32Array(W*H).fill(-1), vt=p=>{ if(id[p]<0){ id[p]=P.length/3; const i=p%W, j=(p/W)|0; P.push(x0+(i+0.5)/Q,F[p]+0.014,z0+(j+0.5)/Q); U.push(clamp((F[p]-h[p])/0.12,0,1),0); } return id[p]; };
  for(let j=1;j<H-2;j++) for(let i=1;i<W-2;i++){ const p=j*W+i; if(Math.max(F[p],F[p+1],F[p+W],F[p+W+1])<0.012||!free(x0+(i+0.5)/Q,z0+(j+0.5)/Q)) continue; const a=vt(p), b=vt(p+W), c=vt(p+1), d=vt(p+W+1); I.push(a,b,c,c,b,d); }
  const at=(x,z)=>{ const i=clamp(Math.round((x-x0)*Q-0.5),0,W-1), j=clamp(Math.round((z-z0)*Q-0.5),0,H-1); return F[j*W+i]; }; let geo=null; if(I.length){ geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); geo.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); geo.setIndex(I); geo.computeVertexNormals(); }
  return { geo, at, free }; }
function furnThreads(B,f,F){ const M=furnMats(), H=hash2, n=Math.round(FURN3D.threads*Math.max(f.w,f.h)), s=f.x*31+f.y*17;
  for(let i=0;i<n;i++){ let a=(i+H(i,s,1))/n*6.283, x=f.cx+Math.cos(a)*(f.w/2+0.45), z=f.cz+Math.sin(a)*(f.h/2+0.45); const tx=f.cx+(H(i,s,2)-0.5)*f.w*0.7, tz=f.cz+(H(i,s,3)-0.5)*f.h*0.7; a=Math.atan2(tz-z,tx-x); const pts=[], len=Math.hypot(tx-x,tz-z)*(1.1+0.8*H(i,s,4)), r=0.009+0.022*Math.pow(H(i,s,5),2);
    for(let d=0;d<len;d+=0.14){ if(F.free(x,z)) pts.push([x,F.at(x,z)+0.012+r*0.4,z]); else if(pts.length) break; a+=(H(i,Math.round(d*9),s)-0.5)*0.7; x+=Math.cos(a)*0.14; z+=Math.sin(a)*0.14; }
    if(pts.length>2) k3wTube(B,M.thread,pts,r,pts.length*2,5);
    if(i%2===0&&pts.length>4){ const p=pts[pts.length-2]; for(let k=0;k<2;k++) B.add(FUM.capGeo||(FUM.capGeo=Object.assign(new THREE.SphereGeometry(1,7,3,0,Math.PI*2,0,Math.PI/2),{userData:{keep:true}})),M.cap,[p[0]+(H(i,k,s+7)-0.5)*0.16,p[1],p[2]+(H(k,i,s+8)-0.5)*0.16],[(H(i,k,9)-0.5)*0.8,0,(H(k,i,9)-0.5)*0.8],[0.03+0.03*H(i,k,s),0.025,0.03+0.03*H(i,k,s)]); } } }

/* ---- all the furniture of L (m.struct) into the kit's bag B and group grp ---- */
function furnBuild(B,L,grp){ const K0=V3.kit; K0.furn=[]; if(!L.furn||!L.furn.length) return; const M=furnMats(), hyp=V3.u.wallM.value>0&&!!G.map.tiles;   /* (Intel's little world has no tiles, and no hypha) */
   for(const k in M) if(M[k].isMaterial&&M[k].userData.fu) M[k].userData.fu.y=M[k].userData.old*FURN3D.wear; let FB=k3Bag();
  for(const f of L.furn){ const own=L.live&&FURNITURE[f.k].boom, BW=B, FW=FB, sh=own?new THREE.Group():null; if(own){ B=k3Bag(); FB=k3Bag(); }   /* what can blow up keeps its own meshes: they go when it goes */
    const K=furnModel(f), g=K.g, now=t=>{ for(const q of K.T) q(t); };
    /* which nodes move: run its clock and look */
    const all=[], base=new Map(), mv=new Set(); g.traverse(o=>all.push(o)); now(0); all.forEach(o=>{ o.updateMatrix(); base.set(o,o.matrix.clone()); }); for(const t of [0.4,1.3,2.9,4.1,7.7]){ now(t); for(const o of all){ o.updateMatrix(); if(o.mv||!o.matrix.equals(base.get(o))) mv.add(o); } } now(0);
    g.updateMatrixWorld(true); const moving=o=>{ for(;o&&o!==g;o=o.parent) if(mv.has(o)) return true; return false; }, gone=[], tris=[];
    for(const o of all){ if(!o.isMesh) continue; const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(); geo.applyMatrix4(o.matrixWorld); if(o.material!==M.drift&&!['tet','dode','tube','leaf','slick','flame','ring'].includes(o.k)) tris.push(geo.attributes.position.array);
      if(moving(o)){ o.castShadow=!o.material.transparent&&o.material.type!=='MeshBasicMaterial'; o.raycast=()=>{}; continue; } if(!B.by.has(o.material)) B.by.set(o.material,[]); B.by.get(o.material).push(geo); gone.push(o); }
    for(const o of gone) o.parent.remove(o); if(hyp){ const F=furnFilm(f,tris); if(F.geo){ if(!FB.by.has(M.film)) FB.by.set(M.film,[]); FB.by.get(M.film).push(F.geo.toNonIndexed()); } furnThreads(B,f,F); }
    g.position.y=k3H(f.cx,f.cz); if(mv.size) grp.add(g); const piece={ f, K, g, moves:mv.size>0 }; K0.furn.push(piece);
    if(own){ for(const m of B.by.keys()) if(m.type==='MeshBasicMaterial') m.userData.noShadow=true; k3Merge(B,sh); if(FB.by.size){ const n=sh.children.length; k3Merge(FB,sh); piece.film=sh.children[n]; piece.film.renderOrder=3; } grp.add(sh); piece.sh=sh; B=BW; FB=FW; } }
  for(const m of B.by.keys()) if(m.type==='MeshBasicMaterial') m.userData.noShadow=true;
  if(FB.by.size){ const n=grp.children.length; k3Merge(FB,grp); K0.film=grp.children[n]; K0.film.renderOrder=3; } }
/* the clock of the pieces round (x,z), all of them without it (Intel) */
function furnAnim(K,t,x,z){ for(const q of K.furn||[]) if(x==null||Math.hypot(q.f.cx-x,q.f.cz-z)<FURN3D.near) for(const fn of q.K.T) fn(t); }
/* every frame (from 33c): what moves, the light of lamps and screens, the freezer's cold breath, only near the middle of the view and where you see it */
function v3FurnFx(now,dt,put,lights){ const K=V3.kit; if(!K||!K.furn||!K.furn.length) return; const t=now/1000, c=V3.look||{x:0,z:0}, W=G.map.w, U=V3.u.furn.value; U.set(FURN3D.skin,FURN3D.film,0,FURN3D.reach); furnAnim(K,t,c.x,c.z);
  K.filmT=(K.filmT||0)-dt; if(K.filmT<=0){ K.filmT=0.5; const wet=({f})=>{ if(!G.creep) return false; for(let y=f.y-1;y<=f.y+f.h;y++) for(let x=f.x-1;x<=f.x+f.w;x++) if(G.creep[y*W+x]>0.03) return true; return false; }; if(K.film) K.film.visible=K.furn.some(q=>!q.sh&&wet(q)); for(const q of K.furn) if(q.film) q.film.visible=wet(q); }
  const L=[]; for(const q of K.furn){ const f=q.f, d=Math.hypot(f.cx-c.x,f.cz-c.z); q.g.visible=d<FURN3D.near*1.6&&!f.gone; if(q.sh) q.sh.visible=!f.gone; if(f.gone||d>FURN3D.near||!f.room.some(([x,y])=>G.vis[y*W+x])) continue; const s=FURNITURE[f.k].s||1, h=k3H(f.cx,f.cz);
    q.K.lights.forEach((l,i)=>{ const p=furnAt(f,l.x,l.z), dim=hash2(Math.floor(t*0.7),i,f.i)<0.12?flick(t,i):1; L.push([d,{x:p[0],y:h+l.y*s,z:p[1],i:l.intensity*0.6*dim,c:parseInt(l.c.slice(1),16),d:l.d}]); });
    for(const m of q.K.jets){ if(m.on&&!m.on(t)) continue; m.acc+=dt*m.rate*(0.4+0.6*Math.max(0,Math.sin(t*0.9))); while(m.acc>=1){ m.acc--; const u=Math.random(), p=furnAt(f,m.x+(m.dx||0)*u,m.z+(m.dz||0)*u); if(V3.smoke) V3.smoke.push({x:p[0]+rand(-0.04,0.04),y:h+m.y*s,z:p[1]+rand(-0.04,0.04),t:0,sz:(m.sz||0.3)*rand(0.8,1.3),col:m.col,a:0.35,rise:m.rise??0.4,life:rand(1.3,2.2)}); } }
    for(const m of q.K.mists){ m.acc+=dt*3; while(m.acc>=1){ m.acc--; const p=furnAt(f,m.x+rand(-0.3,0.3),m.z); if(V3.smoke) V3.smoke.push({x:p[0],y:h+m.y,z:p[1],t:0,sz:rand(0.35,0.6),col:m.col,a:0.3,rise:0.04,life:rand(2.5,4)}); } } }
  L.sort((a,b)=>a[0]-b[0]).slice(0,FURN3D.lights).forEach(q=>lights.push(q[1])); }
