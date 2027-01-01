'use strict';
/* ---------- 2b. maps ---------- */
const TILE_DEF = {
  '.':{walk:1,mm:'#454852'}, ',':{walk:1,mm:'#55524d'}, 'o':{walk:1,mm:'#3d4049'}, 'O':{walk:1,mm:'#3a3d46'}, '@':{walk:1,mm:'#373a43'}, '~':{walk:1,mm:'#7fa1b0'},
  '=':{walk:1,mm:'#59616f'}, '#':{walk:0,mm:'#1d1e25'}, '^':{walk:0,mm:'#141419'}, '*':{walk:0,mm:'#5c4a96'},
  ')':{walk:0,mm:'#8a8c95'}, '_':{walk:1,mm:'#33353d'}, ':':{walk:1,mm:'#6a6a70'},
  '&':{walk:1,mm:'#6e6c72'}, '%':{walk:0,mm:'#a9a6a0'},
  /* structures (Dec 2026, js/content/maps/_structures.js): plain regolith underneath; X walks only where it hangs high (structWalk) */
  'D':{walk:1,mm:'#c9853a'},   /* a doorway (10d-doors.js) */
  'L':{walk:0,mm:'#8b6a45'}, 'H':{walk:1,mm:'#6e6450'}, 'X':{walk:0,mm:'#7a4a36'}, 'M':{walk:0,mm:'#a8865c'}, 'Z':{walk:0,mm:'#8b6a45'},
  /* slab rock and pools (Dec 2026, js/content/maps/_relief.js): the character is the middle of one, plain regolith underneath */
  't':{walk:1,mm:'#6c6a70'}, 'T':{walk:1,mm:'#6c6a70'}, '{':{walk:1,mm:'#232a40'}, '[':{walk:1,mm:'#232a40'}, '}':{walk:1,mm:'#4f8a3c'}, ']':{walk:1,mm:'#4f8a3c'},
  'V':{walk:0,mm:'#8a96a2'}, 'K':{walk:0,mm:'#8a8478'}, 'v':{walk:1,mm:'#6a737c'}, 'x':{walk:1,mm:'#6b675f'},   /* v x: walls that fell over, everyone walks over them */
  'G':{walk:0,mm:'#5f7458'}, 'U':{walk:0,mm:'#4a5a44'}
};
const MAP_CACHE={};
/* Custom maps added in Skirmish → Load map code (made with the Map Editor). Stored in this browser. */
function loadCustomMaps(){ const c=store.get('hc-custom-maps',{}); for(const [k,m] of Object.entries(c)) MAPS[k]={...m, custom:true}; }
/* what a map carries besides its tiles: furniture, wallHypha */
function mapExtras(m){ const o={}; if(Array.isArray(m.furniture)) o.furniture=m.furniture.filter(q=>Array.isArray(q)&&FURNITURE[q[0]]&&q.slice(1).every(Number.isFinite)).slice(0,200); if(m.wallHypha===false) o.wallHypha=false; return o; }
function addCustomMap(text){
  let m; try{ m=JSON.parse(text.trim()); }catch(e){ return 'That is not valid map code. Copy it again from the editor (Export → Copy map code).'; }
  if(!m||!Array.isArray(m.layout)||m.layout.length<10||!m.layout.every(r=>typeof r==='string')) return 'The map code has no usable layout.';
  if(!m.layout.some(r=>r.includes('P'))) return 'The map has no player start P.';
  const key='custom-'+String(m.key||'map').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,24);
  const all=store.get('hc-custom-maps',{}); all[key]={ name:String(m.name||'Custom map').slice(0,40), desc:String(m.desc||'Made with the Map Editor.').slice(0,140), layout:m.layout, ...mapExtras(m) };
  if(!MAPS[key]||MAPS[key].layout.join()!==m.layout.join()||JSON.stringify(MAPS[key].furniture||[])!==JSON.stringify(m.furniture||[])) skirmishForget(key);   /* another layout: its best win starts over */
  store.set('hc-custom-maps',all); MAPS[key]={...all[key],custom:true}; delete MAP_CACHE[key]; return key; }
