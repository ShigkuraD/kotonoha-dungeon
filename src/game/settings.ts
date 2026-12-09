/** 設定（効果音・ローマ字ガイド・難易度）。セーブデータとは別に保存する */

export type Difficulty = 'easy' | 'normal' | 'hard';

export interface Settings {
  sound: boolean;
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

export const SETTINGS_KEY = 'kotonoha-dungeon/settings';

export function defaultSettings(): Settings {
  return { sound: true, showGuide: true, difficulty: 'normal' };
}

export function loadSettings(storage: Pick<Storage, 'getItem'>): Settings {
  const base = defaultSettings();
  try {
    const raw = storage.getItem(SETTINGS_KEY);
    if (!raw) return base;
    const v = JSON.parse(raw) as Partial<Settings>;
    return {
      sound: typeof v.sound === 'boolean' ? v.sound : base.sound,
      showGuide: typeof v.showGuide === 'boolean' ? v.showGuide : base.showGuide,
      difficulty: v.difficulty && v.difficulty in DIFFICULTY_SPEED ? v.difficulty : base.difficulty,
    };
  } catch {
    return base;
  }
}

export function saveSettings(storage: Pick<Storage, 'setItem'>, s: Settings) {
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // 保存できない環境（プライベートブラウズなど）では何もしない
  }
}
