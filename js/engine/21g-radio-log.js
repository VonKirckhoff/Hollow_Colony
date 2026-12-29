'use strict';
/* ---------- 2t. the radio log (late Dec 2026) ----------
   Pause menu → Radio log: everything that was said this mission, newest first, also what only goes to the log (note() in 16-messages.js:
   new objectives, "Sentry Gun online", reinforcements on the ground …). G.msgLog travels with a saved game. */
function buildRadioLog(){ const L=(G&&G.msgLog)||[];
  $('#log-list').innerHTML=L.length?[...L].reverse().map(m=>`<div class="msg ${m.kind}"><time>${fmtTime(m.t)}</time><div><span class="who">${m.who.toUpperCase()}</span><span class="txt">${m.text}</span></div></div>`).join(''):'<p class="hint">Nothing on the radio yet.</p>';
  $('#log-list').scrollTop=0; }
SCREENS.push('log');
$('#p-log').addEventListener('click',()=>{ buildRadioLog(); show('log'); $('#log-list').scrollTop=0; $('#log-back').focus({preventScroll:true}); });
$('#log-back').addEventListener('click',()=>{ if(G&&!G.over&&ui.mode==='pause'){ show('pause'); $('#p-log').focus({preventScroll:true}); } else goMenu('menu'); });
