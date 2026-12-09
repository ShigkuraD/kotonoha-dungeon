/** 効果音。音声ファイルは使わず Web Audio API の発振器で鳴らす */

export type SoundName =
  | 'type'
  | 'miss'
  | 'attack'
  | 'critical'
  | 'hurt'
  | 'victory'
  | 'levelUp'
  | 'spell'
  | 'heal'
  | 'select'
  | 'confirm'
  | 'buy'
  | 'error'
  | 'escape'
  | 'gameOver'
  | 'boss'
  | 'clear';

export class Sfx {
  enabled = true;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  /** ブラウザの自動再生制限のため、最初のキー操作のときに呼ぶ */
  unlock() {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (ctx && ctx.state === 'suspended') void ctx.resume();
  }

  play(name: SoundName) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime + 0.005;
    switch (name) {
      case 'type':
        this.tone(t, 1400, 0.025, 'square', 0.025);
        break;
      case 'miss':
        this.tone(t, 150, 0.12, 'sawtooth', 0.09, 110);
        break;
      case 'attack':
        this.noise(t, 0.1, 0.18, 2500);
        this.tone(t, 620, 0.12, 'triangle', 0.16, 180);
        break;
      case 'critical':
        this.noise(t, 0.14, 0.22, 4000);
        this.tone(t, 700, 0.12, 'square', 0.12, 220);
        this.tone(t + 0.08, 1320, 0.1, 'square', 0.1);
        this.tone(t + 0.16, 1760, 0.18, 'square', 0.1);
        break;
      case 'hurt':
        this.noise(t, 0.2, 0.2, 900);
        this.tone(t, 260, 0.28, 'square', 0.14, 70);
        break;
      case 'victory':
        this.arpeggio(t, [523, 659, 784, 1047], 0.09, 'square', 0.09, 0.35);
        break;
      case 'levelUp':
        this.arpeggio(t, [392, 523, 659, 784, 1047, 1319], 0.07, 'triangle', 0.16, 0.4);
        break;
      case 'spell':
        this.tone(t, 300, 0.45, 'sine', 0.14, 1400);
        this.arpeggio(t + 0.1, [1568, 1760, 2093], 0.06, 'triangle', 0.05, 0.2);
        break;
      case 'heal':
        this.arpeggio(t, [784, 988, 1175, 1568], 0.08, 'sine', 0.14, 0.3);
        break;
      case 'select':
        this.tone(t, 880, 0.04, 'triangle', 0.08);
        break;
      case 'confirm':
        this.tone(t, 660, 0.06, 'square', 0.07);
        this.tone(t + 0.06, 990, 0.09, 'square', 0.07);
        break;
      case 'buy':
        this.tone(t, 988, 0.07, 'square', 0.08);
        this.tone(t + 0.07, 1319, 0.16, 'square', 0.08);
        break;
      case 'error':
        this.tone(t, 196, 0.08, 'square', 0.09);
        this.tone(t + 0.11, 196, 0.12, 'square', 0.09);
        break;
      case 'escape':
        this.noise(t, 0.3, 0.12, 1800);
        this.tone(t, 900, 0.3, 'triangle', 0.1, 250);
        break;
      case 'gameOver':
        this.arpeggio(t, [392, 349, 311, 262], 0.28, 'triangle', 0.16, 0.7);
        break;
      case 'boss':
        this.tone(t, 98, 0.9, 'sawtooth', 0.1, 82);
        this.tone(t, 104, 0.9, 'sawtooth', 0.08, 87);
        break;
      case 'clear':
        this.arpeggio(t, [523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.12, 'square', 0.08, 0.8);
        break;
    }
  }

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.7;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
    return this.ctx;
  }

  private tone(start: number, freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(vol, start + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain).connect(this.master!);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  private arpeggio(start: number, freqs: number[], step: number, type: OscillatorType, vol: number, lastDur: number) {
    freqs.forEach((f, i) => {
      const last = i === freqs.length - 1;
      this.tone(start + i * step, f, last ? lastDur : step * 1.4, type, vol);
    });
  }

  private noise(start: number, dur: number, vol: number, cutoff: number) {
    const ctx = this.ctx!;
    if (!this.noiseBuffer) {
      const len = Math.floor(ctx.sampleRate * 0.5);
      this.noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(filter).connect(gain).connect(this.master!);
    src.start(start);
    src.stop(start + dur + 0.02);
  }
}
