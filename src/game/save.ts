/** セーブ・ロード（localStorage） */
import { getEquipment } from '../data/equipment';
import { ITEMS } from '../data/items';
import { LAST_FLOOR } from '../data/floors';
import { MAX_LEVEL, newPlayer, playerStats, type PlayerData } from './player';
import { emptyStats, type TypingStatsData } from './stats';

export const SAVE_KEY = 'kotonoha-dungeon/save';
export const SAVE_VERSION = 1;

export interface SaveData {
  version: number;
  savedAt: number;
  player: PlayerData;
  stats: TypingStatsData;
  /** 一度でもラスボスをたおしたか */
  gameCleared: boolean;
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function saveGame(storage: StorageLike, data: Omit<SaveData, 'version' | 'savedAt'>, now = Date.now()): boolean {
  try {
    const save: SaveData = { version: SAVE_VERSION, savedAt: now, ...data };
    storage.setItem(SAVE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export function hasSave(storage: StorageLike): boolean {
  return loadGame(storage) !== null;
}

export function deleteSave(storage: StorageLike) {
  try {
    storage.removeItem(SAVE_KEY);
  } catch {
    // 何もしない
  }
}

/** セーブデータを読む。壊れていたり形がおかしかったりしたら null */
export function loadGame(storage: StorageLike): SaveData | null {
  let raw: string | null;
  try {
    raw = storage.getItem(SAVE_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<SaveData>;
    if (!v || typeof v !== 'object' || !v.player) return null;
    const player = sanitizePlayer(v.player);
    if (!player) return null;
    return {
      version: SAVE_VERSION,
      savedAt: typeof v.savedAt === 'number' ? v.savedAt : 0,
      player,
      stats: sanitizeStats(v.stats),
      gameCleared: v.gameCleared === true,
    };
  } catch {
    return null;
  }
}

const num = (v: unknown, min: number, max: number, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : fallback;

function sanitizePlayer(raw: Partial<PlayerData>): PlayerData | null {
  if (typeof raw.level !== 'number') return null;
  const base = newPlayer();
  const owned = Array.isArray(raw.ownedEquipment) ? raw.ownedEquipment.filter((id) => typeof id === 'string' && isEquipment(id)) : [];
  for (const id of base.ownedEquipment) if (!owned.includes(id)) owned.push(id);
  const p: PlayerData = {
    level: num(raw.level, 1, MAX_LEVEL, 1),
    exp: num(raw.exp, 0, 1e9, 0),
    hp: 0,
    mp: 0,
    gold: num(raw.gold, 0, 1e9, 0),
    clearedFloor: num(raw.clearedFloor, 0, LAST_FLOOR, 0),
    weaponId: typeof raw.weaponId === 'string' && owned.includes(raw.weaponId) ? raw.weaponId : base.weaponId,
    armorId: typeof raw.armorId === 'string' && owned.includes(raw.armorId) ? raw.armorId : base.armorId,
    ownedEquipment: owned,
    items: {},
  };
  if (raw.items && typeof raw.items === 'object') {
    for (const item of ITEMS) {
      const n = num((raw.items as Record<string, unknown>)[item.id], 0, 99, 0);
      if (n > 0) p.items[item.id] = n;
    }
  }
  const s = playerStats(p);
  p.hp = num(raw.hp, 1, s.maxHp, s.maxHp);
  p.mp = num(raw.mp, 0, s.maxMp, s.maxMp);
  return p;
}

function sanitizeStats(raw: unknown): TypingStatsData {
  const s = emptyStats();
  if (!raw || typeof raw !== 'object') return s;
  const r = raw as Partial<TypingStatsData>;
  s.correct = num(r.correct, 0, 1e12, 0);
  s.misses = num(r.misses, 0, 1e12, 0);
  s.typingMs = num(r.typingMs, 0, 1e15, 0);
  s.maxCombo = num(r.maxCombo, 0, 1e9, 0);
  if (r.missKeys && typeof r.missKeys === 'object') {
    for (const [k, v] of Object.entries(r.missKeys)) {
      if (k.length === 1) s.missKeys[k] = num(v, 0, 1e9, 0);
    }
  }
  return s;
}

function isEquipment(id: string): boolean {
  try {
    getEquipment(id);
    return true;
  } catch {
    return false;
  }
}
