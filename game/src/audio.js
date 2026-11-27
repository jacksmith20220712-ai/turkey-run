// All sound is synthesised with WebAudio: short chirps and thuds, no audio
// files. Sound starts only after the first user gesture (browsers demand
// it), and M toggles it. Nothing here is needed for the game to run.

export function makeAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  /** One oscillator blip: frequency slides from `from` to `to` over `seconds`. */
  function blip(from, to, seconds, type, volume) {
    if (muted) return;
    const ctx = ensure();
    if (ctx === null) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  /** A short noise thud (filtered noise burst) for stumbles and catches. */
  function thud(seconds, volume) {
    if (muted) return;
    const ctx = ensure();
    if (ctx === null) return;
    const now = ctx.currentTime;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    jump() {
      blip(320, 640, 0.14, 'sine', 0.16);
    },
    flap() {
      blip(420, 760, 0.12, 'sine', 0.12);
    },
    corn() {
      blip(880, 1320, 0.09, 'triangle', 0.14);
    },
    pie() {
      blip(660, 990, 0.12, 'triangle', 0.16);
      setTimeout(() => blip(990, 1320, 0.1, 'triangle', 0.12), 70);
    },
    feather() {
      blip(523, 784, 0.1, 'sine', 0.15);
      setTimeout(() => blip(784, 1046, 0.12, 'sine', 0.13), 80);
    },
    hide() {
      blip(500, 300, 0.18, 'sine', 0.1);
    },
    stumble() {
      thud(0.18, 0.3);
      blip(220, 110, 0.2, 'square', 0.1);
    },
    caught() {
      blip(392, 370, 0.16, 'sawtooth', 0.14);
      setTimeout(() => blip(370, 311, 0.16, 'sawtooth', 0.14), 150);
      setTimeout(() => blip(311, 233, 0.3, 'sawtooth', 0.16), 300);
      thud(0.25, 0.25);
    },
    escaped() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((note, i) => {
        setTimeout(() => blip(note, note, 0.16, 'triangle', 0.16), i * 110);
      });
    },
    click() {
      blip(700, 700, 0.05, 'square', 0.07);
    },
    stage() {
      blip(440, 660, 0.12, 'triangle', 0.12);
      setTimeout(() => blip(660, 880, 0.12, 'triangle', 0.1), 90);
    },
  };
}
