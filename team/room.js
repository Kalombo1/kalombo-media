// A meeting table. The page holds nothing of its own: a private link hands it short-lived passes after
// the # sign, which browsers never send to a server. One person has the floor at a time.
(async () => {
  const $ = id => document.getElementById(id), room = $("room");
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const OK = /^wss:\/\/([a-z0-9-]+\.)*elevenlabs\.io\//;

  async function unpack(h) {
    const b = Uint8Array.from(atob(h.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
    return JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text());
  }
  let pack = null;
  const raw = location.hash.slice(1);
  if (raw) history.replaceState(null, "", location.pathname);
  try { if (raw) { pack = await unpack(raw); sessionStorage.setItem("team", JSON.stringify(pack)); } else pack = JSON.parse(sessionStorage.getItem("team")); } catch (e) { pack = null; }
  if (!pack || !Array.isArray(pack.team) || !pack.team.length || !pack.team.every(p => OK.test(p.url))) return;

  const host = pack.host || "You", LIMIT = pack.limit || 2400;
  const team = pack.team.map(p => ({ ...p, seen: 0, turn: null, floorId: 0, ws: null, rate: 16000 }));
  const log = [];            // { who, text, c, heard }
  let queue = [], current = null, ahead = null, t0 = 0, tick = 0, ctx = null, over = false;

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
      t.chunks.push(pcm(a.audio_base_64)); t.last = Date.now(); if (t === current) feed();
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
  const words = s => s.toLowerCase().replace(/<[^>]*>/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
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
      if (enough && now - t.last > (t.readDone ? 500 : 4000)) { voice.read++; if (words(t.read || "") !== words(t.text)) voice.off.push(t.p.n + ": " + t.read); t.spoken = true; voice.busy = null; }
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
    const news = log.slice(p.seen).filter(x => x.who !== p.n).map(x => x.who + ": " + x.text + (x.cut ? " (cut short)" : "")).join("\n");
    const first = p.seen === 0 && !p.met; p.met = true; p.seen = log.length;
    const parts = ["Team meeting."];
    if (first) parts.push(host + " is here in person, with " + team.map(x => x.full || x.n).join(", ") + ". You are " + (p.full || p.n) + "." + (pack.about ? " " + pack.about : "") + (pack.notes ? "\nNotes from the last meeting:\n" + pack.notes : ""));
    if (news) parts.push("Said since you last spoke:\n" + news);
    if (p.unheard) parts.push(host + " spoke up before anyone heard your last answer. Say it again only if it still matters.");
    p.unheard = false;
    parts.push((why ? why + " " : "") + "It's your turn.");
    const t = { p, chunks: [], text: "", at: Date.now(), last: 0, voiced: !!voice.used, mute: !!voice.used && !voice.on }; p.turn = t;
    if (!send(p, { type: "user_message", text: parts.join("\n\n") })) t.failed = true;
    return t;
  }
  function next() {
    if (over) return;
    if (!current) {
      if (ahead) { current = ahead; ahead = null; } else if (queue.length) { const q = queue.shift(); current = ask(q.p, q.why); }
      if (current) { seats(); current.shown = false; show(current); feed(); settle(); }
      else if (!talking && !closing) quiet();
    }
    if (current && current.said && !ahead && queue.length) { const q = queue.shift(); ahead = ask(q.p, q.why); }
  }
  function stopTurn(t, unheard) { if (!t) return; t.dead = true; if (t.p.turn === t) t.p.turn = null; if (unheard && t.entry) { log.splice(log.indexOf(t.entry), 1); team.forEach(x => { x.seen = Math.min(x.seen, log.length); }); t.p.unheard = true; } else if (unheard) t.p.unheard = true; }
  function clearFloor() {
    if (current) { if (current.entry && !current.finished) current.entry.cut = true; stopTurn(current, !current.entry || !current.entry.heard); }
    stopTurn(ahead, true); current = ahead = null; queue = []; hush();
  }
  function call(people, why) { queue = people.filter(p => p.ws).map(p => ({ p, why })); next(); }
  function pick(text) {
    const s = " " + text.toLowerCase().replace(/[^a-z0-9 ]/g, " ") + " ";
    if (/ (everyone|everybody|all of you|each of you|the team|all five|you all|y all) /.test(s)) return team;
    const hit = team.filter(p => (p.alias || [p.n]).some(a => s.includes(" " + a.toLowerCase() + " ")));
    return hit.length ? hit : team;
  }
  function hostSays(text) {
    text = text.replace(/\s+/g, " ").trim(); if (!text) return;
    clearFloor(); write({ who: host, text, heard: true }); call(pick(text));
  }

  /* ---------- sound ---------- */
  let playing = [], cursor = 0;
  function feed() {
    const t = current; if (!t || !ctx) return;
    while (t.chunks.length) {
      const c = t.chunks.shift(); if (!c.length) continue;
      const b = ctx.createBuffer(1, c.length, t.voiced ? voice.rate : t.p.rate), d = b.getChannelData(0); for (let i = 0; i < c.length; i++) d[i] = c[i] / 32768;
      if (pack.loop) (t.p.kept = t.p.kept || []).push(c);
      const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination);
      cursor = Math.max(cursor, ctx.currentTime + 0.06); s.start(cursor); cursor += b.duration; playing.push(s);
      s.onended = () => { playing = playing.filter(x => x !== s); };
      t.sound = true;
    }
  }
  function hush() { playing.forEach(s => { try { s.stop(); } catch (e) {} }); playing = []; cursor = 0; }
  // A turn is over when the words are in, no more sound is coming and the last of it has played.
  function settle() {
    const t = current; if (!t || over) return;
    const now = Date.now(), quietFor = now - (t.last || t.at);
    let done = false;
    if (t.failed || (!t.said && now - t.at > 30000)) { t.p.note = "Didn't answer"; done = true; }
    else if (t.p.text || t.mute) done = t.said && now - (t.shownAt || now) > Math.min(9000, 1200 + t.text.length * 28);
    else if (t.voiced) done = t.spoken && !t.chunks.length && ctx.currentTime >= cursor + 0.25;
    else if (t.said) done = (!ctx || ctx.currentTime >= cursor + 0.25) && !t.chunks.length && (t.complete ? quietFor > 700 : quietFor > 3000);
    if (done) { t.finished = true; if (t.p.turn === t) t.p.turn = null; current = null; seats(); next(); }
  }

  /* ---------- the microphone ---------- */
  const ears = { url: pack.mic, n: "mic", ws: null };
  let talking = false, closing = false, parts = [], maybe = "", stream = null, node = null, waitDone = 0, hum = 0, loud = 0, caught = 0;
  const noisy = a => { let m = 0; for (let i = 0; i < a.length; i += 8) m = Math.max(m, Math.abs(a[i])); if (m > 900) loud = Date.now(); };
  const b64 = buf => { const u = new Uint8Array(buf); let s = ""; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); };
  const seen = {}; // sound check only: which messages came back
  function earEvent(p, m) {
    if (pack.loop) { const v = m.vad_score_event ? m.vad_score_event.vad_score > .5 ? " speech" : " silence" : ""; seen[m.type + v] = (seen[m.type + v] || 0) + 1; }
    if (!talking && !closing) return;
    if (m.type === "user_transcript") { const s = (m.user_transcription_event.user_transcript || "").trim(); if (s && s !== "...") { parts.push(s); maybe = ""; caught = Date.now(); } }
    else if (m.type === "tentative_user_transcript") maybe = ((m.tentative_user_transcription_event || {}).user_transcript || "").trim();
    else return;
    $("words").textContent = [...parts, maybe].join(" ");
    if (closing && !maybe && parts.length) { clearTimeout(waitDone); waitDone = setTimeout(finish, 500); }
  }
  async function openMic() {
    if (!OK.test(pack.mic || "")) throw new Error("no mic line");
    await connect(ears, earEvent);
    // The line hears silence whenever nobody is talking to it. Left with no sound at all, it stops noticing where a sentence ends.
    const zero = b64(new Int16Array(1600).buffer); hum = setInterval(() => { if (!talking) send(ears, { user_audio_chunk: zero }); }, 100);
    if (pack.loop) return;
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    await ctx.audioWorklet.addModule("mic.js");
    node = new AudioWorkletNode(ctx, "mic", { numberOfOutputs: 0 });
    ctx.createMediaStreamSource(stream).connect(node);
    node.port.onmessage = e => { if (talking) { noisy(new Int16Array(e.data)); send(ears, { user_audio_chunk: b64(e.data) }); } };
  }
  const busy = on => { $("round").disabled = $("skip").disabled = $("line").disabled = on; };
  function talk() {
    if (closing) return;
    if (!talking) {
      clearFloor(); seats(); talking = true; busy(true); parts = []; maybe = ""; $("talk").setAttribute("aria-pressed", "true"); $("talk").textContent = "Done talking"; $("name").textContent = host; $("name").style.color = ""; $("words").textContent = "Listening.";
      if (pack.loop) loop();
      return;
    }
    talking = false; closing = true; $("talk").disabled = true; $("talk").textContent = "One moment";
    // Everything already written down? Then there is nothing left to wait for.
    waitDone = setTimeout(finish, parts.length && caught > loud ? 600 : 7000);
  }
  function finish() {
    clearTimeout(waitDone); if (!closing) return; closing = false; busy(false);
    $("talk").disabled = false; $("talk").setAttribute("aria-pressed", "false"); $("talk").textContent = "Talk";
    const s = [...parts, maybe].join(" ").trim();
    if (pack.loop) write({ who: "Sound check", text: Object.entries(seen).map(x => x.join(" ")).join(", ") || "Nothing came back" }, true);
    if (pack.loop && voice.used) write({ who: "Voice check", text: voice.read + " lines read, " + (voice.off.length ? "different: " + voice.off.join(" / ") : "all word for word") }, true);
    if (s) hostSays(s); else quiet("I didn't catch that. Tap Talk and try again, or type it.");
  }
  function loop() { // sound check: plays the first speaker's last answer back into the microphone line
    const k = (team.find(p => p.kept) || {}).kept || []; let i = 0;
    (function go() { if (!talking) return; if (i >= k.length) { talk(); return; } const c = k[i++]; noisy(c); send(ears, { user_audio_chunk: b64(c.slice().buffer) }); setTimeout(go, c.length / 16); })();
  }

  /* ---------- what is on the screen ---------- */
  function seats() {
    $("seats").replaceChildren(...team.map(p => {
      const b = el("button", null, (current && current.p === p ? "on" : "") + (p.ws ? "" : " gone")); b.style.setProperty("--c", p.c);
      b.append(el("span", p.n), el("small", !p.ws ? "Left" : current && current.p === p ? (current.said ? (p.text ? "Writing" : "Speaking") : "Thinking") : p.note || p.role || "")); b.disabled = !p.ws;
      b.onclick = () => { if (talking || closing) return; clearFloor(); call([p], host + " turned to you."); }; return b;
    }));
  }
  function write(x, aside) {
    if (!aside && !log.includes(x)) log.push(x);
    const li = el("li"); li.style.setProperty("--c", x.c || ""); li.append(el("b", x.who), x.node = el("span", x.text)); $("log").append(li); $("log").scrollTop = 1e9;
  }
  function show(t) {
    $("name").textContent = t.p.n; $("name").style.color = t.p.c; $("words").textContent = t.text || "…";
    if (t.entry && !t.entry.heard) { t.entry.heard = true; t.shownAt = Date.now(); write(t.entry); } else if (t.entry && t.entry.node) t.entry.node.textContent = t.text;
    if (t.said && !t.shown) { t.shown = true; seats(); }
  }
  function quiet(msg) { seats(); $("name").textContent = ""; $("words").textContent = msg || "The floor is yours."; }
  function left(p) { if (over || p === ears) return; if (p === voice) { voice.on = false; [current, ahead].forEach(t => { if (t && !t.spoken) t.mute = true; }); voice.busy = null; return; } if (p.turn) { p.turn.failed = true; if (ahead === p.turn) ahead = null; } seats(); if (!team.some(x => x.ws)) finishAll("Everyone has left. The time may have run out."); }
  const notes = () => log.filter(x => x.heard).map(x => x.who + ": " + x.text + (x.cut ? " (cut short)" : "")).join("\n\n");

  async function start() {
    $("go").disabled = true; $("go").textContent = "Bringing everyone in"; $("why").textContent = "If your browser asks for the microphone, choose Allow.";
    ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.resume();
    voice.used = voice.on = false;
    if (OK.test(pack.voice || "")) try { await connect(voice, aloud); voice.used = voice.on = true; } catch (e) { /* everyone then speaks on their own line */ }
    const how = p => { const o = {}; if (p.blank) o.agent = { first_message: "" }; if (voice.used) o.conversation = { text_only: true }; return { conversation_config_override: o }; };
    const got = await Promise.allSettled(team.map(p => connect(p, heardFrom, p.blank || voice.used ? how(p) : null)));
    const missing = team.filter((p, i) => got[i].status === "rejected");
    if (missing.length === team.length) { $("why").textContent = "Nobody could join. The link may be older than 15 minutes. Ask for a fresh one."; $("go").textContent = "Try again"; $("go").disabled = false; return; }
    let mic = true; try { await openMic(); } catch (e) { mic = false; }
    $("talk").hidden = !mic; $("line").placeholder = mic ? "Say something to the team" : "The microphone is off, so type here";
    over = false; t0 = Date.now(); room.className = "live"; $("table").hidden = $("side").hidden = false; $("title").textContent = pack.title || "Team meeting";
    tick = setInterval(() => {
      if (voice.used) speak(); settle(); const s = Math.floor((Date.now() - t0) / 1000); $("clock").textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); $("clock").className = s > LIMIT - 120 ? "late" : "";
      if (s >= LIMIT - 5) finishAll("The time ran out.");
    }, 200);
    seats(); call([team[0]], pack.open || "Open the meeting in two short sentences, then give " + host + " the floor.");
  }
  function finishAll(msg) {
    if (over) return; over = true; clearInterval(tick); clearInterval(hum); clearFloor(); [...team, ears, voice].forEach(p => { if (p.ws) p.ws.close(1000); }); if (stream) stream.getTracks().forEach(t => t.stop());
    room.className = "over"; $("table").hidden = true; $("hi").textContent = "Meeting over"; $("why").textContent = msg + " Copy what was said before you close this tab."; $("go").hidden = true; sessionStorage.removeItem("team");
  }

  document.title = pack.title || "Team meeting"; $("hi").textContent = pack.title || "Team meeting";
  $("why").textContent = team.map(p => p.n).join(", ") + " will join. All of them are AI. Tap Talk to speak and tap it again when you finish."; $("go").hidden = false; $("go").onclick = start;
  $("talk").onclick = talk; $("end").onclick = () => finishAll("Everyone has left.");
  $("round").onclick = () => { clearFloor(); call(team, host + " wants to hear from everyone."); };
  $("skip").onclick = () => { if (current) { const t = current; if (t.entry) t.entry.cut = true; stopTurn(t, !t.entry); hush(); current = null; next(); } };
  $("form").onsubmit = e => { e.preventDefault(); const v = $("line").value; $("line").value = ""; hostSays(v); };
  $("copy").onclick = async () => { try { await navigator.clipboard.writeText(notes()); $("copy").textContent = "Copied"; } catch (e) { const r = document.createRange(); r.selectNodeContents($("log")); getSelection().removeAllRanges(); getSelection().addRange(r); $("copy").textContent = "Selected"; } setTimeout(() => { $("copy").textContent = "Copy"; }, 2000); };
  addEventListener("pagehide", () => [...team, ears, voice].forEach(p => { if (p.ws) p.ws.close(1000); }));
})();
