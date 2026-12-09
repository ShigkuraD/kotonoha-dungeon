/** プレイヤーの成長（レベル・経験値・能力値・装備・持ち物） */
import { getEquipment, STARTING_ARMOR, STARTING_WEAPON } from '../data/equipment';

export interface PlayerData {
  level: number;
  /** 次のレベルまでにためた経験値 */
  exp: number;
  hp: number;
  mp: number;
  gold: number;
  /** クリアした一番深い階（0 = まだ） */
  clearedFloor: number;
  weaponId: string;
  armorId: string;
  /** 持っている装備の id */
  ownedEquipment: string[];
  /** 道具の id → 個数 */
  items: Record<string, number>;
}

export interface Stats {
  maxHp: number;
  maxMp: number;
  atk: number;
  def: number;
}

export const MAX_LEVEL = 50;

export function newPlayer(): PlayerData {
  const s = baseStats(1);
  return {
    level: 1,
    exp: 0,
    hp: s.maxHp,
    mp: s.maxMp,
    gold: 30,
    clearedFloor: 0,
    weaponId: STARTING_WEAPON,
    armorId: STARTING_ARMOR,
    ownedEquipment: [STARTING_WEAPON, STARTING_ARMOR],
    items: { herb: 3 },
  };
}

/** レベルごとの基本能力値 */
export function baseStats(level: number): Stats {
  const l = level - 1;
  return {
    maxHp: 40 + l * 12,
    maxMp: 10 + l * 3,
    atk: 8 + l * 3,
    def: 3 + l * 2,
  };
}

/** 装備の補正を足した能力値 */
export function playerStats(p: PlayerData): Stats {
  const s = baseStats(p.level);
  const weapon = getEquipment(p.weaponId);
  const armor = getEquipment(p.armorId);
  return {
    maxHp: s.maxHp,
    maxMp: s.maxMp,
    atk: s.atk + weapon.atk + armor.atk,
    def: s.def + weapon.def + armor.def,
  };
}

/** 次のレベルまでに必要な経験値 */
export function expToNext(level: number): number {
  return Math.round(8 * Math.pow(level, 1.5));
}

export interface LevelUp {
  level: number;
  before: Stats;
  after: Stats;
}

/** 経験値を足す。レベルが上がったら HP/MP も上がった分だけ回復する */
export function gainExp(p: PlayerData, amount: number): LevelUp[] {
  const ups: LevelUp[] = [];
  p.exp += amount;
  while (p.level < MAX_LEVEL && p.exp >= expToNext(p.level)) {
    const before = playerStats(p);
    p.exp -= expToNext(p.level);
    p.level++;
    const after = playerStats(p);
    p.hp = Math.min(after.maxHp, p.hp + (after.maxHp - before.maxHp));
    p.mp = Math.min(after.maxMp, p.mp + (after.maxMp - before.maxMp));
    ups.push({ level: p.level, before, after });
  }
  if (p.level >= MAX_LEVEL) p.exp = 0;
  return ups;
}

/** HP・MP を全回復する */
export function fullHeal(p: PlayerData) {
  const s = playerStats(p);
  p.hp = s.maxHp;
  p.mp = s.maxMp;
}

/** ゲームオーバーのとき：所持金が半分になり、HP/MP は回復して町へ */
export function applyGameOver(p: PlayerData) {
  p.gold = Math.floor(p.gold / 2);
  fullHeal(p);
}
