// The sound of flying, made on the page: an engine that follows the propeller, wind that follows speed, and a few notes.
export function createSound() {
  let ctx = null, out, engine, tone, wind, windGain, on = true;
  const start = () => {
    if (ctx) { ctx.resume?.(); return; } const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!AC) return;
    ctx = new AC(); out = ctx.createGain(); out.gain.value = on ? 0.5 : 0; out.connect(ctx.destination);
    tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 300; engine = [1, 0.5, 1.503].map((k, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = i === 1 ? 'square' : 'sawtooth'; g.gain.value = [0.1, 0.07, 0.035][i]; o.connect(g).connect(tone); o.start(); return { o, k }; }); tone.connect(out);
    const n = ctx.sampleRate * 2, buffer = ctx.createBuffer(1, n, ctx.sampleRate), d = buffer.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    wind = ctx.createBufferSource(); wind.buffer = buffer; wind.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = 0.5; windGain = ctx.createGain(); windGain.gain.value = 0; wind.connect(f).connect(windGain).connect(out); wind.start();
  };
  const note = (hz, at, long = 0.3, gain = 0.12, type = 'triangle') => { if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at; o.type = type; o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + long); o.connect(g).connect(out); o.start(t); o.stop(t + long + 0.05); };
  return {
    start, get on() { return on; }, set(v) { on = v; if (ctx) out.gain.setTargetAtTime(v ? 0.5 : 0, ctx.currentTime, 0.05); },
    update(rpm, speed, quiet) { if (!ctx) return; const t = ctx.currentTime, r = quiet ? 0 : rpm; for (const e of engine) e.o.frequency.setTargetAtTime((38 + r * 62) * e.k, t, 0.08); tone.frequency.setTargetAtTime(quiet ? 1 : 170 + r * 520, t, 0.1); windGain.gain.setTargetAtTime(quiet ? 0 : Math.min(0.3, (speed / 90) ** 2 * 0.3), t, 0.15); },
    ring() { note(660, 0); note(990, 0.09, 0.45); }, win() { [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.13, 0.5)); }, thump() { note(70, 0, 0.35, 0.4, 'sine'); }, crash() { note(55, 0, 0.8, 0.6, 'square'); note(41, 0.05, 1, 0.5, 'sawtooth'); },
  };
}
