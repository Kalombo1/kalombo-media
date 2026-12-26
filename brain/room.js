// A live guest on one side, a brain that follows her words on the other. The room holds nothing of its own: a private
// link hands it a short-lived pass, the names and the words to listen for after the # sign, which browsers never send.
(async () => {
  const $ = id => document.getElementById(id), room = $("room"), LIMIT = 600, still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const el = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
  let pack = null, live = null, fresh = false;
  const raw = location.hash.slice(1);
  if (raw) history.replaceState(null, "", location.pathname);
  try {
    if (raw) {
      const b = Uint8Array.from(atob(raw.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
      pack = JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text());
      fresh = true; sessionStorage.setItem("live-room", JSON.stringify(pack)); // this tab only, so a refresh works
    } else pack = JSON.parse(sessionStorage.getItem("live-room"));
  } catch (e) { pack = pack || null; }

  // The brain: glass underneath, full color wherever a region is lit
  const IW = 900, IH = 760, cv = $("cv"), cx = cv.getContext("2d"), mask = document.createElement("canvas"), mx = mask.getContext("2d");
  const load = n => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = n; });
  const [on, off] = await Promise.all([load("on.webp"), load("off.webp")]);
  const R = (pack && Array.isArray(pack.regions) ? pack.regions : []).filter(r => /^#[0-9a-f]{6}$/i.test(r.c)).map(r => ({ ...r, g: 1, to: 1 }));
  for (const r of R) { r.tag = el("span", r.name); r.tag.style.setProperty("--c", r.c); $("tags").append(r.tag); }
  let W = 1, H = 1, arcs = [], order = [], last = 0;
  mask.width = IW; mask.height = IH;
  function draw(t) {
    const dt = Math.min(.1, (t - last) / 1000 || 0), k = still ? 1 : 1 - Math.exp(-dt * 4); last = t;
    const d = Math.min(devicePixelRatio || 1, 2), w = $("view").clientWidth, h = $("view").clientHeight;
    if (w !== W || h !== H) { W = w; H = h; cv.width = w * d; cv.height = h * d; }
    const s = Math.min(W / IW * 1.22, H / IH * 1.12), x0 = (W - IW * s) / 2, y0 = (H - IH * s) / 2, open = room.className !== "live";
    cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, W, H);
    mx.globalCompositeOperation = "source-over"; mx.clearRect(0, 0, IW, IH);
    for (const r of R) {
      r.g += ((open ? 1 : r.to) - r.g) * k; if (r.g < .01) continue;
      const pulse = still ? 1 : 1 + .05 * Math.sin(t / 260 + r.x * 9), rad = (open ? 300 : 190) * pulse, g = mx.createRadialGradient(r.x * IW, r.y * IH, 0, r.x * IW, r.y * IH, rad);
      g.addColorStop(0, `rgba(0,0,0,${r.g})`); g.addColorStop(.5, `rgba(0,0,0,${r.g * .85})`); g.addColorStop(1, "rgba(0,0,0,0)"); mx.fillStyle = g; mx.fillRect(0, 0, IW, IH);
    }
    mx.globalCompositeOperation = "source-in"; if (on) mx.drawImage(on, 0, 0, IW, IH);
    cx.save(); cx.globalAlpha = 1; if (off) cx.drawImage(off, x0, y0, IW * s, IH * s); cx.drawImage(mask, x0, y0, IW * s, IH * s);
    // fade the picture's edges into the room
    cx.globalCompositeOperation = "destination-in";
    const fx = cx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 1); fx.addColorStop(0, "#000"); fx.addColorStop(.8, "#000"); fx.addColorStop(1, "transparent");
    cx.translate(W / 2, H / 2); cx.scale(IW * s / 2, IH * s / 2); cx.translate(-W / 2, -H / 2); cx.fillStyle = fx; cx.beginPath(); cx.arc(W / 2, H / 2, 1, 0, 7); cx.rect(-W, -H, W * 4, H * 4); cx.fill(); cx.restore();
    const P = r => [x0 + r.x * IW * s, y0 + r.y * IH * s];
    if (!open) for (const a of arcs) {
      a.f = still ? 1 : Math.min(1, a.f + dt * 1.6); a.o += ((a.out ? 0 : 1) - a.o) * k; const p = P(a.a), q = P(a.b), m = [(p[0] + q[0]) / 2, Math.min(p[1], q[1]) - 60 * s], at = f => [0, 1].map(i => (1 - f) ** 2 * p[i] + 2 * f * (1 - f) * m[i] + f * f * q[i]);
      cx.globalCompositeOperation = "lighter"; cx.lineCap = "round";
      for (const [lw, al, c] of [[16, .18, a.b.c], [6, .6, a.b.c], [2.5, 1, "#ffffff"]]) { cx.globalAlpha = al * a.o; cx.strokeStyle = c; cx.lineWidth = lw; cx.beginPath(); for (let i = 0; i <= 24; i++) { const v = at(a.f * i / 24); i ? cx.lineTo(...v) : cx.moveTo(...v); } cx.stroke(); }
      const e = at(a.f), g = cx.createRadialGradient(...e, 0, ...e, 20); g.addColorStop(0, "#fff"); g.addColorStop(1, "transparent"); cx.globalAlpha = a.o; cx.fillStyle = g; cx.beginPath(); cx.arc(...e, 20, 0, 7); cx.fill(); cx.globalAlpha = 1; cx.globalCompositeOperation = "source-over";
    }
    arcs = arcs.filter(a => !(a.out && a.o < .02));
    const put = [];
    for (const r of [...order].reverse()) {
      const p = P(r), tw = r.tag.offsetWidth, th = r.tag.offsetHeight, spots = [[16, -th / 2], [-tw - 16, -th / 2], [-tw / 2, -th - 18], [-tw / 2, 18], [16, 22], [-tw - 16, 22], [16, -th - 22], [-tw - 16, -th - 22]];
      let best = null, cost = 1e9; for (const o of spots) { const x = Math.max(6, Math.min(W - tw - 6, p[0] + o[0])), y = Math.max(6, Math.min(H - th - 6, p[1] + o[1])), c = Math.abs(x - p[0] - o[0]) + put.reduce((n, b) => n + (x < b[2] && x + tw > b[0] && y < b[3] && y + th > b[1] ? 500 : 0), 0); if (c < cost) { cost = c; best = [x, y]; } }
      put.push([best[0], best[1], best[0] + tw, best[1] + th]); r.tag.style.transform = `translate(${best[0]}px,${best[1]}px)`;
    }
  }
  if (!self.__hold) (function loop(t) { if (!document.hidden) draw(t); requestAnimationFrame(loop); })(0); else self.__draw = draw;

  if (!pack || !pack.token || !R.length) return;
  const who = pack.who || "Guest", idx = Array.isArray(pack.idx) ? pack.idx : [];
  document.title = who + ", live";
  // light the region a phrase belongs to, and draw the path from the one before it
  function light(r) {
    const prev = order.at(-1); if (prev === r) return;
    order = order.filter(x => x !== r).concat(r); while (order.length > 3) { const x = order.shift(); x.to = 0; x.tag.style.opacity = 0; }
    r.to = 1; r.tag.style.opacity = 1; for (const x of order.slice(0, -1)) x.to = .55;
    if (prev) arcs.push({ a: prev, b: r, f: 0, o: 1 }); arcs.slice(0, -2).forEach(a => a.out = true);
  }
  const norm = s => " " + s.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim() + " ";
  let cur = { id: null, role: null, text: "", done: 0 };
  function heard(m) {
    const role = m.role === "persona" ? "persona" : "user";
    if (cur.role !== role || cur.id !== m.id) cur = { id: m.id, role, text: "", done: 0 };
    cur.text += m.content || "";
    const clean = cur.text.replace(/\[[a-z ]*\]?/gi, "").replace(/\s+/g, " ").trim();
    if (role === "user") { $("you").textContent = clean; return; }
    const bits = clean.match(/[^.!?…]+[.!?…]*\s*/g) || [clean]; let show = ""; for (const b of bits.reverse()) { if (show && (show + b).length > 170) break; show = b + show; } $("now").textContent = show.trim();
    const t = norm(clean), hits = [];
    for (const [p, i] of idx) for (let at = t.indexOf(" " + p + " ", cur.done); at >= 0; at = t.indexOf(" " + p + " ", at + 1)) hits.push([at, i, p.length]);
    hits.sort((a, b) => a[0] - b[0]); for (const [at, i, n] of hits) { cur.done = Math.max(cur.done, at + n); if (R[i]) light(R[i]); }
  }
  self.__heard = self.__hold ? heard : undefined;

  let t0 = 0, tick = 0;
  function over(msg) {
    clearInterval(tick); room.className = t0 ? "over" : "idle"; live = null; $("ask").hidden = true; order.forEach(r => r.tag.style.opacity = 0); order = []; arcs = []; R.forEach(r => r.to = 0);
    $("hi").textContent = t0 ? "That was fun." : who + " couldn't join"; $("why").textContent = msg; $("go").textContent = t0 ? "Call back" : "Try again"; $("go").hidden = false; $("go").disabled = false; t0 = 0;
  }
  function begin() {
    if (t0) return; t0 = Date.now(); room.className = "live"; R.forEach(r => r.to = 0); $("ask").hidden = false;
    tick = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); $("clock").textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); $("clock").className = s > LIMIT - 60 ? "late" : ""; }, 1000);
  }
  async function start() {
    $("go").disabled = true; $("go").textContent = "Bringing " + who + " in"; $("why").textContent = "If your browser asks for the microphone, choose Allow.";
    const E = window.anam.AnamEvent || {}, listen = (n, f) => live.addListener(E[n] || n, f);
    try {
      live = window.anam.createClient(pack.token, pack.test ? { disableInputAudio: pack.test !== "mic", rtcConfiguration: { iceTransportPolicy: "relay" } } : {});
      listen("MESSAGE_STREAM_EVENT_RECEIVED", heard); listen("VIDEO_PLAY_STARTED", begin);
      listen("CONNECTION_CLOSED", code => { if (live) over(/MICROPHONE/.test(String(code)) ? "Your browser blocked the microphone. Allow it for this page, then try again." : t0 ? "You can close this tab, or call back." : "The connection didn't open. Try again, or go back to the page for a fresh link."); });
      await live.streamToVideoElement("guest");
      // some browsers hold back sound until the page is touched: then one tap brings her in
      for (let i = 0; i < 40 && live && !t0; i++) { await new Promise(r => setTimeout(r, 250)); const v = $("guest"); if (v.srcObject && v.readyState > 1 && v.paused && !t0) {
        await v.play().catch(() => { $("hi").replaceChildren(who + " ", el("em", "is here.")); $("why").textContent = "Your browser is holding her voice back. One tap lets her in."; $("go").textContent = "Hear " + who; $("go").disabled = false; $("go").onclick = () => { $("go").onclick = start; v.play(); begin(); }; }); break; } }
    } catch (e) { if (live) { const c = live; live = null; c.stopStreaming().catch(() => {}); } over("The pass may have run out. Go back to the page and open the room again."); }
  }
  const tell = s => { s = s.trim(); if (!s || !live) return; $("you").textContent = s; live.sendUserMessage(s); };
  $("ask").onsubmit = e => { e.preventDefault(); tell($("say").value); $("say").value = ""; };
  $("say").placeholder = "Or type to " + who; $("say").setAttribute("aria-label", "Type to " + who);
  for (const c of (pack.chips || []).slice(0, 5)) { const b = el("button", c); b.type = "button"; b.onclick = () => tell(c); $("chips").append(b); }
  $("hi").replaceChildren(who + " ", el("em", "is ready.")); $("why").textContent = "Talk to her out loud, and watch her brain light up as she answers."; $("go").hidden = false;
  $("go").onclick = start; if (fresh && pack.auto && !self.__hold) start(); if (self.__hold) self.__begin = begin;
  $("end").onclick = async () => { const c = live; if (!c) return; live = null; await c.stopStreaming().catch(() => {}); over("You can close this tab, or call back."); };
  $("mute").onclick = () => { if (!live) return; const was = $("mute").getAttribute("aria-pressed") === "true"; was ? live.unmuteInputAudio() : live.muteInputAudio(); $("mute").setAttribute("aria-pressed", String(!was)); $("mute").textContent = was ? "Mute me" : "Unmute me"; };
  addEventListener("pagehide", () => { if (live) live.stopStreaming().catch(() => {}); });
})();
