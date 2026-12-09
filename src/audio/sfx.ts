/**
 * 効果音。「効果音ラボ」（https://soundeffect-lab.info/）の音を se.pack から読んで鳴らす。
 * 読みこみが終わるまでや、読みこめなかったときは、Web Audio API の発振器で作った音で代わりに鳴らす。
 */
import { decodePack } from './sePack';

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
  | 'clear'
  | 'spellFire'
  | 'spellIce'
  | 'spellThunder'
  | 'cureSmall'
  | 'cureBig'
  | 'cast';

/** 音ごとの大きさの調整（打鍵音やカーソル音は何度も鳴るので小さめ） */
const SOUND_GAIN: Partial<Record<SoundName, number>> = {
  type: 0.45,
  select: 0.55,
  miss: 0.6,
  confirm: 0.7,
  cast: 0.8,
};

/** 長い音は、この秒数でフェードアウトして止める */
const MAX_SECONDS: Partial<Record<SoundName, number>> = {
  cureBig: 3,
  cast: 3,
};

/** 音量をそろえるときの目標（いちばん大きいところの RMS） */
const TARGET_RMS = 0.18;

export class Sfx {
  enabled = true;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  /** 0〜1 の音量（設定） */
  private level = 0.7;
  /** se.pack から取り出した mp3（まだ AudioBuffer にしていないもの） */
  private packed: Map<string, Uint8Array> | null = null;
  private readonly buffers = new Map<string, { buffer: AudioBuffer; gain: number }>();
  private decoding = false;

  /** se.pack を読みこむ（ゲームの最初に 1 回だけ呼ぶ） */
  async loadPack(url: string) {
    try {
      const res = await fetch(url);
      if (!res.ok) return;
      this.packed = decodePack(await res.arrayBuffer());
      this.decodeAll();
    } catch {
      // 読みこめなくても、発振器の音で遊べる
    }
  }

  /** 音量（0〜1） */
  setVolume(level: number) {
    this.level = Math.max(0, Math.min(1, level));
    if (this.master) this.master.gain.value = this.masterGain();
  }

  /** 人の耳に自然に聞こえるよう、音量は 2 乗でかける */
  private masterGain(): number {
    return this.level * this.level;
  }

  /** mp3 を AudioBuffer にする（AudioContext ができてから） */
  private decodeAll() {
    const ctx = this.ctx;
    if (!ctx || !this.packed || this.decoding) return;
    this.decoding = true;
    for (const [name, bytes] of this.packed) {
      // decodeAudioData は渡した ArrayBuffer を使いきるので、コピーを渡す
      ctx.decodeAudioData(bytes.slice().buffer).then(
        (buffer) => this.buffers.set(name, { buffer, gain: normalizeGain(buffer) }),
        () => {
          // この音だけ発振器で鳴らす
        },
      );
    }
  }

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
    const sample = this.buffers.get(name);
    if (sample) {
      const src = ctx.createBufferSource();
      src.buffer = sample.buffer;
      const gain = ctx.createGain();
      const level = sample.gain * (SOUND_GAIN[name] ?? 1);
      gain.gain.value = level;
      src.connect(gain).connect(this.master!);
      const t = ctx.currentTime;
      src.start(t);
      const max = MAX_SECONDS[name];
      if (max !== undefined && sample.buffer.duration > max) {
        gain.gain.setValueAtTime(level, t + max - 0.5);
        gain.gain.linearRampToValueAtTime(0, t + max);
        src.stop(t + max + 0.02);
      }
      return;
    }
    this.synth(ctx, name);
  }

  /** 発振器で作る音（効果音ファイルが使えないときの代わり） */
  private synth(ctx: AudioContext, name: SoundName) {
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
      case 'spellFire':
      case 'spellIce':
      case 'spellThunder':
        this.tone(t, 300, 0.45, 'sine', 0.14, 1400);
        this.arpeggio(t + 0.1, [1568, 1760, 2093], 0.06, 'triangle', 0.05, 0.2);
        break;
      case 'heal':
      case 'cureSmall':
      case 'cureBig':
        this.arpeggio(t, [784, 988, 1175, 1568], 0.08, 'sine', 0.14, 0.3);
        break;
      case 'select':
        this.tone(t, 880, 0.04, 'triangle', 0.08);
        break;
      case 'confirm':
      case 'cast':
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
      this.master.gain.value = this.masterGain();
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
    this.decodeAll();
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

/**
 * 音の大きさをそろえるための倍率。
 * 20ms ごとの RMS のいちばん大きいところが TARGET_RMS になるようにする（0.25〜2.5 倍）。
 * ただし、音が割れないよう、いちばん大きい波が 1 をこえない倍率までにする。
 */
function normalizeGain(buffer: AudioBuffer): number {
  const win = Math.max(1, Math.floor(buffer.sampleRate * 0.02));
  let maxRms = 0;
  let peak = 0;
  for (let start = 0; start < buffer.length; start += win) {
    let sum = 0;
    let n = 0;
    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
      const data = buffer.getChannelData(ch);
      const end = Math.min(buffer.length, start + win);
      for (let i = start; i < end; i++) {
        sum += data[i] * data[i];
        peak = Math.max(peak, Math.abs(data[i]));
        n++;
      }
    }
    if (n > 0) maxRms = Math.max(maxRms, Math.sqrt(sum / n));
  }
  if (maxRms <= 0) return 1;
  const gain = Math.max(0.25, Math.min(2.5, TARGET_RMS / maxRms));
  return peak > 0 ? Math.min(gain, 0.98 / peak) : gain;
}
