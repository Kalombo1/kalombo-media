// What was said in each talk stays in this browser, on this computer, until Kalombo clears it. Nothing here is sent anywhere.
window.Records = (() => {
  const KEY = "kalombo-talks", all = () => { try { const a = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  const put = a => { try { localStorage.setItem(KEY, JSON.stringify(a)); return true; } catch (e) { return false; } };
  const save = r => { if (!r.lines.length) return true; const a = all(), i = a.findIndex(x => x.id === r.id); if (i < 0) a.push(r); else a[i] = r; return put(a); };
  const clear = id => put(all().filter(x => x.id !== id));
  const when = r => new Date(r.id).toLocaleString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
  const text = r => r.title + ", " + when(r) + "\nIn the room: " + r.room + "\n\n" + r.lines.map(x => x[0] + ": " + x[1]).join("\n\n");
  async function copy(s, b) {
    const was = b.dataset.was || (b.dataset.was = b.textContent); let ok = true;
    try { await navigator.clipboard.writeText(s); } catch (e) { const t = document.createElement("textarea"); t.value = s; b.parentNode.append(t); t.select(); ok = document.execCommand("copy"); t.remove(); }
    b.textContent = ok ? "Copied" : "Couldn't copy"; setTimeout(() => { b.textContent = was; }, 2500);
  }
  return { all, save, clear, when, text, copy };
})();
