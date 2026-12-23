# The foot of the high rock (Dec 2026): _rockfoot.js and 33j-view3d-rockfoot.js. Look only: the rules stay on the tiles.
# Pictures in /tmp/rockfoot. Must end with ALL OK.
import os
from playwright.sync_api import sync_playwright
os.makedirs('/tmp/rockfoot',exist_ok=True); R='file:///home/claude/hollow_colony/'; errs=[]; res=[]
def bad(t): return 'ERR_' not in t and 'ReadPixels' not in t
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1200,'height':800})
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and bad(m.text) and errs.append(m.text[:300]))
    pg.goto(R+'index.html'); pg.evaluate("()=>{ localStorage.setItem('hc-shots','0'); localStorage.setItem('hc-view3d','1'); }"); pg.reload(); pg.wait_for_timeout(600); pg.keyboard.press('Enter')
    res+=pg.evaluate("""()=>{ const out=[], ok=(c,t)=>out.push((c?'OK   ':'FAIL ')+t);
      for(const id of Object.keys(MAPS)){ const m=loadMap(id), E=m.edge; let n=0, deep=0, plate=0, centre=0, off=0;
        for(let y=0;y<m.h;y++) for(let x=0;x<m.w;x++){ if(!E.near(x,y)) continue; const rock=!!ROCK_CH[tileAt(m,x,y)]; for(let j=0;j<4;j++) for(let i=0;i<4;i++){ n++; const X=x+(i+0.5)/4, Y=y+(j+0.5)/4, e=E.d(X,Y); if((e<0)!==rock) off++; if(!rock&&e<0&&!ROCK_FOOT_OK[tileAt(m,x,y)]) plate++; } if(!rock&&E.d(x+0.5,y+0.5)<0) centre++; }
        const s=m.stones, onTile=s.filter(q=>{ const c=tileAt(m,Math.floor(q.x),Math.floor(q.y)); return !ROCK_FOOT_OK[c]&&!ROCK_CH[c]; }).length, big=s.filter(q=>E.d(q.x,q.y)>0.43).length;
        ok(off/n>0.05&&off/n<0.3&&!plate&&centre<n/16*0.02,id+': the edge leaves the tile line ('+Math.round(off/n*100)+'%), never over plating, hardly ever over the middle of a free tile ('+centre+')');
        ok(s.length>100&&!onTile&&!big,id+': '+s.length+' stones, all beside the rock on open ground');
        const again=rockStones(E); ok(JSON.stringify(again)===JSON.stringify(s),id+': the same every time');
        { let mix=0, line=0, inner=0, bad=0; const P=E.patch, px=m.ground.getContext('2d').getImageData(0,0,m.ground.width,m.ground.height).data, warm=(X,Y)=>{ let s=0; for(let j=0;j<4;j++) for(let i=0;i<4;i++){ const k=((Y+j)*m.ground.width+X+i)*4; s+=px[k]-px[k+2]; } return s/16; };   /* dust is warmer (red over blue) than regolith */
          for(let y=1;y<m.h-1;y++) for(let x=1;x<m.w-1;x++){ const c=tileAt(m,x,y); if(P.near(x,y)&&!PATCH_ON[c]) bad++; if(c!==','||tileAt(m,x+1,y)!=='.'||!P.near(x,y)) continue; line++; let a=0; for(let j=0;j<4;j++) if(Math.abs(warm(x*16+11,y*16+j*4)-warm(x*16+17,y*16+j*4))>12) a++; if(a>=3) mix++; }
          ok(!bad&&line>5&&mix/line<0.35,id+': dust no longer stops at the tile line ('+mix+' of '+line+' tiles still do)'); }
        ok(m.walk.every((w,i)=>!ROCK_CH[m.tiles[i]]||!w),id+': rock tiles stay closed'); }
      return out; }""")
    for mid,x,y in (('dust-landing',25,49),('high-ground',30,30),('burn-the-brood',36,5)):
        pg.evaluate("([id])=>{ diffCap=()=>null; SKY3D.on=false; startMission(MISSIONS.find(m=>m.id===id)); G.devReveal=true; computeFog(); ui.follow=false; }",[mid]); pg.wait_for_timeout(1200)
        for q in range(2): pg.evaluate("([x,y])=>{ VIEW3D.dist=12; VIEW3D.pitch=46; centerOn(x*TILE,y*TILE); G.camT=null; }",[x,y]); pg.wait_for_timeout(500)
        pg.screenshot(path=f'/tmp/rockfoot/{mid}_3d.png')
        res+=pg.evaluate("""([id])=>{ const out=[], ok=(c,t)=>out.push((c?'OK   ':'FAIL ')+t), m=G.map; let hi=0, up=0, n=0, w=0, pads=0; for(let y=1;y<m.h-1;y++) for(let x=1;x<m.w-1;x++){ if(!m.edge.near(x,y)) continue; const c=tileAt(m,x,y), h=v3HBase(x+0.5,y+0.5); if(ROCK_CH[c]){ n++; if(h>1) hi++; } else if(c==='.'||c===','){ w++; if(h>0.6) up++; } else if(c==='='&&h>0.25) pads++; }
          ok(hi/n>0.9,id+' 3D: rock tiles stand up ('+hi+'/'+n+')'); ok(up/w<0.03,id+' 3D: free tiles beside it stay low ('+up+' of '+w+' above 0.6)'); ok(!pads,id+' 3D: plating stays flat');
          let inst=0; V3.g.traverse(o=>{ if(o.isInstancedMesh) inst+=o.count; }); ok(inst>=m.stones.length*0.95,id+' 3D: the stones are there'); return out; }""",[mid])
    pg.evaluate("()=>v3Toggle&&v3Toggle()") if pg.evaluate("()=>typeof v3Toggle==='function'") else pg.click('#btn-view')
    pg.wait_for_timeout(500); pg.screenshot(path='/tmp/rockfoot/2d.png')
    ed=b.new_page(viewport={'width':1200,'height':800}); ed.on('pageerror',lambda e: errs.append('editor: '+str(e))); ed.goto(R+'map-editor/index.html'); ed.wait_for_timeout(800)
    res+=ed.evaluate("""()=>{ const out=[], ok=(c,t)=>out.push((c?'OK   ':'FAIL ')+t), Y=Math.floor(S.h/2), X=Math.floor(S.w/2); for(let y=Y-3;y<Y+3;y++) for(let x=X-3;x<X+3;x++) S.g[y][x]=(x>X-3&&x<X+1&&y>Y-3&&y<Y+1)?'#':'.';
      const pic=()=>{ GROUND.dirty=true; const c=groundCanvas(); return c.getContext('2d').getImageData(0,0,c.width,c.height).data.join(); }; groundCanvas(); const a=pic(), k=FOOT_KEPT.size, a2=pic(); ok(k>20&&a===a2,'Map Editor: the rock foot is painted, kept tiles give the same picture ('+k+')');
      S.g[Y+1][X-1]='#'; const b1=pic(); FOOT_KEPT.clear(); ok(b1!==a&&b1===pic(),'Map Editor: a changed tile is painted anew'); draw(); return out; }"""); ed.screenshot(path='/tmp/rockfoot/editor.png')
    b.close()
print('\n'.join(res)); print('errors:',list(dict.fromkeys(errs))[:5]); print('ALL OK' if not errs and all(r.startswith('OK') for r in res) else 'SOME FAILED')
