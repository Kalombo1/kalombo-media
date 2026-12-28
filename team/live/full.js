// Full screen for the office and the studio. It only changes how big the page is drawn: a talk, the microphone and the news carry on.
(() => {
  const all = [...document.querySelectorAll(".full")], page = document.documentElement;
  const on = () => !!document.fullscreenElement;
  const show = () => all.forEach(b => { b.hidden = !document.fullscreenEnabled; b.textContent = on() ? "Leave full screen" : "Full screen"; });   // an iPhone can't, so it sees no button
  all.forEach(b => { b.onclick = () => { const p = on() ? document.exitFullscreen() : page.requestFullscreen({ navigationUI: "hide" }); if (p) p.catch(show); }; });
  document.addEventListener("fullscreenchange", show);
  show();
})();
