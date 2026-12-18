export function playCelebrationChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    // Warm romantic major-9th music-box chord notes (Hz)
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];

    notes.forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startTime = now + index * 0.085;

      osc.type = index % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.exponentialRampToValueAtTime(0.065, startTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 1.9);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + 2.0);
    });

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 3000);
  } catch {
    // Ignore audio errors if blocked or unsupported
  }
}

interface WaltzBar {
  bass: number;
  chord: [number, number, number];
  pad?: [number, number, number];
  melody: Array<{ freq: number; steps: number } | null>;
}

// 16-bar Parisian C-minor romantic waltz (6 eighth-note steps per 3/4 bar)
const PARISIAN_WALTZ_BARS: WaltzBar[] = [
  // 1-2: Cm
  {
    bass: 130.81,
    chord: [196.0, 261.63, 311.13],
    pad: [130.81, 196.0, 311.13],
    melody: [{ freq: 392.0, steps: 2 }, null, { freq: 523.25, steps: 1 }, { freq: 622.25, steps: 2 }, null, { freq: 587.33, steps: 1 }],
  },
  {
    bass: 98.0,
    chord: [196.0, 261.63, 311.13],
    melody: [{ freq: 523.25, steps: 4 }, null, null, null, { freq: 392.0, steps: 2 }, null],
  },
  // 3-4: Ab
  {
    bass: 103.83,
    chord: [207.65, 261.63, 311.13],
    pad: [103.83, 207.65, 311.13],
    melody: [{ freq: 415.3, steps: 2 }, null, { freq: 523.25, steps: 1 }, { freq: 622.25, steps: 2 }, null, { freq: 587.33, steps: 1 }],
  },
  {
    bass: 155.56,
    chord: [207.65, 261.63, 311.13],
    melody: [{ freq: 523.25, steps: 4 }, null, null, null, { freq: 392.0, steps: 2 }, null],
  },
  // 5-6: Fm
  {
    bass: 87.31,
    chord: [174.61, 261.63, 349.23],
    pad: [87.31, 174.61, 261.63],
    melody: [{ freq: 349.23, steps: 2 }, null, { freq: 415.3, steps: 1 }, { freq: 523.25, steps: 2 }, null, { freq: 622.25, steps: 1 }],
  },
  {
    bass: 130.81,
    chord: [207.65, 261.63, 349.23],
    melody: [{ freq: 587.33, steps: 3 }, null, null, { freq: 523.25, steps: 3 }, null, null],
  },
  // 7-8: G7
  {
    bass: 98.0,
    chord: [196.0, 246.94, 349.23],
    pad: [98.0, 246.94, 293.66],
    melody: [{ freq: 493.88, steps: 3 }, null, null, { freq: 587.33, steps: 2 }, null, { freq: 523.25, steps: 1 }],
  },
  {
    bass: 146.83,
    chord: [196.0, 246.94, 349.23],
    melody: [{ freq: 493.88, steps: 4 }, null, null, null, { freq: 392.0, steps: 2 }, null],
  },
  // 9-10: Cm (sweeping high phrase)
  {
    bass: 130.81,
    chord: [196.0, 261.63, 311.13],
    pad: [130.81, 196.0, 311.13],
    melody: [{ freq: 783.99, steps: 3 }, null, null, { freq: 698.46, steps: 1 }, { freq: 622.25, steps: 2 }, null],
  },
  {
    bass: 98.0,
    chord: [196.0, 261.63, 311.13],
    melody: [{ freq: 587.33, steps: 2 }, null, { freq: 622.25, steps: 2 }, null, { freq: 523.25, steps: 2 }, null],
  },
  // 11-12: Ab -> Eb
  {
    bass: 103.83,
    chord: [207.65, 261.63, 311.13],
    pad: [103.83, 207.65, 311.13],
    melody: [{ freq: 622.25, steps: 3 }, null, null, { freq: 587.33, steps: 1 }, { freq: 523.25, steps: 2 }, null],
  },
  {
    bass: 155.56,
    chord: [196.0, 233.08, 311.13],
    pad: [155.56, 233.08, 311.13],
    melody: [{ freq: 466.16, steps: 4 }, null, null, null, { freq: 392.0, steps: 2 }, null],
  },
  // 13-14: Fm
  {
    bass: 87.31,
    chord: [174.61, 261.63, 349.23],
    pad: [87.31, 174.61, 261.63],
    melody: [{ freq: 415.3, steps: 2 }, null, { freq: 523.25, steps: 2 }, null, { freq: 698.46, steps: 2 }, null],
  },
  {
    bass: 130.81,
    chord: [207.65, 261.63, 349.23],
    melody: [{ freq: 622.25, steps: 3 }, null, null, { freq: 587.33, steps: 2 }, null, { freq: 523.25, steps: 1 }],
  },
  // 15-16: G7 -> Cm resolve
  {
    bass: 98.0,
    chord: [196.0, 246.94, 349.23],
    pad: [98.0, 246.94, 349.23],
    melody: [{ freq: 587.33, steps: 4 }, null, null, null, { freq: 493.88, steps: 2 }, null],
  },
  {
    bass: 130.81,
    chord: [196.0, 261.63, 311.13],
    pad: [130.81, 196.0, 311.13],
    melody: [{ freq: 523.25, steps: 6 }, null, null, null, null, null],
  },
];