function removeCustomMap(key){ const all=store.get('hc-custom-maps',{}); delete all[key]; store.set('hc-custom-maps',all); skirmishForget(key); delete MAPS[key]; delete MAP_CACHE[key]; }
function loadMap(id){
  if(MAP_CACHE[id]) return MAP_CACHE[id];
  const def=MAPS[id], rows=def.layout, h=rows.length, w=Math.max(...rows.map(r=>r.length));
  const m={ id, name:def.name, w, h, tiles:new Array(w*h), walk:new Uint8Array(w*h), points:{}, sites:[], crates:[], wild:[] };
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    let ch=rows[y][x]||'#'; const i=y*w+x;
    if(!TILE_DEF[ch]){
      if(ch==='R') m.sites.push({x,y}); else if(ch==='S') m.crates.push({x,y}); else if(ch==='W') m.wild.push({x,y});
      else (m.points[ch]=m.points[ch]||[]).push({x,y});
      ch = ch==='R' ? '=' : '.';
    }
    m.tiles[i]=ch; m.walk[i]=TILE_DEF[ch].walk;
  }
  // markers (points, pads, crates) sitting on a plateau or crater floor take on that ground
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const raw=rows[y][x]||'#'; if(TILE_DEF[raw]) continue; const cnt={};
    for(let j=-1;j<=1;j++) for(let k=-1;k<=1;k++){ const c=(rows[y+j]||'')[x+k]; if(c==='&'||c==='_') cnt[c]=(cnt[c]||0)+1; }
    for(const c of ['&','_']) if((cnt[c]||0)>=3){ m.tiles[y*w+x]=c; m.walk[y*w+x]=1; } }
  for(let i=0;i<w*h;i++) if(m.tiles[i]==='X') m.walk[i]=structWalk((X,Y)=>tileAt(m,X,Y),i%w,Math.floor(i/w));   /* a broken stretch of pipe hangs as high as its neighbours */
  m.struct=m.tiles.some(c=>STRUCT_CH[c])?structLayout((X,Y)=>tileAt(m,X,Y),w,h):null;   /* pipes, manifolds and walls: the shapes, for the 2D picture and the 3D models */
  if(def.doorNames&&m.struct) for(const q of m.struct.doors||[]) q.name=def.doorNames[q.x+','+q.y];   /* what stands over a door */
  furnPlace(m,def.furniture); if(m.furn.length){ m.struct=m.struct||structLayout((X,Y)=>'.',1,1); m.struct.furn=m.furn; m.struct.live=true; }   /* live: what can blow up is drawn by 10c, not painted into the ground */   /* the colonists' furniture (_furniture.js) */
  m.height=new Int8Array(m.w*m.h); for(let i=0;i<m.w*m.h;i++){ const c=m.tiles[i]; m.height[i]= c==='&'||c==='%' ? 1 : c==='_' ? -1 : 0; }
  m.relief=reliefMake((X,Y)=>(rows[Y]||'')[X]||'#',(X,Y)=>tileAt(m,X,Y),w,h);   /* slab rock and pools, baked (_relief.js) */
  m.ground=renderGround(m); m.ground2d=renderGround2d(m); m.mini=renderMini(m); watchGround(m);
  MAP_CACHE[id]=m; return m;
}
/* The GPU can reset (a driver hiccup, too little video memory: 'WebGL context lost'). Chrome keeps the big ground canvas on the GPU,
   so it comes back empty and the map turns black. Paint it again into the same canvas (every reference stays valid). */
function watchGround(m){ m.ground.addEventListener('contextrestored',()=>refreshGround(m)); }
function refreshGround(m){ const f=renderGround(m), x=m.ground.getContext('2d'); x.clearRect(0,0,m.ground.width,m.ground.height); x.drawImage(f,0,0);
  if(m.ground2d&&m.ground2d!==m.ground){ const y2=m.ground2d.getContext('2d'); y2.clearRect(0,0,m.ground2d.width,m.ground2d.height); y2.drawImage(m.ground,0,0); paintOver2d(y2,m); }
  const n=renderMini(m), y=m.mini.getContext('2d'); y.clearRect(0,0,m.mini.width,m.mini.height); y.drawImage(n,0,0);
  if(typeof v3GroundChanged==='function') v3GroundChanged(m); }
