/** バトルの計算式。数値の調整はここだけで行えるようにまとめている */

/** ノーミスで打ち切ったときのダメージ倍率 */
export const CRITICAL_MULTIPLIER = 1.5;

/** 文字数による補正：長いお題ほどダメージが大きい（かな4文字で約1.1倍、20文字で約4.3倍） */
export function lengthFactor(kanaLength: number): number {
  return 0.3 + kanaLength * 0.2;
}

/** コンボ（連続正解キー数）による補正：100コンボで最大1.5倍 */
export function comboMultiplier(combo: number): number {
  return 1 + Math.min(Math.max(combo, 0), 100) * 0.005;
}

export interface AttackParams {
  atk: number;
  kanaLength: number;
  critical: boolean;
  combo: number;
  enemyDef: number;
  /** 呪文などの威力倍率 */
  power?: number;
  /** 防御力を無視するか（まほう） */
  ignoreDef?: boolean;
  /** 0〜1 の乱数。ダメージに ±10% のぶれを出す */
  variance: number;
}

/** プレイヤーの攻撃ダメージ = 攻撃力 × 文字数補正 × ボーナス（クリティカル・コンボ・威力） − 敵の防御力 */
export function attackDamage(p: AttackParams): number {
  const bonus = (p.critical ? CRITICAL_MULTIPLIER : 1) * comboMultiplier(p.combo) * (p.power ?? 1);
  const raw = p.atk * lengthFactor(p.kanaLength) * bonus * (0.9 + 0.2 * p.variance);
  const def = p.ignoreDef ? 0 : p.enemyDef;
  return Math.max(1, Math.round(raw - def));
}

/** 敵の攻撃ダメージ = 敵の攻撃力 − プレイヤーの防御力 × 0.5（最低1） */
export function enemyDamage(enemyAtk: number, playerDef: number, variance: number): number {
  return Math.max(1, Math.round(enemyAtk * (0.9 + 0.2 * variance) - playerDef * 0.5));
}