/**
 * Plays a lush, dreamy Parisian C-minor romantic waltz instrumental
 * (warm string pad + 3/4 waltz piano/harp + expressive accordion-like melody)
 * via Web Audio API. Returns a cleanup function that stops playback cleanly.
 */
export function startDanceMelody(): () => void {
  let stopped = false;
  let timerId: number | null = null;
  let ctx: AudioContext | null = null;

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return () => {};

    ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    // Master warm bus with gentle low-pass filter & lush room echo
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0.85, ctx.currentTime + 1.2);

    const masterFilter = ctx.createBiquadFilter();
    masterFilter.type = 'lowpass';
    masterFilter.frequency.setValueAtTime(2400, ctx.currentTime);

    const delayNode = ctx.createDelay(1.0);
    delayNode.delayTime.setValueAtTime(0.26, ctx.currentTime);
    const delayFeedback = ctx.createGain();
    delayFeedback.gain.setValueAtTime(0.28, ctx.currentTime);
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.setValueAtTime(1350, ctx.currentTime);
    const wetGain = ctx.createGain();
    wetGain.gain.setValueAtTime(0.32, ctx.currentTime);

    masterGain.connect(masterFilter);
    masterFilter.connect(ctx.destination);

    masterFilter.connect(delayNode);
    delayNode.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delayNode);
    delayFilter.connect(wetGain);
    wetGain.connect(ctx.destination);

    const stepMs = 265; // 6 steps = 1.59s per 3/4 bar (~113 BPM waltz)
    const stepSec = stepMs / 1000;
    let totalSteps = 0;

    const triggerPad = (padNotes: [number, number, number], now: number) => {
      if (!ctx) return;
      padNotes.forEach((freq) => {
        if (!ctx) return;
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc1.type = 'sawtooth';
        osc2.type = 'triangle';
        osc1.frequency.setValueAtTime(freq, now);
        osc2.frequency.setValueAtTime(freq * 1.003, now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(620, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.015, now + 0.55);
        gain.gain.setValueAtTime(0.014, now + 2.2);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(masterGain);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 3.45);
        osc2.stop(now + 3.45);
      });
    };

    const triggerLead = (freq: number, durationSteps: number, now: number) => {
      if (!ctx) return;
      const dur = Math.max(0.42, durationSteps * stepSec * 1.15);

      const oscMain = ctx.createOscillator();
      const oscWarm = ctx.createOscillator();
      const vibratoLfo = ctx.createOscillator();
      const vibratoGain = ctx.createGain();
      const leadFilter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      // Accordion / expressive Parisian violin blend
      oscMain.type = 'triangle';
      oscWarm.type = 'sawtooth';
      oscMain.frequency.setValueAtTime(freq, now);
      oscWarm.frequency.setValueAtTime(freq * 0.9985, now);

      vibratoLfo.frequency.setValueAtTime(5.1, now);
      vibratoGain.gain.setValueAtTime(2.6, now);
      vibratoLfo.connect(vibratoGain);
      vibratoGain.connect(oscMain.frequency);
      vibratoGain.connect(oscWarm.frequency);

      leadFilter.type = 'lowpass';
      leadFilter.frequency.setValueAtTime(1550, now);

      const warmGain = ctx.createGain();
      warmGain.gain.setValueAtTime(0.32, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.065);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.35);

      oscMain.connect(leadFilter);
      oscWarm.connect(warmGain);
      warmGain.connect(leadFilter);
      leadFilter.connect(gain);
      gain.connect(masterGain);

      oscMain.start(now);
      oscWarm.start(now);
      vibratoLfo.start(now);

      const stopAt = now + dur + 0.4;
      oscMain.stop(stopAt);
      oscWarm.stop(stopAt);
      vibratoLfo.stop(stopAt);
    };

    const tick = () => {
      if (stopped || !ctx) return;

      const barIndex = Math.floor(totalSteps / 6) % PARISIAN_WALTZ_BARS.length;
      const stepInBar = totalSteps % 6;
      const bar = PARISIAN_WALTZ_BARS[barIndex];
      const now = ctx.currentTime;

      // Beat 1: lush pad swell (every 2 bars when defined) + warm waltz bass
      if (stepInBar === 0) {
        if (bar.pad) {
          triggerPad(bar.pad, now);
        }

        const bassOsc = ctx.createOscillator();
        const bassGain = ctx.createGain();
        bassOsc.type = 'triangle';
        bassOsc.frequency.setValueAtTime(bar.bass, now);
        bassGain.gain.setValueAtTime(0.0001, now);
        bassGain.gain.linearRampToValueAtTime(0.052, now + 0.03);
        bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);
        bassOsc.connect(bassGain);
        bassGain.connect(masterGain);
        bassOsc.start(now);
        bassOsc.stop(now + 1.1);
      }

      // Beats 2 & 3 (steps 2 and 4): soft waltz "pah-pah" chord accompaniment
      if (stepInBar === 2 || stepInBar === 4) {
        bar.chord.forEach((chordFreq, idx) => {
          if (!ctx) return;
          const chordOsc = ctx.createOscillator();
          const chordGain = ctx.createGain();
          const offset = idx * 0.012;
          chordOsc.type = 'sine';
          chordOsc.frequency.setValueAtTime(chordFreq, now + offset);
          chordGain.gain.setValueAtTime(0.0001, now + offset);
          chordGain.gain.linearRampToValueAtTime(0.018, now + offset + 0.025);
          chordGain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.52);
          chordOsc.connect(chordGain);
          chordGain.connect(masterGain);
          chordOsc.start(now + offset);
          chordOsc.stop(now + offset + 0.56);
        });
      }

      // Expressive melody line
      const note = bar.melody[stepInBar];
      if (note) {
        triggerLead(note.freq, note.steps, now);
      }

      totalSteps += 1;
      timerId = window.setTimeout(tick, stepMs);
    };

    tick();
  } catch {
    // Ignore audio errors if blocked or unsupported
  }

  return () => {
    stopped = true;
    if (timerId !== null) {
      window.clearTimeout(timerId);
    }
    if (ctx) {
      ctx.close().catch(() => {});
      ctx = null;
    }
  };
}

