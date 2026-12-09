import type { Topic } from './types';

/** まほうデータ。呪文（incantation）を打ち切ると発動する */
export type SpellEffect =
  /** 攻撃：通常攻撃の式に power 倍をかけ、敵の防御力を無視する */
  | { type: 'attack'; power: number }
  /** 回復：最大HPの ratio 倍を回復する */
  | { type: 'heal'; ratio: number };

export interface SpellDef {
  id: string;
  name: string;
  emoji: string;
  mp: number;
  /** おぼえるレベル */
  learnLevel: number;
  incantation: Topic;
  effect: SpellEffect;
  description: string;
}

export const SPELLS: SpellDef[] = [
  {
    id: 'fireball',
    name: 'ほのおのたま',
    emoji: '🔥',
    mp: 4,
    learnLevel: 1,
    incantation: { text: '燃えあがれ、小さき炎よ！', yomi: 'もえあがれ、ちいさきほのおよ！' },
    effect: { type: 'attack', power: 1.6 },
    description: '炎の玉をぶつける。防御を無視して大ダメージ。',
  },
  {
    id: 'healing_light',
    name: 'いやしのひかり',
    emoji: '💚',
    mp: 6,
    learnLevel: 3,
    incantation: { text: 'やさしき光よ、この傷をいやしたまえ。', yomi: 'やさしきひかりよ、このきずをいやしたまえ。' },
    effect: { type: 'heal', ratio: 0.5 },
    description: 'HPを最大HPの半分だけ回復する。',
  },
  {
    id: 'ice_blade',
    name: 'こおりのやいば',
    emoji: '❄️',
    mp: 9,
    learnLevel: 6,
    incantation: { text: '凍てつく風よ、鋭い刃となりて敵を切りさけ！', yomi: 'いてつくかぜよ、するどいやいばとなりててきをきりさけ！' },
    effect: { type: 'attack', power: 2.0 },
    description: '氷の刃で切りさく。ほのおのたまより強力。',
  },
  {
    id: 'thunder_spear',
    name: 'いかずちのやり',
    emoji: '⚡',
    mp: 14,
    learnLevel: 10,
    incantation: { text: '天をさく雷よ、我が声にこたえて降りそそげ！', yomi: 'てんをさくいかずちよ、わがこえにこたえてふりそそげ！' },
    effect: { type: 'attack', power: 2.6 },
    description: '天からの雷をおとす、さいきょうの攻撃まほう。',
  },
  {
    id: 'earth_blessing',
    name: 'だいちのめぐみ',
    emoji: '🌳',
    mp: 16,
    learnLevel: 12,
    incantation: { text: '大地の恵みよ、命の泉となりて我らを満たせ。', yomi: 'だいちのめぐみよ、いのちのいずみとなりてわれらをみたせ。' },
    effect: { type: 'heal', ratio: 1 },
    description: 'HPをぜんぶ回復する。',
  },
];

/** そのレベルで使えるまほう */
export function spellsForLevel(level: number): SpellDef[] {
  return SPELLS.filter((s) => s.learnLevel <= level);
}
