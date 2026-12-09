/** 装備データ（武器屋・防具屋で売る） */
export interface EquipmentDef {
  id: string;
  name: string;
  emoji: string;
  kind: 'weapon' | 'armor';
  /** 攻撃力の上乗せ（武器） */
  atk: number;
  /** 防御力の上乗せ（防具） */
  def: number;
  price: number;
  description: string;
}

export const WEAPONS: EquipmentDef[] = [
  { id: 'stick', name: '木の棒', emoji: '🪵', kind: 'weapon', atk: 2, def: 0, price: 0, description: 'そのへんで拾った、ただの棒。' },
  { id: 'bronze_dagger', name: 'ブロンズダガー', emoji: '🔪', kind: 'weapon', atk: 6, def: 0, price: 60, description: '軽くてあつかいやすい短剣。' },
  { id: 'traveler_sword', name: '旅人の剣', emoji: '🗡️', kind: 'weapon', atk: 11, def: 0, price: 180, description: '多くの旅人が使ってきた、たよれる剣。' },
  { id: 'silver_rapier', name: '銀のレイピア', emoji: '🤺', kind: 'weapon', atk: 17, def: 0, price: 400, description: '細く鋭い銀の剣。すばやく突ける。' },
  { id: 'crimson_blade', name: '紅蓮の大剣', emoji: '🔥', kind: 'weapon', atk: 25, def: 0, price: 800, description: '炎のように赤くかがやく大剣。' },
  { id: 'stardust_sword', name: '星くずの剣', emoji: '✨', kind: 'weapon', atk: 35, def: 0, price: 1500, description: '夜空の星を打ちきたえたという伝説の剣。' },
];

export const ARMORS: EquipmentDef[] = [
  { id: 'cloth', name: '布の服', emoji: '👕', kind: 'armor', atk: 0, def: 1, price: 0, description: 'ふだん着。ないよりはまし。' },
  { id: 'leather_vest', name: '革の胸当て', emoji: '🦺', kind: 'armor', atk: 0, def: 4, price: 50, description: 'じょうぶな革でできた胸当て。' },
  { id: 'chainmail', name: '鉄のチェインメイル', emoji: '⛓️', kind: 'armor', atk: 0, def: 8, price: 160, description: '鉄の輪をあみこんだ鎧。' },
  { id: 'knight_armor', name: '騎士の鎧', emoji: '🛡️', kind: 'armor', atk: 0, def: 13, price: 360, description: '王国の騎士が身につける鎧。' },
  { id: 'dragonscale', name: '竜鱗の鎧', emoji: '🐲', kind: 'armor', atk: 0, def: 19, price: 720, description: '竜のうろこで作られた、熱に強い鎧。' },
  { id: 'moonlight_robe', name: '月光の衣', emoji: '🌙', kind: 'armor', atk: 0, def: 26, price: 1400, description: '月の光を織りこんだ、ふしぎな衣。' },
];

export const ALL_EQUIPMENT: EquipmentDef[] = [...WEAPONS, ...ARMORS];

export const STARTING_WEAPON = 'stick';
export const STARTING_ARMOR = 'cloth';

export function getEquipment(id: string): EquipmentDef {
  const e = ALL_EQUIPMENT.find((x) => x.id === id);
  if (!e) throw new Error(`装備が見つかりません: ${id}`);
  return e;
}
