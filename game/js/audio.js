// Synthesized WebAudio sound for EMBERWARD: every effect is an oscillator or a
// noise burst shaped by an envelope. No audio files, no network. The context
// is created lazily on the first user gesture and every call is guarded, so a
// browser that refuses audio simply stays silent.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let noiseBuffer = null;

  function ensureContext() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.32;
      master.connect(ctx.destination);
      const len = ctx.sampleRate;
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      return true;
    } catch (err) {
      ctx = null;
      return false;
    }
  }

  function tone(freqFrom, freqTo, seconds, type, volume, delay) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  function noise(seconds, volume, filterFreq, delay) {
    if (!ctx || muted || !noiseBuffer) return;
    const t0 = ctx.currentTime + (delay || 0);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, t0);
    filter.frequency.exponentialRampToValueAtTime(60, t0 + seconds);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
    src.stop(t0 + seconds + 0.02);
  }

  const sounds = {
    shoot() { tone(880, 220, 0.07, 'square', 0.10); },
    enemyHit() { tone(300, 140, 0.05, 'triangle', 0.10); },
    shieldBlock() { tone(1200, 900, 0.06, 'sine', 0.14); },
    explode() { noise(0.28, 0.30, 900); tone(160, 40, 0.25, 'triangle', 0.18); },
    bigExplode() { noise(0.7, 0.45, 600); tone(120, 28, 0.65, 'triangle', 0.3); },
    playerHit() { noise(0.4, 0.4, 1200); tone(420, 60, 0.4, 'sawtooth', 0.22); },
    coreHit() { tone(90, 45, 0.3, 'sine', 0.4); noise(0.2, 0.2, 500); },
    shard() { tone(1560, 2100, 0.06, 'sine', 0.07); },
    powerup() { tone(660, 660, 0.07, 'square', 0.12); tone(880, 880, 0.07, 'square', 0.12, 0.07); tone(1320, 1320, 0.12, 'square', 0.12, 0.14); },
    dash() { noise(0.14, 0.12, 2400); },
    nova() { noise(0.9, 0.5, 400); tone(60, 30, 0.8, 'sine', 0.45); tone(2000, 100, 0.5, 'sawtooth', 0.12); },
    bossAlarm() { tone(196, 196, 0.18, 'square', 0.18); tone(196, 196, 0.18, 'square', 0.18, 0.24); tone(147, 147, 0.3, 'square', 0.18, 0.48); },
    waveClear() { tone(523, 523, 0.09, 'square', 0.12); tone(784, 784, 0.09, 'square', 0.12, 0.09); tone(1046, 1046, 0.16, 'square', 0.12, 0.18); },
    gameOver() { tone(392, 392, 0.22, 'triangle', 0.2); tone(330, 330, 0.22, 'triangle', 0.2, 0.24); tone(262, 196, 0.5, 'triangle', 0.2, 0.48); },
    win() { tone(523, 523, 0.12, 'square', 0.14); tone(659, 659, 0.12, 'square', 0.14, 0.12); tone(784, 784, 0.12, 'square', 0.14, 0.24); tone(1046, 1568, 0.4, 'square', 0.16, 0.36); },
  };

  return {
    unlock() {
      if (ensureContext() && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    },
    play(name) {
      if (!ctx || muted) return;
      const fn = sounds[name];
      if (fn) {
        try { fn(); } catch (err) { /* audio must never break the game */ }
      }
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() { return muted; },
  };
}
