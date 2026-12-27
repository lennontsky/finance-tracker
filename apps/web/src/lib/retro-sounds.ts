export type RetroSoundProfile =
  | 'explosion'
  | 'confetti'
  | 'fireworks'
  | 'coin'
  | 'kaching'
  | 'powerup';

let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!sharedAudioContext) {
      sharedAudioContext = new AudioCtx();
    }

    if (sharedAudioContext.state === 'suspended') {
      void sharedAudioContext.resume().catch(() => {
        // Silent degradation when autoplay is blocked
      });
    }

    return sharedAudioContext;
  } catch {
    return null;
  }
}

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function playTone(
  ctx: AudioContext,
  options: {
    type: OscillatorType;
    startFreq: number;
    endFreq?: number;
    startTime: number;
    duration: number;
    peakGain: number;
  },
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = options.type;
  osc.frequency.setValueAtTime(options.startFreq, options.startTime);
  if (options.endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(1, options.endFreq),
      options.startTime + options.duration,
    );
  }

  gain.gain.setValueAtTime(0.0001, options.startTime);
  gain.gain.linearRampToValueAtTime(options.peakGain, options.startTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, options.startTime + options.duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(options.startTime);
  osc.stop(options.startTime + options.duration + 0.02);
}

/**
 * Synthesizes 8-bit retro sound effects locally via the native Web Audio API.
 * Never throws in environments without audio support (e.g. jsdom or blocked autoplay).
 */
export function playRetroSound(profile: RetroSoundProfile): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    switch (profile) {
      case 'explosion': {
        const pitch = 0.85 + Math.random() * 0.33;
        // Lowpass-filtered decaying white noise
        const noise = ctx.createBufferSource();
        noise.buffer = createNoiseBuffer(ctx, 0.58);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1300 * pitch, now);
        filter.frequency.exponentialRampToValueAtTime(65 * pitch, now + 0.58);
        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.32, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);
        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(ctx.destination);
        noise.start(now);
        noise.stop(now + 0.6);

        // Deep descending sawtooth sub-bass
        playTone(ctx, {
          type: 'sawtooth',
          startFreq: 140 * pitch,
          endFreq: 26 * pitch,
          startTime: now,
          duration: 0.52,
          peakGain: 0.24,
        });
        break;
      }

      case 'confetti': {
        // Short pop
        const noise = ctx.createBufferSource();
        noise.buffer = createNoiseBuffer(ctx, 0.045);
        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(1200, now);
        const popGain = ctx.createGain();
        popGain.gain.setValueAtTime(0.14, now);
        popGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
        noise.connect(filter);
        filter.connect(popGain);
        popGain.connect(ctx.destination);
        noise.start(now);
        noise.stop(now + 0.05);

        // Ascending cheerful triad (C5 -> E5 -> G5)
        const notes = [523.25, 659.25, 783.99];
        notes.forEach((freq, idx) => {
          playTone(ctx, {
            type: 'triangle',
            startFreq: freq,
            startTime: now + idx * 0.045,
            duration: 0.14,
            peakGain: 0.14,
          });
        });
        break;
      }

      case 'fireworks': {
        // Filtered crackle burst
        const noise = ctx.createBufferSource();
        noise.buffer = createNoiseBuffer(ctx, 0.28);
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1800, now);
        filter.Q.setValueAtTime(0.8, now);
        const burstGain = ctx.createGain();
        burstGain.gain.setValueAtTime(0.18, now);
        burstGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
        noise.connect(filter);
        filter.connect(burstGain);
        burstGain.connect(ctx.destination);
        noise.start(now);
        noise.stop(now + 0.3);

        // Bright shimmer (A5 -> C6)
        playTone(ctx, {
          type: 'triangle',
          startFreq: 880,
          endFreq: 1046.5,
          startTime: now + 0.02,
          duration: 0.16,
          peakGain: 0.1,
        });
        break;
      }

      case 'coin': {
        // Double 8-bit coin sparkle burst (B5 -> E6 x2)
        [0, 0.09].forEach((offset, idx) => {
          const pitch = idx === 0 ? 1 : 1.12;
          playTone(ctx, {
            type: 'square',
            startFreq: 987.77 * pitch,
            startTime: now + offset,
            duration: 0.055,
            peakGain: 0.08,
          });
          playTone(ctx, {
            type: 'square',
            startFreq: 1318.51 * pitch,
            startTime: now + offset + 0.055,
            duration: 0.22,
            peakGain: 0.08,
          });
        });
        break;
      }

      case 'kaching': {
        // Double crisp metallic cash-register click
        [0, 0.075].forEach((offset) => {
          const noise = ctx.createBufferSource();
          noise.buffer = createNoiseBuffer(ctx, 0.05);
          const filter = ctx.createBiquadFilter();
          filter.type = 'highpass';
          filter.frequency.setValueAtTime(2400, now + offset);
          const clickGain = ctx.createGain();
          clickGain.gain.setValueAtTime(0.13, now + offset);
          clickGain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.05);
          noise.connect(filter);
          filter.connect(clickGain);
          clickGain.connect(ctx.destination);
          noise.start(now + offset);
          noise.stop(now + offset + 0.055);
        });

        // Sparkling 5-note arcade jackpot chime (B5 -> E6 -> G#6 -> B6 -> E7)
        const notes = [987.77, 1318.51, 1661.22, 1975.53, 2637.02];
        notes.forEach((freq, idx) => {
          playTone(ctx, {
            type: idx % 2 === 0 ? 'triangle' : 'square',
            startFreq: freq,
            startTime: now + idx * 0.048,
            duration: idx === notes.length - 1 ? 0.42 : 0.16,
            peakGain: idx % 2 === 0 ? 0.14 : 0.055,
          });
        });
        break;
      }

      case 'powerup': {
        // Ascending 8-bit arpeggio (C5 -> E5 -> G5 -> C6)
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, idx) => {
          playTone(ctx, {
            type: idx % 2 === 0 ? 'square' : 'triangle',
            startFreq: freq,
            startTime: now + idx * 0.05,
            duration: 0.09,
            peakGain: 0.09,
          });
        });
        break;
      }
    }
  } catch {
    // Silent fallback in restricted environments
  }
}

/** Test utility: resets the AudioContext singleton. */
export function __resetRetroSoundContextForTests(): void {
  sharedAudioContext = null;
}
