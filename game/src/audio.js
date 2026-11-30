// Tiny WebAudio bleeps: chop, mine, pick, craft, eat, hurt, kill, swing.
// Everything is guarded so a missing AudioContext can never break the game.
let ctx = null;

function ensure() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function beep(freq, dur, type, gain, slideTo) {
  const ac = ensure();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(gain || 0.06, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch {
    // Sound is garnish; never let it fail the game.
  }
}

export function createSfx() {
  return {
    chop: () => beep(180, 0.09, 'triangle', 0.08, 90),
    mine: () => beep(320, 0.07, 'square', 0.04, 160),
    pick: () => beep(660, 0.12, 'sine', 0.06, 990),
    craft: () => { beep(440, 0.1, 'sine', 0.06); setTimeout(() => beep(660, 0.14, 'sine', 0.06), 90); },
    eat: () => beep(520, 0.1, 'sine', 0.06, 780),
    hurt: () => beep(140, 0.18, 'sawtooth', 0.07, 70),
    kill: () => beep(220, 0.25, 'sawtooth', 0.07, 55),
    swing: () => beep(300, 0.08, 'triangle', 0.05, 140),
  };
}
