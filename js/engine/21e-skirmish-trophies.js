'use strict';
/* ---------- 2q-e. Skirmish on the Trophy wall (Dec 2026) ----------
   Your best win per map: the highest difficulty, and the fastest time on that difficulty. Kept inside hc-trophies ('skirmish:maps':
   { mapId:{diff,time,at} }), so "Keep my trophy wall" keeps it too. Maps from the editor keep a best win for the map list,
   but count for no trophy. The trophies themselves (SKIRMISH_TROPHIES in js/content/skirmish.js) are 'skirmish:<name>' in hc-trophies. */
const skirmishMaps=()=>Object.keys(MAPS).filter(id=>!MAPS[id].custom);
function skirmishBests(){ return trophies()['skirmish:maps']||{}; }
function skirmishBest(id){ return skirmishBests()[id]||null; }
function skirmishForget(id){ const T=trophies(), B=T['skirmish:maps']; if(B&&B[id]){ delete B[id]; store.set('hc-trophies',T); } }   /* a custom map that was removed or replaced by another layout */
function skirmishCount(diff,maps){ const B=skirmishBests(); return (maps||skirmishMaps()).filter(id=>B[id]&&DIFF_RANK[B[id].diff]>=DIFF_RANK[diff]).length; }
/* have / need of a trophy that takes several maps; null for one that is won in a single skirmish */
function skirmishProgress(t){ if(t.diff) return { have:skirmishCount(t.diff), need:skirmishMaps().length };
  if(t.id==='skirmish:last') return { have:skirmishCount('hard',SKIRMISH_LAST), need:SKIRMISH_LAST.length }; return null; }
/* does this win earn it? run = { custom, rank, time, lost, sentries } */
function skirmishEarned(t,run){ const p=skirmishProgress(t); if(p) return p.need>0&&p.have>=p.need;
  if(run.custom||run.rank<DIFF_RANK.normal) return false;
  return t.id==='skirmish:whole'?!run.lost:t.id==='skirmish:fast'?run.time<=SKIRMISH_TROPHY.fast:t.id==='skirmish:boots'?!run.sentries:false; }
/* a won skirmish (endGame in 14): the best win of its map, then the trophies. Returns what the end screen tells. */
function skirmishWin(){ const id=G.mission.map, time=Math.round(G.time), diff=G.diffKey, T=trophies(), B=T['skirmish:maps']=T['skirmish:maps']||{}, prev=B[id]?{...B[id]}:null;
  const up=prev?DIFF_RANK[diff]-DIFF_RANK[prev.diff]:1, news=!prev?'first':up>0?'diff':up===0&&time<prev.time?'time':null;
  if(news) B[id]={ diff, time, at:Date.now() };
  store.set('hc-trophies',T);   /* the trophies below count this win too */
  const run={ custom:!!MAPS[id].custom, rank:DIFF_RANK[diff], time:G.time, lost:G.stats.soldiers||0, sentries:(G.builtNew&&G.builtNew.sentry)||0 }, won=[];
  for(const t of SKIRMISH_TROPHIES) if(!T[t.id]&&skirmishEarned(t,run)){ T[t.id]={ at:Date.now(), map:MAPS[id].name }; won.push(t.id); }
  if(won.length) store.set('hc-trophies',T);
  return { news, prev, won, custom:run.custom }; }
/* ---- what the screens show ---- */
const skVal=x=>typeof x==='function'?x():x;
const skPips=r=>{ const n=r?DIFF_RANK[r.diff]:0; return `<span class="pips" aria-hidden="true">${'◆'.repeat(n)}<i>${'◆'.repeat(3-n)}</i></span>`; };
const skLine=r=>r?`${DIFFICULTY[r.diff].label} · ${fmtTime(r.time)}`:'not won yet';
/* the small map with the hives and your start, for the map list and the wall */
function skPreview(c,id){ const m=loadMap(id); c.width=m.w*3; c.height=m.h*3; const x=c.getContext('2d'); x.imageSmoothingEnabled=false; x.drawImage(m.mini,0,0,c.width,c.height);
  for(const k in m.points){ if(/[a-n]/.test(k)){ const p=m.points[k][0]; x.fillStyle='#a6ff4a'; x.fillRect(p.x*3-3,p.y*3-3,7,7); } } const P=m.points.P[0]; x.fillStyle='#ffb347'; x.fillRect(P.x*3-3,P.y*3-3,7,7); }
function skirmishTab(){ const T=trophies(), B=skirmishBests();
  const card=t=>{ const w=T[t.id], p=skirmishProgress(t); return tBig('skirmish',!!w,t.name,skVal(t.what),w?tDate(w)+(p?'':' · '+w.map):p?`${p.have} / ${p.need} battlefields`:'not yet',p&&p.need?p.have/p.need:null,skVal(t.tip)); };
  return { html:`<div class="tsub">Battlefields</div><div class="tgrid four skmaps">${skirmishMaps().map(id=>{ const r=B[id];
      return `<div class="skmap ${r?'won':''}"><canvas data-skprev="${id}" aria-hidden="true"></canvas><b>${MAPS[id].name}</b><span class="skbest">${skPips(r)}<span>${skLine(r)}</span></span></div>`; }).join('')}</div>`
      +`<div class="tsub">By difficulty</div><div class="tgrid three">${SKIRMISH_TROPHIES.filter(t=>t.diff).map(card).join('')}</div>`
      +`<div class="tsub">Feats</div><div class="tgrid four">${SKIRMISH_TROPHIES.filter(t=>!t.diff).map(card).join('')}</div>`,
    have:SKIRMISH_TROPHIES.filter(t=>T[t.id]).length, need:SKIRMISH_TROPHIES.length }; }
/* the end screen after a won skirmish (showEnd in 21) */
function skirmishEndHtml(R){ const best=skirmishBest(G.mission.map), id=G.mission.map, L=DIFFICULTY[G.diffKey].label;
  const trophy=R.won.length?`<div class="vsec troph"><span class="lbl">🏆 Trophy earned</span>${R.won.map(k=>{ const t=SKIRMISH_TROPHIES.find(x=>x.id===k), w=skVal(t.what); return `<div>${t.name}: ${w[0].toLowerCase()+w.slice(1)}. It hangs on the Trophy wall.</div>`; }).join('')}</div>`:'';
  const line=R.news==='first'?`First win here: ${L} in ${fmtTime(best.time)}.`:R.news==='diff'?`New best difficulty: ${L} in ${fmtTime(best.time)}.`:R.news==='time'?`New record on ${L}: ${fmtTime(best.time)}. It was ${fmtTime(R.prev.time)}.`:`Your best win here remains ${skLine(best)}.`;
  return trophy+`<div class="vsec"><span class="lbl">${MAPS[id].name}</span><div>${line}</div>${R.custom?'<div>A map of your own: it counts for no trophy.</div>':''}</div>`; }
