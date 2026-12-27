// How the room listens. Nothing here touches the page or the network, so it can be checked on its own.
(root => {
  const words = s => (s || "").toLowerCase().replace(/<[^>]*>/g, " ").replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
  const NODS = new Set("um uh hmm hm mm mhm mmhmm huh ah oh yeah yep yes yup okay ok right sure good great nice wow exactly true gotcha alright".split(" "));
  const FILLER = new Set("um uh hmm hm mm mhm mmhmm huh ah".split(" "));

  // Hears whether somebody is talking. `out` is how loud the room itself is playing, so its own voice doesn't count.
  class Ear {
    constructor() { this.floor = 120; this.run = 0; this.speech = false; this.last = 0; this.leak = 0.18; this.outs = []; this.low = []; this.level = 0; }
    push(frame, out, now) {
      let sum = 0; for (let i = 0; i < frame.length; i++) sum += frame[i] * frame[i];
      const rms = Math.sqrt(sum / frame.length); this.level = rms;
      this.outs.push(out); if (this.outs.length > 4) this.outs.shift();
      const loudest = Math.max(...this.outs), playing = loudest > 60;
      const need = playing ? Math.max(420, this.floor * 3, loudest * this.leak * 1.7) : Math.max(260, this.floor * 3);
      const hit = rms > need;
      if (loudest > 800 && !this.speech) { const r = Math.min(1, Math.max(0, rms - this.floor * 1.2) / loudest); this.leak += (r > this.leak ? 0.12 : 0.03) * (r - this.leak); this.leak = Math.max(0.03, this.leak); }
// The quietest moment of the last few seconds is the room's own noise. Talk has gaps in it; a fan or a TV hum doesn't.
      if (!playing) { this.low.push(rms); if (this.low.length > 30) this.low.shift(); const q = Math.min(...this.low); if (q < this.floor) this.floor += 0.4 * (q - this.floor); else if (this.low.length === 30) this.floor += 0.15 * (q - this.floor); }
      this.floor = Math.min(1500, Math.max(20, this.floor));
      this.run = hit ? this.run + 1 : Math.max(0, this.run - 1);
      if (hit && this.run >= (playing ? 3 : 2)) { this.speech = true; this.last = now; }
      else if (this.speech && now - this.last > 500) { this.speech = false; this.run = 0; }
      return this.speech;
    }
  }

  // What is left of a line once the room's own words are taken out of it.
  function mine(heard, spoken) {
    const h = words(heard), s = " " + words(spoken).join(" ") + " ", keep = [];
    if (!h.length) return "";
    if (h.length <= 2) return s.includes(" " + h.join(" ") + " ") ? "" : heard.trim();
    let i = 0, cut = 0;
    while (i < h.length) {
      let k = 0; while (i + k < h.length && s.includes(" " + h.slice(i, i + k + 1).join(" ") + " ")) k++;
      if (k >= 3 || (k >= 2 && k === h.length - i)) { i += k; cut += k; } else keep.push(h[i++]);
    }
    if (!cut) { const seen = new Set(words(spoken)); if (h.filter(w => seen.has(w)).length / h.length >= 0.65) return ""; return heard.trim(); }
    if (keep.length <= 1 || keep.length / h.length < 0.3) return "";
    return keep.join(" ");
  }
  const nod = s => { const w = words(s); return w.length > 0 && w.length <= 4 && w.every(x => NODS.has(x)); };
  const filler = s => words(s).every(x => FILLER.has(x));

  // How long a silence means he has finished. An unfinished sentence gets longer.
  function pause(text) {
    const t = (text || "").trim(), w = words(t), end = w[w.length - 1] || "";
    if (/(,|-|…|\.\.\.)$/.test(t) || /^(and|but|so|or|because|the|a|an|to|of|for|with|if|that|is|are|i|my|we|you|um|uh|like|then|when|about|in|on|at|not|have|want)$/.test(end) && !/\?["”']?$/.test(t)) return 2200;
    if (w.length > 2 && !/[.?!]["”']?$/.test(t)) return 1400;
    return /\?$/.test(t) ? 900 : 1050;
  }

  const HOLD = /^(hold on|hold up|wait|stop|pause|one (second|moment|minute|sec)|hang on|give me a (second|minute|moment)|quiet|time out)( (please|everyone|everybody|guys|team|a (second|minute|moment)|eve|coach|maya|ruth|adam|hold on|wait|stop))*$/;
  const ON = /^((okay|ok|all right|alright|yes|yeah|and) )?(go on|go ahead|continue|keep going|carry on|next|next (one|person)|please continue|move on|lets move on|lets continue|whos next|who is next)( (please|eve|coach|maya|ruth|adam|everyone|team))*$/;
  const ALL = / (everyone|everybody|all of you|each of you|every one of you|the whole team|all five|you all|yall|you guys|go around|one by one|hear from the team|what do we (all )?think|anyone|anybody|convince me) /;
  const ROUND = /\b(hear from|go around|around the (room|table)|start with|over to|begin with)\b.*\b(everyone|everybody|all of you|each of you|the (whole )?team|all five|you all|room|table)\b|\b(second|next|another|one more) round\b|\bround two\b|\bgo around (again|the)\b/;
  const READY = /^(yes|yeah|yep|yup|sure|okay|ok|absolutely|im ready|i am ready|ready|lets go|lets do it|go ahead|please|go)( |$)/;
  const START = /(^| )(lets (go$|start|begin|get started|do (it|this)|get into it|hear (it|them|the goals))|(im|we are|were) ready|ready to (go|start|begin)|(we can|you can) (start|begin)|get started|kick (it|us) off|first round|round one)( |$)/;
  const TOPIC = {
    Eve: "speaking speaker keynote event events planner planners corporate podcast podcasts library libraries press stage invites",
    Coach: "exercise exercises workout workouts training checkin checkins sleep recovery",
    Maya: "enroll enrollment enrolling sales price prices pricing cost costs signup halftime founding",
    Ruth: "member members buddy buddies retention testimonial testimonials retest referral referrals",
    Adam: "content post posts posting video videos youtube instagram facebook reel reels clip clips film filming course courses media",
  };

  // Who should answer. Returns { kind: "hold" | "on" | "all" | "some", names }.
  function route(text, team, last, opened) {
    const w = words(text), plain = w.join(" "), s = (" " + plain + " ").replace(/ (christmas|new years?|holiday) eve /g, " ");
    if (HOLD.test(plain)) return { kind: "hold", names: [] };
    if (ON.test(plain)) return { kind: "on", names: [] };
    const whole = { kind: "all", names: team.map(p => p.n) };
    if (ROUND.test(plain) || (!opened && START.test(plain))) return whole;
    if (!opened && w.length <= 4 && READY.test(plain)) return whole;
    const hits = [];
    team.forEach(p => { let at = -1; (p.alias || [p.n]).forEach(a => { const i = s.indexOf(" " + words(a).join(" ") + " "); if (i >= 0 && (at < 0 || i < at)) at = i; }); if (at >= 0) hits.push({ p, at }); });
    hits.sort((a, b) => a.at - b.at);
    // "Maya, what do you think of what Eve said?" is for Maya alone.
    const called = hits.filter(({ p }) => (p.alias || [p.n]).some(a => new RegExp("(^|[.?!,]\\s*|\\b(hey|hi|hello|okay|ok|so|and|thanks|thank you|yes|no|well),?\\s+)" + a + "\\s*[,?.!]|,\\s*" + a + "\\s*[?.!]?$", "i").test(text)));
    if (called.length) return { kind: "some", names: called.map(x => x.p.n) };
    if (hits.length) return { kind: "some", names: hits.map(x => x.p.n) };
    const hello = /^(hi|hello|hey|good (morning|afternoon|evening))\b/.test(plain) && w.length <= 10;
    if (hello) return { kind: "some", names: [team[0].n] };
    if (ALL.test(s)) return whole;
    if (w.length > 2) {
      let best = null, top = 0;
      team.forEach(p => { const t = new Set((TOPIC[p.n] || "").split(" ")); const n = w.filter(x => t.has(x)).length; if (n > top || (n === top && n && p.n === last)) { top = n; best = p.n; } });
      if (best) return { kind: "some", names: [best] };
    }
    return { kind: "some", names: [team.some(p => p.n === last) ? last : team[0].n] };
  }

  root.Listen = { Ear, mine, nod, filler, pause, route, words };
})(typeof window === "undefined" ? module.exports : window);
