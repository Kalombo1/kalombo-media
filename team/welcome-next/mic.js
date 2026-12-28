// Turns the microphone into 16 kHz, 16-bit sound, a tenth of a second at a time.
class Mic extends AudioWorkletProcessor {
  constructor() { super(); this.step = sampleRate / 16000; this.at = 0; this.sum = 0; this.n = 0; this.out = new Int16Array(1600); this.i = 0; }
  process(inputs) {
    const x = inputs[0][0]; if (!x) return true;
    for (const v of x) {
      this.sum += v; this.n++; this.at++;
      if (this.at >= this.step) {
        this.at -= this.step; const s = Math.max(-1, Math.min(1, this.sum / this.n)); this.sum = this.n = 0;
        this.out[this.i++] = s * 32767;
        if (this.i === 1600) { this.port.postMessage(this.out.slice().buffer); this.i = 0; }
      }
    }
    return true;
  }
}
registerProcessor("mic", Mic);