/* Mending (Dec 2026): an Engineer makes a broken piece of the station whole again, so tiles change during a mission: a Ruptured Main (Z) becomes
   a high run (H), torn tanks (U) whole ones (G). mendTiles(box,ch): box = [x,y,w,h] in tiles. The map object is shared between games (MAP_CACHE), so
   newGame puts the original tiles back (mapUnmend) and loading a save mends them again (mendReapply, G.mended). G.pipesOk: the lamp on the manifold is green. */
function structRefresh(m,ok){ m.struct=structLayout((X,Y)=>tileAt(m,X,Y),m.w,m.h); m.struct.ok=!!ok; m.struct.furn=m.furn; m.struct.live=true;
  if(m.ground2d&&m.ground2d!==m.ground){ const x=m.ground2d.getContext('2d'); x.clearRect(0,0,m.ground2d.width,m.ground2d.height); x.drawImage(m.ground,0,0); paintOver2d(x,m); }
  const y=m.mini.getContext('2d'); y.clearRect(0,0,m.mini.width,m.mini.height); y.drawImage(renderMini(m),0,0);
  if(typeof v3KitRebuild==='function') v3KitRebuild(m); }
function mendTiles(box,ch,quiet){ const m=G.map; if(!m.tiles0) m.tiles0=m.tiles.slice(); const [x0,y0,w,h]=box;
  for(let y=y0;y<y0+h;y++) for(let x=x0;x<x0+w;x++){ const i=y*m.w+x; m.tiles[i]=ch; m.walk[i]=TILE_DEF[ch].walk; if(G.block[i]!==2) G.block[i]=m.walk[i]?0:1; }
  if(!quiet){ (G.mended=G.mended||[]).push({box,ch}); structRefresh(m,G.pipesOk); } }
function mendReapply(){ if(!(G.mended||[]).length&&!G.pipesOk) return; for(const q of G.mended||[]) mendTiles(q.box,q.ch,true); structRefresh(G.map,G.pipesOk); }
function mapUnmend(m){ if(!m.tiles0&&!(m.struct&&m.struct.ok)) return; if(m.tiles0) for(let i=0;i<m.tiles.length;i++) if(m.tiles[i]!==m.tiles0[i]){ m.tiles[i]=m.tiles0[i]; m.walk[i]=TILE_DEF[m.tiles[i]].walk; } m.tiles0=null; structRefresh(m,false); }
/* mission.pipesMended (The Graft, Dec 2026): the soldiers mended the station before this mission, so every broken pipe (Z, X) starts as a high run (H: walk under it,
   no cover), torn tanks as whole ones and the manifold's lamp is green. The breaks are read from the map, so they may be moved in the editor;
   one open tile left between two broken pieces in a line is bridged. */
function mendWholeMap(){ const m=G.map, broken=(x,y)=>{ const c=tileAt(m,x,y); return c==='Z'||c==='X'; }, list=[];
  for(let y=0;y<m.h;y++) for(let x=0;x<m.w;x++){ const c=tileAt(m,x,y);
    if(broken(x,y)||(c==='.'&&((broken(x-1,y)&&broken(x+1,y))||(broken(x,y-1)&&broken(x,y+1))))) list.push({box:[x,y,1,1],ch:'H'}); else if(c==='U') list.push({box:[x,y,1,1],ch:'G'}); }
  for(const q of list) mendTiles(q.box,q.ch,true); G.mended=list; G.pipesOk=true; structRefresh(m,true); }
