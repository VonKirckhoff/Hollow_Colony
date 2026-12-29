'use strict';
/* ---------- 2q. HUD ---------- */
/* the objectives panel (Nov 2026): only open objectives stay in the list; a done or failed one shows struck through for linger seconds, then goes, so the list never needs scrolling */
const OBJ_HUD={ linger:3, fresh:4 };   /* fresh: a new objective lights up in the list this many seconds (late Dec 2026: no message for it any more) */
/* Dec 2026: a reached objective shows in a band at the top of the screen (proposal 17B): it opens from the middle, OBJECTIVE COMPLETE in
   Michroma between two amber lines with the objective below, and closes again; several queue up. Real time, also in 3D.
   time: seconds one band shows · gap: seconds between two · optional: also for optional objectives */
const OBJ_BAND={ on:true, time:3.4, gap:0.35, optional:true };
const obBand={ q:[], busy:false, t:0 };
function objBand(o){ if(!OBJ_BAND.on||!o||(o.optional&&!OBJ_BAND.optional)||!document.getElementById('obj-band')) return; obBand.q.push(String(o.text).replace(/\s+·\s.*$/,'').replace(/\s*\((?:[A-Z]|\d+\s*\/\s*\d+)\)\s*$/,''));   /* without a counter like (0/2), a key like (T) or what comes after a · */ if(!obBand.busy) obBandNext(); }
function obBandNext(){ const el=$('#obj-band'), txt=obBand.q.shift(); clearTimeout(obBand.t); if(txt==null){ obBand.busy=false; el.hidden=true; el.classList.remove('show'); return; }
  obBand.busy=true; el.querySelector('.ob-s').innerHTML=txt; el.style.setProperty('--ob-time',OBJ_BAND.time+'s'); el.classList.toggle('low',!$('#bossbar').hidden);
  el.hidden=false; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  obBand.t=setTimeout(()=>{ el.classList.remove('show'); el.hidden=true; obBand.t=setTimeout(obBandNext,OBJ_BAND.gap*1000); },OBJ_BAND.time*1000); }
