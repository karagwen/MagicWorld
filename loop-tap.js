// Sits on the wire that carries what you play and, when asked, passes copies of it to the loop pedal, each stamped with its exact place in time.
registerProcessor('loop-tap', class extends AudioWorkletProcessor {
  constructor() { super(); this.on = false; this.n = 0; this.a = null; this.port.onmessage = e => { this.on = e.data; if (!this.on) this.n = 0; }; }
  process(inputs) {
    if (!this.on) return true; const i = inputs[0], N = 1024;
    if (!this.n) { this.f = currentFrame; this.a = [new Float32Array(N), new Float32Array(N)]; }
    if (i && i[0]) { this.a[0].set(i[0], this.n); this.a[1].set(i[1] || i[0], this.n); }
    if ((this.n += 128) >= N) { this.port.postMessage({ f: this.f, a: this.a }, [this.a[0].buffer, this.a[1].buffer]); this.n = 0; } return true;
  }
});
