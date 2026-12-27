// A still picture of the room, drawn only from what a private link carries.
(() => {
  let d; try { d = JSON.parse(atob(location.hash.slice(1))); } catch (e) { return; }
  const $ = i => document.getElementById(i);
  $("room").className = "live"; $("table").hidden = false; $("title").textContent = d.title;
  $("name").textContent = d.name; $("role").textContent = d.role; $("words").textContent = d.words;
  if (d.face) { $("face").src = d.face; $("face").className = "at-" + d.name.toLowerCase(); $("stage").className = "speak"; $("stage").style.setProperty("--c", d.c); }
  $("mute").style.setProperty("--mic", ".35");
  d.team.forEach(p => { const b = document.createElement("button"), s = document.createElement("span"), m = document.createElement("small"); b.style.setProperty("--c", p.c); const i = new Image(); i.src = p.img; i.alt = ""; s.append(p.n); m.textContent = p.r; s.append(m); b.append(i, s); if (p.on) { b.className = "on"; b.style.setProperty("--lv", ".6"); } $("seats").append(b); });
})();
