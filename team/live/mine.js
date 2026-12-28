// What only this browser knows. A one-time private link can bring it in after the #, a part that browsers never send to a website.
// It is kept in this browser alone and taken out of the address straight away. Nothing private is written in this file.
(function () {
  "use strict";
  const KEY = "office-mine", m = /^#mine=([\w-]*)&(room=.+)$/.exec(location.hash), short = (s, n) => typeof s === "string" ? s.slice(0, n) : "";
  function clean(d) {
    const out = {}; if (!d || typeof d !== "object") return out;
    for (const n of Object.keys(d).slice(0, 8)) if (Array.isArray(d[n])) out[n] = d[n].slice(0, 4).map(x => ({ big: short(x && x.big, 10), what: short(x && x.what, 60), note: short(x && x.note, 60), tag: short(x && x.tag, 10), say: (x && Array.isArray(x.say) ? x.say : []).slice(0, 20).map(w => short(w, 30)).filter(Boolean) })).filter(x => x.big && x.what);
    return out;
  }
  let now = false;
  if (m) {
    try { if (!m[1]) localStorage.removeItem(KEY); else localStorage.setItem(KEY, JSON.stringify(clean(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0))))))); now = !!m[1]; } catch (e) { /* a broken link changes nothing */ }
    history.replaceState(null, "", location.pathname + location.search + "#" + m[2]);
  }
  let d = {}; try { d = clean(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { d = {}; }
  for (const n in d) for (const x of d[n]) { const w = [x.big, ...x.say].map(s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")); x.say = new RegExp("(^|[^\\w])(" + w.join("|") + ")(?![\\w])", "i"); }
  window.MINE = d; window.MINE_NEW = now && Object.keys(d).length > 0;
  // The same link pasted over an office that is already open only changes the part after the #, so load the page again to read it.
  addEventListener("hashchange", () => { if (/^#mine=/.test(location.hash)) location.reload(); });
})();
