// One live talk. The way in comes from the private link and is never written in these files.
window.liveTalk = (url, ctx, on) => {
  let ws = null, stream = null, node = null, idle = 0, rate = 16000, playing = [], cursor = 0, floorId = 0, muted = false, over = false, last = null;
  const b64 = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ""; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); };
  const pcm = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Int16Array(u.buffer, 0, u.length >> 1); };
  const clean = s => (s || "").replace(/\[[a-z ]+\]/gi, "").replace(/\s+/g, " ").trim();
  const ZERO = b64(new Int16Array(1600)), send = o => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
  const hush = () => { playing.forEach(s => { try { s.stop(); } catch (e) {} }); playing = []; cursor = 0; };
  function play(c) {
    if (!c.length) return; const b = ctx.createBuffer(1, c.length, rate), d = b.getChannelData(0); for (let i = 0; i < c.length; i++) d[i] = c[i] / 32768;
    const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); cursor = Math.max(cursor, ctx.currentTime + 0.08); s.start(cursor); cursor += b.duration;
    playing.push(s); s.onended = () => { playing = playing.filter(x => x !== s); };
  }
  function heard(m) {
    if (m.type === "ping") send({ type: "pong", event_id: m.ping_event.event_id });
    else if (m.type === "audio") { const a = m.audio_event; if (a.event_id >= floorId && a.audio_base_64) play(pcm(a.audio_base_64)); }
    else if (m.type === "interruption") { floorId = m.interruption_event.event_id; hush(); }
    else if (m.type === "agent_response") { const s = clean(m.agent_response_event.agent_response); if (s) last = on.line(false, s); }
    else if (m.type === "agent_response_correction") { const s = clean((m.agent_response_correction_event || {}).corrected_agent_response); if (last && s) last.textContent = on.tidy(s); }
    else if (m.type === "user_transcript") { const s = (m.user_transcription_event.user_transcript || "").trim(); if (s && !/^[.\u2026 ]*$/.test(s) && !/^\([^)]*\)$/.test(s)) on.line(true, s); }
  }
  // Asks for the microphone. Without one, the guest can still type and listen.
  async function mic() {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      if (over) { s.getTracks().forEach(t => t.stop()); return false; }
      stream = s; await ctx.audioWorklet.addModule("mic.js?v=1"); node = new AudioWorkletNode(ctx, "mic", { numberOfOutputs: 0 });
      ctx.createMediaStreamSource(stream).connect(node); node.port.onmessage = e => send({ user_audio_chunk: muted ? ZERO : b64(new Int16Array(e.data)) }); return true;
    } catch (e) { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; return false; }
  }
  function open() {
    return new Promise((res, rej) => {
      const s = new WebSocket(url, ["convai"]); let ready = false; const t = setTimeout(() => { if (!ready) s.close(); }, 15000);
      s.onopen = () => s.send(JSON.stringify({ type: "conversation_initiation_client_data", dynamic_variables: { hello: on.hello, first_name: on.first, recap: on.recap || "no" } }));
      s.onmessage = e => {
        let m; try { m = JSON.parse(e.data); } catch (_) { return; }
        if (m.type === "conversation_initiation_metadata") {
          const f = /pcm_(\d+)/.exec(m.conversation_initiation_metadata_event.agent_output_audio_format || ""); rate = f ? +f[1] : 16000;
          ready = true; clearTimeout(t); if (over) { s.close(1000); return; } ws = s; if (!stream) idle = setInterval(() => send({ user_audio_chunk: ZERO }), 100); res();
        } else if (s === ws) heard(m);
      };
      s.onclose = () => { clearTimeout(t); if (!ready) { rej(new Error("closed")); return; } if (s === ws) { ws = null; const left = Math.max(0, cursor - ctx.currentTime); setTimeout(() => { if (!over) { stop(); on.end(); } }, left * 1000 + 400); } };
    });
  }
  function stop() { over = true; clearInterval(idle); const s = ws; ws = null; if (s) { s.onclose = null; s.close(1000); } hush(); if (stream) stream.getTracks().forEach(t => t.stop()); if (node) { node.port.onmessage = null; node.disconnect(); } stream = node = null; }
  return { mic, open, stop, mute: v => { muted = v; }, type: text => { hush(); send({ type: "user_message", text }); }, speaking: () => playing.length > 0 && ctx.currentTime < cursor };
};
