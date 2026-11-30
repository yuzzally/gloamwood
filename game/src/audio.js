// Synthesised sound: every effect is built from oscillators and filtered
// noise, so the game ships no audio files at all.
export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    windGain: null,
    fireGain: null,
    started: false,
  };

  function ensure() {
    if (audio.ctx) return audio.ctx;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audio.ctx = new Ctx();
      // A soft wind bed: looped noise through a low-pass filter.
      const len = audio.ctx.sampleRate * 2;
      const buf = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const wind = audio.ctx.createBufferSource();
      wind.buffer = buf;
      wind.loop = true;
      const windFilter = audio.ctx.createBiquadFilter();
      windFilter.type = 'lowpass';
      windFilter.frequency.value = 320;
      audio.windGain = audio.ctx.createGain();
      audio.windGain.gain.value = 0.028;
      wind.connect(windFilter).connect(audio.windGain).connect(audio.ctx.destination);
      wind.start();
      audio.started = true;
    } catch {
      audio.ctx = null;
    }
    return audio.ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (audio.muted) return;
    const ctx = ensure();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch { /* sound is decoration, never fatal */ }
  }

  function noise(dur, vol, filterFreq, type) {
    if (audio.muted) return;
    const ctx = ensure();
    if (!ctx) return;
    try {
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = type || 'bandpass';
      filter.frequency.value = filterFreq;
      const gain = ctx.createGain();
      gain.gain.value = vol;
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start();
    } catch { /* sound is decoration, never fatal */ }
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      audio.muted = !audio.muted;
      if (audio.windGain) audio.windGain.gain.value = audio.muted ? 0 : 0.028;
      return audio.muted;
    },
    get muted() { return audio.muted; },
    chop() { noise(0.09, 0.5, 900); tone(140, 0.08, 'triangle', 0.25, 70); },
    pickup() { tone(660, 0.09, 'sine', 0.22, 990); },
    craft() { tone(520, 0.1, 'triangle', 0.22); setTimeout(() => tone(780, 0.12, 'triangle', 0.2), 90); },
    eat() { tone(300, 0.12, 'sine', 0.2, 420); },
    hurt() { tone(180, 0.22, 'sawtooth', 0.25, 70); noise(0.15, 0.3, 400, 'lowpass'); },
    swing() { noise(0.12, 0.25, 1400, 'highpass'); },
    hit() { noise(0.1, 0.4, 700); tone(220, 0.1, 'square', 0.14, 110); },
    wolfDie() { tone(320, 0.5, 'sawtooth', 0.2, 60); },
    growl() { tone(95, 0.7, 'sawtooth', 0.16, 65); noise(0.6, 0.12, 300, 'lowpass'); },
    fire() { noise(0.4, 0.2, 500, 'lowpass'); },
    wall() { noise(0.15, 0.4, 500); tone(180, 0.12, 'triangle', 0.2, 120); },
    daybreak() { tone(392, 0.3, 'sine', 0.18); setTimeout(() => tone(523, 0.35, 'sine', 0.18), 160); },
    gameOver() { tone(220, 0.5, 'triangle', 0.2, 110); setTimeout(() => tone(165, 0.8, 'triangle', 0.2, 82), 300); },
  };
}
