/** タイピングの統計（KPM・正確率・苦手キー） */

export interface TypingStatsData {
  /** 正しく打ったキーの数 */
  correct: number;
  /** ミスタイプの数 */
  misses: number;
  /** キーごとのミス回数（打つべきだったキー → 回数） */
  missKeys: Record<string, number>;
  /** 打っていた時間（ミリ秒） */
  typingMs: number;
  maxCombo: number;
}

export function emptyStats(): TypingStatsData {
  return { correct: 0, misses: 0, missKeys: {}, typingMs: 0, maxCombo: 0 };
}

/** 総打鍵数（正解 + ミス） */
export function totalKeys(s: TypingStatsData): number {
  return s.correct + s.misses;
}

/** 正確率（0〜100）。まだ打っていなければ 100 */
export function accuracy(s: TypingStatsData): number {
  const total = totalKeys(s);
  return total === 0 ? 100 : (s.correct / total) * 100;
}

/** 1分あたりの正しい打鍵数 */
export function kpm(s: TypingStatsData): number {
  if (s.typingMs <= 0) return 0;
  return s.correct / (s.typingMs / 60000);
}

/** ミスの多いキー（多い順） */
export function weakKeys(s: TypingStatsData, limit = 5): { key: string; count: number }[] {
  return Object.entries(s.missKeys)
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))
    .slice(0, limit);
}

/** total に session を足しこむ */
export function mergeStats(total: TypingStatsData, add: TypingStatsData) {
  total.correct += add.correct;
  total.misses += add.misses;
  total.typingMs += add.typingMs;
  total.maxCombo = Math.max(total.maxCombo, add.maxCombo);
  for (const [k, v] of Object.entries(add.missKeys)) total.missKeys[k] = (total.missKeys[k] ?? 0) + v;
}

/** 見せるときのキー名（スペースなど見えない文字を言葉にする） */
export function keyLabel(key: string): string {
  if (key === ' ') return 'Space';
  return key.toUpperCase();
}

/**
 * 1回のバトルぶんの記録係。
 * 打っていた時間は「最初のキーから」数え、5秒以上手が止まったぶんは数えない（メニュー操作などのため）。
 */
export class TypingSession {
  readonly data: TypingStatsData = emptyStats();
  private lastKeyAt: number | null = null;
  static readonly IDLE_LIMIT_MS = 5000;

  constructor(private readonly now: () => number = () => performance.now()) {}

  correct(combo: number) {
    this.stamp();
    this.data.correct++;
    this.data.maxCombo = Math.max(this.data.maxCombo, combo);
  }

  miss(expectedKey: string) {
    this.stamp();
    this.data.misses++;
    if (expectedKey) this.data.missKeys[expectedKey] = (this.data.missKeys[expectedKey] ?? 0) + 1;
  }

  /** 表示用：いまの KPM（最後のキーから今までの時間も少しだけ含める） */
  liveKpm(): number {
    return kpm(this.data);
  }

  private stamp() {
    const t = this.now();
    if (this.lastKeyAt !== null) {
      this.data.typingMs += Math.min(t - this.lastKeyAt, TypingSession.IDLE_LIMIT_MS);
    }
    this.lastKeyAt = t;
  }
}
