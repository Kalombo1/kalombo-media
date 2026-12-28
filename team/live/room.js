// A hands-free meeting in the Kalombo studio. The page holds nothing of its own: a private link hands it
// short-lived passes after the # sign, which browsers never send to a server.
(async () => {
  const $ = id => document.getElementById(id), room = $("room"), L = window.Listen;
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const OK = /^wss:\/\/([a-z0-9-]+\.)*elevenlabs\.io\//;
  const FACES = { Eve: "eve.webp?v=2", Coach: "coach.webp?v=2", Maya: "maya.webp?v=2", Ruth: "ruth.webp?v=2", Adam: "adam.webp?v=2" };

  async function unpack(h) {
    const b = Uint8Array.from(atob(h.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
    return JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text());
  }
  // The room that is always there: its link carries only the seven lines' numbers, and it stays in the address bar so it can be kept.
  const SEATS = [["Eve", "Eve, second in command", "Events", "#d2ae6d", "eve eva eave"], ["Coach", "Coach", "Coaching", "#7cc242", "coach"], ["Maya", "Maya, the enrollment advisor", "Enrollment", "#ff9f80", "maya mya maia mia"], ["Ruth", "Ruth, the client success lead", "Client success", "#8fb8ff", "ruth"], ["Adam", "Adam, the content producer", "Content", "#d6a5ff", "adam addam atom"]];
  function standing(h) {
    const ids = atob(h.replace(/-/g, "+").replace(/_/g, "/")).split(","); if (ids.length !== 7 || !ids.every(x => /^[a-z0-9]{20,40}$/.test(x))) return null;
    const url = i => "wss://api.elevenlabs.io/v1/convai/conversation?agent_id=agent_" + ids[i];
    return { standing: true, host: "Kalombo", title: "Team room", limit: 4 * 3600, mic: url(5), voice: url(6), team: SEATS.map((x, i) => ({ n: x[0], full: x[1], role: x[2], c: x[3], alias: x[4].split(" "), url: url(i), ...(i > 1 ? { blank: true } : {}) })),
      about: "Today is " + new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }) + ". This is an open team meeting with no set agenda: Kalombo decides what to talk about, and makes every final call. Speak to him directly, in two to four short spoken sentences. Nothing starts by itself, and nobody outside this room is contacted.",
      open: "Welcome Kalombo in one short sentence, and ask what he wants to work on.", hints: ["Just talk. The floor is yours."] };
  }
  let pack = null;
  const raw = location.hash.slice(1), kept = /^room=/.test(raw);
  if (kept) try { pack = standing(raw.slice(5)); } catch (e) { pack = null; }
  if (raw && !kept) history.replaceState(null, "", location.pathname);
  if (!kept) try { if (raw) { pack = await unpack(raw); sessionStorage.setItem("team", JSON.stringify(pack)); } else pack = JSON.parse(sessionStorage.getItem("team")); } catch (e) { pack = null; }
  if (!pack || !Array.isArray(pack.team) || !pack.team.length || !pack.team.every(p => OK.test(p.url))) return;

  const host = pack.host || "You", LIMIT = pack.limit || 2400;
  const team = pack.team.map(p => ({ ...p, seen: 0, turn: null, floorId: 0, ws: null, rate: 16000 }));
  const log = [];            // { who, text, c, heard }
  let queue = [], current = null, ahead = null, t0 = 0, saved = 0, tick = 0, ctx = null, over = true, opened = false;
  let held = [], onHold = false, idleAt = 0, lastTurn = null, lastBy = team[0].n;

  /* ---------- the line to each person ---------- */
  function connect(p, onEvent, extra) {
    return new Promise((res, rej) => {
      const ws = new WebSocket(p.url, ["convai"]); p.ws = ws; let ready = false;
      const t = setTimeout(() => { if (!ready) { ws.close(); rej(new Error("slow")); } }, 15000);
      ws.onopen = () => ws.send(JSON.stringify({ type: "conversation_initiation_client_data", ...(extra || {}) }));
      ws.onmessage = e => {
        let m; try { m = JSON.parse(e.data); } catch (_) { return; }
        if (m.type === "ping") { ws.send(JSON.stringify({ type: "pong", event_id: m.ping_event.event_id })); return; }
        if (m.type === "conversation_initiation_metadata") {
          const f = /pcm_(\d+)/.exec(m.conversation_initiation_metadata_event.agent_output_audio_format || ""); if (f) p.rate = +f[1];
          ready = true; clearTimeout(t); res(p); return;
        }
        onEvent(p, m);
      };
      ws.onclose = e => { clearTimeout(t); p.ws = null; p.why = e.reason || String(e.code); if (!ready) rej(new Error(p.why)); else left(p); };
    });
  }
  const send = (p, o) => { if (p.ws && p.ws.readyState === 1) { p.ws.send(JSON.stringify(o)); return true; } return false; };
  const pcm = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Int16Array(u.buffer, 0, u.length >> 1); };

  function heardFrom(p, m) {
    const t = p.turn;
    if (m.type === "interruption") { p.floorId = m.interruption_event.event_id; return; }
    if (!t || t.dead) return;
    if (m.type === "audio") {
      const a = m.audio_event; if (a.event_id < p.floorId || !a.audio_base_64) return;
      const c = pcm(a.audio_base_64); t.chunks.push(c); t.secs += c.length / p.rate; t.last = Date.now(); if (t === current) feed();
    } else if (m.type === "agent_response") {
      const s = (m.agent_response_event.agent_response || "").replace(/\[[a-z ]+\]/gi, "").replace(/^\s*team meeting[.:]\s*/i, "").replace(/\s+/g, " ").trim(); if (!s) return;
      t.text = t.text && !s.startsWith(t.text) ? t.text + " " + s : s; t.said = t.last = Date.now();
      if (!t.entry) { t.entry = { who: p.n, text: t.text, c: p.c, heard: false }; log.push(t.entry); } else t.entry.text = t.text;
      if (t === current) show(t);
      next();
    } else if (m.type === "agent_response_complete") { if (t.said) { t.complete = true; settle(); } }
  }

  /* ---------- one shared voice line ---------- */
  // With pack.voice the five think in writing and this one line reads each answer aloud in that person's voice.
  const voice = { url: pack.voice, n: "voice", ws: null, rate: 16000, busy: null, q: [], top: 0, on: false, read: 0, off: [] };
  const same = s => s.toLowerCase().replace(/<[^>]*>/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
  function aloud(p, m) {
    const t = voice.busy, now = Date.now();
    if (m.type === "audio") {
      const a = m.audio_event, late = !t || t.dead || a.event_id <= t.after; voice.top = Math.max(voice.top, a.event_id);
      if (late || !a.audio_base_64) return;
      const c = pcm(a.audio_base_64); t.chunks.push(c); t.secs += c.length / voice.rate; t.last = now; if (t === current) feed();
    } else if (!t) return;
    else if (m.type === "agent_response") { t.read = m.agent_response_event.agent_response || ""; t.last = now; }
    else if (m.type === "agent_response_complete") { t.readDone = true; t.last = now; }
  }
  function speak() {
    const now = Date.now(), t = voice.busy;
    [current, ahead].forEach(x => { if (x && x.voiced && !x.mute && x.said && !x.sent && (x.complete || now - x.said > 800)) { x.sent = true; voice.q.push(x); } });
    if (t && !t.dead) {
      // The whole line must have arrived before the next one goes in, because a new line cuts off the old one.
      const enough = t.secs > t.text.split(" ").length / 6;
      if (enough && now - t.last > (t.readDone ? 500 : 4000)) { voice.read++; if (same(t.read || "") !== same(t.text)) voice.off.push(t.p.n + ": " + t.read); t.spoken = true; voice.busy = null; }
      else if (now - t.last > 12000) { t.mute = true; voice.busy = null; }
      else return;
    }
    voice.q = voice.q.filter(x => !x.dead); const n = voice.q.shift(); if (!n) return;
    if (!voice.on) { n.mute = true; return; }
    voice.busy = n; n.after = voice.top; n.secs = 0; n.last = now;
    send(voice, { type: "user_message", text: "<" + n.p.n + ">" + n.text.replace(/[<>]/g, "") + "</" + n.p.n + ">" });
  }

  /* ---------- whose turn it is ---------- */
  // Each person gets everything said since they last spoke, then the floor. The next one starts thinking while
  // the present one is still talking, so there is no wait between them.
  function ask(p, why) {
    const back = p.fresh; p.fresh = false; if (back) { p.seen = 0; p.met = false; p.unheard = false; }
    const news = log.slice(p.seen).filter(x => back || x.who !== p.n || x.cut).map(x => back ? x.who + ": " + x.text : x.who === p.n ? host + " cut in, so of your last answer only this was heard: " + x.text : x.who + ": " + x.text + (x.cut ? " (cut short)" : "")).join("\n");
    const first = p.seen === 0 && !p.met; p.met = true; p.seen = log.length;
    const parts = ["Team meeting."];
    if (first) parts.push(host + " is here in person, with " + team.map(x => x.full || x.n).join(", ") + ". You are " + (p.full || p.n) + "." + (pack.about ? " " + pack.about : "") + (pack.notes ? "\nNotes from the last meeting:\n" + pack.notes : ""));
    if (news) parts.push((back ? "This meeting is already under way. Everything said so far, your own words included:\n" : "Said since you last spoke:\n") + news);
    if (p.unheard) parts.push(host + " spoke up before anyone heard your last answer. Say it again only if it still matters.");
    p.unheard = false;
    parts.push((why ? why + " " : "") + "It's your turn.");
    const t = { p, why, chunks: [], text: "", secs: 0, at: Date.now(), last: 0, voiced: !!voice.used, mute: !!voice.used && !voice.on }; p.turn = t;
    if (!send(p, { type: "user_message", text: parts.join("\n\n") })) t.failed = true;
    return t;
  }
  function next() {
    if (over || him()) return;
    if (!current) {
      if (ahead) { current = ahead; ahead = null; } else if (queue.length) { const q = queue.shift(); current = ask(q.p, q.why); }
      if (current) { current.shown = false; seats(); show(current); feed(); settle(); } else { idleAt = Date.now(); quiet(); }
    }
    if (current && current.said && !ahead && queue.length) { const q = queue.shift(); ahead = ask(q.p, q.why); }
  }
  const drop = e => { const i = log.indexOf(e); if (i < 0) return; log.splice(i, 1); if (e.li) e.li.remove(); team.forEach(x => { if (x.seen > i) x.seen--; }); };
  function stopTurn(t, unheard) { if (!t) return; t.dead = true; if (t.p.turn === t) t.p.turn = null; if (unheard) { if (t.entry) drop(t.entry); t.p.unheard = true; } }
  // Takes the floor back. Whoever had not spoken yet keeps their place for later.
  function clearFloor(keep) {
    const rest = [ahead && { p: ahead.p, why: ahead.why }, ...queue].filter(Boolean);
    if (current) {
      const t = current, secs = t.began ? Math.max(0, ctx.currentTime - t.began) : 0, w = t.text.split(" ");
      const n = t.sound ? Math.min(w.length, Math.round(secs * 2.7)) : 0, before = !t.sound && !t.mute;
      if (keep && before && t.round) rest.unshift({ p: t.p, why: t.why });
      if (t.entry && !before && n < w.length - 2 && !t.mute) { t.entry.text = w.slice(0, Math.max(4, n)).join(" ") + "..."; if (t.entry.node) t.entry.node.textContent = t.entry.text; t.entry.cut = true; }
      if (!before) { lastTurn = t; lastTurn.ended = Date.now(); lastBy = t.p.n; }
      stopTurn(t, before);
    }
    stopTurn(ahead, true); current = ahead = null; queue = []; hush();
    if (keep && rest.length) held = rest.concat(held.filter(h => !rest.some(r => r.p === h.p)));
    idleAt = Date.now();
  }
  const ROUND = () => host + " wants to hear from everyone.";
  function call(people, why) { queue = people.filter(p => p.ws).map(p => ({ p, why })); onHold = false; next(); }
  let rounds = 0;
  function everyone() { opened = true; rounds++; held = []; call(team, ROUND()); if (current) current.round = true; }
  function resume() { const h = held; held = []; onHold = false; if (h.length) { queue = h.filter(q => q.p.ws); next(); if (current) current.round = true; } return h.length; }

  let lastSaid = null;       // his last words and who they went to, in case he was only pausing
  function hostSays(text) {
    text = text.replace(/\s+/g, " ").trim(); if (!text) return;
    if (current || ahead) clearFloor(true);
    const r = L.route(text, team, lastBy, opened), entry = { who: host, text, heard: true };
    write(entry); lastSaid = { entry, at: Date.now() };
    if (r.kind === "hold") { onHold = true; quiet("I'll hold everyone. Say \u201cgo on\u201d when you're ready."); return; }
    if (r.kind === "on") { if (!resume()) call([team.find(p => p.n === lastBy) || team[0]], host + " asks you to go on from where you stopped."); return; }
    if (r.kind === "all") { everyone(); return; }
    if (r.names.length === 1 && /\b(go ahead|your turn|youre (up|next)|next|hear from)\b/.test(L.words(text).join(" "))) { const h = held.find(q => q.p.n === r.names[0]); held = held.filter(q => q !== h); call(team.filter(p => r.names.includes(p.n)), h ? h.why : host + " turned to you."); return; }
    call(r.names.map(n => team.find(p => p.n === n)), host + " is talking with you live, so answer what was just said, in one to three short spoken sentences unless " + host + " asked for more.");
  }

  /* ---------- sound ---------- */
  let playing = [], cursor = 0, master = null, meter = null, buf = null, ducked = 0;
  const sounding = () => playing.length > 0 && ctx.currentTime < cursor + 0.12;
  function feed() {
    const t = current; if (!t || !ctx) return;
    // He has started talking again before the answer was heard, so it waits for him.
    if (!t.sound && !tap && !muted && began > t.at && (ear.speech || Date.now() - ear.last < 1100) && Date.now() - began < 20000) return;
    while (t.chunks.length) {
      const c = t.chunks.shift(); if (!c.length) continue;
      const b = ctx.createBuffer(1, c.length, t.voiced ? voice.rate : t.p.rate), d = b.getChannelData(0); for (let i = 0; i < c.length; i++) d[i] = c[i] / 32768;
      if (pack.loop) (t.p.kept = t.p.kept || []).push(c);
      const s = ctx.createBufferSource(); s.buffer = b; s.connect(master);
      cursor = Math.max(cursor, ctx.currentTime + 0.06); s.start(cursor); if (!t.sound) { t.sound = true; t.began = cursor; seats(); }
      cursor += b.duration; playing.push(s);
      s.onended = () => { playing = playing.filter(x => x !== s); };
    }
  }
  function hush() { playing.forEach(s => { try { s.stop(); } catch (e) {} }); playing = []; cursor = 0; duck(false); }
  // First a dip, then near silence if he keeps talking. If it was only the room's own echo, that dies away with it.
  let deep = false;
  function duck(on) {
    if (!master) return;
    if (!on) { if (ducked) { ducked = 0; deep = false; master.gain.setTargetAtTime(1, ctx.currentTime, 0.12); } return; }
    if (!ducked) { ducked = Date.now(); master.gain.setTargetAtTime(0.22, ctx.currentTime, 0.03); }
    else if (!deep && Date.now() - ducked > 600) { deep = true; master.gain.setTargetAtTime(0.03, ctx.currentTime, 0.05); }
  }
  function loudness() { if (!meter) return 0; meter.getFloatTimeDomainData(buf); let s = 0; for (const v of buf) s += v * v; return Math.sqrt(s / buf.length) * 32768; }
  // A turn is over when the words are in, no more sound is coming and the last of it has played.
  function settle() {
    const t = current; if (!t || over) return;
    const now = Date.now(), quietFor = now - (t.last || t.at);
    let done = false;
    if (t.failed || (!t.said && now - t.at > 30000)) { t.p.note = "Didn't answer"; done = true; }
    else if (t.mute) done = t.said && now - (t.shownAt || now) > Math.min(9000, 1200 + t.text.length * 28);
    else if (t.voiced) done = t.spoken && !t.chunks.length && ctx.currentTime >= cursor + 0.25;
    else if (t.said) done = ctx.currentTime >= cursor + 0.25 && !t.chunks.length && (t.complete ? quietFor > 700 : quietFor > 3000);
    if (done) { t.finished = true; if (t.p.turn === t) t.p.turn = null; if (t.said) { lastTurn = t; t.ended = now; lastBy = t.p.n; } const r = t.round; current = null; seats(); next(); if (current && r) current.round = true; }
  }

  /* ---------- listening ---------- */
  const ears = { url: pack.mic, n: "mic", ws: null }, ear = new L.Ear();
  let muted = false, tap = false, tapping = false, micOn = false, stream = null, node = null, pre = [];
  let got = [], maybe = "", changed = 0, against = "", began = 0, during = false, real = false, passed = 0;
  const b64 = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ""; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); };
  const zero = b64(new Int16Array(1600));
  const him = () => got.length > 0 || (real && maybe !== "") || tapping;
  const said = () => [...got, maybe].join(" ").replace(/\s+/g, " ").trim();
  const aloudNow = () => [current && current.sound ? current.text : "", lastTurn && Date.now() - lastTurn.ended < 2500 ? lastTurn.text : ""].join(" ");
  const tests = { echo: 0, nod: 0, cut: 0, joined: 0 };

  function frame(a) {      // a tenth of a second from the microphone
    const now = Date.now(), loudNow = sounding(), was = ear.speech, on = ear.push(a, loudNow ? loudness() : 0, now);
    if (resting || busy) { pre = []; return; }
    if (muted || (tap && !tapping)) { send(ears, { user_audio_chunk: zero }); pre = []; return; }
    if (on && !was) { began = now; if (!him()) { during = loudNow; against = loudNow ? aloudNow() : ""; } }
    if (loudNow && !tap) {
      // While the team talks through the speakers, only his own voice is passed on, never the room's.
      if (on) { if (!was) pre.forEach(x => send(ears, { user_audio_chunk: b64(x) })); send(ears, { user_audio_chunk: b64(a) }); if (passed !== began) duck(true); against = aloudNow() || against; }
      else send(ears, { user_audio_chunk: zero });
    } else send(ears, { user_audio_chunk: b64(a) });
    pre.push(a); if (pre.length > 5) pre.shift();
  }

  function earEvent(p, m) {
    let s = "", final = false;
    if (m.type === "user_transcript") { s = (m.user_transcription_event.user_transcript || "").trim(); final = true; }
    else if (m.type === "tentative_user_transcript") s = ((m.tentative_user_transcription_event || {}).user_transcript || "").trim();
    else return;
    if (pack.loop) note((final ? "final: " : "so far: ") + s);
    if (/^[.\u2026 ]*$/.test(s)) { if (final) maybe = ""; return; }
    s = s.replace(/^\([^)]*\)$/, ""); if (!s) return;                          // "(music)" and the like
    if (muted || (tap && !tapping && !closing)) return;
    const live = sounding() || during;
    const room = live ? against || aloudNow() : "";
    if (room && !real && !tap) {
      const own = L.mine(s, room);
      if (!own) { tests.echo++; maybe = ""; if (final && ducked) { ear.leak = Math.min(1, ear.leak * 1.4); passed = began; duck(false); during = false; } return; }
      if (L.nod(s) && current && current.sound) { tests.nod++; maybe = ""; if (final) { passed = began; duck(false); during = false; } return; }
      if (L.words(own).length < L.words(s).length * 0.6) s = own;
    } else if (!him() && (current ? L.nod(s) && L.words(s).length < 3 && !tap : L.filler(s))) { maybe = ""; return; }
    // These are his words.
    real = true; changed = Date.now();
    if (current || ahead) {
      const unsaid = current && !current.sound && lastSaid && Date.now() - lastSaid.at < 12000 && log[log.length - (current.entry ? 2 : 1) - (ahead && ahead.entry ? 1 : 0)] === lastSaid.entry;
      if (current && current.sound) { tests.cut++; if (pack.loop) note("cut in after " + (Date.now() - began) + " ms"); }
      clearFloor(!unsaid);
      if (unsaid) { tests.joined++; got.unshift(lastSaid.entry.text.replace(/[.\u2026]+$/, "")); drop(lastSaid.entry); lastSaid = null; }   // he was only pausing
    }
    if (final) { got.push(s); maybe = ""; } else maybe = s;
    hearing();
  }
  // He has finished when his voice has been quiet long enough for the kind of sentence he left off on.
  function finished() {
    if (!him() || tapping) return;
    const now = Date.now(), text = said(), still = now - Math.max(ear.last, tap ? 0 : began);
    if (closing) { if ((got.length && !maybe && now - changed > 500) || now - closing > 5000) commit(); return; }
    const need = L.pause(text);
    if (!maybe && !ear.speech && still > need && now - changed > 350) commit();
    else if (now - changed > (ear.speech ? 15000 : maybe ? 3800 : 3300)) commit();                     // a noisy room, or a last word that never settled
  }
  function commit() {
    const s = said(); if (pack.loop) note("answered " + (Date.now() - ear.last) + " ms after the last sound");
    got = []; maybe = ""; real = during = false; closing = 0; against = ""; duck(false); hostSays(s);
  }
  let closing = 0;
  async function openMic() {
    if (!OK.test(pack.mic || "")) throw new Error("no mic line");
    await ctx.audioWorklet.addModule("mic.js");
    node = new AudioWorkletNode(ctx, "mic", { numberOfOutputs: 0 });
    if (pack.loop) { const echo = ctx.createGain(); echo.gain.value = pack.echo || 0.12; master.connect(echo); echo.connect(node); }   // sound check: the room hears itself, as through speakers
    else ctx.createMediaStreamSource(stream).connect(node);
    node.port.onmessage = e => { if (!over) frame(new Int16Array(e.data)); };
    await connect(ears, earEvent); micOn = true;
  }
  function talk() {      // the old way, for a loud room
    if (closing) return;
    if (!tapping) { got = []; maybe = ""; tapping = true; clearFloor(true); hearing(); } else { tapping = false; closing = Date.now(); if (!said()) setTimeout(() => { if (closing && !said()) { closing = 0; quiet("I didn't catch that. Try again, or type it."); } }, 5200); }
    $("talk").setAttribute("aria-pressed", String(tapping)); $("talk").textContent = tapping ? "Done talking" : "Talk";
  }

  /* ---------- what is on the screen ---------- */
  function face(p, big) { const i = el("img"); if (FACES[p.n]) { i.src = FACES[p.n]; i.className = "at-" + p.n.toLowerCase(); } i.alt = big ? p.n : ""; return i; }
  function seats() {
    $("seats").replaceChildren(...team.map(p => {
      const on = current && current.p === p, b = el("button", null, (on ? "on" : "") + (p.ws ? "" : " gone")), s = el("span", p.n); b.style.setProperty("--c", p.c);
      s.append(el("small", !p.ws ? "Left" : on ? (current.sound || current.mute && current.said ? "Speaking" : "Thinking") : ahead && ahead.p === p || queue[0] && queue[0].p === p && !ahead ? "Up next" : p.note || p.role || "")); b.append(face(p), s); b.disabled = !p.ws;
      b.onclick = () => { if (him() || resting) return; clearFloor(true); held = held.filter(q => q.p !== p); call([p], host + " turned to you."); }; return b;
    }));
    if (current && current.shown) stage(current.sound || current.mute ? "speak" : "think");
  }
  function stage(cls, p) { const s = $("stage"); if (s.className !== cls) s.className = cls; if (p) s.style.setProperty("--c", p.c); else if (/open/.test(cls)) s.style.removeProperty("--c"); }
  const keep = () => { if (pack.standing && t0) Records.save({ id: t0, title: pack.title || "Team meeting", room: host + ", " + team.map(p => p.n).join(", "), lines: log.filter(x => x.heard).map(x => [x.who, x.text + (x.cut ? " (cut short)" : "")]) }); };   // it can be copied later from the office door
  function label() { const li = el("li"), h = about().split("\n"); li.append(el("b", h[0]), el("span", h[1])); $("log").append(li); }
  function write(x) {
    if (!log.includes(x)) log.push(x);
    const li = x.li = el("li"); li.style.setProperty("--c", x.c || ""); li.append(el("b", x.who), x.node = el("span", x.text)); $("log").append(li); $("log").scrollTop = 1e9;
  }
  const note = s => { const li = el("li"); li.append(el("b", "Sound check " + ((Date.now() - t0) / 1000).toFixed(1)), el("span", s)); $("log").append(li); };
  function show(t) {
    if (him()) return;
    stage(t.sound || t.mute ? "speak" : "think", t.p); if (FACES[t.p.n] && !$("face").src.endsWith(FACES[t.p.n])) { $("face").src = FACES[t.p.n]; $("face").className = "at-" + t.p.n.toLowerCase(); }
    $("name").textContent = t.p.n; $("role").textContent = t.p.role || ""; $("words").textContent = t.text || "Thinking...";
    $("words").className = t.text.length > 170 ? "much" : ""; if (!t.sound) $("floor").scrollTop = 0;
    if (t.entry && !t.entry.heard) { t.entry.heard = true; t.shownAt = Date.now(); write(t.entry); } else if (t.entry && t.entry.node) t.entry.node.textContent = t.text;
    if (t.said && !t.shown) { t.shown = true; seats(); }
  }
  function hearing() { seats(); const s = said(); stage(s.length > 70 ? "open long" : "open"); $("name").textContent = host; $("role").textContent = ""; $("words").className = ""; $("words").textContent = s || "Listening..."; }
  function quiet(msg) {
    if (him()) return; seats(); const s = msg || (tap ? "The floor is yours. Press Talk." : muted || !micOn ? "The floor is yours." : held.length && !onHold ? "The floor is yours. " + held[0].p.n + " goes on in a moment." : (pack.hints || [])[rounds] ? pack.hints[rounds] : opened ? "The floor is yours. Just talk." : "Just talk. Say \u201clet's hear from everyone\u201d when you're ready.");
    stage(s.length > 60 ? "open long" : "open"); $("name").textContent = $("role").textContent = ""; $("words").className = ""; $("words").textContent = s;
  }
  function state() {
    const s = resting ? "On a break" : !micOn ? "Microphone is off" : muted ? "You're muted" : tap ? (tapping ? "Listening" : closing ? "One moment" : "Press Talk to speak") : him() || ear.speech && !sounding() ? "I hear you" : current && current.sound ? "Listening, just cut in" : "Listening";
    if ($("state").textContent !== s) $("state").textContent = s;
    const h = resting ? "The microphone is off" : !micOn ? "Type instead" : muted ? "Press to unmute" : Date.now() - t0 > 9000 && micMax < 25 ? "I hear no sound at all yet" : "Press to mute"; if ($("hint").textContent !== h) $("hint").textContent = h;
  }
  let micMax = 0;
  function glow() {
    if (over) return; requestAnimationFrame(glow); micMax = Math.max(micMax, ear.level);
    if (current && current.sound && current.text) { const f = $("floor"), over = f.scrollHeight - f.clientHeight; if (over > 4) f.scrollTop = over * Math.max(0, Math.min(1, (ctx.currentTime - current.began) / (current.text.split(" ").length * 0.37) * 1.3 - 0.3)); }   // a long answer moves along with the voice
    const v = Math.min(1, loudness() / 5000) || 0; $("table").style.setProperty("--lv", v.toFixed(2));
    $("mute").style.setProperty("--mic", Math.min(1, Math.sqrt(ear.level / 7000)).toFixed(2));
  }
  /* ---------- breaks, and lines that run out (only in the room that is always there) ---------- */
  const how = p => { const o = {}; if (p.blank) o.agent = { first_message: "" }; if (voice.used) o.conversation = { text_only: true }; return { conversation_config_override: o }; };
  let resting = false, busy = false, born = 0, life = 0;
  const nap = ms => new Promise(r => setTimeout(r, ms));
  async function again(p) { for (let i = 0; i < 4 && !over && !resting; i++) { try { await (p === ears ? connect(ears, earEvent) : p === voice ? connect(voice, aloud) : connect(p, heardFrom, p.blank || voice.used ? how(p) : null)); if (over || resting) { p.ws.close(1000); return; } if (p === ears) micOn = true; else if (p === voice) voice.on = true; else p.fresh = true; seats(); return; } catch (e) { await nap(1500 + i * 1500); } } }
  function hangUp() { [...team, ears, voice].forEach(p => { const w = p.ws; p.ws = null; if (w) { w.onclose = null; w.close(1000); } }); voice.busy = null; voice.q = []; }
  function rest(auto) {
    if (!pack.standing || resting || busy || over) return; resting = true; got = []; maybe = ""; real = during = tapping = false; closing = 0; clearFloor(true); hangUp();
    $("pause").textContent = "Come back"; $("talk").setAttribute("aria-pressed", "false"); $("talk").textContent = "Talk"; seats(); stage("open long"); $("name").textContent = $("role").textContent = "";
    $("words").className = ""; $("words").textContent = (auto ? "It's been quiet, so the team stepped out. " : "The team is on a break. ") + "Nothing is using your credits. Press \u201cCome back\u201d when you're ready."; state();
  }
  async function comeBack(quietly) {
    if (busy || over) return; busy = true; if (!quietly) $("words").textContent = "Bringing everyone back...";
    if (!resting) hangUp(); resting = false; await nap(700); await again(voice); await Promise.all([...team.map(again), micOn || stream || pack.loop ? again(ears) : null]);
    busy = false; born = life = idleAt = Date.now(); $("pause").textContent = "Take a break"; seats();
    if (!team.some(p => p.ws)) { resting = true; $("pause").textContent = "Come back"; $("words").textContent = "Nobody could come back in just now. Wait a minute, then press \u201cCome back\u201d."; return; }
    if (!quietly) quiet("Everyone's back. The floor is yours.");
  }
  function left(p) {
    if (over || resting || busy) return;
    if (pack.standing) { if (p === voice) { voice.on = false; const t = voice.busy; voice.busy = null; if (t) t.spoken = true; } else if (p === ears) micOn = false; else if (p.turn && !p.turn.said) p.turn.failed = true; again(p); return; }
    if (p === ears) { micOn = false; if (!him()) quiet(); return; } if (p === voice) { voice.on = false; [current, ahead].forEach(t => { if (t && !t.spoken) t.mute = true; }); voice.busy = null; return; } if (p.turn) { p.turn.failed = true; if (ahead === p.turn) ahead = null; } held = held.filter(q => q.p !== p); seats(); if (!team.some(x => x.ws)) finishAll("Everyone has left. The time may have run out."); }
  const about = () => (pack.title || "Team meeting") + ", " + new Date(t0 || Date.now()).toLocaleString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }) + "\nIn the room: " + host + ", " + team.map(p => p.n).join(", ");   // says which meeting this record is
  const notes = () => about() + "\n\n" + log.filter(x => x.heard).map(x => x.who + ": " + x.text + (x.cut ? " (cut short)" : "")).join("\n\n");

  async function start() {
    $("go").disabled = true; $("go").textContent = "One moment"; $("why").textContent = "If your browser asks for the microphone, choose Allow.";
    ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.resume();
    master = ctx.createGain(); meter = ctx.createAnalyser(); meter.fftSize = 2048; buf = new Float32Array(2048); master.connect(meter); master.connect(ctx.destination);
    let mic = !!pack.loop;
    if (!mic) try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); mic = true; } catch (e) { mic = false; }
    $("go").textContent = "Bringing everyone in";
    voice.used = voice.on = false;
    if (OK.test(pack.voice || "")) try { await connect(voice, aloud); voice.used = voice.on = true; } catch (e) { /* everyone then speaks on their own line */ }
    const inn = await Promise.allSettled(team.map(p => connect(p, heardFrom, p.blank || voice.used ? how(p) : null)));
    if (inn.every(r => r.status === "rejected")) { $("why").textContent = pack.standing ? "Nobody could join just now. The room may be open in another tab, or the month's voice credits may be used up. Wait a minute and try again." : "Nobody could join. The link may be older than 15 minutes. Ask for a fresh one."; $("go").textContent = "Try again"; $("go").disabled = false; return; }
    over = false; if (mic) try { await openMic(); } catch (e) { micOn = false; }
    if (!micOn) { $("line").placeholder = "The microphone is off, so type here"; $("mode").hidden = true; }
    t0 = born = life = Date.now(); label(); $("pause").hidden = !pack.standing; room.className = "live"; $("table").hidden = false; $("title").textContent = pack.title || "Team meeting";
    try { navigator.wakeLock.request("screen").catch(() => {}); } catch (e) {}
    tick = setInterval(() => {
      if (current || him() || tapping || closing) life = Date.now();
      if (pack.standing && !resting && !busy) { if (Date.now() - life > (pack.idle || 240000)) rest(true); else if (Date.now() - born > 34 * 60000 && !current && !him() && !ear.speech && !tapping && !held.length) comeBack(true); }
      if (resting || busy) { state(); return; }
      if (voice.used) speak(); feed(); settle(); finished(); state(); const now = Date.now(), s = Math.floor((now - t0) / 1000);
      if (ducked && !real && !ear.speech && now - ear.last > 1500) { duck(false); during = false; }
      if (!him() && !current && !onHold && held.length && !ear.speech && !tapping && now - idleAt > (lastTurn && /\?\s*$/.test(lastTurn.text) ? 11000 : 5000)) resume();
      $("clock").textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); $("clock").className = s > LIMIT - 120 ? "late" : ""; if (now - saved > 2000) { saved = now; keep(); }
      if (s >= LIMIT - 5) finishAll("The time ran out.");
    }, 100);
    glow(); seats(); call([team[0]], pack.open || "Open the meeting in two short sentences, then give " + host + " the floor."); if (pack.loop) check();
  }
  function finishAll(msg) {
    if (over) return; over = true; clearInterval(tick); keep(); hush(); [...team, ears, voice].forEach(p => { if (p.ws) p.ws.close(1000); }); if (stream) stream.getTracks().forEach(t => t.stop());
    room.className = "over"; $("table").hidden = true; $("side").hidden = false; $("shut").hidden = true; $("faces").hidden = true; $("hi").textContent = "Meeting over"; $("why").textContent = msg + (pack.standing ? " What was said is kept on your office door, under Your talks." : " Copy what was said before you close this tab."); $("go").hidden = !pack.standing; if (pack.standing) { $("go").disabled = false; $("go").textContent = "Open the room again"; $("go").onclick = () => location.reload(); } sessionStorage.removeItem("team");
  }

  // Sound check, only with a test link: a recorded voice plays into the listening line while the room can hear itself.
  async function check() {
    const till = async (f, ms) => { const e = Date.now() + ms; while (!f() && Date.now() < e && !over) await nap(50); return f(); };
    await till(() => !current && lastTurn, 60000); const k = team[0].kept || []; if (!k.length) { note("no recording"); return; }
    const rate = voice.used ? voice.rate : team[0].rate, all = new Float32Array(k.reduce((n, c) => n + c.length, 0)); let o = 0; k.forEach(c => { for (const v of c) all[o++] = v / 32768; });
    // Finds the quiet spots between sentences.
    const gaps = []; let run = 0; for (let i = 0; i + 160 < all.length; i += 160) { let m = 0; for (let j = 0; j < 160; j++) m = Math.max(m, Math.abs(all[i + j])); if (m < 0.012) run++; else { if (run >= 18 && i > rate) gaps.push({ at: i - run * 80, len: run }); run = 0; } }
    note(gaps.length + " gaps in " + (all.length / rate).toFixed(1) + " s"); gaps.sort((a, b) => b.len - a.len); const cut = (gaps[0] || { at: all.length >> 1 }).at;
    const play = (a, z) => { const b = ctx.createBuffer(1, Math.max(1, z - a), rate); b.getChannelData(0).set(all.subarray(a, z)); const s = ctx.createBufferSource(); s.buffer = b; const g = ctx.createGain(); g.gain.value = 0.7; s.connect(g); g.connect(node); s.start(); return (z - a) / rate * 1000; };
    await nap(3000);
    let mid = Math.floor(cut * (pack.split || 0.5)), low = 1e9; for (let i = mid - rate * 0.5; i < mid + rate * 0.5; i += 160) { let e = 0; for (let j = 0; j < 960; j++) e += Math.abs(all[(i | 0) + j] || 0); if (e < low) { low = e; mid = (i | 0) + 480; } } note("speaking, with a pause in the middle"); await nap(play(0, mid) + 900); await nap(play(mid, cut));
    if (!await till(() => current && current.sound, 25000)) { note("nobody answered"); return; }
    note(current.p.n + " is speaking"); await nap(4500); note("cutting in"); await nap(play(cut, all.length));
    if (pack.round) { const w = lastTurn && lastTurn.p; await till(() => current && current.sound && current.p !== w, 60000); note((current ? current.p.n : "nobody") + " carries the round on"); await nap(4000); }
    else await till(() => !current && !him(), 30000); await nap(1500); note("checks: " + JSON.stringify(tests) + ", leak " + ear.leak.toFixed(2) + ", floor " + ear.floor.toFixed(0) + ", word for word " + (voice.read - voice.off.length) + " of " + voice.read); await nap(500); finishAll("Sound check done.");
  }

  document.title = pack.title || "Team meeting"; $("hi").textContent = pack.title || "Team meeting";
  $("why").textContent = team.map(p => p.n).join(", ").replace(/, ([^,]*)$/, " and $1") + (team.length > 1 ? " are" : " is") + " AI, and ready for you. Press Start, allow the microphone once, and then just talk. No buttons."; $("go").hidden = false; $("go").onclick = start;
  $("faces").hidden = false; $("faces").append(...team.map(p => { const f = el("figure"), c = el("figcaption", p.n); f.style.setProperty("--c", p.c); c.append(el("small", p.role || "")); f.append(face(p), c); return f; }));
  $("pause").onclick = () => { if (resting) comeBack(); else rest(); };
  $("talk").onclick = () => { if (!resting) talk(); }; $("end").onclick = () => finishAll("Everyone has left.");
  $("mute").onclick = () => { if (!micOn) return; muted = !muted; if (muted && !tap) { got = []; maybe = ""; real = during = false; duck(false); if (!current) quiet(); } $("mute").setAttribute("aria-pressed", String(muted)); state(); };
  $("mode").onclick = () => { if (tapping) talk(); tap = !tap; $("talk").hidden = !tap; $("mode").textContent = tap ? "Go back to hands-free" : "Use a Talk button instead"; if (!current && !him()) quiet(); state(); };
  $("round").onclick = () => { if (resting) return; got = []; maybe = ""; real = false; clearFloor(false); everyone(); };
  $("skip").onclick = () => { if (current) { const t = current, r = t.round; if (t.entry && t.sound) t.entry.cut = true; stopTurn(t, !t.sound && !t.mute); hush(); current = null; next(); if (current && r) current.round = true; } else if (held.length) resume(); };
  $("form").onsubmit = e => { e.preventDefault(); if (resting) return; const v = $("line").value; $("line").value = ""; got = []; maybe = ""; real = false; hostSays(v); };
  const side = on => { $("side").hidden = !on; $("said").setAttribute("aria-expanded", String(on)); if (on) $("log").scrollTop = 1e9; };
  $("said").onclick = () => side($("side").hidden); $("shut").onclick = () => side(false);
  $("copy").onclick = async () => { try { await navigator.clipboard.writeText(notes()); $("copy").textContent = "Copied"; } catch (e) { const r = document.createRange(); r.selectNodeContents($("log")); getSelection().removeAllRanges(); getSelection().addRange(r); $("copy").textContent = "Selected"; } setTimeout(() => { $("copy").textContent = "Copy"; }, 2000); };
  addEventListener("pagehide", () => { if (!over) keep(); [...team, ears, voice].forEach(p => { if (p.ws) p.ws.close(1000); }); });
})();
