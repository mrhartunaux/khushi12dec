/**
 * Procedural Web Audio soft rainfall ambience & romantic chime effects
 * for the 3D Rainy Night Park tour (zero external MP3 dependencies).
 */
export function startRainAmbience(): () => void {
  let stopped = false;
  let ctx: AudioContext | null = null;
  let sourceNode: AudioBufferSourceNode | null = null;

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return () => {};

    ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    // Generate 3-second seamless soft brown/pink rain noise buffer
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.04 * white) / 1.04;
      // Add subtle gentle droplet sparkle
      const droplet = Math.random() > 0.997 ? (Math.random() - 0.5) * 0.25 : 0;
      data[i] = Math.max(-1, Math.min(1, lastOut * 2.4 + white * 0.08 + droplet));
    }

    sourceNode = ctx.createBufferSource();
    sourceNode.buffer = buffer;
    sourceNode.loop = true;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(1100, ctx.currentTime);
    bandpass.Q.setValueAtTime(0.65, ctx.currentTime);

    const warmLowpass = ctx.createBiquadFilter();
    warmLowpass.type = 'lowpass';
    warmLowpass.frequency.setValueAtTime(2400, ctx.currentTime);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0.14, ctx.currentTime + 1.0);

    sourceNode.connect(bandpass);
    bandpass.connect(warmLowpass);
    warmLowpass.connect(masterGain);
    masterGain.connect(ctx.destination);
    sourceNode.start();
  } catch {
    // Ignore if blocked
  }

  return () => {
    if (stopped) return;
    stopped = true;
    try {
      sourceNode?.stop();
      sourceNode?.disconnect();
    } catch {
      // Ignore
    }
    if (ctx) {
      ctx.close().catch(() => {});
      ctx = null;
    }
  };
}
