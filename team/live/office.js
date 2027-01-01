// Kalombo's office: one teammate at a time, face to face. The page holds nothing of its own. The link brings
// the lines after the # sign, which browsers never send to a server, and only the person in the chair is on a line.
(() => {
  const $ = id => document.getElementById(id), raw = location.hash.slice(1);
  if (!/^room=/.test(raw)) return;
  let ids; try { ids = atob(raw.slice(5).replace(/-/g, "+").replace(/_/g, "/")).split(","); } catch (e) { return; }
  if (ids.length !== 7 || !ids.every(x => /^[a-z0-9]{20,40}$/.test(x))) return;
  const TEAM = [
    { n: "Eve", role: "Events", job: "Fill the calendar with talks and events", c: "#d2ae6d" },
    { n: "Coach", role: "Coaching", job: "Keep every member training, week after week", c: "#7cc242" },
    { n: "Maya", role: "Enrollment", job: "Help the right women say yes", c: "#ff9f80", blank: true },
    { n: "Ruth", role: "Client success", job: "Keep every member on track to the finish", c: "#8fb8ff", blank: true },
    { n: "Adam", role: "Content", job: "Tell the story, everywhere she watches", c: "#d6a5ff", blank: true },
  ].map((p, i) => ({ ...p, url: "wss://api.elevenlabs.io/v1/convai/conversation?agent_id=agent_" + ids[i], pic: p.n === "Coach" ? "coach.webp?v=2" : "in-" + p.n.toLowerCase() + ".webp?v=2" }));
  const el = (t, text, cls) => { const e = document.createElement(t); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const nap = ms => new Promise(r => setTimeout(r, ms)), calm = !!(window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches);

  /* ---------- the talk ---------- */
  let guest = null, ws = null, ctx = null, master = null, meter = null, buf = null, stream = null, node = null, micOn = false;
  let muted = false, tap = false, tapping = false, state = "empty", rate = 16000, floorId = 0, level = 0, floor = 120, life = 0;
  let playing = [], cursor = 0, line = null, used = 0, plan = 600, told = 0, ticking = 0, run = 0;
  const log = [];                 // { who, text, c, node }, only for the talk that began at `since` with `whom`
  let since = null, whom = "", saved = 0;
  const record = () => ({ id: +since, title: "One-on-one with " + whom, room: "Kalombo, " + whom, lines: log.map(x => [x.who, x.text]) }), keep = () => { if (since && log.length) Records.save(record()); };
  const about = () => since ? "One-on-one with " + whom + ", " + since.toLocaleString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }) + "\nIn the room: Kalombo, " + whom : "";
  const b64 = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ""; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); };
  const pcm = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Int16Array(u.buffer, 0, u.length >> 1); };
  const ZERO = b64(new Int16Array(1600)), send = o => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
  const speaking = () => !!ctx && playing.length > 0 && ctx.currentTime < cursor + 0.1;

  function open(p, back) {
    const mine = ++run;
    return new Promise((res, rej) => {
      const s = new WebSocket(p.url, ["convai"]); let ready = false; const t = setTimeout(() => { if (!ready) { s.close(); rej(new Error("slow")); } }, 15000);
      const o = { type: "conversation_initiation_client_data" }; if (p.blank) o.conversation_config_override = { agent: { first_message: "" } };
      s.onopen = () => s.send(JSON.stringify(o));
      s.onmessage = e => {
        let m; try { m = JSON.parse(e.data); } catch (_) { return; }
        if (m.type === "ping") { s.send(JSON.stringify({ type: "pong", event_id: m.ping_event.event_id })); return; }
        if (m.type === "conversation_initiation_metadata") {
          const f = /pcm_(\d+)/.exec(m.conversation_initiation_metadata_event.agent_output_audio_format || ""); rate = f ? +f[1] : 16000;
          if (mine !== run) { s.close(); return; }
          ready = true; clearTimeout(t); ws = s; floorId = 0; send({ type: "user_message", text: hello(p, back) }); res(); return;
        }
        if (s === ws) heard(m);
      };
      s.onclose = () => { clearTimeout(t); if (!ready) rej(new Error("closed")); else if (s === ws) { ws = null; if (state === "in") slipped(); } };
    });
  }
  function hello(p, back) {
    const day = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }) + ", and his clock says " + new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    const so = back && log.length ? log.slice(-60).map(x => x.who + ": " + x.text).join("\n") : "";
    return "A note from the office page, not from Kalombo. Today is " + day + ". You are sitting across the desk from Kalombo in his office for a private one-on-one, talking out loud. Only the two of you are here, and from now on everything you hear is Kalombo himself. He knows you well and knows you're an AI, so skip the introduction. Talk the way people do across a desk: one to four short sentences at a time, and more only when he asks. You have about " + Math.max(1, Math.round((plan - used) / 60)) + " minutes. Don't mention this note.\n\n" + brief(p) +
      (so ? "You two were already talking, and he took a break. What was said so far:\n" + so + "\n\nWelcome him back in a few words and pick up where you left off." : "Greet him in one short sentence, and ask what he wants to start with.");
  }
  function heard(m) {
    if (m.type === "audio") {
      const a = m.audio_event; if (a.event_id < floorId || !a.audio_base_64 || tapping) return; play(pcm(a.audio_base_64));
    } else if (m.type === "interruption") { floorId = m.interruption_event.event_id; hush(); }
    else if (m.type === "agent_response") {
      const s = clean(m.agent_response_event.agent_response); if (!s) return; life = Date.now();
      line = write(guest.n, s, guest.c); line.at = 0; caption();
    } else if (m.type === "agent_response_correction") { const s = clean((m.agent_response_correction_event || {}).corrected_agent_response); if (line && s) { line.text = s; line.node.textContent = s; keep(); } }
    else if (m.type === "user_transcript") {
      const s = (m.user_transcription_event.user_transcript || "").trim(); if (!s || /^[.\u2026 ]*$/.test(s) || /^\([^)]*\)$/.test(s)) return; life = Date.now();
      line = null; write("Kalombo", s, ""); say("You", s);
    }
  }
  const clean = s => (s || "").replace(/\[[a-z ]+\]/gi, "").replace(/\s+/g, " ").trim();
  function write(who, text, c) { const x = { who, text, c }; log.push(x); const li = el("li"); li.style.setProperty("--c", c || ""); li.append(el("b", who), x.node = el("span", text)); $("olog").append(li); $("olog").scrollTop = 1e9; keep(); return x; }

  function play(c) {
    if (!c.length || !ctx) return; const b = ctx.createBuffer(1, c.length, rate), d = b.getChannelData(0); for (let i = 0; i < c.length; i++) d[i] = c[i] / 32768;
    const s = ctx.createBufferSource(); s.buffer = b; s.connect(master); const fresh = cursor < ctx.currentTime; cursor = Math.max(cursor, ctx.currentTime + 0.08); s.start(cursor);
    if (fresh) from = cursor; cursor += b.duration; playing.push(s); s.onended = () => { playing = playing.filter(x => x !== s); }; life = Date.now();
  }
  let from = 0;
  function hush() { playing.forEach(s => { try { s.stop(); } catch (e) {} }); playing = []; cursor = 0; }

  function frame(a) {       // a tenth of a second from the microphone
    let s = 0; for (const v of a) s += v * v; level = Math.sqrt(s / a.length);
    floor += (level < floor ? 0.3 : 0.004) * (level - floor);
    if (state !== "in") return;
    send({ user_audio_chunk: muted || (tap && !tapping) ? ZERO : b64(a) });
  }
  async function mic() {
    if (micOn) return;
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    await ctx.audioWorklet.addModule("mic.js"); node = new AudioWorkletNode(ctx, "mic", { numberOfOutputs: 0 });
    ctx.createMediaStreamSource(stream).connect(node); node.port.onmessage = e => frame(new Int16Array(e.data)); micOn = true;
  }
  function micOff() { if (stream) stream.getTracks().forEach(t => t.stop()); if (node) { node.port.onmessage = null; node.disconnect(); } stream = node = null; micOn = false; level = 0; }

  // Somebody comes in and sits down.
  async function invite(p, back, bare) {
    if (state === "coming") return; if (!back && !bare && p.n === "Adam" && !shows[p.n]) { nopics(p); return; } $("oempty").hidden = true; shut(); guest = p; up = [0, 1]; hot = -1; if (!back) { slide = -1; wide = false; } set("coming"); say("", back ? p.n + " is coming back in..." : p.n + " is on the way in..." + (shows[p.n] ? "" : " No pictures on the screen today."));
    if (!back) { used = told = 0; log.length = 0; since = new Date(); whom = p.n; const li = el("li"), h = about().split("\n"); li.append(el("b", h[0]), el("span", h[1])); $("olog").replaceChildren(li); }
    if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); meter = ctx.createAnalyser(); meter.fftSize = 1024; buf = new Float32Array(1024); master.connect(meter); master.connect(ctx.destination); }
    ctx.resume(); try { navigator.wakeLock.request("screen").catch(() => {}); } catch (e) {}
    try { await mic(); } catch (e) { micOff(); }
    if (state !== "coming" || guest !== p) return;
    for (let i = 0; i < 4; i++) {
      try { await open(p, back); if (guest !== p || state !== "coming") return; set("in"); life = Date.now(); seat(p); if (!line) say(p.n, "..."); return; }
      catch (e) { if (state !== "coming") return; await nap(1200 + i * 1200); }
    }
    micOff(); guest = back ? p : null; set(back ? "break" : "empty"); say("", p.n + " couldn't come in just now. The room may be open in another tab, or this month's voice credits may be used up. Wait a minute and try again.");
  }
  function line_off() { run++; const s = ws; ws = null; if (s) { s.onclose = null; s.close(1000); } hush(); line = null; tapping = false; }
  async function slipped() { hush(); line = null; if (guest) { const p = guest; state = "slip"; await invite(p, true); } }        // the line dropped or ran out, so it's opened again
  function rest(auto) { if (state !== "in") return; line_off(); micOff(); set("break"); say("", (auto ? "It's been quiet, so " + guest.n + " stepped out. " : guest.n + " is getting a coffee. ") + "Nothing is using your credits."); }
  $("olstart").onclick = () => { const p = guest; guest = null; invite(p); }; $("olback").onclick = () => bye();
  function bye() { line_off(); micOff(); guest = null; set("empty"); say(); }

  /* ---------- what you see ---------- */
  function seat(p) { const g = $("guest"); if (g.dataset.n !== p.n) { g.dataset.n = p.n; $("gpic").src = p.pic; $("gpic").alt = p.n; g.className = "at-" + p.n.toLowerCase(); } }
  function set(s) {
    if (s === "empty") kept(); else { $("okept").hidden = true; away(false); } $("oview").hidden = s !== "empty";
    state = s; $("oshows").hidden = s !== "empty"; if (s !== "empty") $("oempty").hidden = true; const o = $("office"); o.className = "is-" + s + (far ? " is-far" : "") + (guest ? " with-" + guest.n.toLowerCase() : "") + (showing() ? " has-show" + (wide ? " is-wide" : "") : ""); if (guest) o.style.setProperty("--c", guest.c);
    $("pick").hidden = s !== "empty"; $("obar").hidden = s === "empty" || s === "coming"; $("olook").hidden = s !== "look"; if (s === "look") $("obar").hidden = true; $("obreak").textContent = s === "break" ? "Come back in" : "Take a break"; $("obreak").className = s === "break" ? "hot" : "";
    $("omute").hidden = $("oform").hidden = $("omode").hidden = s === "break"; $("ozoom").textContent = far ? "Come closer" : "See the whole room"; $("otalk").hidden = s === "break" || !tap; clock(); wall(); screen();
  }
  function say(who, text) {
    const w = $("owho"), t = $("owords"); if (text == null) { w.textContent = ""; t.textContent = "Who's coming in, Kalombo?"; t.className = "ask"; return; }
    w.textContent = who || ""; w.className = who === "You" ? "you" : ""; if (t.textContent !== text) { t.textContent = text; if (who) { mention(text); follow(text, who === "You"); } } t.className = who ? "" : "note";
  }
  // Like the words under a film: a line or two at a time, moving with the voice.
  function bits(s) { const out = []; let cur = ""; for (const w of s.split(" ")) { if (cur && (cur.length + w.length > 104 || (/[.?!]$/.test(cur) && cur.length > 34))) { out.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; } if (cur) out.push(cur); return out; }
  function caption() {
    if (!line || !guest) return; if (!line.bits || line.was !== line.text) { line.bits = bits(line.text); line.was = line.text; }
    if (!line.at) { if (speaking()) line.at = from; else { say(guest.n, line.bits[0]); return; } }
    const all = line.text.split(" ").length, left = cursor - ctx.currentTime, total = Math.max(cursor - line.at, all / 3.2), done = Math.min(1, Math.max(0, 1 - left / total)); let n = done * all, i = 0;
    while (i < line.bits.length - 1 && n > line.bits[i].split(" ").length) { n -= line.bits[i].split(" ").length; i++; }
    say(guest.n, line.bits[speaking() ? i : line.bits.length - 1]);
  }
  let big = "10:00", far = false;
  const mmss = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
  function clock() {
    const left = plan - used, t = !plan ? mmss(used) : left >= 0 ? mmss(left) : "+" + mmss(-left), late = plan && left < 120;
    big = t; ["bclock", "fclock"].forEach(i => { $(i).textContent = t; $(i).className = late ? "late" : ""; });
    $("fsub").textContent = state === "break" ? "On a break, credits stopped" : !plan ? "so far" : left < 0 ? "over your time" : "left with " + (guest ? guest.n : "your guest");
  }
  function wall() {
    $("ftalk").hidden = !guest; $("fjob").textContent = guest ? guest.job : ""; $("fname").textContent = guest ? guest.n + ", " + guest.role.toLowerCase() : "Your team";
    document.querySelectorAll("#fplan button").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.m * 60 === plan)));
    $("fnext").replaceChildren(...TEAM.map(p => chip(p, () => { shut(); if (guest === p && state === "in") return; if (guest === p && state === "break") { invite(p, true); return; } line_off(); invite(p); })));
  }
  function chip(p, go) { const b = el("button", null, "who"), i = el("img"), s = el("span", p.n); i.src = "head-" + p.n.toLowerCase() + ".webp"; i.alt = ""; const r = el("i"); r.append(i); s.append(el("small", p.role)); b.style.setProperty("--c", p.c); b.append(r, s); b.onclick = go; if (guest === p) b.setAttribute("aria-current", "true"); return b; }

  setInterval(() => {
    if (state !== "in") return; used += 0.1; ticking++; if (ticking % 5 === 0) clock();
    if (line) caption(); if (speaking() || level > Math.max(300, floor * 4)) life = Date.now();
    if (plan && !told && plan - used < 100 && plan > 200) { told = 1; send({ type: "contextual_update", text: "About a minute and a half is left of the time Kalombo planned. When there's a natural moment, start to close: say in a sentence what you two decided and the next step." }); }
    if (plan && told === 1 && used > plan) { told = 2; send({ type: "contextual_update", text: "The planned time is up. Close warmly in a sentence, unless Kalombo wants to keep going." }); }
    if (Date.now() - life > 180000) rest(true);
    const s = !micOn ? "Microphone is off" : muted ? "You're muted" : tap ? (tapping ? "Listening" : "Press Talk to speak") : speaking() ? "Just cut in anytime" : level > Math.max(260, floor * 3) ? "I hear you" : "Listening";
    if ($("ostate").textContent !== s) $("ostate").textContent = s; const h = !micOn ? "Type below instead" : muted ? "Press to unmute" : "Press to mute"; if ($("ohint").textContent !== h) $("ohint").textContent = h;
  }, 100);

  /* ---------- screens with code running on them ---------- */
  const CODE = {
    JavaScript: 'async function meet(who) {\n  const room = await office.open(who);\n  room.on("voice", v => listen(v));\n\n  for await (const line of room) {\n    screen.write(line.text);\n    if (line.done) next(line.who);\n  }\n  return room.notes();\n}\n\nconst team = ["Eve", "Maya",\n              "Ruth", "Adam"];\nawait Promise.all(team.map(invite));\n\n// The fire is lit. The door is open.\nfire.light({ logs: 3, glow: 0.9 });\nsnow.fall({ flakes: 140, wind: 0.2 });\n',
    Python: 'def halftime(tests):\n    """Five tests, one number."""\n    best = [max(t.tries) for t in tests]\n    return round(sum(best) / len(best), 1)\n\nfor week in range(1, 13):\n    plan = build(week, focus="strength")\n    plan.add("balance", minutes=5)\n    plan.check_in(day="Sunday")\n    print(week, plan.next_step)\n\nclass Second_Half:\n    age = "just a number"\n\n    def play(self):\n        return "to win"\n\n',
    SQL: "SELECT week, focus, next_step\nFROM   comeback_plan\nWHERE  week BETWEEN 1 AND 12\nORDER  BY week;\n\nCREATE TABLE halftime_score (\n  taken_on  DATE     NOT NULL,\n  balance   INTEGER  CHECK (balance >= 0),\n  strength  INTEGER  CHECK (strength >= 0),\n  PRIMARY KEY (taken_on)\n);\n\n-- Fifty is halftime. Play the second half.\nSELECT 'still burning' AS status;\n\n",
  }, LANGS = Object.keys(CODE);
  let lang = 0;
  const KEY = /^(async|function|const|let|await|for|of|if|return|on|def|in|print|class|import|SELECT|FROM|WHERE|BETWEEN|AND|ORDER|BY|CREATE|TABLE|NOT|NULL|CHECK|PRIMARY|KEY|AS|DATE|INTEGER)$/;
  function paint(cv, at, name) {
    const r = cv.getBoundingClientRect(), k = Math.min(2, window.devicePixelRatio || 1), W = Math.round(r.width * k), H = Math.round(r.height * k); if (W < 8 || H < 8) return; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext("2d"), src = CODE[name], big = r.width > 420, rows = big ? 15 : 9, lh = H / (rows + 0.6), fs = lh * 0.66, cw = fs * 0.6;
    g.fillStyle = "#07111c"; g.fillRect(0, 0, W, H); g.font = fs + "px ui-monospace,Menlo,Consolas,monospace"; g.textBaseline = "middle";
    const upto = at % (src.length * 2), txt = (src + src).slice(0, upto), lines = txt.split("\n"), first = Math.max(0, lines.length - rows); let y = lh * 0.8;
    for (let i = first; i < lines.length; i++, y += lh) {
      let x = cw * 1.2; g.fillStyle = "#3d5b78"; g.fillText(String(i % 99 + 1).padStart(2), x, y); x += cw * 3.4; const L = lines[i], rem = /^\s*(\/\/|--)/.test(L);
      for (const t of L.match(/"[^"]*"?|'[^']*'?|\s+|\w+|[^\w\s]/g) || []) { g.fillStyle = rem ? "#7f97a8" : /^["']/.test(t) ? "#a6e28a" : KEY.test(t) ? "#7cc4ff" : /^\d/.test(t) ? "#ffc36b" : /\w/.test(t) ? "#f0e9da" : "#c9a45c"; g.fillText(t, x, y); x += t.length * cw; }
      if (i === lines.length - 1 && (at >> 3) % 2 === 0) { g.fillStyle = "#d8b26a"; g.fillRect(x + 2, y - fs * 0.5, cw * 0.8, fs); }
    }
  }
  let typed = 260;
  /* ---------- the guest's own numbers on the two screens behind them ---------- */
  const NUMS = window.MINE || {};
  let up = [0, 1], hot = -1, hotAt = 0;
  const mine = () => guest && (state === "in" || state === "slip") && NUMS[guest.n] && NUMS[guest.n].length ? NUMS[guest.n] : null;
  function mention(text) { const a = mine(); if (!a || !text) return; const i = a.findIndex(x => x.say.test(text)); if (i < 0) return; hot = i; hotAt = Date.now(); if (!up.includes(i)) up = [i, up[0]]; }
  function board(cv, x, lit) {
    const r = cv.getBoundingClientRect(), k = Math.min(2, window.devicePixelRatio || 1), W = Math.round(r.width * k), H = Math.round(r.height * k); if (W < 8 || H < 8) return; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext("2d"), u = H / 100; g.fillStyle = "#0a1420"; g.fillRect(0, 0, W, H); if (!x) return; g.textBaseline = "alphabetic"; g.textAlign = "left";
    g.fillStyle = guest.c; g.fillRect(0, 0, 2.4 * u, H); const F = (n, w) => { g.font = w + " " + n * u + "px " + (n > 30 ? "RoomSerif,Georgia,serif" : "RoomSans,system-ui,sans-serif"); };
    F(50, 500); g.fillStyle = "#f6d79a"; g.fillText(x.big, 9 * u, 47 * u - Math.max(0, g.measureText(x.big).actualBoundingBoxDescent || 0)); if (x.tag) { F(12, 700); g.fillStyle = x.tag === "Actual" ? "#a8e08a" : x.tag === "Proposed" ? "#ffc58a" : "#c9d3ea"; g.textAlign = "right"; g.fillText(x.tag, W - 7 * u, 17 * u); g.textAlign = "left"; }
    F(14, 700); g.fillStyle = "#fff"; let l = "", y = 64; for (const w of x.what.split(" ")) { if (l && g.measureText(l + " " + w).width > W - 16 * u) { g.fillText(l, 9 * u, y * u); l = w; y += 15; } else l = l ? l + " " + w : w; } g.fillText(l, 9 * u, y * u);
    F(10.5, 400); g.fillStyle = "#c9d3ea"; g.fillText(x.note, 9 * u, 94 * u); if (lit) { g.strokeStyle = "#f6d79a"; g.lineWidth = 3 * u; g.strokeRect(1.5 * u, 1.5 * u, W - 3 * u, H - 3 * u); }
  }
  function screens(at, slow) {
    const sh = showing(); if (sh) { const x = sh.slides[slide]; board($("code1"), x ? { big: String(slide + 1), what: x.title, tag: (slide + 1) + " of " + sh.slides.length, note: "" } : { big: String(sh.slides.length), what: sh.title, tag: "On the screen", note: "" }, false); term($("code2"), slow); return; }
    const a = mine(); if (!a) { paint($("code1"), at, LANGS[lang]); term($("code2"), slow); return; }
    const lit = Date.now() - hotAt < 12000 ? hot : -1; board($("code1"), a[up[0]], lit === up[0]); if (a.length > 1) board($("code2"), a[up[1]], lit === up[1]); else term($("code2"), slow);
  }
  /* ---------- one picture at a time, on the big screen behind the guest ---------- */
  let shows = {}, slide = -1, wide = false, held = 0, urls = [];
  const showing = () => guest && (state === "in" || state === "slip" || state === "break" || state === "look") && shows[guest.n] || null;
  // What the guest is told, so the words and the picture match. It comes from the file Kalombo picked, never from this page.
  function brief(p) {
    const s = shows[p.n]; if (!s) return "There are no pictures on the screen behind you today, so don't say there are.\n\n";
    return "There is a big screen behind you, and Kalombo sees one picture on it at a time. It follows your words. This is what each picture shows:\n" + s.slides.map((x, i) => (i + 1) + ". " + x.title + ". " + x.see).join("\n") + "\nWhen you turn to one, start by saying its number and its name, like \"Number two, the banners\", because that is what brings the picture up. Take one at a time, say in a sentence or two what he's looking at, and wait for what he says before you go to the next. Never talk about one picture while another is up. If he wants to see something that isn't on the list, say you don't have a picture of it. If he asks how you know what's on it, answer him straight: you go by this list.\n\n";
  }
  function screen() {
    const s = showing(); $("oscreen").hidden = !s; if (!s) return; const x = s.slides[slide], k = s.who + slide + s.made; $("oscreen").style.setProperty("--c", guest.c);
    $("sprev").disabled = slide < 0; $("snext").disabled = slide >= s.slides.length - 1; $("sbig").textContent = wide ? "Back to " + guest.n : "Make it bigger"; if ($("oscreen").dataset.k === k) return; $("oscreen").dataset.k = k;
    $("snum").textContent = x ? slide + 1 : ""; $("snum").hidden = !x; $("stitle").textContent = x ? x.title : s.title; $("sof").textContent = x ? (slide + 1) + " of " + s.slides.length : s.slides.length + " to go through";
    urls.forEach(u => URL.revokeObjectURL(u)); urls = []; const box = $("spics");
    if (!x) { box.className = "list"; const ol = el("ol"); s.slides.forEach((y, i) => { const li = el("li"), b = el("button"); b.append(el("b", i + 1), el("span", y.title)); b.onclick = () => turn(i); li.append(b); ol.append(li); }); box.replaceChildren(ol); return; }
    box.className = x.pics.length < 2 ? "one" : x.pics.length > 2 ? "mix" : /phone/i.test(x.pics[1].tag) ? "duo" : x.side ? "side" : "stack";
    box.replaceChildren(...(x.pics.length ? x.pics.map(p => { const f = el("figure"), i = el("img"), u = URL.createObjectURL(p.img); urls.push(u); i.src = u; i.alt = (p.tag ? p.tag + ": " : "") + x.see; if (p.tag) f.append(el("figcaption", p.tag, /^before/i.test(p.tag) ? "was" : "")); f.append(i); return f; }) : [el("p", "No picture of this one yet. " + x.see)]));
  }
  function go(i) { const s = showing(); if (!s) return; i = Math.max(-1, Math.min(s.slides.length - 1, i)); if (i === slide) return; slide = i; screen(); }
  function turn(i) { const s = showing(), was = slide; go(i); held = Date.now(); if (s && slide !== was && state === "in") send({ type: "contextual_update", text: slide < 0 ? "Kalombo put the whole list back on the screen." : "Kalombo turned the screen to number " + (slide + 1) + ", " + s.slides[slide].title + "." }); }
  function follow(text, his) { const s = showing(); if (!s || !text) return; const i = Show.find(s, text, slide, !(Date.now() - held < 12000 || (his && !/\b(show|see|look|back to|about)\b/i.test(text)))); if (i >= 0) go(i); }
  $("sprev").onclick = () => turn(slide - 1); $("snext").onclick = () => turn(slide + 1); $("sall").onclick = () => turn(-1); $("sbig").onclick = () => { wide = !wide; set(state); };
  addEventListener("keydown", e => { if (!showing() || $("front").open || /^(INPUT|TEXTAREA)$/.test(e.target.tagName || "")) return; if (e.key === "ArrowRight") turn(slide + 1); if (e.key === "ArrowLeft") turn(slide - 1); });
  function door(msg, bad) {
    const a = Object.values(shows); $("slook").hidden = $("sgone").hidden = !a.length; $("sgone").textContent = "Clear them"; $("sbring").className = a.length ? "" : "hot"; $("sbring").textContent = a.length ? "Bring in other pictures" : "Bring in pictures"; $("sbring").hidden = !$("oempty").hidden; $("sline").className = bad ? "bad" : a.length ? "ok" : "";
    $("sline").textContent = msg || (a.length ? a.map(s => s.who + "'s pictures are in: " + s.title + ", " + s.slides.length + " to go through.").join(" ") : "No pictures are in for the screens yet.");
  }
  async function load() { shows = {}; for (const s of await Show.all()) if (s && s.who) shows[s.who] = s; door(); }
  async function bring(file) {
    if (!file) return; door("Bringing them in..."); try { const s = await Show.bring(file); await load(); $("oempty").hidden = true; door(s.who + "'s pictures are in: " + s.title + ", " + s.slides.length + " to go through. Press " + s.who + " to start."); } catch (e) { door(e && e.message && !/^[A-Z]\w+Error|IDB|transaction/i.test(e.message) ? e.message : "The pictures couldn't be kept in this browser. Try again, or use a window that isn't private.", true); }
  }
  const pickfile = () => { $("sfile").value = ""; $("sfile").click(); }; $("sbring").onclick = $("ebring").onclick = pickfile; $("sfile").onchange = () => bring($("sfile").files[0]);
  for (const e of ["dragover", "drop"]) addEventListener(e, v => { v.preventDefault(); if (e === "drop" && state === "empty") bring(v.dataTransfer && v.dataTransfer.files[0]); });
  $("sgone").onclick = async () => { if ($("sgone").textContent === "Clear them") { $("sgone").textContent = "Press again to clear"; return; } for (const w of Object.keys(shows)) await Show.drop(w).catch(() => {}); load(); };
  // Nobody starts in front of an empty screen without Kalombo knowing it.
  let waiting = null; function nopics(p) { waiting = p; $("oempty").hidden = false; $("ego").textContent = "Start without pictures"; door(p.n + " has no pictures for the screen yet. Bring them in first, or start without them.", true); $("ebring").focus(); }
  $("ego").onclick = () => { const p = waiting; $("oempty").hidden = true; if (p) invite(p, false, true); }; $("eno").onclick = () => { $("oempty").hidden = true; door(); };
  // Looking through them alone: the guest sits down, and no voice, microphone or credits are used.
  $("slook").onclick = () => { const s = Object.values(shows)[0], p = s && TEAM.find(x => x.n === s.who); if (!p) return; guest = p; slide = -1; wide = false; seat(p); set("look"); say("", "Just looking. Nobody is on the line, and no credits are used."); };
  const bars = new Array(26).fill(0.1);
  function term(cv, at) {
    const r = cv.getBoundingClientRect(), k = Math.min(2, window.devicePixelRatio || 1), W = Math.round(r.width * k), H = Math.round(r.height * k); if (W < 8 || H < 8) return; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext("2d"), u = H / 100, late = plan && plan - used < 120; g.fillStyle = "#030f08"; g.fillRect(0, 0, W, H); g.fillStyle = "rgba(90,230,130,.05)"; for (let y = 0; y < H; y += 3 * k) g.fillRect(0, y, W, 1);
    const F = (n, b) => { g.font = (b ? "700 " : "") + n * u + "px ui-monospace,Menlo,Consolas,monospace"; }; g.textBaseline = "top"; F(30, 1); g.fillStyle = late ? "#ffc36b" : "#5fe888"; g.fillText(big, 5 * u, 5 * u);
    F(8.5); g.fillStyle = "#2f8a50"; g.fillText(state === "break" ? "ON A BREAK" : guest ? "WITH " + guest.n.toUpperCase() : "TALK TIMER", 6 * u, 36 * u);
    const now = state === "in" ? Math.min(1, speaking() ? 0.35 + Math.random() * 0.65 : level / 5000) : 0.12 + 0.1 * Math.sin(at / 9); bars.push(now); bars.shift();
    const x0 = W * 0.6, bw = (W * 0.36) / bars.length; bars.forEach((v, i) => { g.fillStyle = i % 5 ? "#5fe888" : "#d8b26a"; const h = Math.max(2 * u, v * 36 * u); g.fillRect(x0 + i * bw, 42 * u - h, bw * 0.6, h); });
    F(8.6); const L = guest ? ["$ whoami", "  " + guest.n.toLowerCase() + ", " + guest.role.toLowerCase(), "$ cat goal", "  " + guest.job.toLowerCase()] : ["$ office --status", "  fire lit, snow falling", "$ team --ready", "  eve coach maya ruth adam"];
    L.forEach((t, i) => { g.fillStyle = t[0] === "$" ? "#5fe888" : "#3f9c60"; g.fillText(t.length > 34 ? t.slice(0, 33) + "\u2026" : t, 6 * u, (50 + i * 12) * u); }); if ((at >> 3) % 2 === 0) { g.fillStyle = "#d8b26a"; g.fillRect(6 * u, 97 * u, 5 * u, 1.5 * u); }
  }

  /* ---------- the ticker under each picture on the wall ---------- */
  const TICK = ["STOCKS", "BONDS", "GOLD", "OIL", "COPPER", "WHEAT", "INDEX", "FUTURES", "RATES"];
  document.querySelectorAll(".tv i").forEach((e, k) => { const b = el("b"); for (let r = 0; r < 2; r++) TICK.forEach((_, j) => { const u = (j * 5 + k * 3) % 7 > 2; b.append(TICK[(j + k * 2) % 9] + " ", el("u", u ? "\u25b2" : "\u25bc", u ? "up" : "down"), "  "); }); b.style.animationDuration = 22 + k * 3 + "s"; e.append(b); });

  /* ---------- fire and snow ---------- */
  const flakes = Array.from({ length: 245 }, () => ({ x: Math.random(), y: Math.random(), z: 0.4 + Math.random() * 0.9, w: Math.random() * 6 })), sparks = [], flames = Array.from({ length: 34 }, () => ({ t: Math.random(), x: Math.random(), s: 0.6 + Math.random() }));
  function snow() {
    const c = $("snow"), g = c.getContext("2d"), W = c.width, H = c.height; g.clearRect(0, 0, W, H); g.fillStyle = "#fff";
    for (const f of flakes) { f.y += 0.0015 * f.z * f.z + 0.00055; f.w += 0.03; f.x += Math.sin(f.w) * 0.0005; if (f.y > 1) { f.y = -0.02; f.x = Math.random(); } const side = f.x < 0.5 ? f.x * 2 * SIDE : 1 - (1 - f.x) * 2 * SIDE; g.globalAlpha = 0.45 + 0.5 * Math.min(1, f.z - 0.4); g.beginPath(); g.arc(side * W, f.y * H, 0.9 * f.z + 0.25, 0, 7); g.fill(); }
  }
  const SIDE = 0.24; let heat = 1, aim = 1;
  function fire(n) {
    const c = $("fire"), g = c.getContext("2d"), W = c.width, H = c.height; g.clearRect(0, 0, W, H); g.globalCompositeOperation = "lighter";
    if (n % 3 === 0) aim = 0.72 + Math.random() * 0.4; heat += (aim - heat) * 0.3; $("glow").style.opacity = (0.35 + heat * 0.45).toFixed(2);
    for (const f of flames) {
      f.t += 0.028 * f.s; if (f.t > 1) { f.t = 0; f.x = 0.5 + (Math.random() + Math.random() - 1) * 0.42; f.s = 0.6 + Math.random(); }
      const y = H * (0.94 - f.t * 0.72 * (1.1 - Math.abs(f.x - 0.5))), x = W * (f.x + (0.5 - f.x) * f.t * 0.45) + Math.sin(n * 0.21 + f.x * 20) * 2.2, r = W * 0.12 * (1 - f.t * 0.75) * f.s, q = g.createRadialGradient(x, y, 0, x, y, r), a = (1 - f.t) * 0.34 * heat;
      q.addColorStop(0, "rgba(255," + Math.round(205 - f.t * 110) + "," + Math.round(110 - f.t * 90) + "," + a.toFixed(3) + ")"); q.addColorStop(1, "rgba(255,80,10,0)"); g.fillStyle = q; g.fillRect(x - r, y - r * 1.5, r * 2, r * 3);
    }
    if (Math.random() < 0.08) sparks.push({ x: 0.35 + Math.random() * 0.3, y: 0.7, v: 0.012 + Math.random() * 0.01 });
    for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.y -= s.v; s.x += (Math.random() - 0.5) * 0.02; if (s.y < 0.05) { sparks.splice(i, 1); continue; } g.fillStyle = "rgba(255,190,90," + (s.y * 1.1).toFixed(2) + ")"; g.fillRect(s.x * W, s.y * H, 1.3, 1.3); }
    g.globalCompositeOperation = "source-over";
  }
  /* ---------- the second view: his team at work outside the open doors ---------- */
  let out = false;
  const VIEWS = ["Your team at work", "The full staff meeting", "The late-night huddle", "Backstage before your talk", "The first women walk in", "Your view from the stage", "You, speaking"]; let at = 0;
  const file = i => "view" + i + ".webp?v=1";
  function picture(i) {
    at = (i + VIEWS.length) % VIEWS.length; $("outside").hidden = !!at; $("oshow").hidden = !at; $("ocap").textContent = VIEWS[at] + ", " + (at + 1) + " of " + VIEWS.length;
    if (at) { $("oshow").src = file(at); $("oshow").alt = VIEWS[at]; } const nx = (at + 1) % VIEWS.length; if (nx) { const p = new Image(); p.src = file(nx); }
  }
  function away(on) {
    out = on; awake(); $("desk").hidden = on; $("onav").hidden = !on; $("oview").textContent = on ? "Back to your office" : "See your team at work";
    if (!on) { $("outside").hidden = $("oshow").hidden = true; return; }
    if (!$("fview").src) $("fview").src = "floor.webp?v=1"; picture(0); if (calm) outside(1);
  }
  // After a few still seconds the buttons fade, so the whole picture shows. Any move, tap or key brings them back.
  let doze = null; const awake = () => { if (doze !== null) clearTimeout(doze); doze = null; $("office").classList.remove("is-idle"); if (out) doze = setTimeout(() => { if (out) $("office").classList.add("is-idle"); }, 4000); };
  for (const e of ["pointermove", "pointerdown", "keydown", "focusin"]) addEventListener(e, awake, { passive: true });
  $("oprev").onclick = () => picture(at - 1); $("onext").onclick = () => picture(at + 1);
  addEventListener("keydown", e => { if (out && !$("front").open) { if (e.key === "ArrowRight") picture(at + 1); if (e.key === "ArrowLeft") picture(at - 1); } });
  { let x0 = null; $("office").addEventListener("touchstart", e => { x0 = out && e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true }); $("office").addEventListener("touchend", e => { if (x0 === null || !out) return; const d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 50) picture(at + (d < 0 ? 1 : -1)); }, { passive: true }); }
  function outside(k) {
    const c = $("fsnow"), g = c.getContext("2d"), W = c.width, H = c.height; g.clearRect(0, 0, W, H); g.fillStyle = "#fff";
    for (const f of flakes) { f.y += 0.0026 * f.z * f.z + 0.0009; f.w += 0.03; f.x += Math.sin(f.w) * 0.0007; if (f.y > 1) { f.y = -0.02; f.x = Math.random(); } g.globalAlpha = 0.4 + 0.45 * Math.min(1, f.z - 0.4); g.beginPath(); g.arc(f.x * W, f.y * H, 0.85 * f.z + 0.2, 0, 7); g.fill(); }
    fire(k); const q = $("ffire").getContext("2d"); q.clearRect(0, 0, 120, 112); q.drawImage($("fire"), 0, 0, 120, 112);
  }
  $("oview").onclick = () => away(!out);
  let n = 0, last = 0;
  function draw(now) {
    requestAnimationFrame(draw); if (document.hidden || $("office").hidden || now - last < 33) return; last = now; n++; if (out) { if (n % 2 === 0 && !at) outside(n >> 1); return; }
    if (n % 2 === 0) { snow(); fire(n >> 1); } if (n % 3 === 0) { typed++; screens(typed * 2, typed); if ($("front").open && !$("fcode").hidden) paint($("fbig"), typed * 2, LANGS[lang]); }
    if (meter && state === "in") { meter.getFloatTimeDomainData(buf); let s = 0; for (const v of buf) s += v * v; $("office").style.setProperty("--lv", Math.min(1, Math.sqrt(s / buf.length) * 6).toFixed(2)); $("omute").style.setProperty("--mic", Math.min(1, Math.sqrt(level / 7000)).toFixed(2)); }
  }

  /* ---------- buttons ---------- */
  function nums() { $("fnums").replaceChildren(el("h2", guest.n + "'s numbers"), ...(mine() || []).map(x => { const d = el("div"), w = el("p"); d.append(el("b", x.big), w); w.append(el("strong", x.what), el("span", [x.tag === "Proposed" ? "Proposed, waiting on your yes" : x.tag, x.note].filter(Boolean).join(". "))); return d; })); $("fnums").style.setProperty("--c", guest.c); }
  const front = what => { if (what === "news") news(); if (what === "talks") talks(); $("ftalks").hidden = what !== "talks"; if (what === "nums") nums(); $("fnums").hidden = what !== "nums"; $("fnews").hidden = what !== "news"; $("fcode").hidden = what !== "code"; $("fdesk").hidden = what !== "desk"; wall(); clock(); if (!$("front").open) $("front").showModal(); if (what === "code") tabs(); };
  const shut = () => { if ($("front").open) $("front").close(); };
  // The channels' own live streams, in YouTube's own player. Nothing loads until he picks one.
  // name, place, and the station's own live video; a station that opens a new one each day goes by its channel (UC...)
  const NEWS = [["Bloomberg", "New York", "QB5BNdBFujE"], ["Yahoo Finance", "New York", "KQp-e_XQnDE"], ["CNBC Africa", "Johannesburg", "pKqpK_E1Vb8"], ["NDTV Profit", "India", "EN-N1xhtBqU"], ["CNN Money", "Brazil, in Portuguese", "UCqfm5IQhpMlfeAWMmVL_uNg"]];
  const YT = "https://www.youtube-nocookie.com", tell = (f, func) => f.contentWindow && f.contentWindow.postMessage(JSON.stringify({ event: "command", func, args: "" }), YT);
  function news() {
    $("nwall").replaceChildren(...NEWS.map(([n, where, id]) => {
      const d = el("div", null, "ch"), b = el("button"); b.append(el("b", n), el("small", where));
      b.onclick = () => {
        $("nwall").querySelectorAll("iframe").forEach(f => tell(f, "mute"));
        const f = el("iframe"); f.title = n + ", live"; f.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture"; f.referrerPolicy = "strict-origin-when-cross-origin"; f.src = YT + "/embed/" + (id.startsWith("UC") ? "live_stream?channel=" + id + "&" : id + "?") + "autoplay=1&playsinline=1&rel=0&enablejsapi=1"; b.replaceWith(f);
      };
      const a = el("a", n + " on YouTube"); a.href = "https://www.youtube.com/" + (id.startsWith("UC") ? "channel/" + id + "/live" : "watch?v=" + id); a.target = "_blank"; a.rel = "noopener noreferrer"; d.append(b, a); return d;
    }));
  }
  $("front").addEventListener("close", () => $("nwall").replaceChildren());
  function tabs() { $("ftabs").replaceChildren(...LANGS.map((l, i) => { const b = el("button", l); b.setAttribute("aria-pressed", String(i === lang)); b.onclick = () => { lang = i; typed = 30; tabs(); }; return b; })); paint($("fbig"), typed * 2, LANGS[lang]); }
  $("tvl").onclick = $("tvr").onclick = () => front("news"); $("wall1").onclick = () => front(mine() ? "nums" : "code"); $("wall2").onclick = () => front("desk"); $("btime").onclick = () => front("desk"); $("fshut").onclick = shut; $("front").onclick = e => { if (e.target === $("front")) shut(); };
  document.querySelectorAll("#fplan button").forEach(b => { b.onclick = () => { plan = +b.dataset.m * 60; told = 0; wall(); clock(); }; });
  document.querySelectorAll("#fask button").forEach(b => { b.onclick = () => { shut(); typeIn(b.textContent); }; });
  function typeIn(s) { s = s.trim(); if (!s || state !== "in") return; hush(); line = null; write("Kalombo", s, ""); say("You", s); life = Date.now(); send({ type: "user_message", text: s }); }
  $("oform").onsubmit = e => { e.preventDefault(); typeIn($("oline").value); $("oline").value = ""; };
  $("omute").onclick = () => { if (!micOn) return; muted = !muted; $("omute").setAttribute("aria-pressed", String(muted)); };
  $("omode").onclick = () => { tap = !tap; tapping = false; $("otalk").hidden = !tap; $("otalk").textContent = "Talk"; $("omode").textContent = tap ? "Go back to hands-free" : "Use a Talk button"; };
  $("otalk").onclick = () => { tapping = !tapping; if (tapping) { hush(); say("You", "Listening..."); } $("otalk").textContent = tapping ? "Done talking" : "Talk"; $("otalk").setAttribute("aria-pressed", String(tapping)); };
  $("obreak").onclick = () => { if (state === "break") invite(guest, true); else rest(); }; $("obye").onclick = bye;
  $("ozoom").onclick = () => { far = !far; set(state); };
  const side = on => { $("oside").hidden = !on; }; $("osaid").onclick = () => side($("oside").hidden); $("oshut").onclick = () => side(false);
  $("ocopy").onclick = () => since && Records.copy(Records.text(record()), $("ocopy"));

  /* ---------- the talks he has had, kept on the door until he clears them ---------- */
  const time = r => new Date(r.id).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }), short = r => r.title.replace("One-on-one with ", "");
  function kept() {
    const a = Records.all().sort((x, y) => y.id - x.id); $("okept").hidden = false; $("kcopy").hidden = $("kall").hidden = !a.length; if (!a.length) { $("klast").textContent = "Your next talk will stay here, with a Copy button."; return; }
    $("klast").textContent = "Last talk: " + short(a[0]) + ", " + time(a[0]); $("kcopy").onclick = () => Records.copy(Records.text(a[0]), $("kcopy")); $("kall").textContent = "Your talks (" + a.length + ")";
  }
  function talks() {
    const a = Records.all().sort((x, y) => y.id - x.id); $("tcopy").hidden = a.length < 2; $("tcopy").onclick = () => Records.copy(a.slice().reverse().map(Records.text).join("\n\n\n"), $("tcopy"));
    $("tlist").replaceChildren(...a.map(r => {
      const li = el("li"), d = el("details"), s = el("summary"), c = el("button", "Copy", "hot"), x = el("button", "Clear"); s.append(el("b", short(r)), el("span", Records.when(r)));
      d.append(s, ...r.lines.map(l => { const p = el("p"); p.append(el("b", l[0]), " ", l[1]); return p; }));
      c.onclick = () => Records.copy(Records.text(r), c); x.onclick = () => { if (x.textContent === "Clear") { x.textContent = "Clear it for good?"; setTimeout(() => { x.textContent = "Clear"; }, 4000); return; } Records.clear(r.id); talks(); kept(); };
      li.append(d, c, x); return li;
    })); if (!a.length) $("tlist").append(el("li", "No talks are kept here yet."));
  }
  $("kall").onclick = () => front("talks");
  $("studio").onclick = () => { bye(); $("office").hidden = true; $("room").hidden = false; document.title = "Team room"; }; $("tooffice").onclick = () => { $("room").hidden = true; $("office").hidden = false; document.title = "The office"; kept(); };
  addEventListener("pagehide", () => { keep(); if (ws) ws.close(1000); });

  $("pickrow").prepend(...TEAM.map(p => chip(p, () => invite(p)))); TEAM.forEach(p => { const i = new Image(); i.src = p.pic; });
  $("room").hidden = true; $("tooffice").hidden = false; $("office").hidden = false; document.title = "The office"; set("empty"); say(); load();
  if (calm) { typed = 420; const still = () => screens(420, 8); still(); setInterval(still, 1000); addEventListener("resize", still); snow(); } else requestAnimationFrame(draw);
  if (window.MINE_NEW) { $("okept").hidden = false; $("klast").textContent = "The numbers are in. They come up behind each person you bring in."; }
  // A look at the room with somebody in the chair, for checking pictures. No voice, no microphone, nothing sent.
  const look = (/[?&]look=([a-z]+)/.exec(location.search || "") || [])[1], seen = look && TEAM.find(x => x.n.toLowerCase() === look);
  if (seen) { life = Date.now(); guest = seen; seat(seen); set("in"); $("obar").hidden = true; }
})();
