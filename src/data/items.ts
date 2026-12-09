/** 道具データ（道具屋で売る） */
export type ItemEffect =
  | { type: 'healHp'; amount: number }
  | { type: 'healHpFull' }
  | { type: 'healMp'; amount: number }
  | { type: 'damage'; amount: number }
  | { type: 'escape' };

export interface ItemDef {
  id: string;
  name: string;
  emoji: string;
  price: number;
  description: string;
  effect: ItemEffect;
}

export const ITEMS: ItemDef[] = [
  { id: 'herb', name: '薬草', emoji: '🌿', price: 10, description: 'HPを 40 回復する。', effect: { type: 'healHp', amount: 40 } },
  { id: 'vital_fruit', name: '元気の実', emoji: '🍎', price: 40, description: 'HPを 120 回復する。', effect: { type: 'healHp', amount: 120 } },
  { id: 'life_drop', name: '命のしずく', emoji: '💖', price: 150, description: 'HPを ぜんぶ回復する。', effect: { type: 'healHpFull' } },
  { id: 'magic_water', name: '魔力の水', emoji: '🧪', price: 25, description: 'MPを 15 回復する。', effect: { type: 'healMp', amount: 15 } },
  { id: 'spirit_water', name: '精霊の水', emoji: '🔮', price: 90, description: 'MPを 50 回復する。', effect: { type: 'healMp', amount: 50 } },
  { id: 'blast_seed', name: '爆裂の種', emoji: '💣', price: 30, description: 'バトル中に使うと、敵に 80 のダメージ。', effect: { type: 'damage', amount: 80 } },
  { id: 'smoke_ball', name: 'けむり玉', emoji: '💨', price: 15, description: 'バトル中に使うと、かならず逃げられる（ボスには効かない）。', effect: { type: 'escape' } },
];

/** 道具の最大所持数 */
export const MAX_ITEM_COUNT = 99;

export function getItem(id: string): ItemDef {
  const e = ITEMS.find((x) => x.id === id);
  if (!e) throw new Error(`道具が見つかりません: ${id}`);
  return e;
}

/** 町やダンジョンの通路（バトルの外）で使える道具か */
export function usableOutsideBattle(item: ItemDef): boolean {
  return item.effect.type === 'healHp' || item.effect.type === 'healHpFull' || item.effect.type === 'healMp';
}
