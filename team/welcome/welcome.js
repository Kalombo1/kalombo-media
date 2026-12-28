// The welcome room. This draft sends nothing, stores nothing and has no voice in it.
(async () => {
  const $ = id => document.getElementById(id), W = window.WORDS, room = $("room"), card = $("card");
  // The room opens from a link with a key after the # sign. Browsers never send that part to a server.
  const KEY = "dc9eabe87ef22adba0ba9b67a369d9fdcbab1a4b6dd5fec97d11cc45c28d21e1", enc = new TextEncoder().encode(location.hash.slice(1));
  const seen = [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc))].map(b => b.toString(16).padStart(2, "0")).join("");
  if (seen !== KEY) return;
  $("shut").hidden = true; room.hidden = false;

  const el = (tag, o = {}, ...kids) => { const { cls, on, ...rest } = o, e = document.createElement(tag); if (cls) e.className = cls; if (on) e.onclick = on; for (const k in rest) k in e ? e[k] = rest[k] : e.setAttribute(k, rest[k]); e.append(...kids.filter(x => x != null)); return e; };
  const btn = (text, on, cls) => el("button", { type: "button", cls, on }, text), row = (...k) => el("div", { cls: "row" }, ...k);
  const by = n => W.team.find(p => p.n === n), face = p => el("img", { src: "head-" + p.n.toLowerCase() + ".webp?v=1", alt: "" });
  let pace = null, who = null;

  function show(near, ...kids) {
    room.className = near ? "near" : "far"; card.replaceChildren(...kids.filter(k => k != null)); card.scrollTop = 0; card.focus({ preventScroll: true });
    if (near) { const f = "at-" + who.n.toLowerCase(); if ($("guest").className !== f) { $("guest").className = f; $("gpic").src = who.n === "Coach" ? "coach.webp?v=1" : "in-" + who.n.toLowerCase() + ".webp?v=1"; } $("gpic").alt = who.n === "Coach" ? "A framed picture of Kalombo on the armchair, standing in for Coach, his AI" : who.n + ", in the armchair across from you"; }
  }
  const person = () => btn("I'd rather talk to a person", human, "link");

  function door() {
    show(false, el("h1", {}, "Come in, we've been expecting you"),
      el("p", { cls: "sub" }, "This is where you meet the Kalombo.club team. All of them are AI. Kalombo is the real coach who built them."),
      el("p", { cls: "ask" }, "How do you feel about AI helping you?"),
      el("div", { cls: "feel" }, ...Object.entries(W.paces).map(([k, p]) => btn(p.button, () => { pace = k; choose(); }))), person());
  }
  function choose() {
    const p = W.paces[pace], open = p.open.map(by), rest = W.team.filter(t => !p.open.includes(t.n));
    const team = el("div", { cls: "team" }, ...open.map(t => el("button", { type: "button", cls: t.n === "Maya" ? "who first" : "who", on: () => { who = t; before(); } }, face(t), el("div", {}, el("b", {}, t.n), el("span", {}, t.does)), t.n === "Maya" ? el("em", {}, "Good place to start") : null)));
    team.style.setProperty("--n", open.length);
    show(false, el("h1", {}, p.title), el("p", { cls: "sub" }, p.line), team,
      p.also ? el("div", { cls: "also" }, ...rest.map(t => el("span", {}, face(t), t.n + ": " + t.does.toLowerCase().replace("kalombo", "Kalombo")))) : null,
      row(btn("Have the team call me instead", () => { who = by("Maya"); call(); }, "link"), btn("Change my answer", door, "link"), person()));
  }
  function before() {
    const p = who, x = (t, d) => el("div", {}, el("dt", {}, t), el("dd", {}, d));
    show(true, el("h1", {}, "Meet " + p.n), el("p", {}, el("b", {}, p.n + " is an AI. "), p.her + " voice is made by a computer."),
      el("dl", {}, x("What " + p.she.toLowerCase() + " does", p.job), x("How long", "Up to five minutes. You can stop whenever you like."), x("What's kept", W.kept[p.n] || W.kept.other), x("Who runs the voice", "An outside company called ElevenLabs.")),
      row(btn("Talk with " + p.n, talk, "hot"), btn("Type instead", talk), btn("Pick someone else", choose, "link")),
      el("p", { cls: "care" }, "Nobody here is a doctor. In a crisis, call or text 988. In danger, call 911."));
  }
  function talk() {
    const lines = W.samples[who.n], list = el("ol", { cls: "talk" }); let i = 0;
    const more = btn("Next", add, "hot"), done = btn("Say goodbye", after);
    function add() {
      const me = i % 2 === 1; list.append(el("li", { cls: me ? "me" : "" }, el("b", {}, me ? "You" : who.n), lines[i++])); if (i === lines.length) { more.hidden = true; done.className = "hot"; }
      card.scrollTop = card.scrollHeight;
    }
    show(true, el("p", { cls: "tag" }, "A sample talk, with no live voice"), list, row(more, done)); add();
  }
  function after() {
    show(true, el("h1", {}, "What would you like next?"), el("p", { cls: "sub" }, "You can stay as long as you like, or come back another day."),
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
  function bye() { show(false, el("h1", {}, "It was good to have you here"), el("p", { cls: "sub" }, "The door stays open. Come back with the same link."), row(btn("Come back in", door, "hot"))); }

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
  W.team.forEach(p => { const i = new Image(); i.src = p.n === "Coach" ? "coach.webp?v=1" : "in-" + p.n.toLowerCase() + ".webp?v=1"; });
  door();
})();