export function playVolleyballHit(power: 'soft' | 'spike' = 'soft') {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const startFreq = power === 'spike' ? 235 : 185;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + (power === 'spike' ? 0.14 : 0.11));

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(power === 'spike' ? 0.22 : 0.14, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 350);
  } catch {
    // Ignore audio errors
  }
}

export function playVolleyballWhistle() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2420, now);
    osc.frequency.setValueAtTime(2580, now + 0.06);
    osc.frequency.setValueAtTime(2360, now + 0.12);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 400);
  } catch {
    // Ignore audio errors
  }
}

export function playDoorbellChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const tones = [
      { freq: 659.25, time: 0, dur: 0.7 },
      { freq: 523.25, time: 0.24, dur: 1.0 },
    ];
    for (const t of tones) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(t.freq, now + t.time);
      gain.gain.setValueAtTime(0.0001, now + t.time);
      gain.gain.linearRampToValueAtTime(0.11, now + t.time + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + t.time + t.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + t.time);
      osc.stop(now + t.time + t.dur + 0.05);
    }
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1600);
  } catch {
    // Ignore audio errors
  }
}

export function playAcousticChord() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    // Romantic Dmaj9 acoustic arpeggio strum
    const notes = [146.83, 220.0, 293.66, 369.99, 440.0, 659.25];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const start = now + i * 0.055;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, start);
      filter.frequency.exponentialRampToValueAtTime(620, start + 1.4);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.075, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.6);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 1.65);
    });

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 2200);
  } catch {
    // Ignore audio errors
  }
}


