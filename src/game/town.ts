/** 町でできること（買い物・宿屋・道具の使用）のロジック */
import { getEquipment } from '../data/equipment';
import { getItem, MAX_ITEM_COUNT, usableOutsideBattle, type ItemEffect } from '../data/items';
import { fullHeal, playerStats, type PlayerData } from './player';

export type BuyResult = 'ok' | 'equipped' | 'notEnoughGold' | 'full';

/** 装備を買う（持っていれば装備しなおすだけ）。買ったらすぐ装備する */
export function buyEquipment(p: PlayerData, id: string): BuyResult {
  const eq = getEquipment(id);
  if (p.ownedEquipment.includes(id)) {
    equip(p, id);
    return 'equipped';
  }
  if (p.gold < eq.price) return 'notEnoughGold';
  p.gold -= eq.price;
  p.ownedEquipment.push(id);
  equip(p, id);
  return 'ok';
}

export function equip(p: PlayerData, id: string) {
  const eq = getEquipment(id);
  if (!p.ownedEquipment.includes(id)) throw new Error(`持っていない装備です: ${id}`);
  if (eq.kind === 'weapon') p.weaponId = id;
  else p.armorId = id;
}

/** 道具を買う（quantity こ まとめて） */
export function buyItem(p: PlayerData, id: string, quantity = 1): BuyResult {
  const item = getItem(id);
  const n = Math.max(1, Math.floor(quantity));
  const count = p.items[id] ?? 0;
  if (count + n > MAX_ITEM_COUNT) return 'full';
  if (p.gold < item.price * n) return 'notEnoughGold';
  p.gold -= item.price * n;
  p.items[id] = count + n;
  return 'ok';
}

/** いまのゴールドと持ち物で、その道具を最大いくつ買えるか */
export function maxBuyable(p: PlayerData, id: string): number {
  const item = getItem(id);
  const room = MAX_ITEM_COUNT - (p.items[id] ?? 0);
  const affordable = item.price > 0 ? Math.floor(p.gold / item.price) : room;
  return Math.max(0, Math.min(room, affordable));
}

/** 宿屋の料金（レベルが上がると少し高くなる） */
export function innPrice(p: PlayerData): number {
  return 8 + p.level * 4;
}

export type InnResult = 'ok' | 'notEnoughGold' | 'alreadyFull';

export function stayAtInn(p: PlayerData): InnResult {
  const s = playerStats(p);
  if (p.hp >= s.maxHp && p.mp >= s.maxMp) return 'alreadyFull';
  const price = innPrice(p);
  if (p.gold < price) return 'notEnoughGold';
  p.gold -= price;
  fullHeal(p);
  return 'ok';
}

export interface HealTarget {
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
}

/** 回復系の効果をかける。実際に回復した量を返す */
export function applyHeal(t: HealTarget, effect: ItemEffect): { hp: number; mp: number } {
  const hp0 = t.hp;
  const mp0 = t.mp;
  if (effect.type === 'healHp') t.hp = Math.min(t.maxHp, t.hp + effect.amount);
  if (effect.type === 'healHpFull') t.hp = t.maxHp;
  if (effect.type === 'healMp') t.mp = Math.min(t.maxMp, t.mp + effect.amount);
  return { hp: t.hp - hp0, mp: t.mp - mp0 };
}

/** バトルの外で道具を使う（回復系のみ） */
export function useItemOutside(p: PlayerData, id: string): { hp: number; mp: number } | null {
  const item = getItem(id);
  if (!usableOutsideBattle(item) || !(p.items[id] > 0)) return null;
  const s = playerStats(p);
  const target = { hp: p.hp, mp: p.mp, maxHp: s.maxHp, maxMp: s.maxMp };
  const healed = applyHeal(target, item.effect);
  if (healed.hp === 0 && healed.mp === 0) return null; // むだ使いしない
  p.hp = target.hp;
  p.mp = target.mp;
  consumeItem(p.items, id);
  return healed;
}

/** 道具を1つ減らす（0個になったら消す） */
export function consumeItem(bag: Record<string, number>, id: string) {
  bag[id] = (bag[id] ?? 0) - 1;
  if (bag[id] <= 0) delete bag[id];
}
