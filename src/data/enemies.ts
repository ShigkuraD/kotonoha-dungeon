import type { EnemyDef } from './types';

/**
 * 敵データ。名前・見た目はすべてこのゲームのオリジナル。
 * attackInterval は「ふつう」難易度で攻撃ゲージが満タンになるまでの秒数。
 * 数値は src/game/balance.test.ts のシミュレーションで確かめながら調整している。
 */
export const ENEMIES: EnemyDef[] = [
  // ---- 1階 ささやきの森 ----
  { id: 'pokodake', name: 'ポコダケ', emoji: '🍄', maxHp: 30, atk: 8, def: 0, exp: 5, gold: 7, attackInterval: 6.5, topicLevels: [1] },
  { id: 'mogurimushi', name: 'モグリムシ', emoji: '🐛', maxHp: 34, atk: 8, def: 1, exp: 6, gold: 8, attackInterval: 6, topicLevels: [1] },
  { id: 'kajirinezumi', name: 'カジリネズミ', emoji: '🐀', maxHp: 26, atk: 10, def: 0, exp: 6, gold: 9, attackInterval: 5, topicLevels: [1] },
  {
    id: 'donboku', name: '古木の番人ドンボク', emoji: '🌳', maxHp: 110, atk: 12, def: 2, exp: 40, gold: 80,
    attackInterval: 7.5, topicLevels: [1, 2], boss: true, intro: '森をあらす者は、根っこでつつんでやろう…',
  },

  // ---- 2階 しずくの洞くつ ----
  { id: 'tsurarakoumori', name: 'ツララコウモリ', emoji: '🦇', maxHp: 80, atk: 12, def: 3, exp: 14, gold: 18, attackInterval: 6.5, topicLevels: [2] },
  { id: 'dorogaeru', name: 'ドロガエル', emoji: '🐸', maxHp: 95, atk: 12, def: 4, exp: 15, gold: 19, attackInterval: 7, topicLevels: [2] },
  { id: 'gachigani', name: 'ガチガニ', emoji: '🦀', maxHp: 100, atk: 13, def: 8, exp: 17, gold: 22, attackInterval: 7.5, topicLevels: [2] },
  { id: 'mizutamarin', name: 'ミズタマリン', emoji: '💧', maxHp: 75, atk: 14, def: 2, exp: 14, gold: 20, attackInterval: 6, topicLevels: [2] },
  {
    id: 'octopunch', name: '洞くつの主オクトパンチ', emoji: '🐙', maxHp: 320, atk: 16, def: 6, exp: 90, gold: 200,
    attackInterval: 9.5, topicLevels: [2, 3], boss: true, intro: '八本の腕で、まとめてお相手しよう！',
  },

  // ---- 3階 わすれられた遺跡 ----
  { id: 'katakatahone', name: 'カタカタホネ', emoji: '💀', maxHp: 180, atk: 18, def: 8, exp: 26, gold: 32, attackInterval: 8, topicLevels: [2, 3] },
  { id: 'fuwarin', name: 'フワリン', emoji: '👻', maxHp: 150, atk: 19, def: 4, exp: 25, gold: 30, attackInterval: 7.5, topicLevels: [2, 3] },
  { id: 'ishiatama', name: 'イシアタマ', emoji: '🗿', maxHp: 240, atk: 18, def: 16, exp: 30, gold: 38, attackInterval: 9, topicLevels: [3] },
  { id: 'sunahebi', name: 'スナヘビ', emoji: '🐍', maxHp: 170, atk: 20, def: 6, exp: 27, gold: 34, attackInterval: 7, topicLevels: [2, 3] },
  {
    id: 'sasorion', name: '遺跡の守護者サソリオン', emoji: '🦂', maxHp: 600, atk: 23, def: 12, exp: 170, gold: 350,
    attackInterval: 10, topicLevels: [3], boss: true, intro: 'ここから先へは、一歩も通さぬ。',
  },

  // ---- 4階 ほのおの火山 ----
  { id: 'hinokon', name: 'ヒノコン', emoji: '🔥', maxHp: 290, atk: 24, def: 10, exp: 42, gold: 52, attackInterval: 9, topicLevels: [3] },
  { id: 'magumatokage', name: 'マグマトカゲ', emoji: '🦎', maxHp: 330, atk: 25, def: 14, exp: 45, gold: 56, attackInterval: 9.5, topicLevels: [3] },
  { id: 'atsuatsuinoshishi', name: 'アツアツイノシシ', emoji: '🐗', maxHp: 310, atk: 27, def: 12, exp: 46, gold: 58, attackInterval: 8.5, topicLevels: [3] },
  {
    id: 'volcadora', name: '炎竜ボルカドラ', emoji: '🐉', maxHp: 1100, atk: 30, def: 18, exp: 280, gold: 550,
    attackInterval: 12, topicLevels: [3, 4], boss: true, intro: 'わが炎で、灰になるがいい！',
  },

  // ---- 5階 やみの城 ----
  { id: 'yamifukurou', name: 'ヤミフクロウ', emoji: '🦉', maxHp: 540, atk: 32, def: 16, exp: 64, gold: 72, attackInterval: 12, topicLevels: [3, 4] },
  { id: 'karapponaito', name: 'カラッポナイト', emoji: '🛡️', maxHp: 650, atk: 33, def: 26, exp: 72, gold: 80, attackInterval: 13, topicLevels: [4] },
  { id: 'yozoramadoushi', name: 'ヨゾラまどうし', emoji: '🧙', maxHp: 520, atk: 35, def: 14, exp: 68, gold: 76, attackInterval: 11.5, topicLevels: [3, 4] },
  { id: 'koakuma', name: 'コアクマ', emoji: '😈', maxHp: 560, atk: 33, def: 18, exp: 66, gold: 78, attackInterval: 12, topicLevels: [3, 4] },
  {
    id: 'nocturve', name: 'やみの王ノクターヴ', emoji: '👹', maxHp: 2200, atk: 38, def: 22, exp: 0, gold: 0,
    attackInterval: 14, topicLevels: [4], boss: true, intro: 'ことのはの力など、闇の前では無力だ…！',
  },
];

export function getEnemy(id: string): EnemyDef {
  const e = ENEMIES.find((x) => x.id === id);
  if (!e) throw new Error(`敵が見つかりません: ${id}`);
  return e;
}
