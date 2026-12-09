/** 設定（効果音・BGM・文字の表示・ローマ字ガイド・難易度）。セーブデータとは別に保存する */

export type Difficulty = 'easy' | 'normal' | 'hard';

/** お題の出し方：漢字とよみ ／ 漢字だけ ／ ひらがなだけ */
export type TopicDisplay = 'both' | 'kanji' | 'kana';

export interface Settings {
  sound: boolean;
  /** 効果音の音量（0〜100、10 きざみ） */
  soundVolume: number;
  /** BGM を流すか */
  music: boolean;
  /** BGM の音量（0〜100、10 きざみ） */
  musicVolume: number;
  /** 画面の文字を漢字にするか（false ならひらがな多め） */
  kanji: boolean;
  /** お題の出し方 */
  topicDisplay: TopicDisplay;
  showGuide: boolean;
  difficulty: Difficulty;
}

/** 難易度ごとの敵の攻撃速度 */
export const DIFFICULTY_SPEED: Record<Difficulty, number> = {
  easy: 0.7,
  normal: 1,
  hard: 1.4,
};

export const DIFFICULTY_NAMES: Record<Difficulty, string> = {
  easy: 'やさしい',
  normal: 'ふつう',
  hard: 'むずかしい',
};

export const TOPIC_DISPLAY_NAMES: Record<TopicDisplay, string> = {
  both: '漢字とよみ',
  kanji: '漢字だけ',
  kana: 'ひらがなだけ',
};

export const SETTINGS_KEY = 'kotonoha-dungeon/settings';

export function defaultSettings(): Settings {
  return {
    sound: true,
    soundVolume: 70,
    music: true,
    musicVolume: 50,
    kanji: false,
    topicDisplay: 'both',
    showGuide: true,
    difficulty: 'normal',
  };
}

export function loadSettings(storage: Pick<Storage, 'getItem'>): Settings {
  const base = defaultSettings();
  try {
    const raw = storage.getItem(SETTINGS_KEY);
    if (!raw) return base;
    const v = JSON.parse(raw) as Partial<Settings>;
    return {
      sound: typeof v.sound === 'boolean' ? v.sound : base.sound,
      soundVolume: normalizeVolume(v.soundVolume, base.soundVolume),
      music: typeof v.music === 'boolean' ? v.music : base.music,
      musicVolume: normalizeVolume(v.musicVolume, base.musicVolume),
      kanji: typeof v.kanji === 'boolean' ? v.kanji : base.kanji,
      topicDisplay: v.topicDisplay && v.topicDisplay in TOPIC_DISPLAY_NAMES ? v.topicDisplay : base.topicDisplay,
      showGuide: typeof v.showGuide === 'boolean' ? v.showGuide : base.showGuide,
      difficulty: v.difficulty && v.difficulty in DIFFICULTY_SPEED ? v.difficulty : base.difficulty,
    };
  } catch {
    return base;
  }
}

/** 音量を 0〜100 の 10 きざみにそろえる（おかしな値ならふつうの値にする） */
export function normalizeVolume(v: unknown, fallback: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.max(0, Math.min(100, Math.round(v / 10) * 10));
}

export function saveSettings(storage: Pick<Storage, 'setItem'>, s: Settings) {
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // 保存できない環境（プライベートブラウズなど）では何もしない
  }
}
