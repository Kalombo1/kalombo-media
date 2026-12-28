// The welcome room. This page stores nothing. A voice is live only for a guest whose private link says who is home.
(async () => {
  const $ = id => document.getElementById(id), W = window.WORDS, room = $("room"), card = $("card");
  // The room opens from a link with a key after the # sign. Browsers never send that part to a server.
  const KEY = "4f172087592bcf9ff503916cff13606c295758b60fa6ec064e46365d19c4657c", [door1, ...passes] = location.hash.slice(1).split("&"), enc = new TextEncoder().encode(door1);
  const seen = [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc))].map(b => b.toString(16).padStart(2, "0")).join("");
  if (seen !== KEY) return;
  const ways = {}, HOME = { m: "maya", c: "coach" }; let join = null; // the sign-up page is on the private link too, never in this file
  for (const part of passes) { const [id, pass = ""] = part.split("="); if (HOME[id] && /^[a-z0-9]{28}$/.test(pass)) ways[HOME[id]] = "wss://api.elevenlabs.io/v1/convai/conversation?agent_id=agent_" + pass; else if (id === "s" && /^[A-Za-z0-9]{6,12}$/.test(pass)) join = "https://www.kalombo.club/offers/" + pass + "/checkout"; else try { const [a, k] = atob(pass.replace(/-/g, "+").replace(/_/g, "/")).split("|"); if (/^(maya|coach)$/.test(id) && /^agent_[a-z0-9]{20,40}$/.test(a) && /^cvtkn_[A-Za-z0-9]+$/.test(k)) ways[id] = "wss://api.elevenlabs.io/v1/convai/conversation?agent_id=" + a + "&conversation_signature=" + k; } catch (e) {} }
  const visit = W.team.some(p => ways[p.id]); if (visit) $("draft").replaceChildren(Object.assign(document.createElement("b"), { textContent: W.visit.sign[0] }), " " + W.visit.sign[1]);
  $("shut").hidden = true; room.hidden = false;

  const el = (tag, o = {}, ...kids) => { const { cls, on, ...rest } = o, e = document.createElement(tag); if (cls) e.className = cls; if (on) e.onclick = on; for (const k in rest) k in e ? e[k] = rest[k] : e.setAttribute(k, rest[k]); e.append(...kids.filter(x => x != null)); return e; };
  const btn = (text, on, cls) => el("button", { type: "button", cls, on }, text), row = (...k) => el("div", { cls: "row" }, ...k);
  const by = n => W.team.find(p => p.n === n), face = p => el("img", { src: "head-" + p.id + ".webp?v=1", alt: "" });
  let pace = null, who = null, guest = null, care = false; // guest: held only while this page is open. care: the talk turned to her safety

  function show(near, ...kids) {
    room.className = near ? "near" : "far"; card.replaceChildren(...kids.filter(k => k != null)); card.scrollTop = 0; card.focus({ preventScroll: true });
    if (near) { const f = "at-" + who.id; if ($("guest").className !== f) { $("guest").className = f; $("gpic").src = who.id === "coach" ? "coach.webp?v=1" : "in-" + who.id + ".webp?v=1"; } $("gpic").alt = who.id === "coach" ? "A framed picture of Kalombo on the armchair, standing in for Kalombo ai" : who.n + ", in the armchair across from you"; }
  }
  const person = () => btn("I'd rather talk to a person", human, "link");

  // Kalombo's own hello, on film. It is stored scrambled, and only the word in the private link opens it.
  async function unlock(file, type) {
    const base = await crypto.subtle.importKey("raw", enc, "HKDF", false, ["deriveKey"]), t = s => new TextEncoder().encode(s);
    const key = await crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: t("welcome-room"), info: t("hello") }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    const got = await fetch(file); if (!got.ok) throw new Error(file); const d = await got.arrayBuffer();
    return URL.createObjectURL(new Blob([await crypto.subtle.decrypt({ name: "AES-GCM", iv: d.slice(0, 12) }, key, d.slice(12))], { type }));
  }
  function film() {
    const sign = $("draft"), was = [...sign.childNodes]; sign.replaceChildren(el("b", {}, W.film.sign)); let left = false;
    const v = el("video", { cls: "film", playsInline: true, preload: "auto" }); v.setAttribute("playsinline", ""); v.setAttribute("aria-label", W.film.alt);
    const go = () => { if (left) return; left = true; v.pause(); sign.replaceChildren(...was); door(); };
    const play = btn(W.film.wait, () => { play.hidden = true; v.controls = true; v.play().catch(() => { play.hidden = false; }); }, "hot play"); play.disabled = true;
    v.onended = go; v.onerror = go;
    show(false, el("h1", {}, W.film.title), el("div", { cls: "screen" }, v, play), row(btn(W.film.skip, go, "link")));
    unlock("hello-still.bin?v=1", "image/jpeg").then(u => { v.poster = u; }).catch(() => {});
    // A slow phone gets the room, not a wait: if the film can't be opened, go straight in.
    unlock("hello.bin?v=1", "video/mp4").then(u => { if (left) return; v.src = u; play.disabled = false; play.textContent = W.film.play; }).catch(go);
  }
  function door() {
    show(false, el("h1", {}, "Come in, we've been expecting you"),
      el("p", { cls: "sub" }, "This is where you meet the Kalombo.club team. All of them are AI. Kalombo is the real coach who built them."),
      el("p", { cls: "ask" }, "How do you feel about AI helping you?"),
      el("div", { cls: "feel" }, ...Object.entries(W.paces).map(([k, p]) => btn(p.button, () => { pace = k; guest ? choose() : hello(); }))), person());
  }
  // Her first name lets them greet her, and the email is for the recap. This draft keeps neither.
  function hello() {
    if (visit) return welcome();
    const text = (id, label, o) => el("label", {}, label, el("input", { id, name: id, required: true, ...o })), oops = el("p", { id: "oops", role: "alert" });
    const name = () => form.elements.first.value.replace(/[^\p{L}\p{M}' -]/gu, "").replace(/\s+/g, " ").trim().slice(0, 24);
    const form = el("form", { cls: "hello", noValidate: true, autocomplete: "on" }, el("div", { cls: "two" }, text("first", "Your first name", { autocomplete: "given-name", maxLength: 24, value: guest ? guest.first : "" }), text("email", "Your email", { type: "email", autocomplete: "email", value: guest ? guest.email : "" })),
      el("p", { cls: "why" }, W.recap.why), oops, row(el("button", { type: "submit", cls: "hot" }, "Email me my recap"), btn("Go in without a recap", () => { if (!name()) return miss("first", "Please add your first name, so they know who they're talking to."); guest = { first: name(), email: "" }; choose(); }, "link")));
    const miss = (id, t) => { oops.textContent = t; form.elements[id].focus(); };
    form.onsubmit = e => { e.preventDefault(); const mail = form.elements.email.value.trim(); if (!name()) return miss("first", "Please add your first name, so they know who they're talking to."); if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) return miss("email", "Please check the email address, so your recap can reach you."); guest = { first: name(), email: mail }; choose(); };
    show(false, el("h1", {}, "Who's coming in?"), el("p", { cls: "sub" }, W.recap.ask), form, btn("Go back", door, "link"));
  }
  // A guest Kalombo brings in himself. First name only, and she says whether she wants a recap.
  function welcome() {
    const box = el("input", { id: "first", name: "first", autocomplete: "given-name", maxLength: 24, value: guest ? guest.first : "" }), oops = el("p", { id: "oops", role: "alert" });
    const go = recap => { const n = box.value.replace(/[^\p{L}\p{M}' -]/gu, "").replace(/\s+/g, " ").trim().slice(0, 24); if (!n) { oops.textContent = "Please add your first name, so they know who they're talking to."; box.focus(); return; } guest = { first: n, email: "", recap }; choose(); };
    const form = el("form", { cls: "hello", noValidate: true, autocomplete: "on" }, el("label", {}, "Your first name", box), el("p", { cls: "why" }, W.visit.kept), el("p", { cls: "why" }, W.visit.recap), oops, row(el("button", { type: "submit", cls: "hot" }, "Yes, I'd like a recap"), btn("No recap, thanks", () => go(false))));
    form.onsubmit = e => { e.preventDefault(); go(true); };
    show(false, el("h1", {}, "Who's coming in?"), form, btn("Go back", door, "link"));
  }
  function choose() {
    const p = W.paces[pace], open = p.open.map(by), rest = W.team.filter(t => !p.open.includes(t.n));
    const team = el("div", { cls: "team" }, ...open.map(t => el("button", { type: "button", cls: t.n === "Maya" ? "who first" : "who", on: () => { who = t; before(); } }, face(t), el("div", {}, el("b", {}, t.n), el("span", {}, t.does)), t.n === "Maya" ? el("em", {}, "Good place to start") : null)));
    team.style.setProperty("--n", open.length);
    show(false, el("h1", {}, p.title), el("p", { cls: "sub" }, p.line), team,
      p.also ? el("div", { cls: "also" }, el("b", {}, "Coming soon"), ...rest.map(t => el("span", {}, face(t), t.n + ": " + t.does.toLowerCase().replace("kalombo", "Kalombo")))) : null,
      row(visit ? null : btn("Have the team call me instead", () => { who = by("Maya"); call(); }, "link"), btn("Change my answer", door, "link"), person()));
  }
  function before() {
    const p = who, x = (t, d) => el("div", {}, el("dt", {}, t), el("dd", {}, d));
    show(true, el("h1", {}, "Meet " + p.n), el("p", {}, el("b", {}, (p.is || p.n + " is an AI.") + " "), p.voice || p.her + " voice is made by a computer."),
      el("dl", {}, x("What " + p.she.toLowerCase() + " does", p.job), x("How long", "Up to five minutes. You can stop whenever you like."), x("What's kept", W.kept[p.n] || W.kept.other)),
      row(btn("Talk with " + p.n, () => ways[p.id] ? live(true) : talk(), "hot"), btn("Type instead", () => ways[p.id] ? live(false) : talk()), btn("Pick someone else", choose, "link")),
      el("p", { cls: "care" }, "Nobody here is a doctor. In a crisis, call or text 988. In danger, call 911."));
  }
  function talk() {
    const lines = W.samples[who.n].map(t => guest ? t.replace(/^(Hi|Hey), /, "$1 " + guest.first + ", ") : t), list = el("ol", { cls: "talk" }); let i = 0;
    const more = btn("Next", add, "hot"), done = btn("Say goodbye", after);
    function add() {
      const me = i % 2 === 1; list.append(el("li", { cls: me ? "me" : "" }, el("b", {}, me ? "You" : who.n), lines[i++])); if (i === lines.length) { more.hidden = true; done.className = "hot"; }
      card.scrollTop = card.scrollHeight;
    }
    show(true, el("p", { cls: "tag" }, "A sample talk, with no live voice"), list, row(more, done)); add();
  }
  // What they say out loud, written the way we write it.
  const tidy = s => s.replace(/kalombo dot club at gmail dot com/gi, W.mail).replace(/kalombo dot club(?: slash huddle)?/gi, m => /huddle/i.test(m) ? "Kalombo.club/huddle" : "Kalombo.club").replace(/\bKalombo A\.?\s?I\b\.?(?=\s|[,?!']|$)/g, m => "Kalombo ai" + (/\.$/.test(m) ? "." : ""));
  // The real thing, for a link that carries a pass.
  async function live(voice) {
    care = false;
    const p = who, list = el("ol", { cls: "talk live" }), say = el("p", { cls: "state", role: "status" }, p.n + " is coming over..."), clock = el("span", {}, "5:00"); let t = null, hasMic = false, muted = false, left = 300, tick = 0, gone = false;
    const finish = f => { if (gone) return; gone = true; clearInterval(tick); if (t) t.stop(); ctx.close().catch(() => {}); f(); };
    const ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.resume();
    const line = (me, text) => { if ((me ? W.visit.said : W.visit.care).test(text)) care = true; const w = el("span", {}, tidy(text)); list.append(el("li", { cls: me ? "me" : "" }, el("b", {}, me ? "You" : p.n), w)); list.scrollTop = list.scrollHeight; return w; };
    const mute = btn("Mute me", () => { muted = !muted; t.mute(muted); mute.textContent = muted ? "Unmute me" : "Mute me"; }), box = el("input", { id: "line", autocomplete: "off", placeholder: "Or type here" }), form = el("form", { cls: "line" }, box, el("button", { type: "submit" }, "Send"));
    box.setAttribute("aria-label", "Type to " + p.n); mute.hidden = form.hidden = true;
    form.onsubmit = e => { e.preventDefault(); const s = box.value.trim(); if (!s) return; box.value = ""; line(true, s); t.type(s); };
    show(true, el("div", { cls: "top" }, say, clock), list, form, row(btn("End the talk", () => finish(after), "hot"), mute));
    t = liveTalk(ways[p.id], ctx, { hello: guest ? "Hi " + guest.first : "Hi there", first: guest ? guest.first : "not given", recap: guest && guest.recap ? "yes" : "no", line, tidy, end: () => finish(after) });
    if (voice) hasMic = await t.mic(); if (gone) return;
    try { await t.open(); } catch (e) { finish(() => show(true, el("h1", {}, p.n + " couldn't come in"), el("p", { cls: "sub" }, W.visit.busy), row(btn("Try again", () => live(voice), "hot"), btn("Pick someone else", choose, "link")))); return; }
    if (gone) return; form.hidden = false; mute.hidden = !hasMic;
    const from = Date.now(); tick = setInterval(() => {
      left = Math.max(0, 300 - Math.floor((Date.now() - from) / 1000)); clock.textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
      const s = t.speaking() ? p.n + " is talking" : !hasMic ? (voice ? "No microphone here. Type, or open this link in your own browser" : "Type below") : muted ? "You're muted" : p.n + " is listening"; if (say.textContent !== s) say.textContent = s;
    }, 200);
  }
  // After a live talk: the Score first, and signing up only as something for later.
  function next() {
    const n = guest ? ", " + guest.first : "", out = (t, href, cls) => el("a", { cls, href, target: "_blank", rel: "noopener noreferrer" }, t);
    if (care) return show(true, el("h1", {}, "Take care of yourself first" + n), el("p", { cls: "sub" }, W.visit.first), row(btn("That's all for today", bye, "hot")));
    show(true, el("h1", {}, "Your next step" + n), el("p", {}, W.visit.score), el("p", { cls: "sub" }, W.visit.doctor), row(out("Take the Halftime Score", "https://www.kalombo.club/scorecard", "btn hot"), btn("Sit with someone else", choose), btn("That's all for today", bye, "link")),
      guest && guest.recap ? el("p", { cls: "care" }, W.visit.send) : null, join ? el("p", { cls: "care" }, W.visit.later + " ", out("See the sign-up page", join, "")) : null);
  }
  function after() {
    if (visit) return next();
    show(true, el("h1", {}, guest ? "What would you like next, " + guest.first + "?" : "What would you like next?"), el("p", { cls: "sub" }, guest && guest.email ? W.recap.after : "You can stay as long as you like, or come back another day."),
      row(btn("Sit with someone else", choose, "hot"), btn("Have them call me", call), btn("That's all for today", bye, "link")));
  }
  function call() {
    const pick = (id, label, opts, val) => { const s = el("select", { id, name: id }, ...opts.map(o => el("option", { value: o }, o))); s.value = val; return el("label", {}, label, s); };
    const text = (id, label, o) => el("label", {}, label, el("input", { id, name: id, required: true, ...o }));
    const tick = (id, [head, body]) => el("label", { cls: "tick" }, el("input", { type: "checkbox", id, name: id, required: true }), el("span", {}, el("b", {}, head), body));
    const oops = el("p", { id: "oops", role: "alert" }), form = el("form", { noValidate: true, autocomplete: "on" },
      el("div", { cls: "two" }, text("name", "Your name", { autocomplete: "name" }), text("phone", "Your phone number", { type: "tel", autocomplete: "tel" })),
      el("div", { cls: "two" }, pick("from", "Who should call", W.paces[pace || "slow"].open, W.paces[pace || "slow"].open.includes(who.n) ? who.n : "Maya"), pick("when", "Best time", ["Weekday mornings", "Weekday afternoons"], "Weekday mornings")),
      tick("okcall", W.okay.call), tick("oknotes", W.okay.notes), text("sign", "Type your full name to sign", { autocomplete: "off" }), oops, row(el("button", { type: "submit", cls: "hot" }, "Ask for my call"), btn("Not now", choose, "link")));
    form.onsubmit = e => {
      e.preventDefault(); const f = form.elements, v = n => f[n].value.trim(), digits = v("phone").replace(/\D/g, "");
      const miss = !v("name") ? ["name", "Please add your name."] : digits.length < 10 || digits.length > 11 ? ["phone", "Please check the phone number. It needs ten digits."] : !f.okcall.checked ? ["okcall", "We can only call if you tick the first box."] : !f.oknotes.checked ? ["oknotes", "We can only call if you tick the second box too."] : !v("sign") ? ["sign", "Please type your full name to sign."] : null;
      if (miss) { oops.textContent = miss[1]; f[miss[0]].focus(); return; }
      kept({ "Name": v("name"), "Number": v("phone"), "Who calls": v("from"), "Best time": v("when"), "How you feel about AI": pace ? W.paces[pace].button : "Not asked", "Signed": v("sign") + ", " + new Date().toLocaleString("en-US", { dateStyle: "long", timeStyle: "short" }), "Wording you agreed to": W.okay.version });
    };
    show(true, el("h1", {}, "Would you like a call?"), el("p", { cls: "sub" }, "Kalombo.club only calls people who ask for it here, in writing. You don't need this to talk in this room."), form);
  }
  function kept(r) {
    show(true, el("p", { cls: "tag" }, "Draft: nothing was sent or saved"), el("h1", {}, "Thank you, you're on the list"), el("p", { cls: "sub" }, "When this room opens, Kalombo.club would keep a private copy of this:"),
      el("dl", { cls: "slip" }, ...Object.entries(r).map(([k, v]) => el("div", {}, el("dt", {}, k), el("dd", {}, v)))), el("p", {}, "Changed your mind? Say “stop” on any call, or email " + W.mail + "."), row(btn("Back to the team", choose, "hot"), btn("That's all for today", bye, "link")));
  }
  function human() {
    show(false, el("h1", {}, "That's fine by us"), el("p", { cls: "sub" }, "You don't have to talk to an AI to be part of this. Write to Kalombo.club, and say what you're hoping for."),
      row(el("a", { cls: "btn hot", href: "mailto:" + W.mail }, "Email Kalombo.club"), btn("Back to the room", door)), el("p", {}, W.mail));
  }
  function bye() { guest = null; show(false, el("h1", {}, "It was good to have you here"), el("p", { cls: "sub" }, "The door stays open. Come back with the same link."), row(btn("Come back in", door, "hot"))); }

  // The log fire, the same one that burns in the office.
  const c = $("fire"), g = c.getContext("2d"), flames = Array.from({ length: 30 }, () => ({ t: Math.random(), x: Math.random(), s: 0.6 + Math.random() })); let n = 0, last = 0, heat = 1, aim = 1;
  function burn(now) {
    if (!calm) requestAnimationFrame(burn); if (document.hidden || now - last < 60) return; last = now; n++;
    const w = c.width, h = c.height; g.clearRect(0, 0, w, h); g.globalCompositeOperation = "lighter"; if (n % 3 === 0) aim = 0.72 + Math.random() * 0.4; heat += (aim - heat) * 0.3;
    for (const f of flames) {
      f.t += 0.028 * f.s; if (f.t > 1) { f.t = 0; f.x = 0.5 + (Math.random() + Math.random() - 1) * 0.42; f.s = 0.6 + Math.random(); }
      const y = h * (0.94 - f.t * 0.72 * (1.1 - Math.abs(f.x - 0.5))), x = w * (f.x + (0.5 - f.x) * f.t * 0.45) + Math.sin(n * 0.21 + f.x * 20) * 2.2, r = w * 0.12 * (1 - f.t * 0.75) * f.s, q = g.createRadialGradient(x, y, 0, x, y, r), a = (1 - f.t) * 0.3 * heat;
      q.addColorStop(0, "rgba(255," + Math.round(205 - f.t * 110) + "," + Math.round(110 - f.t * 90) + "," + a.toFixed(3) + ")"); q.addColorStop(1, "rgba(255,80,10,0)"); g.fillStyle = q; g.fillRect(x - r, y - r * 1.5, r * 2, r * 3);
    }
    g.globalCompositeOperation = "source-over";
  }
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches; requestAnimationFrame(burn);
  W.team.filter(p => p.live).forEach(p => { const i = new Image(); i.src = p.id === "coach" ? "coach.webp?v=1" : "in-" + p.id + ".webp?v=1"; });
  visit ? film() : door();
})();
