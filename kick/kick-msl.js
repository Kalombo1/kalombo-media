(function(){
if(window.__kickAgent)return;window.__kickAgent=1;
var CFG={sandbox:'crunchpembrokepines-1ocwpv',agent:'kick-desk',lk:'https://cdn.jsdelivr.net/npm/livekit-client@2.25.0/dist/livekit-client.umd.js'};
var ORANGE='#ff6b2c';
var ES=/^es/i.test(document.documentElement.lang||'')||location.pathname.indexOf('/es/')===0;
var T=ES?{ask:'Preg\u00fantale a Kick',askLabel:'Habla con Kick, el coach de voz del laboratorio',title:'Kick \u00b7 Coach del laboratorio',ready:'Listo',listening:'Escuchando',thinking:'Pensando',speaking:'Hablando',connecting:'Conectando',initializing:'Iniciando',tour:'Recorrido',tourTitle:'Hacer el recorrido',close:'Terminar y cerrar',ph:'Habla o escribe aqu\u00ed',msg:'Mensaje para Kick',micLabel:'Activar o silenciar tu micr\u00f3fono',send:'Enviar',conn:'Conectando con Kick\u2026',noLib:'No se pudo cargar la voz',tok:'El servidor respondi\u00f3 ',cant:'No se pudo conectar',retry:'. Int\u00e9ntalo de nuevo en un momento.',noMic:'Micr\u00f3fono no disponible. Puedes escribirle a Kick.',noMic2:'Micr\u00f3fono no disponible.',disc:'Kick se desconect\u00f3. Toca Mic para empezar de nuevo.',micOff:'Mic apagado. Puedes seguir escribiendo.',sendFail:'No se pudo enviar.',done:'Recorrido terminado. Preg\u00fantale a Kick lo que quieras, por voz o escribiendo.',gateH:'Bienvenido al laboratorio',gateP:'Kalombo me pidi\u00f3 que te diera un recorrido antes de empezar. Dura unos cuatro minutos. Sube el volumen.',gateB:'Empezar el recorrido',tourH:'Recorrido',start:'Empezando\u2026',stop:'Parada ',of:' de ',sound:'Toca para escuchar a Kick',voice:'es'}:
{ask:'Ask Kick',askLabel:'Talk to Kick, the lab voice coach',title:'Kick \u00b7 Lab coach',ready:'Ready',listening:'Listening',thinking:'Thinking',speaking:'Talking',connecting:'Connecting',initializing:'Starting',tour:'Tour',tourTitle:'Take the tour',close:'End and close',ph:'Talk, or type here',msg:'Message to Kick',micLabel:'Mute or unmute your microphone',send:'Send',conn:'Connecting to Kick\u2026',noLib:'Could not load the voice library',tok:'Token server said ',cant:'Could not connect',retry:'. You can try again in a moment.',noMic:'Microphone not available. You can type to Kick instead.',noMic2:'Microphone not available.',disc:'Kick disconnected. Tap Mic to start again.',micOff:'Mic off. You can still type.',sendFail:'Could not send that.',done:'Tour complete. Ask Kick anything, by voice or by typing.',gateH:'Welcome to the Movement Screen Lab',gateP:'Kalombo asked me to give you a tour before you start. It takes about four minutes. Turn your sound on.',gateB:'Start the tour',tourH:'Lab tour',start:'Starting\u2026',stop:'Stop ',of:' of ',sound:'Tap to hear Kick',voice:'en'};
function ready(fn){document.readyState==='loading'?document.addEventListener('DOMContentLoaded',fn):fn()}
ready(function(){try{init()}catch(e){if(window.console)console.warn('Kick agent',e)}});
function init(){
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var css=''+
'#kk-launch{position:fixed;right:18px;bottom:18px;z-index:2147483000;display:flex;align-items:center;gap:10px;background:#111;color:#fff;border:2px solid '+ORANGE+';border-radius:999px;padding:10px 16px 10px 10px;font:600 14px/1 Jost,Arial,sans-serif;letter-spacing:.04em;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.35)}'+
'#kk-launch .dot{width:34px;height:34px;border-radius:50%;background:'+ORANGE+';display:grid;place-items:center}'+
'#kk-launch svg{width:18px;height:18px}'+
'#kk-panel{position:fixed;right:18px;bottom:18px;z-index:2147483001;width:360px;max-width:calc(100vw - 24px);height:480px;max-height:calc(100vh - 90px);display:none;flex-direction:column;background:#111;color:#f4f1ec;border:1px solid #2d2d33;border-top:3px solid '+ORANGE+';box-shadow:0 18px 48px rgba(0,0,0,.45);font:400 14px/1.45 Jost,Arial,sans-serif}'+
'#kk-panel.on{display:flex}'+
'#kk-head{display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid #2d2d33}'+
'#kk-head b{font-weight:600;letter-spacing:.06em;text-transform:uppercase;font-size:13px}'+
'#kk-state{margin-left:auto;font-size:12px;color:#b8bac2;display:flex;align-items:center;gap:6px}'+
'#kk-state i{width:8px;height:8px;border-radius:50%;background:#555;display:inline-block}'+
'#kk-state.listening i{background:#16a34a;animation:kkp 1s infinite}#kk-state.speaking i{background:'+ORANGE+';animation:kkp .6s infinite}#kk-state.thinking i{background:#d97706;animation:kkp .9s infinite}'+
'@keyframes kkp{50%{opacity:.3}}'+
'#kk-x{background:none;border:0;color:#fff;font-size:20px;cursor:pointer;padding:0 4px;line-height:1}'+
'#kk-log{flex:1;overflow:auto;padding:12px 14px;display:flex;flex-direction:column;gap:8px}'+
'.kk-m{max-width:88%;padding:8px 11px;border-radius:12px;white-space:pre-wrap}'+
'.kk-a{background:#1f1f24;align-self:flex-start;border-top-left-radius:3px}'+
'.kk-u{background:'+ORANGE+';color:#111;align-self:flex-end;border-top-right-radius:3px}'+
'.kk-s{align-self:center;font-size:12px;color:#8f9099;text-align:center}'+
'.kk-live{opacity:.7}'+
'#kk-foot{display:flex;gap:8px;padding:10px 12px;border-top:1px solid #2d2d33}'+
'#kk-in{flex:1;min-width:0;background:#1f1f24;border:1px solid #33333a;color:#fff;padding:9px 10px;font:inherit}'+
'#kk-mic,#kk-send{border:0;background:'+ORANGE+';color:#111;font:600 13px/1 Jost,Arial,sans-serif;padding:0 12px;cursor:pointer}'+
'#kk-mic.off{background:#33333a;color:#fff}'+
'#kk-mascot{position:fixed;left:0;top:0;z-index:2147482999;width:64px;height:64px;pointer-events:none;transition:transform .9s cubic-bezier(.3,1.4,.5,1);will-change:transform}'+
'#kk-mascot .bob{animation:kkb 2.4s ease-in-out infinite}'+
'@keyframes kkb{50%{transform:translateY(-8px)}}'+
'#kk-mascot.talk .mouth{animation:kkt .25s infinite alternate}'+
'@keyframes kkt{to{transform:scaleY(2.2)}}'+
'.kk-hl{outline:3px solid '+ORANGE+'!important;outline-offset:4px!important;box-shadow:0 0 0 9999px rgba(0,0,0,.28)!important;position:relative;z-index:2147482990}'+
'#kk-tour{position:fixed;inset:0;z-index:2147482980;background:rgba(0,0,0,.55)}'+
'#kk-tcard{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2147483002;width:min(420px,calc(100vw - 32px));background:#111;color:#f4f1ec;border-top:3px solid '+ORANGE+';padding:22px;font:400 15px/1.5 Jost,Arial,sans-serif;box-shadow:0 18px 48px rgba(0,0,0,.5)}'+
'#kk-tcard.mini{left:12px;right:12px;top:auto;bottom:12px;transform:none;width:auto;max-width:520px;margin:0 auto;padding:14px 16px;font-size:15px}'+
'#kk-tcard .tstep{font-size:12px;color:#b8bac2;letter-spacing:.06em;text-transform:uppercase;margin-bottom:6px}'+
'#kk-tcap{max-height:22vh;overflow:auto}'+
'@media (max-width:600px){ #kk-tcard.mini{left:8px;right:8px;bottom:8px;padding:10px 12px;font-size:14px;line-height:1.4}#kk-tcard.mini h3{display:none}#kk-tcap{max-height:20vh}}'+
'#kk-tcard h3{margin:0 0 8px;font:600 13px/1.2 Jost,Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:'+ORANGE+'}'+
'#kk-tcard button{margin-top:14px;border:0;background:'+ORANGE+';color:#111;font:600 14px/1 Jost,Arial,sans-serif;padding:12px 18px;cursor:pointer}'+
'#kk-snd{margin:0 12px 8px;border:0;background:'+ORANGE+';color:#111;font:600 13px/1 Jost,Arial,sans-serif;padding:10px;cursor:pointer}'+
'#kk-tcard #kk-tsnd{margin-top:8px;padding:9px 14px;font-size:13px}'+
'#kk-tbtn{background:none;border:1px solid #444;color:#ddd;font:600 11px/1 Jost,Arial,sans-serif;letter-spacing:.08em;padding:5px 8px;cursor:pointer;text-transform:uppercase}'+
'@media (max-width:600px){ #kk-panel{right:6px;bottom:6px;height:60vh}#kk-launch{right:12px;bottom:12px;padding:8px}#kk-launch .t{display:none}}';
var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
var mic='<svg viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2.4" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
var launch=document.createElement('button');launch.id='kk-launch';launch.type='button';launch.setAttribute('aria-label',T.askLabel);
launch.innerHTML='<span class="dot">'+mic+'</span><span class="t">'+T.ask+'</span>';
var panel=document.createElement('div');panel.id='kk-panel';panel.setAttribute('role','dialog');panel.setAttribute('aria-label',T.askLabel);
panel.innerHTML='<div id="kk-head"><b>'+T.title+'</b><span id="kk-state"><i></i><span>'+T.ready+'</span></span><button id="kk-tbtn" type="button" title="'+T.tourTitle+'">'+T.tour+'</button><button id="kk-x" type="button" aria-label="'+T.close+'">×</button></div>'+
'<div id="kk-log" aria-live="polite"></div>'+
'<button id="kk-snd" type="button" hidden>'+T.sound+'</button>'+
'<div id="kk-foot"><input id="kk-in" type="text" placeholder="'+T.ph+'" aria-label="'+T.msg+'"><button id="kk-mic" type="button" aria-label="'+T.micLabel+'">Mic</button><button id="kk-send" type="button">'+T.send+'</button></div>';
var mascot=document.createElement('div');mascot.id='kk-mascot';mascot.setAttribute('aria-hidden','true');
mascot.innerHTML='<svg class="bob" viewBox="0 0 64 64" width="64" height="64"><defs><radialGradient id="kkg" cx="40%" cy="35%" r="65%"><stop offset="0" stop-color="#ffb27f"/><stop offset="1" stop-color="'+ORANGE+'"/></radialGradient></defs><ellipse cx="32" cy="58" rx="14" ry="3" fill="rgba(0,0,0,.18)"/><path d="M32 6c13 0 22 9 22 22 0 14-10 24-22 24S10 42 10 28C10 15 19 6 32 6z" fill="url(#kkg)" stroke="#111" stroke-width="2.5"/><path d="M26 7c2-5 9-6 11-2" stroke="#111" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="24.5" cy="27" r="4.6" fill="#fff" stroke="#111" stroke-width="2"/><circle cx="39.5" cy="27" r="4.6" fill="#fff" stroke="#111" stroke-width="2"/><circle class="pl" cx="25.5" cy="27.5" r="2.1" fill="#111"/><circle class="pr" cx="40.5" cy="27.5" r="2.1" fill="#111"/><rect class="mouth" x="27" y="36" width="10" height="3" rx="1.5" fill="#111" style="transform-origin:32px 37.5px"/><path d="M8 30c-4 1-5 6-2 8M56 30c4 1 5 6 2 8" stroke="#111" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>';
document.body.appendChild(mascot);document.body.appendChild(launch);document.body.appendChild(panel);
var log=$('#kk-log'),input=$('#kk-in'),micBtn=$('#kk-mic'),stateEl=$('#kk-state');
var hlEl=null,hlTok=0;
function home(){var w=window.innerWidth,h=window.innerHeight,open=panel.classList.contains('on');moveMascot(open?Math.max(8,w-Math.min(360,w-24)-18-70):w-90,open?h-Math.min(480,h-90)-8:h-150)}
function moveMascot(x,y){mascot.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px)'}
function clearHl(){if(hlEl){hlEl.classList.remove('kk-hl');hlEl=null}}
function point(el,keep){if(!el)return;clearHl();var tok=++hlTok;try{if(touring){el.style.scrollMarginTop='70px';el.scrollIntoView({behavior:'smooth',block:'start'})}else el.scrollIntoView({behavior:'smooth',block:'center'})}catch(e){}
setTimeout(function(){if(tok!==hlTok||!el.isConnected)return;var r=el.getBoundingClientRect(),x=r.left-58,y=r.top-40;if(x<4)x=Math.min(window.innerWidth-70,r.right+6);if(y<4)y=r.bottom+4;moveMascot(x,y);el.classList.add('kk-hl');hlEl=el;
if(!keep)setTimeout(function(){if(hlEl===el)clearHl()},9000)},450)}
window.addEventListener('resize',function(){if(!hlEl)home()});
document.addEventListener('mousemove',function(e){var pl=$('.pl',mascot),pr=$('.pr',mascot),m=mascot.getBoundingClientRect();var dx=Math.max(-1.6,Math.min(1.6,(e.clientX-m.left-32)/120)),dy=Math.max(-1.6,Math.min(1.6,(e.clientY-m.top-27)/120));pl.setAttribute('cx',24.5+dx);pl.setAttribute('cy',27+dy);pr.setAttribute('cx',39.5+dx);pr.setAttribute('cy',27+dy)});
home();
function add(who,text){var d=document.createElement('div');d.className='kk-m kk-'+who;d.textContent=text;log.appendChild(d);log.scrollTop=log.scrollHeight;return d}
function setState(s){var label={listening:T.listening,thinking:T.thinking,speaking:T.speaking,connecting:T.connecting,initializing:T.initializing}[s]||T.ready;stateEl.className=s||'';stateEl.lastChild.textContent=label;mascot.classList.toggle('talk',s==='speaking')}
function txt(el){return (el&&el.textContent||'').replace(/\s+/g,' ').trim()}
function norm(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim()}
function visible(el){return !!(el&&el.offsetParent!==null&&!el.closest('.hide'))}
function best(said,list){var s=norm(said),b=null,score=0;list.forEach(function(it){var n=norm(it.label);if(!n)return;var sc=0;if(s.indexOf(n)>=0||n.indexOf(s)>=0)sc=100+Math.min(n.length,s.length);else n.split(' ').forEach(function(w){if(w.length>2&&(' '+s+' ').indexOf(' '+w+' ')>=0)sc+=w.length});if(sc>score){score=sc;b=it}});return score>=3?b:null}
function wait(ms){return new Promise(function(r){setTimeout(r,ms)})}
function signedIn(){return !!($('#me')&&$('#me').value)}
function tab(v){var b=$('#nav button[data-t="'+v+'"]');if(b)b.click();return !!b}
function activeTab(){var b=$('#nav button.on');return b?b.dataset.t:''}
function playState(){var box=$('#play .box');if(!box)return undefined;var o={header:txt($('.lab',box)),member:txt($('.who',box))};var sc=$('.sc',box);
 if(sc){o.finished=true;o.score=txt(sc);o.verdict=txt($('h2',box))}else{o.question=txt($('h2',box));o.options=$$('#ops .opt').map(function(b,i){return (i+1)+'. '+txt(b)});o.feedback=txt($('#fb p'))||undefined}
 var stk=$('.stk',box);if(stk)o.value_on_the_table=$$('li',stk).map(function(l){return txt(l)});return o}
function caseCards(){return $$('#caseList .c')}
function caseName(c){return txt($('b.ser',c))}
var A={
 state:function(){return{tab:activeTab(),trainer:$('#me')?$('#me').value:'',trainer_names:$$('#me option').filter(function(o){return o.value}).map(function(o){return o.value}),status:txt($('#mel2')),
   levels:$$('#lvls .lv').map(function(l){return txt(l)}),members:caseCards().map(function(c){return caseName(c)+(c.classList.contains('wi')?' (walk-in)':'')}),roleplay:playState()}},
 tab:function(a){if(!tab(a.tab))return{error:'unknown tab'};point($('#'+a.tab+' .box'));return{ok:true,tab:a.tab}},
 highlight:function(a){var q=norm(a.query).split(' ').filter(function(w){return w.length>2});var els=$$('main h2, main h3, main .say, main .c, main .lab, main p, main .lv, main table, #who, #start, #me');var b=null,sc=0;
   els.forEach(function(e){var t=norm(e.textContent+' '+(e.id||'')),s=0;q.forEach(function(w){if(t.indexOf(w)>=0)s+=w.length});s=s*1000-Math.min(999,t.length);if(s>sc){sc=s;b=e}});
   if(!b||sc<3000)return{error:'nothing matched'};var sec=b.closest('section');if(sec&&!sec.classList.contains('on'))tab(sec.id);point(b);return{ok:true,text:txt(b).slice(0,500)}},
 trainer:function(a){var opts=$$('#me option').filter(function(o){return o.value});var m=best(a.name,opts.map(function(o){return{label:o.value}}));if(!m)return{error:'name not on the list',names:opts.map(function(o){return o.value})};
   var s=$('#me');s.value=m.label;s.dispatchEvent(new Event('change',{bubbles:true}));point(s);return{ok:true,trainer:m.label,status:txt($('#mel2'))}},
 case:function(a){tab('cases');var list=caseCards();var m=best(a.name,list.map(function(c){return{label:caseName(c),el:c}}));if(!m)return{error:'no member by that name',members:list.map(caseName)};setTimeout(function(){point(m.el,true)},300);return{ok:true,case_file:txt(m.el).slice(0,900)}},
 roleplay:async function(a){if(!signedIn())return{error:'choose the trainer name first (trainer action)'};tab('practice');await wait(200);
   if(a.level){var lv=$('#lvls .lv[data-l="'+a.level+'"]');if(!lv)return{error:'levels are 1 to 3'};if(lv.classList.contains('lock'))return{error:'level '+a.level+' is locked'};lv.click();await wait(100)}
   var w=$('#who');if(a.member&&!/^(random|any)$/i.test(a.member)){var opts=$$('option',w).filter(function(o){return o.value!==''});var m=best(a.member,opts.map(function(o){return{label:o.textContent.split(' · ')[0],v:o.value}}));if(!m)return{error:'no member by that name'};w.value=m.v}else w.value='';
   $('#start').onclick();await wait(400);point($('#play .box h2'),true);return playState()},
 pick:async function(a){var opts=$$('#ops .opt');if(!opts.length)return{error:'no roleplay question on screen'};if($('#fb').innerHTML)return{error:'already answered; say next'};var o=opts[(a.number|0)-1];if(!o)return{error:'pick 1 to '+opts.length};point(o,true);await wait(500);o.click();await wait(300);return{you_chose:txt(o),result:txt($('#fb p')),value_on_the_table:playState().value_on_the_table}},
 next:async function(){var n=$('#nx');if(!n)return{error:'nothing to advance'};n.click();await wait(400);var h=$('#play .box h2');if(h)point(h,true);return playState()},
 open:function(a){var url={closing_lab:'/salestraining/closingpt',booking_desk:'/salestraining/nmubooking',scoreboard:'/salestraining/ptscoreboard',playbook:'/salestraining/playbook',spanish:'/es/salestraining/movementscreen',english:'/salestraining/movementscreen'}[a.page];if(!url)return{error:'unknown page'};
   if(a.page==='spanish'||a.page==='english'){try{localStorage.setItem('cpp_lang',a.page==='spanish'?'es':'en')}catch(e){}}setTimeout(function(){disconnect();location.href=url},2500);return{ok:true,opening:url}}
};
async function runAction(payload){var a;try{a=JSON.parse(payload||'')}catch(e){return JSON.stringify({error:'bad payload'})}
var f=a&&A[a.action];if(!f)return JSON.stringify({error:'unknown action'});try{var r=await f(a);return JSON.stringify(r)}catch(e){return JSON.stringify({error:String(e&&e.message||e)})}}
window.__kickRun=runAction;
var room=null,LK=null,connecting=false,micOn=true,segs={};
function loadLK(){return new Promise(function(res,rej){if(window.LivekitClient)return res(window.LivekitClient);var s=document.createElement('script');s.src=CFG.lk;s.onload=function(){res(window.LivekitClient)};s.onerror=function(){rej(new Error(T.noLib))};document.head.appendChild(s)})}
async function getToken(mode){var r=await fetch('https://cloud-api.livekit.io/api/v2/sandbox/connection-details',{method:'POST',headers:{'X-Sandbox-ID':CFG.sandbox,'Content-Type':'application/json'},body:JSON.stringify({room_name:'kick-'+Math.random().toString(36).slice(2,10),participant_name:'msr-'+Math.random().toString(36).slice(2,8),participant_attributes:{'kick.mode':mode||'chat','kick.lang':ES?'es':'en','kick.page':'msl'},room_config:{agents:[{agent_name:CFG.agent}]}})});
if(!r.ok)throw new Error(T.tok+r.status);var j=await r.json();return{url:j.serverUrl||j.server_url,token:j.participantToken||j.participant_token}}
async function connect(mode){if(room||connecting)return;connecting=true;setState('connecting');var note=add('s',T.conn);
try{LK=await loadLK();var cd=await getToken(mode);var rm=new LK.Room({adaptiveStream:true,dynacast:true});
 var reg=rm.registerRpcMethod?rm.registerRpcMethod.bind(rm):rm.localParticipant.registerRpcMethod.bind(rm.localParticipant);
 reg('kick.ui',function(d){return runAction(d.payload)});
 rm.registerTextStreamHandler('lk.transcription',async function(reader,who){var at=reader.info.attributes||{},id=at['lk.segment_id']||reader.info.id,isMe=who&&who.identity===rm.localParticipant.identity;
  var el=segs[id];if(!el){el=add(isMe?'u':'a','');el.classList.add('kk-live');segs[id]=el}
  for await (var chunk of reader){el.textContent+=chunk;log.scrollTop=log.scrollHeight}
  if(at['lk.transcription_final']!=='false')el.classList.remove('kk-live')});
 rm.on(LK.RoomEvent.TrackSubscribed,function(track){if(track.kind==='audio'){var a=track.attach();a.setAttribute('playsinline','');a.style.display='none';document.body.appendChild(a);try{var p=a.play();if(p&&p.catch)p.catch(function(){showSnd(true)})}catch(e){}}});
 rm.on(LK.RoomEvent.AudioPlaybackStatusChanged,function(){showSnd(!rm.canPlaybackAudio)});
 rm.on(LK.RoomEvent.ParticipantAttributesChanged,function(ch,p){if(ch&&ch['lk.agent.state'])setState(ch['lk.agent.state'])});
 rm.on(LK.RoomEvent.Disconnected,function(){if(room===rm)room=null;setState('');add('s',T.disc);showSnd(false)});
 await rm.connect(cd.url,cd.token);room=rm;try{await rm.startAudio()}catch(e){}showSnd(!rm.canPlaybackAudio);
 note.remove();
 try{await rm.localParticipant.setMicrophoneEnabled(true);micOn=true;micBtn.classList.remove('off')}catch(e){micOn=false;micBtn.classList.add('off');add('s',T.noMic);try{var ac=new (window.AudioContext||window.webkitAudioContext)(),g=ac.createGain(),o=ac.createOscillator(),dst=ac.createMediaStreamDestination();g.gain.value=0;o.connect(g);g.connect(dst);o.start();await rm.localParticipant.publishTrack(dst.stream.getAudioTracks()[0],{source:LK.Track.Source.Microphone,name:'silence'})}catch(e2){}}}
catch(e){note.textContent=(e&&e.message||T.cant)+T.retry;setState('');room=null}
connecting=false}
var actx=null;
function unlockAudio(){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();if(actx.state!=='running')actx.resume();var b=actx.createBuffer(1,1,22050),src=actx.createBufferSource();src.buffer=b;src.connect(actx.destination);src.start(0)}catch(e){}
 try{if(window.speechSynthesis&&!unlockAudio.tts){var u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u);unlockAudio.tts=1}}catch(e){}
 try{if(room)room.startAudio().then(function(){showSnd(!room||!room.canPlaybackAudio)}).catch(function(){})}catch(e){}
 $$('audio').forEach(function(a){try{if(a.paused){var p=a.play();if(p&&p.catch)p.catch(function(){})}}catch(e){}})}
function showSnd(on){var b=$('#kk-snd'),c=$('#kk-tsnd');if(b)b.hidden=!on;if(c)c.hidden=!on}
document.addEventListener('pointerdown',function(){if(room&&!room.canPlaybackAudio)unlockAudio()},true);
function disconnect(){var r=room;room=null;if(r){try{r.disconnect()}catch(e){}}setState('')}
function open(){unlockAudio();panel.classList.add('on');launch.style.display='none';home();connect()}
function close(){if(touring)return;panel.classList.remove('on');launch.style.display='';disconnect();clearHl();setTimeout(home,50)}
launch.onclick=open;$('#kk-x').onclick=close;
micBtn.onclick=async function(){unlockAudio();if(!room){return connect()}micOn=!micOn;try{await room.localParticipant.setMicrophoneEnabled(micOn)}catch(e){micOn=false;add('s',T.noMic2)}micBtn.classList.toggle('off',!micOn);if(!micOn)add('s',T.micOff)};
async function send(){unlockAudio();var v=input.value.trim();if(!v)return;input.value='';add('u',v);if(!room){await connect();if(!room)return;await wait(1500)}try{await room.localParticipant.sendText(v,{topic:'lk.chat'})}catch(e){add('s',T.sendFail)}}
$('#kk-send').onclick=send;$('#kk-snd').onclick=unlockAudio;input.onkeydown=function(e){if(e.key==='Enter')send()};
window.addEventListener('pagehide',disconnect);

/* ---------- guided tour (first visit) ---------- */
var TOUR_KEY='kick.msl.tour.v1'+(ES?'.es':''),touring=false;
var STOPS=[
 {"tab": "study", "sel": ".hero h1", "text": "Kalombo asked me to give you a tour. I'm Kick, your lab coach. This is the Movement Screen Lab, where you learn to run the twenty-minute screen at the Kickoff, so the member feels in their own body why they need a coach."},
 {"sel": ".me", "text": "Start here. Pick your name so every rep counts toward your level. The light shows where you stand: red means you're still learning, yellow means you're moving, and green means Closer level or above with five reps this week."},
 {"sel": "#nav", "text": "There are four tabs: Study, Case files, Practice, and Scoreboard. Let's walk through each one."},
 {"tab": "study", "sel": "#study .pro", "text": "Read this first. We're pros. Training a new member before you know their why is amateur hour. The movement screen is a mandatory part of every Kickoff, and the first workout is always scheduled for a future session. The screen is the close: it's built to get the yes on the floor, and the table is where you write it up."},
 {"tab": "study", "sel": "#study .pro + .box", "text": "Study is the playbook every roleplay is scored against. The screen is not a test. Learn this question word for word: if we weren't working together today, how would you properly adjust the exercises moving forward?"},
 {"tab": "study", "sel": "#study .grid", "text": "These are the rounds. Open with their goal and their why. Round one, observe and motivate, and tie every finding to their goal. Round two, coach and adjust, so they feel the fix. Round three, challenge them, and tell them: this is what a session with me feels like. Walk-ins have no goal yet, so find the why first."},
 {"tab": "study", "sel": "#study .rsp", "text": "Regress, stay, progress. Regress means make it easier. Stay means keep it and fix it with one cue. Progress means make it harder. Too hard and they leave. Too easy and they think they can do it alone. Get the call right, and they buy the coach."},
 {"tab": "study", "sel": "#moves", "text": "These are the six movements: squat, hinge, lunge, push up, plank, and row. Each card shows the regressions, the progressions, and what to watch for. Any joint flag on the PAR-Q starts on the regression side."},
 {"tab": "study", "sel": "#study .scr2", "text": "These are the scripts that close: on the floor in round three, the walk back to the table, the write-up, and what to say when they hesitate. Practice them out loud until they're yours."},
 {"tab": "cases", "sel": "#cases .box", "text": "Case files are the twelve members you'll practice against. Eight agreed to a goal at their Kickoff. Four are walk-ins, with the orange border, and they don't have a goal yet."},
 {"tab": "cases", "sel": "#caseList .c", "text": "Every card has the member's bullseye, why it matters, their FIT-SCAN, and their own screen: what you'll see in round one, the fix for round two, and the challenge for round three. Their objection stays hidden, just like on the floor."},
 {"tab": "practice", "sel": "#lvls", "text": "Practice is the scored roleplay. Rookie needs seventy to pass, Closer needs eighty, and Finisher needs eighty-five. Higher levels add curveballs, and the levels unlock in order."},
 {"tab": "practice", "sel": "#who", "text": "Pick a member or go random, then press Start roleplay. There are seven turns. Every strong answer adds to the value on the table, so you can see the case you're building before you ask for the yes."},
 {"tab": "board", "sel": "#board .box", "text": "The Scoreboard ranks the team by level passed, then by average score. Green means five reps a week at Closer or above."},
 {"sel": "#cpp-langlink", "text": "Up top, you can switch the whole lab to Spanish with the E S button."},
 {"sel": "#kk-launch", "text": "And I'm always here in the corner. Tap Ask Kick, and I can open a case file, start a roleplay with any member, read you the options, or explain any round."},
 {"tab": "study", "sel": ".hero h1", "text": "Last tips from Kalombo: read the case file before every rep, sell every round, and run five reps a week. Run the screen. Earn the yes. That's the tour. What would you like to do first?"}
];
var STOPS_ES=[
 {"tab": "study", "sel": ".hero h1", "text": "Kalombo me pidi\u00f3 que te diera un recorrido. Soy Kick, tu coach del laboratorio. Este es el Laboratorio de Evaluaci\u00f3n de Movimiento, donde aprendes a hacer la evaluaci\u00f3n de veinte minutos en el Kickoff, para que el miembro sienta en su propio cuerpo por qu\u00e9 necesita un coach."},
 {"sel": ".me", "text": "Empieza aqu\u00ed. Elige tu nombre para que cada repetici\u00f3n cuente para tu nivel. La luz te dice d\u00f3nde est\u00e1s: rojo significa que todav\u00eda est\u00e1s aprendiendo, amarillo que vas avanzando, y verde que est\u00e1s en nivel Closer o m\u00e1s, con cinco repeticiones esta semana."},
 {"sel": "#nav", "text": "Hay cuatro pesta\u00f1as: Estudio, Expedientes, Pr\u00e1ctica y Marcador. Vamos a verlas una por una."},
 {"tab": "study", "sel": "#study .pro", "text": "Lee esto primero. Somos profesionales. Entrenar a un miembro nuevo antes de conocer su porqu\u00e9 es de aficionados. La evaluaci\u00f3n de movimiento es parte obligatoria de cada Kickoff, y el primer entrenamiento siempre se agenda para una sesi\u00f3n futura. La evaluaci\u00f3n es el cierre: est\u00e1 dise\u00f1ada para conseguir el s\u00ed en el piso, y en la mesa se completa el registro."},
 {"tab": "study", "sel": "#study .pro + .box", "text": "Estudio es la gu\u00eda con la que se califica cada roleplay. La evaluaci\u00f3n no es un examen. Apr\u00e9ndete esta pregunta palabra por palabra: si hoy no estuvi\u00e9ramos trabajando juntos, \u00bfc\u00f3mo ajustar\u00eda correctamente los ejercicios de aqu\u00ed en adelante?"},
 {"tab": "study", "sel": "#study .grid", "text": "Estas son las rondas. Abre con su meta y su porqu\u00e9. Ronda uno, observa y motiva, y conecta cada hallazgo con su meta. Ronda dos, corrige y ajusta, para que sienta la correcci\u00f3n. Ronda tres, r\u00e9talo y dile: as\u00ed se siente una sesi\u00f3n conmigo. Los que llegan sin cita todav\u00eda no tienen meta, as\u00ed que primero encuentra el porqu\u00e9."},
 {"tab": "study", "sel": "#study .rsp", "text": "Regresar, mantener, progresar. Regresar es hacerlo m\u00e1s f\u00e1cil. Mantener es seguir con el ejercicio y corregirlo con una indicaci\u00f3n. Progresar es hacerlo m\u00e1s dif\u00edcil. Muy dif\u00edcil y se va. Muy f\u00e1cil y piensa que lo puede hacer solo. Si aciertas, compra al coach."},
 {"tab": "study", "sel": "#moves", "text": "Estos son los seis movimientos: sentadilla, bisagra de cadera, zancada, flexi\u00f3n, plancha y remo. Cada tarjeta muestra las regresiones, las progresiones y en qu\u00e9 fijarte. Cualquier alerta en una articulaci\u00f3n en el PAR-Q empieza del lado de la regresi\u00f3n."},
 {"tab": "study", "sel": "#study .scr2", "text": "Estos son los guiones que cierran: en el piso en la ronda tres, el regreso a la mesa, el registro, y qu\u00e9 decir cuando duda. Pract\u00edcalos en voz alta hasta que sean tuyos."},
 {"tab": "cases", "sel": "#cases .box", "text": "Los expedientes son los doce miembros con los que vas a practicar. Ocho aceptaron una meta en su Kickoff. Cuatro llegaron sin cita, con el borde anaranjado, y todav\u00eda no tienen meta."},
 {"tab": "cases", "sel": "#caseList .c", "text": "Cada tarjeta tiene la meta exacta del miembro, por qu\u00e9 importa, su FIT-SCAN y su propia evaluaci\u00f3n: lo que vas a ver en la ronda uno, la correcci\u00f3n para la ronda dos y el reto para la ronda tres. Su objeci\u00f3n est\u00e1 oculta, igual que en el piso."},
 {"tab": "practice", "sel": "#lvls", "text": "Pr\u00e1ctica es el roleplay con puntaje. Rookie necesita setenta para pasar, Closer necesita ochenta y Finisher ochenta y cinco. Los niveles m\u00e1s altos agregan imprevistos, y se desbloquean en orden."},
 {"tab": "practice", "sel": "#who", "text": "Elige un miembro o al azar, y toca Empezar roleplay. Son siete turnos. Cada buena respuesta suma al valor sobre la mesa, para que veas el caso que est\u00e1s armando antes de pedir el s\u00ed."},
 {"tab": "board", "sel": "#board .box", "text": "El Marcador clasifica al equipo por nivel aprobado y luego por puntaje promedio. Verde significa cinco repeticiones por semana en Closer o m\u00e1s."},
 {"sel": "#cpp-langlink", "text": "Arriba puedes cambiar todo el laboratorio a ingl\u00e9s con el bot\u00f3n E N."},
 {"sel": "#kk-launch", "text": "Y yo siempre estoy aqu\u00ed en la esquina. Toca Preg\u00fantale a Kick, y puedo abrir un expediente, empezar un roleplay con cualquier miembro, leerte las opciones o explicarte cualquier ronda."},
 {"tab": "study", "sel": ".hero h1", "text": "Los \u00faltimos consejos de Kalombo: lee el expediente antes de cada repetici\u00f3n, vende en cada ronda y haz cinco repeticiones por semana. Haz la evaluaci\u00f3n. G\u00e1nate el s\u00ed. Ese fue el recorrido. \u00bfQu\u00e9 quieres hacer primero?"}
];
if(ES)STOPS=STOPS_ES;
var ov=null,tcard=null;
function tourDone(){try{return localStorage.getItem(TOUR_KEY)==='done'}catch(e){return true}}
function agentId(){if(!room)return null;var ps=Array.from(room.remoteParticipants.values());var a=ps.filter(function(p){return p.isAgent||(LK&&LK.ParticipantKind&&p.kind===LK.ParticipantKind.AGENT)||/^agent/i.test(p.identity)})[0]||ps[0];return a?a.identity:null}
async function waitAgent(ms){var t=Date.now();while(Date.now()-t<ms){if(agentId())return true;if(!room&&!connecting)return false;await wait(300)}return false}
var VPREF=ES?['Paulina','M\u00f3nica','Monica','Marisol','Google espa\u00f1ol de Estados Unidos','Microsoft Dalia','Microsoft Paloma','Google espa\u00f1ol','Microsoft Elvira','Jorge']:['Samantha','Ava','Allison','Google US English','Microsoft Aria','Microsoft Jenny','Microsoft Michelle','Karen','Zira'];
var kkVoice=null;
function pickVoice(){try{var vs=speechSynthesis.getVoices()||[];if(!vs.length)return null;var lp=ES?/^es/i:/^en/i,pool=vs.filter(function(v){return lp.test(v.lang)});
 function rank(v){var n=v.name||'',i=-1;for(var k=0;k<VPREF.length;k++){if(n.indexOf(VPREF[k])>=0){i=k;break}}var s=i<0?100:i;if(/premium/i.test(n))s-=0.6;else if(/enhanced|natural|online/i.test(n))s-=0.4;if(/(US|MX|419)/.test(v.lang))s-=0.2;if(/compact|eloquence|novelty|bad news|bells|bubbles|cellos|whisper|zarvox|trinoids|organ|jester|superstar|wobble|albert|boing|fred|junior|ralph/i.test(n))s+=200;return s}
 pool.sort(function(a,b){return rank(a)-rank(b)});kkVoice=pool[0]||null;return kkVoice}catch(e){return null}}
try{if(window.speechSynthesis){pickVoice();speechSynthesis.addEventListener('voiceschanged',pickVoice)}}catch(e){}
function speakLocal(text){return new Promise(function(res){var done=false,fin=function(){if(!done){done=true;mascot.classList.remove('talk');res()}};add('a',text);try{speechSynthesis.cancel();var u=new SpeechSynthesisUtterance(text),v=kkVoice||pickVoice();if(v){u.voice=v;u.lang=v.lang}else u.lang=ES?'es-US':'en-US';u.rate=ES?1:1.02;u.pitch=1;u.onstart=function(){mascot.classList.add('talk')};u.onend=fin;u.onerror=fin;speechSynthesis.speak(u)}catch(e){}setTimeout(fin,Math.max(5000,text.split(' ').length*520))})}
var CLIP_BASE='https://cdn.jsdelivr.net/gh/Kalombo1/kalombo-media@kick-tour/msl-tour/'+(ES?'es':'en')+'/';
var clipEl=null;
function clipPlayer(){if(!clipEl){clipEl=new Audio();clipEl.setAttribute('playsinline','');clipEl.preload='auto'}return clipEl}
function primeClip(){try{var a=clipPlayer();a.muted=true;a.src=CLIP_BASE+'01.mp3';var pr=a.play();if(pr&&pr.then)pr.then(function(){if(a.muted){a.pause();a.currentTime=0;a.muted=false}}).catch(function(){a.muted=false});else a.muted=false}catch(e){}}
function playClip(n){return new Promise(function(res){var a=clipPlayer(),done=false,fin=function(ok){if(done)return;done=true;a.onended=a.onerror=null;mascot.classList.remove('talk');res(ok)};
 try{a.pause();a.muted=false;a.src=CLIP_BASE+(n<10?'0':'')+n+'.mp3';a.onended=function(){fin(true)};a.onerror=function(){fin(false)};mascot.classList.add('talk');var pr=a.play();if(pr&&pr.catch)pr.catch(function(err){if(err&&err.name==='NotAllowedError'){showSnd(true);setTimeout(function(){if(a.paused)fin(false)},8000)}else fin(false)})}catch(e){fin(false)}
 a.onplaying=function(){showSnd(false)};setTimeout(function(){if(a.paused&&a.currentTime===0)fin(false)},10000);setTimeout(function(){fin(true)},45000)})}
var agentVoiceDown=false;
async function sayStop(text,n){if(n&&await playClip(n)){add('a',text);return}var id=agentId();if(room&&id&&!agentVoiceDown){try{var r=await room.localParticipant.performRpc({destinationIdentity:id,method:'kick.say',payload:JSON.stringify({text:text}),responseTimeout:90000});if(r==='done')return;agentVoiceDown=true}catch(e){agentVoiceDown=true}}await speakLocal(text)}
function showGate(){if(ov)return;ov=document.createElement('div');ov.id='kk-tour';tcard=document.createElement('div');tcard.id='kk-tcard';tcard.setAttribute('role','dialog');tcard.setAttribute('aria-label','Desk tour');
 tcard.innerHTML='<h3>'+T.gateH+'</h3><div>'+T.gateP+'</div><button type="button" id="kk-tgo">'+T.gateB+'</button>';
 document.body.appendChild(ov);document.body.appendChild(tcard);$('#kk-tgo').onclick=function(){unlockAudio();primeClip();runTour()}}
async function runTour(){if(touring)return;touring=true;unlockAudio();try{await tourBody()}catch(e){if(window.console)console.warn('Kick tour',e)}finally{clearHl();try{localStorage.setItem(TOUR_KEY,'done')}catch(e){}if(ov){ov.remove();ov=null}if(tcard){tcard.remove();tcard=null}touring=false;log.innerHTML='';segs={};panel.classList.add('on');launch.style.display='none';home();add('s',T.done)}}
async function tourBody(){if(!ov)showGate();tcard.className='mini';tcard.innerHTML='<h3>'+T.tourH+'</h3><div class="tstep" id="kk-tstep">'+T.start+'</div><div id="kk-tcap" aria-live="polite"></div><button type="button" id="kk-tsnd" hidden>'+T.sound+'</button>';
 panel.classList.remove('on');launch.style.display='none';log.innerHTML='';segs={};home();
 var tsb=$('#kk-tsnd');if(tsb)tsb.onclick=function(){unlockAudio();var a=clipPlayer();if(a.paused&&a.src)a.play().catch(function(){})};await wait(400);
 for(var i=0;i<STOPS.length;i++){var s=STOPS[i];var st=$('#kk-tstep');if(st)st.textContent=T.stop+(i+1)+T.of+STOPS.length;
  var cap=$('#kk-tcap');if(cap)cap.textContent=s.text;launch.style.display=s.sel==='#kk-launch'?'':'none';
  if(s.tab)tab(s.tab);await wait(250);var el=$(s.sel);if(el)point(el,true);await wait(500);await sayStop(s.text,i+1);await wait(350)}launch.style.display='none'}
$('#kk-tbtn').onclick=function(){if(!touring){unlockAudio();primeClip();showGate();runTour()}};
window.__kickTour=function(){showGate()};
if(!tourDone())setTimeout(showGate,900);
}
})();