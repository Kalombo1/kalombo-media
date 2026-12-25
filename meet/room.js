// A guest on one side, notes on the other. The room holds nothing of its own: a private link hands it a
// short-lived pass and today's notes, after the # sign, which browsers never send to a server.
(async () => {
  const $ = id => document.getElementById(id), M = window.RoomMatch, room = $("room");
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const iso = (d = new Date()) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const plus = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
  const day = s => /^\d{4}-\d\d-\d\d$/.test(s || "") ? new Date(s + "T12:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }) : "";
  const LIMIT = 600;

  async function unpack(h) {
    const b = Uint8Array.from(atob(h.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
    return JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text());
  }
  // Take the hand-over out of the address bar at once; keep it for this tab only, so a refresh works.
  let pack = null;
  const raw = location.hash.slice(1);
  if (raw) history.replaceState(null, "", location.pathname);
  try { if (raw) { pack = await unpack(raw); sessionStorage.setItem("room", JSON.stringify(pack)); } else pack = JSON.parse(sessionStorage.getItem("room")); } catch (e) { pack = pack || null; }
  if (!pack || !pack.token || !Array.isArray(pack.deals)) return;

  const deals = pack.deals, tasks = pack.tasks || [], meta = pack.meta || {}, idx = pack.idx || [], who = pack.who || "Guest";
  document.title = "Meeting with " + who;
  if (/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(pack.logo || "")) { $("logo").src = pack.logo; $("logo").hidden = false; }
  const STAGES = ["Lead", "Contacted", "In conversation", "Proposal", "Verbal yes", "Booked", "Delivered and paid"];
  const TABS = [["score", "Score"], ["todos", "To-dos"], ["leads", "Best leads"], ["pipeline", "Pipeline"], ["words", who + "'s words"]];
  let view = "score", named = [], follow = true, asked = false, said = [], live = null;

  const dealRow = d => {
    const li = el("li"), late = d.due && d.due < iso();
    li.append(el("b", d.org));
    if (d.event) li.append(el("span", d.event + (d.date ? ", " + (day(d.date) || d.date) : "")));
    li.append(el("span", [d.stage + (d.hold ? ", on hold" : ""), d.place, d.score != null && "Score " + d.score + " of 10"].filter(Boolean).join(" · ")));
    li.append(el("span", "Next: " + (d.next || "not set"), "next"));
    li.append(el("span", [d.due ? (late ? "Was due " : "By ") + day(d.due) : "No date yet", d.owner === pack.me ? "You" : d.owner === "Not set" ? "No owner yet" : d.owner].filter(Boolean).join(" · "), late ? "late" : ""));
    return li;
  };
  const taskRow = t => {
    const li = el("li"), late = t.due && t.due < iso();
    li.append(el("b", t.title), el("span", late ? "Was due " + day(t.due) : t.due ? "By " + day(t.due) : t.when || "No date yet", late ? "late" : ""));
    if (t.step) li.append(el("span", "First: " + t.step, "next"));
    return li;
  };
  const list = (rows, none) => { const u = el("ul"); u.append(...rows); return rows.length ? u : el("p", none, "dim"); };
  const asOf = () => el("p", meta.dealsAsOf ? "As of " + day(meta.dealsAsOf) : "", "dim");
  const booked = deals.filter(d => d.kind === "talk" && STAGES.indexOf(d.stage) > 4 && String(d.date || "").startsWith(String(new Date().getFullYear() + (new Date().getMonth() === 11 ? 1 : 0)))), paid = booked.filter(d => d.paid === true);
  const by = (a, b) => (a.due || "9") < (b.due || "9") ? -1 : 1;
  const mine = [...tasks].sort(by), soon = plus(7);

  const DRAW = {
    score() {
      const goal = meta.goal || 0, pg = meta.paidGoal || 0, f = el("div", null, "figs"), s = el("div"), out = [];
      for (const [n, g, l] of [[paid.length, pg, "paid events"], [booked.length, goal, "events booked"]]) {
        const p = el("p"), b = el("span", n + " ", "n"); p.style.margin = 0; b.append(el("small", "of " + g)); p.append(b, l); f.append(p);
      }
      s.id = "slots"; for (let i = 0; i < goal; i++) s.append(el("i", null, i < paid.length ? "paid" : i < booked.length ? "on" : ""));
      out.push(el("h2", "The score"), f, s);
      const first = mine.filter(t => t.due && t.due <= soon).slice(0, 3);
      if (first.length) out.push(el("b", "Needs you first"), list(first.map(taskRow)));
      return out;
    },
    todos: () => [el("h2", "What needs you"), list(mine.filter(t => !t.due || t.due <= soon).map(taskRow), "Nothing is waiting on you."),
      el("h2", "Coming up"), list(mine.filter(t => t.due > soon).slice(0, 8).map(taskRow), "Nothing later.")],
    leads: () => [el("h2", "Your strongest leads"), asOf(), list(deals.filter(d => d.score != null && d.stage !== "Lost").sort((a, b) => b.score - a.score || by(a, b)).slice(0, 6).map(dealRow), "No scores yet.")],
    pipeline() {
      const open = deals.filter(d => d.stage !== "Lost"), n = STAGES.map(s => open.filter(d => d.stage === s).length), mx = Math.max(1, ...n);
      const bars = STAGES.map((s, i) => { const p = el("p", s, "st"), m = el("meter"); m.max = mx; m.value = n[i]; m.setAttribute("aria-label", s); p.append(m, el("b", n[i])); return p; });
      const next = open.filter(d => d.due).sort(by).slice(0, 8);
      return [el("h2", open.length + " deals in the pipeline"), asOf(), ...bars, el("h2", "Next steps by date"), list(next.map(dealRow), "No dated steps.")];
    },
    deals() { const l = named.map(id => deals.find(d => d.id === id)).filter(Boolean); return [el("h2", l.length > 1 ? "The ones you're discussing" : "Right now"), list(l.slice(0, 6).map(dealRow))]; },
    words: () => [el("h2", who + "'s words"), ...(said.length ? said.slice(-4).reverse().map((t, i) => el("p", t, i ? "say dim" : "say")) : [el("p", "What " + who + " says will show up here.", "dim")])]
  };
  let shown = "";
  function draw(force) {
    const key = view + "|" + (view === "deals" ? named.slice(0, 6).join() : view === "words" ? said.slice(-4).join("|") : "");
    if (key === shown && !force) return;
    const sameView = shown.split("|")[0] === view; shown = key;
    $("view").replaceChildren(...DRAW[view]()); if (!sameView || view === "deals") $("view").scrollTop = 0;
    $("cap").hidden = view === "words" || !said.length;
    $("tabs").replaceChildren(...TABS.map(([k, l]) => { const b = el("button", l); b.setAttribute("aria-pressed", k === view); b.onclick = () => { view = k; follow = false; draw(true); }; return b; }));
    if (!follow) { const b = el("button", "Follow " + who + " again"); b.onclick = () => { follow = true; if (named.length) view = "deals"; draw(true); }; $("tabs").append(b); }
  }
  // Pick what to show from what was just said. A named deal beats a topic; no match keeps the screen as it is.
  function react(text, who) {
    const ids = M.find(idx, text), t = M.topic(text, pack.topics, pack.skip);
    let to = null;
    if (who === "user") asked = !ids.length && !!t; // he asked for a whole view: keep it up through her reply
    if (ids.length > 6) to = "pipeline"; else if (ids.length) { named = ids; to = "deals"; } else if (t) to = t; else if (who === "user" && M.wantsWords(text)) to = "words";
    if (to && follow && !(who === "persona" && asked)) view = to;
    draw();
  }

  let cur = { id: null, role: null, text: "" };
  function heard(m) {
    const role = m.role === "persona" ? "persona" : "user";
    if (cur.role !== role || cur.id !== m.id) { cur = { id: m.id, role, text: "" }; if (role === "persona") said.push(""); }
    cur.text += m.content || "";
    const clean = cur.text.replace(/\[[a-z ]*\]?/gi, "").replace(/\s+/g, " ").trim();
    if (role === "persona") { said[said.length - 1] = clean; $("now").textContent = clean; }
    react(clean, role);
  }

  let t0 = 0, tick = 0;
  function over(msg) {
    clearInterval(tick); room.className = t0 ? "over" : "idle"; live = null;
    $("hi").textContent = t0 ? "Call ended" : who + " couldn't join"; $("why").textContent = msg; $("go").textContent = t0 ? "Call back" : "Try again"; $("go").hidden = false; $("go").disabled = false; t0 = 0;
  }
  async function start() {
    $("go").disabled = true; $("go").textContent = "Bringing " + who + " in"; $("why").textContent = "If your browser asks for the microphone, choose Allow.";
    const E = window.anam.AnamEvent || {}, on = (n, f) => live.addListener(E[n] || n, f);
    try {
      live = window.anam.createClient(pack.token, pack.test ? { disableInputAudio: true, rtcConfiguration: { iceTransportPolicy: "relay" } } : {});
      on("MESSAGE_STREAM_EVENT_RECEIVED", heard);
      // Anam drops background notes sent before she starts speaking, so wait for her first words.
      let told = false;
      on("MESSAGE_STREAM_EVENT_RECEIVED", m => { if (!told && m.role === "persona") { told = true; if (pack.note) live.addContext(pack.note); } });
      on("VIDEO_PLAY_STARTED", () => {
        if (t0) return; t0 = Date.now(); room.className = "live"; draw(true);
        tick = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); $("clock").textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); $("clock").className = s > LIMIT - 60 ? "late" : ""; }, 1000);
      });
      on("CONNECTION_CLOSED", (code) => { if (live) over(/MICROPHONE/.test(String(code)) ? "Your browser blocked the microphone. Allow it for this page, then try again." : t0 ? "Your notes stay here until you close this tab." : "The connection didn't open. Try again, or go back to your list for a fresh link."); });
      await live.streamToVideoElement("guest");
    } catch (e) { if (live) { const c = live; live = null; c.stopStreaming().catch(() => {}); } over("Your pass may have run out. Go back to your list and press the meeting button again."); }
  }
  $("hi").replaceChildren(who + " ", el("em", "is ready.")); $("why").textContent = "Your notes come up beside the video as you two talk."; $("go").hidden = false;
  $("go").onclick = start;
  $("end").onclick = async () => { const c = live; if (!c) return; live = null; await c.stopStreaming().catch(() => {}); over("Your notes stay here until you close this tab."); };
  $("mute").onclick = () => { if (!live) return; const was = $("mute").getAttribute("aria-pressed") === "true"; was ? live.unmuteInputAudio() : live.muteInputAudio(); $("mute").setAttribute("aria-pressed", String(!was)); $("mute").textContent = was ? "Mute me" : "Unmute me"; };
  addEventListener("pagehide", () => { if (live) live.stopStreaming().catch(() => {}); });
  room.className = "idle"; draw(true);
})();
