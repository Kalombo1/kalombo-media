// A show for a talk: one picture at a time on the big screen behind the person in the chair. The pictures come from a file that
// Kalombo picks on his own computer. They are kept in this browser only and never leave it. Nothing private is written in this file.
window.Show = (() => {
  "use strict";
  const DB = "office-shows", T = "shows", short = (s, n) => typeof s === "string" ? s.slice(0, n) : "";
  const ask = (mode, f) => new Promise((res, rej) => {
    const o = indexedDB.open(DB, 1); o.onupgradeneeded = () => o.result.createObjectStore(T); o.onerror = () => rej(o.error);
    o.onsuccess = () => { const d = o.result, t = d.transaction(T, mode), r = f(t.objectStore(T)); t.oncomplete = () => { d.close(); res(r && r.result); }; t.onerror = t.onabort = () => { d.close(); rej(t.error); }; };
  });
  const NUM = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  function blob(s) {
    const m = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(s || ""); if (!m) return null;
    const b = atob(m[2]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Blob([u], { type: m[1] });
  }
  // Checks a file and gives back a clean show, or says in plain words what is wrong with it.
  function read(text) {
    let d; try { d = JSON.parse(text); } catch (e) { d = null; }
    if (!d || d.kind !== "office-show" || !Array.isArray(d.slides)) throw new Error("That file isn't a set of pictures for this office. Pick the one from your chat with Claude.");
    const slides = d.slides.slice(0, 40).map(x => ({ title: short(x && x.title, 70), see: short(x && x.see, 400), side: !!(x && x.side), say: (x && Array.isArray(x.say) ? x.say : []).slice(0, 30).map(w => short(w, 50).toLowerCase()).filter(w => w.length > 2), pics: (x && Array.isArray(x.pics) ? x.pics : []).slice(0, 3).map(p => ({ tag: short(p && p.tag, 40), img: blob(p && p.img) })).filter(p => p.img) })).filter(x => x.title);
    if (!slides.length || !slides.some(x => x.pics.length)) throw new Error("There are no pictures in that file.");
    return { who: short(d.who, 20), title: short(d.title, 70), made: short(d.made, 40), slides };
  }
  async function bring(file) { if (file.size > 6e7) throw new Error("That file is too big for the screens."); const s = read(await file.text()); await ask("readwrite", t => t.put(s, s.who)); try { navigator.storage.persist().catch(() => {}); } catch (e) { /* kept as long as the browser keeps it */ } return s; }
  const all = async () => { try { return (await ask("readonly", t => t.getAll())) || []; } catch (e) { return []; } };
  const drop = who => ask("readwrite", t => t.delete(who));
  // Which picture do these words belong to? A number said out loud wins; otherwise the longest phrase. Staying put beats guessing.
  function find(show, text, now, loose) {
    const n = show.slides.length, t = " " + text.toLowerCase().replace(/[\u2018\u2019]/g, "'") + " "; let hit = -1, m;
    const num = w => { const i = NUM.indexOf(w); return i > 0 ? i : +w || 0; }, W = "(" + NUM.slice(1).join("|") + "|\\d{1,2})";
    const re = new RegExp("(?:\\b(?:number|item|picture|point)\\s+" + W + "\\b)|(?:(?:^\\s*|[.!?;]\\s+|\\band\\s+|\\bso,?\\s+|\\bnext,?\\s+)" + W + "(?=\\s*[,:](?!\\s*" + W.replace("(", "(?:") + "\\b)))", "g");
    while ((m = re.exec(t))) { const i = num(m[1] || m[2]); if (i >= 1 && i <= n) hit = i - 1; }
    if (hit >= 0) return hit; if (loose === false) return -1;
    const long = x => x.say.reduce((a, w) => new RegExp("(^|[^a-z0-9])" + esc(w) + "(?![a-z0-9])").test(t) ? Math.max(a, w.length) : a, 0);
    if (now >= 0 && show.slides[now] && long(show.slides[now])) return now;
    // With one picture up, a single loose word never turns the screen: it takes a number or a phrase.
    let best = 0; show.slides.forEach((x, i) => { const k = now < 0 ? long(x) : long({ say: x.say.filter(w => w.includes(" ")) }); if (k > best) { best = k; hit = i; } }); return hit;
  }
  return { read, bring, all, drop, find };
})();
