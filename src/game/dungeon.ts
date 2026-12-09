import { getEnemy } from '../data/enemies';
import { getFloor, LAST_FLOOR } from '../data/floors';
import type { EnemyDef } from '../data/types';

/** ダンジョン探索の進み具合（1つの階の中で何戦目か） */
export interface DungeonRun {
  floor: number;
  /** 0 から battles-1 がふつうの戦闘、battles のときボス戦 */
  step: number;
}

export function startRun(floor: number): DungeonRun {
  getFloor(floor); // 存在チェック
  return { floor, step: 0 };
}

export function isBossStep(run: DungeonRun): boolean {
  return run.step >= getFloor(run.floor).battles;
}

/** 次に戦う敵を選ぶ */
export function nextEnemy(run: DungeonRun, rng: () => number = Math.random): EnemyDef {
  const f = getFloor(run.floor);
  if (isBossStep(run)) return getEnemy(f.boss);
  return getEnemy(f.enemies[Math.floor(rng() * f.enemies.length)]);
}

/**
 * 勝ったあとに進める。
 * - 'next'：同じ階の次の戦闘へ
 * - 'floorCleared'：ボスをたおして階をクリア
 * - 'gameCleared'：最後の階のボスをたおした
 */
export function advanceRun(run: DungeonRun): 'next' | 'floorCleared' | 'gameCleared' {
  if (isBossStep(run)) return run.floor >= LAST_FLOOR ? 'gameCleared' : 'floorCleared';
  run.step++;
  return 'next';
}