function refreshAllGrounds(){ for(const m of Object.values(MAP_CACHE)) refreshGround(m); }
/* Height map: plateau = 1, normal ground and ramps = 0, crater floor = -1. Only used to keep burrowing Swarm off plateaus and crater floors. */
function tileAt(m,x,y){ return (x<0||y<0||x>=m.w||y>=m.h) ? '^' : m.tiles[y*m.w+x]; }
function renderGround(m){
  const S=16, [c,x]=pxCtx(m.w*S,m.h*S); const img=x.createImageData(m.w*S,m.h*S), d=img.data;
  const put=(px,py,r,g,b)=>{ const i=(py*m.w*S+px)*4; d[i]=r; d[i+1]=g; d[i+2]=b; d[i+3]=255; };
  const rockish=ch=>ch==='#'||ch==='^'||ch==='*';
  const raised=ch=>rockish(ch)||ch===')';
  for(let ty=0;ty<m.h;ty++) for(let tx=0;tx<m.w;tx++){
    let ch=tileAt(m,tx,ty); if(STRUCT_FALLEN[ch]) ch=structUnder((X,Y)=>tileAt(m,X,Y),tx,ty); if(ch==='D') ch='='; const up=tileAt(m,tx,ty-1), dn=tileAt(m,tx,ty+1);
    for(let j=0;j<S;j++) for(let i=0;i<S;i++){
      const px=tx*S+i, py=ty*S+j, n=hash2(px,py,7), n2=hash2(px>>2,py>>2,3);
      let r,g,b;
      if(ch==='%'){  // cliff face: tall, layered rock with a lit top edge
        const v=78+(n2*10|0)+((j+(hash2(tx,0,4)*4|0))%5===0?-12:0); r=v+6; g=v+4; b=v;
        if(up!=='%' && j<5){ r+=60-j*11; g+=58-j*11; b+=52-j*10; }
        if(dn!=='%'){ const k=Math.max(0,(j-6)*5); r-=k; g-=k; b-=k; }
      } else if(ch===')'){  // crater rim: a raised, sunlit ridge
        const v=98+(n2*14|0)+(n>0.92?14:0)-(n<0.07?18:0); r=v; g=v; b=v+6;
        if(up!==')' && j<4){ r+=40-j*9; g+=40-j*9; b+=36-j*8; }
        if(dn!==')' && j>10){ const k=(j-10)*9; r-=k; g-=k; b-=k-4; }
        if(tileAt(m,tx-1,ty)!==')' && i<2){ r+=14; g+=14; b+=12; }
        if(tileAt(m,tx+1,ty)!==')' && i>13){ r-=16; g-=16; b-=12; }
      } else if(rockish(ch)){
        const base = ch==='^' ? 26 : 36; const v=base + (n2*10|0) + (n>0.93?10:0);
        r=v; g=v; b=v+8;
        if(ch==='*'){ const cx=Math.abs(i-8)+Math.abs(j-9); if(cx<5 && ((i+j)%3!==0)){ const t=hash2(tx,ty,1)>0.5; r=t?142:86; g=t?108:226; b=t?240:206; if(cx<2){r+=60;g+=30;b+=10;} } }
      } else {
        let base=[70,72,82];
        if(ch===',') base=[86,82,76];
        if(ch==='~') base=[132,164,180];
        if(ch==='=') base=[60,67,79];
        if(ch==='_') base=[50,52,60];
        if(ch==='&') base=[98,95,98];
        if(ch===':') base=[80,80,86];
        const k=(n2-0.5)*10 + (n>0.9?9:0) - (n<0.06?10:0);
        r=base[0]+k; g=base[1]+k; b=base[2]+k;
        if(ch==='~' && ((i+j*2+tx*3)%11===0)){ r+=30; g+=30; b+=24; }
        if(ch==='='){ if(i===0||j===0){ r-=16; g-=16; b-=14; } if((i===3||i===12)&&(j===3||j===12)){ r+=40; g+=40; b+=40; } }
        if(ch==='o'){ const dx=i-7.5, dy=j-7.5, rr=Math.sqrt(dx*dx+dy*dy); if(rr<6.5){ const shade = dy<0 ? -14 : 8; r+=shade; g+=shade; b+=shade; } if(rr>=5.5&&rr<7) { r+=dy<0?14:-10; g+=dy<0?14:-10; b+=dy<0?14:-10; } }
      }
      put(px,py,clamp(r,0,255),clamp(g,0,255),clamp(b,0,255));
    }
  }
  m.edge=m.edge||rockEdge((X,Y)=>tileAt(m,X,Y),m.w,m.h); rockFootPaint(d,m.w*S,m.h*S,S,m.edge); m.stones=m.stones||rockStones(m.edge);   /* the foot of the rock (_rockfoot.js) */
  m.craters=m.craters||craterSpots((X,Y)=>tileAt(m,X,Y),m.w,m.h);   /* the bigger craters O and @ (_craters.js) */
  if(m.craters.length) craterPaint(d,m.w*S,m.h*S,S,(X,Y)=>tileAt(m,X,Y),m.craters);
  if(m.relief) reliefPaint(d,m.w*S,m.h*S,S,(X,Y)=>tileAt(m,X,Y),m.relief,false);
  x.putImageData(img,0,0);
  for(const s of m.sites){ const X=s.x*S, Y=s.y*S; x.fillStyle='#2a3038'; x.fillRect(X+2,Y+2,28,28);
    x.fillStyle=PALETTE.y; for(const [a,b2] of [[2,2],[26,2],[2,26],[26,26]]){ x.fillRect(X+a,Y+b2,4,1); x.fillRect(X+a,Y+b2,1,4); x.fillRect(X+a+3,Y+b2,1,4); x.fillRect(X+a,Y+b2+3,4,1);}
    x.fillStyle='#4a5366'; x.fillRect(X+12,Y+12,8,8); x.fillStyle=PALETTE.y; x.fillRect(X+15,Y+10,2,12); x.fillRect(X+10,Y+15,12,2); }
  return c;
}
/* the 2D map's ground with the structures painted on (the 3D view keeps the bare ground: it builds the structures as models, 33g) */
function renderGround2d(m){ if(!m.struct&&!m.relief&&!(m.stones&&m.stones.length)&&!m.edge.slope.any) return m.ground; const [c,x]=pxCtx(m.ground.width,m.ground.height); x.drawImage(m.ground,0,0); paintOver2d(x,m); return c; }
/* what only the 2D ground shows: light and water on the slab rock and pools (in 3D the scene does that), the pipes and walls */
function paintOver2d(x,m){ const st=m.stones&&m.stones.length, sl=m.edge&&m.edge.slope.any; if(m.relief||st||sl){ const S=m.ground.width/m.w, img=x.getImageData(0,0,m.ground.width,m.ground.height), at=(X,Y)=>tileAt(m,X,Y); if(sl) slopeShade(img.data,img.width,S,m.edge); if(m.relief) reliefPaint(img.data,img.width,img.height,S,at,m.relief,true); if(st) rockStonePaint(img.data,img.width,img.height,S,m.stones); x.putImageData(img,0,0); } if(m.struct) structPaint(x,m.struct); }
function renderMini(m){ const [c,x]=pxCtx(m.w,m.h,true);
  for(let y=0;y<m.h;y++) for(let X=0;X<m.w;X++){ x.fillStyle=TILE_DEF[m.tiles[y*m.w+X]].mm; x.fillRect(X,y,1,1); }
  if(m.fmask) for(let i=0;i<m.fmask.length;i++) if(m.fmask[i]){ x.fillStyle='#8f7f68'; x.fillRect(i%m.w,Math.floor(i/m.w),1,1); }
  if(m.relief) for(let i=0;i<m.relief.tiles.length;i++){ const t=m.relief.tiles[i]; if(t){ x.fillStyle=t===1?'#6c6a70':t===2?'#232a40':'#4f8a3c'; x.fillRect(i%m.w,Math.floor(i/m.w),1,1); } }
  x.fillStyle='#c79a3a'; for(const s of m.sites) x.fillRect(s.x,s.y,2,2); return c; }
