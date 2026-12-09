/** データ定義の型。src/data/ のファイルを足すだけで中身を増やせるようにしている */

/** お題の難易度（1: 短い単語 → 2: 長めの単語 → 3: 慣用句・短い文 → 4: 長い文） */
export type TopicLevel = 1 | 2 | 3 | 4;

export interface Topic {
  /** 表示テキスト（漢字かな混じり） */
  text: string;
  /** よみ（ひらがな）。ローマ字判定はこちらで行う */
  yomi: string;
}

export interface EnemyDef {
  id: string;
  name: string;
  emoji: string;
  maxHp: number;
  atk: number;
  def: number;
  exp: number;
  gold: number;
  /** 攻撃ゲージが満タンになるまでの秒数（ふつう難易度） */
  attackInterval: number;
  /** 出題するお題の難易度 */
  topicLevels: TopicLevel[];
  /** ボスかどうか */
  boss?: boolean;
  /** 出現時のひとこと */
  intro?: string;
}
