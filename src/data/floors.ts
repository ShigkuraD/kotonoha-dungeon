/** ダンジョンの階層データ */
export interface FloorDef {
  /** 1から始まる階の番号 */
  floor: number;
  name: string;
  emoji: string;
  description: string;
  /** ふつうの敵（この中からランダムに出る） */
  enemies: string[];
  /** ボス */
  boss: string;
  /** ボスの前に戦う回数 */
  battles: number;
  /** 背景の色（CSSのグラデーション） */
  background: string;
}

export const FLOORS: FloorDef[] = [
  {
    floor: 1,
    name: 'ささやきの森',
    emoji: '🌲',
    description: '木々がひそひそ話をする、はじまりの森。',
    enemies: ['pokodake', 'mogurimushi', 'kajirinezumi'],
    boss: 'donboku',
    battles: 3,
    background: 'linear-gradient(180deg, #16301f 0%, #12101f 70%)',
  },
  {
    floor: 2,
    name: 'しずくの洞くつ',
    emoji: '💧',
    description: 'ぽたり、ぽたり。冷たい水音がひびく洞くつ。',
    enemies: ['tsurarakoumori', 'dorogaeru', 'gachigani', 'mizutamarin'],
    boss: 'octopunch',
    battles: 3,
    background: 'linear-gradient(180deg, #122a3d 0%, #12101f 70%)',
  },
  {
    floor: 3,
    name: 'わすれられた遺跡',
    emoji: '🏛️',
    description: '古代文字がきざまれた、砂まみれの遺跡。',
    enemies: ['katakatahone', 'fuwarin', 'ishiatama', 'sunahebi'],
    boss: 'sasorion',
    battles: 4,
    background: 'linear-gradient(180deg, #3a2f1a 0%, #12101f 70%)',
  },
  {
    floor: 4,
    name: 'ほのおの火山',
    emoji: '🌋',
    description: '足もとから熱気がふきあがる、燃える山。',
    enemies: ['hinokon', 'magumatokage', 'atsuatsuinoshishi'],
    boss: 'volcadora',
    battles: 4,
    background: 'linear-gradient(180deg, #3d1616 0%, #12101f 70%)',
  },
  {
    floor: 5,
    name: 'やみの城',
    emoji: '🏰',
    description: 'ことばを奪う王が住む、最後の城。',
    enemies: ['yamifukurou', 'karapponaito', 'yozoramadoushi', 'koakuma'],
    boss: 'nocturve',
    battles: 4,
    background: 'linear-gradient(180deg, #24123d 0%, #0a0814 70%)',
  },
];

export const LAST_FLOOR = FLOORS.length;

export function getFloor(floor: number): FloorDef {
  const f = FLOORS.find((x) => x.floor === floor);
  if (!f) throw new Error(`階層が見つかりません: ${floor}`);
  return f;
}