function objBandReset(){ obBand.q=[]; obBand.busy=false; clearTimeout(obBand.t); const el=document.getElementById('obj-band'); if(el){ el.hidden=true; el.classList.remove('show'); } }
const fmtTime=s=>{ s=Math.max(0,Math.floor(s)); return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0'); };
function hudTick(){
  if(!G) return;
  const s=supply();
  $('#r-salvage').textContent=Math.floor(G.salvage);
  const bb=$('#bossbar'), B=G.boss; if(B && !B.dead && B.awake){ bb.hidden=false; $('#boss-name').textContent=`${G.bossTitle.toUpperCase()}${B.bossState&&B.bossState.phase?' · PHASE '+(B.bossState.phase+1):''}`; $('#boss-hp').style.width=(clamp(B.hp/B.maxHp,0,1)*100)+'%'; } else bb.hidden=true;
  const mine=G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'); const capT=troopCap(); $('#r-troops').textContent=capT<Infinity?`${troopCount()}/${capT}`:mine.length; $('#r-troops').classList.toggle('warn',capT<Infinity&&troopCount()>=capT);
  const per={}; for(const u of mine) per[u.def.name]=(per[u.def.name]||0)+1;
  $('#r-troops-wrap').dataset.tip='Troops on the field|'+(Object.entries(per).map(([k,v])=>`${v}× ${k}`).join(', ')||'None');
  $('#r-supply-wrap').hidden=!!(G.mission.noTraining||G.mission.landingZone);   // with a Landing Zone the troop limit replaces supply
  const sup=$('#r-supply'); sup.textContent= s.cap>0 ? `${s.used}/${s.cap}` : '—'; sup.classList.toggle('warn',s.cap>0&&s.used>=s.cap);
  if(G.side==='swarm'){ swarmHud(); $('#r-supply-wrap').hidden=false; }
  rogueHud();
  $('#clock').textContent=fmtTime(G.time);
  const tw=$('#r-timer-wrap'); if(G.timer){ tw.hidden=false; $('#r-timer-lbl').textContent=G.timer.label; $('#r-timer').textContent=fmtTime(G.timer.end-G.time); } else tw.hidden=true;
  for(const o of G.objectives) if((o.state==='done'||o.state==='failed')&&!o.gone&&!(G.time-(o.endAt??-1e9)<OBJ_HUD.linger)){ o.gone=true; G.objDirty=true; }
  if(G.objDirty){ G.objDirty=false; $('#obj-list').innerHTML=G.objectives.filter(o=>o.state!=='hidden'&&!o.gone).map(o=>`<li class="${o.state}${o.state==='active'&&G.time-(o.bornAt??-1e9)<OBJ_HUD.fresh?' newobj':''}" style="--fresh:${OBJ_HUD.fresh}s;--at:-${o.bornAt!=null?Math.min(99,G.time-o.bornAt).toFixed(2):99}s"><span class="box"></span><span>${o.text}${o.optional?'<span class="opt">OPTIONAL</span>':''}</span></li>`).join(''); }
  msgTick(); const live=G.msgs.filter(m=>G.time-m.born<m.life);
  if(G.msgDirty||live.length!==G.msgs.length){ G.msgs=live; G.msgDirty=false;
    $('#comms').innerHTML=live.map(m=>`<div class="msg ${m.kind}"><span class="who">${m.who.toUpperCase()}</span><span class="txt">${m.text}</span></div>`).join(''); }
  G.hudT-=1; if(G.selDirty||G.hudT<=0){ G.hudT=8; G.selDirty=false; renderSelection(); renderCmdCard(); tutApplyHighlight(); }
  renderMinimap();
}
function primaryGroup(){
  const units=G.sel.filter(e=>e.kind==='unit'&&e.faction==='corps'), blds=G.sel.filter(e=>e.kind==='building'&&e.faction==='corps');
  return {units,blds};
}
function renderSelection(){
  const el=$('#selection'); const sel=G.sel.filter(e=>!e.dead);
  if(!sel.length){ el.innerHTML=`<div class="lbl" style="margin-bottom:6px">${G.mission.title} · ${G.map.name}</div><div class="hint">${G.side==='swarm'?SWARM_HINT:'Drag to select units. <kbd>Right-click</kbd> to move or attack, <kbd>A</kbd> + click to attack-move. Walk over crates to collect salvage.'}</div>`; return; }
  if(sel.length===1){ const e=sel[0], d=e.def, img=iconUrl(e.type), f=clamp(e.hp/e.maxHp,0,1);
    let stats='';
    if(e.kind==='unit'){ stats = d.heal ? `<span>Heal <b>${d.heal}/s</b></span><span>Range <b>${d.healRange}</b></span>` : d.damage ? `<span>Damage <b>${d.damage}</b></span><span>Range <b>${d.range}</b></span><span>Rate <b>${(1/d.cooldown).toFixed(1)}/s</b></span>` : '';
      stats+=`<span>Speed <b>${Math.round(speedOf(e))}</b></span>`; if(e.mend) stats+=`<span><b>Falling back to heal</b></span>`; if(e.carry) stats+=`<span>Carrying <b>${BUILDINGS[e.carry.type].name}</b></span>`; }
    else { if(d.supply) stats+=`<span>Supply <b>+${d.supply}</b></span>`; if(d.income) stats+=`<span>Income <b>${d.income}/s</b></span>`; if(d.damage) stats+=`<span>Damage <b>${d.damage}</b></span><span>Range <b>${d.range}</b></span>`;
      if(e.type==='cocoon') stats+=`<span>Hatches in <b>${Math.max(0,e.hatchT).toFixed(1)}s</b></span>`; if(!e.built) stats+=`<span>Built <b>${Math.floor(e.progress*100)}%</b></span>`; }
    if(e.vet&&e.vet.hero) stats+=`<span><b style="color:#ffd23f">★ Your soldier</b></span>`;
    if(e.vet&&e.vet.risen) stats+=`<span><b style="color:#9dff6a">☠ Risen</b></span>`;
    if(hasPerk(e)&&PERKS[e.type]) stats+=`<span>Ability <b>${PERKS[e.type].name}</b></span>`;
    if(e.leader) stats+=`<span><b style="color:#ffd23f">Leads the squad</b></span>`;
    stats+=rogueStats(e);
    if(e.vet){ const nx=nextRank(e.vet); stats+=`<span>Rank <b>${RANKS[e.vet.rank].name}</b></span><span>XP <b>${e.vet.xp}${nx?' / '+nx.xp:''}</b></span><span>Kills <b>${e.vet.kills}</b></span>${e.vet.missions?`<span>Missions <b>${e.vet.missions}</b></span>`:''}`; }
    if(e.def.generator) stats+=`<span>Status <b>${e.powered?'Online':'Offline: repair to 100%'}</b></span>`;
    if(e.def.fuse) stats+=`<span>Detonates in <b>${Math.ceil(e.fuse)}s</b></span>`;
    if(e.def.mend) stats+=`<span>Repaired <b>${Math.floor(e.hp/e.maxHp*100)}%</b></span>`;
    if(e.def.armTime) stats+=`<span>Armed <b>${Math.floor((e.arm||0)*100)}%</b></span>`;
    if(e.type==='beacon') stats+=`<span>Status <b>${e.owned?'Online':e.wrecked?'Torn down':'Offline'}</b></span>`+(e.owned?'':`<span>Set up <b>${Math.round((e.cap||0)*100)}%</b></span><span>Now <b>${e.state==='ours'?'Engineer at work':e.state==='contested'?'Mycelium too close':'needs an Engineer'}</b></span>`);
    else if(e.def.capture) stats+=`<span>Status <b>${e.owned?'Secured':'Not secured'}</b></span><span>Control <b>${Math.round((e.cap||0)*100)}%</b></span><span>Now <b>${({ours:'capturing',theirs:'Mycelium taking it',contested:'contested',idle:'quiet'})[e.state||'idle']}</b></span>`;
    if(e.def.reinforce){ const fl=e.flight; stats+= fl ? `<span>Dropship <b>${fl.cargo.length} aboard, ${Math.ceil(fl.t)}s</b></span>` : `<span>Dropship <b>standing by</b></span>`; if(!dropSignal(e)) stats+=`<span><b style="color:#ff9a3c">No signal: build a Relay Tower next to the Command Post</b></span>`; if(!dropGas(e)) stats+=`<span><b style="color:#ff9a3c">No gas: an Engineer must repair the gas tanks</b></span>`; if(troopCap()<Infinity) stats+=`<span>Troops <b>${troopCount()}/${troopCap()}</b></span>`; }
    if(e.def.reinforce && e.flight){ stats+='<div class="queue">'+e.flight.cargo.map(t=>`<div class="qslot" data-tip="${(UNITS[t]||BUILDINGS[t]).name}|On the dropship."><img alt="" src="${iconUrl(t)}"><i style="width:${Math.floor((1-e.flight.t/e.flight.total)*100)}%"></i></div>`).join('')+'</div>'; }
    if(e.def.trains && G.mission.noTraining) stats+=`<span><b>Reinforcements come in through the Landing Zone.</b></span>`;
    let q=''; if(e.def.trains && e.faction==='corps' && !G.mission.noTraining){ q='<div class="queue">'+e.queue.map((t,i)=>`<div class="qslot" data-cancel="${i}" data-tip="${UNITS[t].name}|Click to cancel and refund ${UNITS[t].cost}."><img alt="" src="${iconUrl(t)}">${i===0?`<i style="width:${Math.floor(e.prodT/UNITS[t].buildTime*100)}%"></i>`:''}</div>`).join('')+'</div>'; }
    el.innerHTML=`<div class="sel-single"><div class="portrait${taintWarnCls(e)}"><img alt="" src="${img}"></div><div style="min-width:0"><div class="sel-name">${e.vet?`${RANKS[e.vet.rank].abbr} ${e.vet.name} <span class="sel-sub">${d.name}</span>`:e.stageName?`${e.stageName} <span class="sel-sub">turning into a Husk</span>`:d.name}</div><div class="sel-role">${d.role||''}${d.role?' · ':''}${d.desc||''}</div><div class="hpbar"><i style="width:${f*100}%;background:${hpColor(f)}"></i></div><div class="stats">${d.ground?"":`<span>HP <b>${Math.ceil(e.hp)}/${Math.round(e.maxHp)}</b></span>`}${stats}</div>${q}</div></div>`;
    return; }
  // grouped by type, always in the same order, so it is easy to see what the squad is made of
  const groups=new Map(); for(const e of sel){ if(!groups.has(e.type)) groups.set(e.type,[]); groups.get(e.type).push(e); }
  const order=[...groups.keys()].sort((a,b)=>(TYPE_ORDER.indexOf(a)+1||99)-(TYPE_ORDER.indexOf(b)+1||99));
  el.innerHTML=groupChips(sel)+'<div class="sel-groups">'+order.map(type=>{ const list=groups.get(type).sort((a,b)=>(b.xp||0)-(a.xp||0)||a.id-b.id);
    return `<div class="sel-group"><div class="sel-ghead" data-type="${type}" data-tip="${list[0].def.name}|Click to select only these.">${list[0].def.name}<b>${list.length}</b></div><div class="sel-gcells">`+
      list.map(e=>`<div class="sel-cell${taintWarnCls(e)}" data-only="${e.id}" data-tip="${unitTitle(e)}|Click to select only this one.${groupsOf(e).length?' Group '+groupsOf(e).join(', ')+'.':''}"><img alt="" src="${iconUrl(e.type)}">${rankBadge(e)}${groupsOf(e).length?`<span class="grp">${groupsOf(e).join('')}</span>`:''}<i><s style="width:${clamp(e.hp/e.maxHp,0,1)*100}%;background:${hpColor(e.hp/e.maxHp)}"></s></i></div>`).join('')+'</div></div>'; }).join('')+'</div>';
  /* a big selection (a whole swarm) would need scrolling: then one tile per type instead, with its count and the type's health together */
  const box=el.querySelector('.sel-groups');
  if(box && box.scrollHeight>box.clientHeight+1) el.innerHTML=groupChips(sel)+'<div class="sel-groups sel-compact">'+order.map(type=>{ const list=groups.get(type);
    let hp=0, max=0, hurt=0; for(const e of list){ hp+=Math.max(0,e.hp); max+=e.maxHp; if(e.hp<e.maxHp*0.5) hurt++; } const f=max?clamp(hp/max,0,1):0;
    return `<div class="sel-ctile${list.some(e=>taintWarnCls(e))?' taint-warn':''}" data-type="${type}" data-tip="${list[0].def.name} ×${list.length}|Health together ${Math.round(f*100)}%.${hurt?` ${hurt} below half.`:''} Click to select only these.">`+
      `<img alt="" src="${iconUrl(type)}"><span class="cnt">${list.length}</span>${hurt?`<span class="hurt">${hurt}</span>`:''}<i><s style="width:${f*100}%;background:${hpColor(f)}"></s></i></div>`; }).join('')+'</div>';
  /* a narrow screen: smaller tiles still */
  const cb=el.querySelector('.sel-compact'); if(cb && cb.scrollHeight>cb.clientHeight+1) cb.classList.add('sel-dense');
}
/* Select all (Orders row, always there, also with nothing selected): every unit of yours on the map, e.g. to put them all in one formation. Ctrl+A. */
function selAllBtn(){ return {row:'Orders',key:'^A',glyph:'⊞',tip:'Select all|Selects every unit of yours on the whole map, so you can put them all in one formation at once. Press again: the camera jumps to them. Key Ctrl+A.',act:selectAllUnits}; }
function deployName(t){ return 'Deploy '+BUILDINGS[t].name; }
function cmdButtons(){
  if(G.side==='swarm'){ const o=swarmButtons(); if(!ui.placing) o.push(selAllBtn()); return o; }
  const {units,blds}=primaryGroup(); const out=[];
  const loads=[...new Set(units.filter(u=>u.def.builder&&u.carry).map(u=>u.carry.type))].sort((a,b)=>(b==='sentry')-(a==='sentry'));   /* what the selected Engineers carry, a Sentry Gun first */
  if(ui.placing){ const other=ui.placing.deploy?loads.find(t=>t!==ui.placing.type):null;   /* D again: the other load */
    const pd=BUILDINGS[ui.placing.type], pk=ui.placing.deploy?'D':pd.key;   /* the building being placed stays on the card, lit, so a pressed R still shows on its button */
    if(pd) out.push({row:'Placing',key:pk,img:ARTURL[pd.art],active:true,fid:(ui.placing.deploy?'Carry':'Build')+'|'+pk+'|',tip:`${ui.placing.deploy?deployName(ui.placing.type):pd.name}|Click a free spot on the map to place it. Right-click or Esc cancels.${other?` Press D again for the ${BUILDINGS[other].name}.`:''}`,act:()=>{ if(other) startPlacing(other,true); }});
    out.push({row:'Placing',key:'Esc',glyph:'✕',tip:'Cancel|Stop placing the building.',act:()=>{ui.placing=null;G.selDirty=true;}}); return out; }
  if(!units.length) out.push(selAllBtn());
  if(units.length){
    const st=stanceOf(units);
    out.push({row:'Orders',key:'A',glyph:'⚔',tip:'Attack|Click a spot or an enemy: the squad moves and engages anything on the way. They stay aggressive on later moves, until you press S (or H).',act:cmdAttack,active:ui.amove||(st==='attack'&&!ui.flare)});
    out.push({row:'Orders',key:'H',glyph:'⛉',tip:'Defensive|Hold position and only fire at targets in range. After every move they hold the new spot. Press again to switch it off.',act:cmdHold,active:st==='hold'&&!ui.amove});
    out.push({row:'Orders',key:'Q',glyph:'⊘',tip:'Hold fire|They do not shoot on their own, not even back: only at what you order them to attack (right-click an enemy). Good for slipping past a nest without waking it. Stays on after moves; press again, or A or S, to open fire.',act:cmdQuiet,active:units.every(u=>u.quiet)});
    out.push({row:'Orders',key:'S',glyph:'■',tip:'Cancel order|Stop, and drop the attack or defensive stance.',act:cmdStop});
    if(flareThrowers().length) out.push({row:'Orders',key:'L',glyph:'✶',cost:`${G.flares}`,off:!G.flares,tip:`Flare|A soldier throws a flare up to ${SQUAD.flare.range} tiles. It lights the ground for ${SQUAD.flare.time} seconds. ${G.flares} left this mission.`,act:startFlare,active:ui.flare});
    out.push(selAllBtn());
    if(units.length>1){ const cur=units[0].formation, all=cur&&units.every(u=>u.formation===cur);
      for(const [shape,f] of Object.entries(FORMATIONS)) out.push({row:'Formation',key:f.key,glyph:f.glyph,active:all&&cur.shape===shape,
        tip:`${f.name} formation|${f.tip||'Medics, Engineers and escorts in the centre.'}${shape==='line'?' Attack (A) in a line is a Sweep: they advance together and fire on the move.':''} The squad marches in this shape on every move, with the front leading; pick another one while they walk and they take it up on the way. Hold the right mouse button and drag to choose where it faces. Press again to release.`,act:()=>setFormation(shape)});
      /* always shown (greyed out without a formation), so the buttons never shift when a formation is released */
      out.push({row:'Formation',key:'E',glyph:'↔',cost:all?gapName(cur)[0]:'',off:!all,tip:`Spacing${all?': '+gapName(cur):''}|Switches between normal, wide and tight. Wide is good against spit and blasts, tight in narrow tunnels.${all?'':' Pick a formation first.'}`,act:cmdGap}); }
    const eng=units.filter(u=>u.def.builder);
    const lim=t=>(limitOf(t)===Infinity?'':` (${fielded(t)}/${limitOf(t)} in the field)`)+(buildMaxOf(t)===Infinity?'':` ${buildsSpent(t)}/${buildMaxOf(t)} built this mission; a lost one is not replaced.`);
    for(const t of loads){ const d=BUILDINGS[t]; out.push({row:'Carry',key:'D',load:t,img:ARTURL[d.art],off:atLimit(t),cost:limitOf(t)===Infinity?0:`${fielded(t)}/${limitOf(t)}`,tip:`${deployName(t)}|Set up the carried ${d.name}. Takes ${d.deployTime} seconds and keeps its damage.${lim(t)}`,act:()=>startPlacing(t,true)}); }
    const free=eng.filter(e=>!e.carry);
    /* an Engineer carrying a folded sentry still builds (Dec 2026): the Build row shows for every Engineer, only packing needs free hands */
    if(eng.length){ for(const bt of eng[0].def.builds){ const d=BUILDINGS[bt]; if(noBuild(bt)) continue;   /* this mission flies it in instead (mission.noBuild) */
      out.push({row:'Build',key:d.key,img:ARTURL[d.art],cost:buildMaxOf(bt)===Infinity?d.cost:`${buildsSpent(bt)}/${buildMaxOf(bt)}`,off:G.salvage<d.cost||atLimit(bt)||atBuildMax(bt)||waitsFirst(bt),tip:`${d.name}|${d.desc} Cost ${d.cost}.${lim(bt)}${waitsFirst(bt)?' '+waitsFirstMsg(bt):''}`,act:()=>startPlacing(bt)}); }
      const mine=f=>G.ents.some(e=>!e.dead&&e.kind==='building'&&e.built&&e.faction==='corps'&&f(e.def));
      if(free.length) out.push({row:'Carry',key:'U',glyph:'⇪',active:ui.picking==='pack',off:!mine(d=>d.portable),tip:'Pack up|Then click one of your Sentry Guns or Barricades. The Engineer folds it up and carries it, but walks slower. One at a time. Right-clicking an undamaged Sentry Gun does the same.',
        act:()=>{ ui.picking='pack'; ui.placing=null; ui.amove=false; cv.classList.add('amove'); G.selDirty=true; }});
      const bd=BUILDINGS.barricade; out.push({row:'Carry',key:'G',glyph:'⚒',active:ui.picking==='dismantle',off:!mine(d=>d.salvageBack>0),tip:`Dismantle|Then click one of your Barricades. The Engineer takes it apart and you get up to ${Math.floor(bd.cost*bd.salvageBack)} salvage back, less when it is damaged. Hold Shift to give him several one after another.`,
        act:()=>{ ui.picking=ui.picking==='dismantle'?null:'dismantle'; ui.placing=null; ui.amove=false; cv.classList.toggle('amove',!!ui.picking); G.selDirty=true; }}); }
    if(cremateOn()&&units.some(isCremator)) out.push({row:'Orders',key:'K',glyph:'♨',active:ui.picking==='cremate',tip:'Cremate|Then click a body: a fallen soldier or a carcass. The Pyro walks up to it and burns it, so the Mycelium\'s Brood cannot turn it into a Husk. Right-clicking a body with a Pyro selected does the same. Hold Shift to give him several bodies one after another. He never does it by himself.',
      act:()=>{ ui.picking=ui.picking==='cremate'?null:'cremate'; ui.placing=null; ui.amove=false; cv.classList.toggle('amove',!!ui.picking); G.selDirty=true; }});
    rogueButtons(units,out);   /* Rogue: the Medic's stabilizer */
    return out; }
  if(blds.length){ const b=blds[0];
    if(b.def.reinforce && b.built && !b.noOrders && !(G.mission.landingZone||{}).scripted){ const cap=troopCap(), full=troopCount()>=cap, fl=b.flight;
      for(const t of b.def.orders){ const d=UNITS[t]; out.push({row:'Dropship',key:d.key,img:iconUrl(t),cost:d.cost,off:!!dropWhy(b)||G.salvage<d.cost||full||(fl&&fl.cargo.length>=(b.def.cargo||6)),
        tip:`Order ${d.name}|${d.desc} Cost ${d.cost}. Delivered by dropship.${dropWhy(b)?' '+dropWhy(b):''}${cap<Infinity?` Troops: ${troopCount()}/${cap}.`:''}`,act:()=>orderDrop(b,t)}); } }
    if(b.def.trains && b.built && !G.mission.noTraining){ const s=supply(); for(const t of b.def.trains){ const d=UNITS[t];
      out.push({row:'Train',key:d.key,img:iconUrl(t),cost:d.cost,off:G.salvage<d.cost||(!G.mission.landingZone&&s.used+d.supply>s.cap)||troopCount()>=troopCap(),tip:`${d.name}|${d.desc} Cost ${d.cost}, supply ${d.supply}.`,act:()=>{ for(const x of blds) if(x.def.trains){ train(x,t); break; } }}); } } }
  return out;
}
let CMDS=[];
const TYPE_ORDER=['trooper','gunner','pyro','medic','engineer','scientist','sentry','relay','barricade'];
/* control groups: which groups a unit is in, and a row of chips above a selection: [1] 5/5 means all 5 of group 1 are selected */
function groupsOf(e){ return G&&G.groups?Object.keys(G.groups).filter(k=>(G.groups[k]||[]).includes(e)).sort():[]; }
function groupChips(sel){ const ks=Object.keys(G.groups||{}).sort(), out=[];
  for(const k of ks){ const g=(G.groups[k]||[]).filter(x=>!x.dead); if(!g.length) continue; const n=g.filter(x=>sel.includes(x)).length; if(!n) continue;
    const exact=n===g.length&&n===sel.length, gf=(G.groupForm||{})[k], fg=gf&&FORMATIONS[gf.shape];
    out.push(`<span class="gchip ${exact?'on':''}" data-tip="Group ${k}|${n} of its ${g.length} selected${exact?' (exactly this group)':''}.${fg?` Remembers its formation: ${fg.name}.`:''} Ctrl+${k} saves the selection as group ${k}, Ctrl+Shift+${k} adds it.">${k}${fg?`<b>${fg.glyph}</b>`:''}<i>${n}/${g.length}</i></span>`); }
  return out.length?`<div class="gchips"><span class="lbl">Groups</span>${out.join('')}</div>`:''; }
function unitTitle(e){ return e.vet ? `${RANKS[e.vet.rank].abbr} ${e.vet.name}${e.vet.risen?' (risen)':''} · ${e.def.name}` : e.stageName ? `${e.stageName} (turning into a Husk)` : e.def.name; }
function rankBadge(e){ return e.vet&&e.vet.rank>0 ? `<span class="rank">${RANKS[e.vet.rank].mark}</span>` : ''; }
/* the names shown before the rows; the label column is narrow (66 px), so a long row name gets a short one (Dec 2026) */
const ROW_LABEL={ Formation:'Form.', Dropship:'Drop' };
const CMD_ROWS=['Brood','Batch','Orders','Formation','Build','Carry','Train','Dropship','Placing'];
/* The Corps card has a fixed place for every button (Dec 2026), whoever is selected: a whole squad, one soldier, a building or nobody.
   A command the selection cannot use stays in its place as a dark button without a click or a hotkey (a "ghost": not in CMDS); its tooltip
   says what it needs. The rows and the width of the card never change either, so the selection panel beside it keeps its size.
   Slot: at = CMDS row|key (|load for D), name, need = the tooltip of the ghost; need:null = an empty place (the mission does not have it now).
   The Mycelium's card keeps its own rows (swarmButtons): there every button is always in the list already. */
function corpsSlots(){ const art=t=>ARTURL[BUILDINGS[t].art], one='Select one or more soldiers first.', two='Select two or more soldiers first.', eng='Select an Engineer first.';
  const O=(key,glyph,name,need=one)=>({at:'Orders|'+key,key,glyph,name,need});
  return [
    ['Orders',[ O('A','⚔','Attack'), O('H','⛉','Defensive'), O('Q','⊘','Hold fire'), O('S','■','Cancel order'), O('L','✶','Flare','Select a Trooper, Gunner or Pyro first.'), O('^A','⊞','Select all',''),
      isRogue()?O('J','✚','Stabilizer','Select the Medic first.'):O('K','♨','Cremate',cremateOn()?'Select a Pyro first.':null) ]],
    ['Formation',[ ...Object.values(FORMATIONS).map(f=>({at:'Formation|'+f.key,key:f.key,glyph:f.glyph,name:f.name+' formation',need:two})),
      {at:'Formation|E',key:'E',glyph:'↔',name:'Spacing',need:two} ]],
    ['Build',[ ...UNITS.engineer.builds.map(t=>({at:'Build|'+BUILDINGS[t].key,key:BUILDINGS[t].key,img:art(t),name:BUILDINGS[t].name,need:noBuild(t)?null:eng})),
      {at:'Placing|Esc',key:'Esc',need:null} ]],
    ['Carry',[ ...['sentry','barricade'].map(t=>({at:'Carry|D|'+t,key:'D',img:art(t),name:deployName(t),need:`Only for an Engineer who carries a folded ${BUILDINGS[t].name}.`})),
      {at:'Carry|U',key:'U',glyph:'⇪',name:'Pack up',need:'Select an Engineer with free hands first.'}, {at:'Carry|G',key:'G',glyph:'⚒',name:'Dismantle',need:eng} ]] ]; }
/* which slot a command belongs in; the building being placed lights up on its own Build or Carry button */
function cmdSlot(c){ const placed=c.row==='Placing'&&c.key!=='Esc', row=placed?(ui.placing.deploy?'Carry':'Build'):c.row||'Orders';
  return row+'|'+c.key+(row==='Carry'&&c.key==='D'?'|'+(placed?ui.placing.type:c.load):''); }
function renderCmdCard(){ CMDS=cmdButtons();
  const hl=G.tutHL&&G.tutHL.keys;
  const face=c=>(c.img?`<img alt="" src="${c.img}">`:`<span class="glyph">${c.glyph}</span>`)+`<span class="key">${c.key}</span>`;
  const btn=(c,i)=>`<button type="button" class="cmd ${c.off?'off':''} ${c.active?'active':''} ${hl&&hl.includes(String(c.key).toLowerCase())?'tut-hl':''}" data-cmd="${i}" data-key="${c.key||''}" data-tip="${c.tip}">${face(c)}${c.cost?`<span class="cost">${c.cost}</span>`:''}</button>`;
  const ghost=s=>s.need==null?'<span class="cmd gap"></span>':`<span class="cmd ghost" data-ghost="${s.at}" data-tip="${s.name}|${ui.placing?'First place the building, or press Esc.':s.need}">${face(s)}</span>`;
  const row=(r,html)=>`<div class="cmdrow"><span class="cmdlbl">${ROW_LABEL[r]||r}</span><div class="cmdbtns">${html}</div></div>`;
  const all=CMDS.map((c,i)=>[c,i]), plain=r=>all.filter(([c])=>(c.row||'Orders')===r).map(([c,i])=>btn(c,i)).join('');
  let html;
  if(G.side==='swarm') html=CMD_ROWS.map(r=>{ const b=plain(r); return b?row(r,b):''; }).join('');
  else { const left=new Map(all.map(([c,i])=>[cmdSlot(c),[c,i]])), shop=['Train','Dropship'].filter(r=>CMDS.some(c=>c.row===r));
    html=corpsSlots().map(([r,slots])=>{
      if(r==='Build'&&shop.length) return shop.map(x=>row(x,plain(x))).join('');   /* a selected building: its orders take the place of the Build row */
      let h=slots.map(s=>{ const hit=left.get(s.at); left.delete(s.at); return hit?btn(...hit):ghost(s); }).join('');
      for(const [k,hit] of left) if(k.startsWith(r+'|')) h+=btn(...hit);   /* a command without a slot of its own goes last, so it moves nothing */
      return row(r,h); }).join(''); }
  $('#cmdcard').innerHTML=html;
  if(typeof paintCmdFlash==='function') paintCmdFlash(); }   /* a pressed button keeps its lit edge through the rebuild (20b-button-flash.js) */
