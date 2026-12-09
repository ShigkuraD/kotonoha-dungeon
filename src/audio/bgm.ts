/**
 * BGM（背景音楽）。曲はすべて「魔王魂」（https://maou.audio/）のフリー素材。
 * 音楽：魔王魂
 *
 * 曲のファイルは public/bgm/ に置く。曲そのものを素材として再配布するのは
 * 魔王魂の利用ルールで禁止されているので、ゲームに組みこんで使うだけにすること。
 */

/** BGM を切りかえる場面 */
export type BgmScene = 'title' | 'town' | 'dungeon' | 'battle' | 'boss' | 'lastBoss' | 'ending';

export interface BgmTrack {
  file: string;
  title: string;
}

/** 使っている曲（魔王魂の曲名とファイル名） */
export const TRACKS = {
  newWorld: { file: 'maou_bgm_fantasy06.mp3', title: '新世界へ' },
  peacefulHill: { file: 'maou_bgm_fantasy14.mp3', title: 'やすらぎの丘' },
  deepSun: { file: 'maou_bgm_fantasy07.mp3', title: '深層で見た太陽' },
  battleStorm: { file: 'maou_bgm_fantasy15.mp3', title: '駆け抜ける戦場の嵐' },
  shiver: { file: 'maou_bgm_fantasy04.mp3', title: '戦慄の旋律' },
} as const satisfies Record<string, BgmTrack>;

export type TrackId = keyof typeof TRACKS;

/** 場面ごとに流す曲。曲を足したら、ここを書きかえる */
export const SCENE_TRACKS: Record<BgmScene, TrackId> = {
  title: 'newWorld',
  town: 'peacefulHill',
  dungeon: 'deepSun',
  battle: 'battleStorm',
  boss: 'shiver',
  lastBoss: 'shiver',
  ending: 'newWorld',
};

const FADE_IN_MS = 700;
const FADE_OUT_MS = 450;
const FADE_STEP_MS = 30;

/**
 * BGM プレイヤー。play(場面) を呼ぶと、ちがう曲ならフェードして切りかえる。
 * 同じ曲の場面どうし（町 → お店など）では止めずに流しつづける。
 */
export class Bgm {
  private enabled = true;
  /** 設定の音量（0〜1） */
  private level = 0.5;
  private scene: BgmScene | null = null;
  private audio: HTMLAudioElement | null = null;
  private currentFile: string | null = null;
  private readonly fades = new Map<HTMLAudioElement, number>();

  constructor(private readonly baseUrl: string) {
    if (typeof document !== 'undefined') {
      // タブが見えていないあいだは止める（バトルも止まるので）
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.audio?.pause();
        else this.resume();
      });
    }
  }

  /** いまの場面の曲名（設定画面などで表示する） */
  get nowPlaying(): BgmTrack | null {
    return this.scene && this.enabled ? TRACKS[SCENE_TRACKS[this.scene]] : null;
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    this.apply();
  }

  /** 音量（0〜1） */
  setVolume(level: number) {
    this.level = Math.max(0, Math.min(1, level));
    if (this.audio && !this.fades.has(this.audio)) this.audio.volume = this.target();
  }

  /** 場面の曲を流す（null で止める） */
  play(scene: BgmScene | null) {
    this.scene = scene;
    this.apply();
  }

  stop() {
    this.play(null);
  }

  /** ブラウザの自動再生制限のため、キー操作やクリックのときに呼ぶ */
  unlock() {
    this.resume();
  }

  /** 人の耳に自然に聞こえるよう、音量は 2 乗でかける */
  private target(): number {
    return this.level * this.level;
  }

  private apply() {
    const file = this.enabled && this.scene ? TRACKS[SCENE_TRACKS[this.scene]].file : null;
    if (file === this.currentFile) {
      this.resume();
      return;
    }
    if (this.audio) this.fadeOut(this.audio);
    this.audio = null;
    this.currentFile = file;
    if (!file) return;
    const a = new Audio(`${this.baseUrl}bgm/${file}`);
    a.loop = true;
    a.preload = 'auto';
    a.volume = 0;
    this.audio = a;
    this.resume();
  }

  private resume() {
    const a = this.audio;
    if (!a || !this.enabled || !a.paused) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    a.play().then(
      () => this.fade(a, this.target(), FADE_IN_MS),
      () => {
        // まだ一度もキーを押していないなど、自動再生が許されていないときは unlock() を待つ
      },
    );
  }

  private fadeOut(a: HTMLAudioElement) {
    this.fade(a, 0, FADE_OUT_MS, () => {
      a.pause();
      a.removeAttribute('src');
      a.load(); // 読みこみを止めてメモリを返す
    });
  }

  private fade(a: HTMLAudioElement, to: number, ms: number, done?: () => void) {
    const old = this.fades.get(a);
    if (old !== undefined) clearInterval(old);
    const from = a.volume;
    const steps = Math.max(1, Math.round(ms / FADE_STEP_MS));
    let i = 0;
    const id = window.setInterval(() => {
      i++;
      a.volume = Math.max(0, Math.min(1, from + ((to - from) * i) / steps));
      if (i >= steps) {
        clearInterval(id);
        this.fades.delete(a);
        done?.();
      }
    }, FADE_STEP_MS);
    this.fades.set(a, id);
  }
}
