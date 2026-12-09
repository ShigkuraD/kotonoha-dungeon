import { describe, expect, it } from 'vitest';
import { baseStats, expToNext, gainExp, newPlayer, playerStats } from './player';
import { advanceRun, isBossStep, nextEnemy, startRun } from './dungeon';
import { FLOORS, LAST_FLOOR } from '../data/floors';

describe('経験値とレベルアップ', () => {
  it('必要経験値はレベルとともに増える', () => {
    for (let lv = 1; lv < 20; lv++) expect(expToNext(lv + 1)).toBeGreaterThan(expToNext(lv));
  });

  it('経験値がたまるとレベルが上がり、HP・MP・攻撃力・防御力が上がる', () => {
    const p = newPlayer();
    const before = playerStats(p);
    const ups = gainExp(p, expToNext(1));
    expect(ups).toHaveLength(1);
    expect(p.level).toBe(2);
    expect(p.exp).toBe(0);
    const after = playerStats(p);
    expect(after.maxHp).toBeGreaterThan(before.maxHp);
    expect(after.maxMp).toBeGreaterThan(before.maxMp);
    expect(after.atk).toBeGreaterThan(before.atk);
    expect(after.def).toBeGreaterThan(before.def);
  });

  it('一度にたくさん入ると複数レベル上がる。あまりは持ち越し', () => {
    const p = newPlayer();
    const ups = gainExp(p, expToNext(1) + expToNext(2) + 3);
    expect(ups.map((u) => u.level)).toEqual([2, 3]);
    expect(p.exp).toBe(3);
  });

  it('レベルアップで最大HPが増えた分だけHPも増える', () => {
    const p = newPlayer();
    p.hp = 10;
    gainExp(p, expToNext(1));
    expect(p.hp).toBe(10 + baseStats(2).maxHp - baseStats(1).maxHp);
  });
});

describe('ダンジョン', () => {
  it('5階まであり、各階は3〜4種類の敵とボス1体', () => {
    expect(LAST_FLOOR).toBe(5);
    for (const f of FLOORS) {
      expect(f.enemies.length).toBeGreaterThanOrEqual(3);
      expect(f.enemies.length).toBeLessThanOrEqual(4);
      expect(f.boss).toBeTruthy();
    }
  });

  it('決められた回数戦うとボス戦になり、たおすと階をクリア', () => {
    const run = startRun(1);
    const battles = FLOORS[0].battles;
    for (let i = 0; i < battles; i++) {
      expect(isBossStep(run)).toBe(false);
      expect(nextEnemy(run).boss).toBeFalsy();
      expect(advanceRun(run)).toBe('next');
    }
    expect(isBossStep(run)).toBe(true);
    expect(nextEnemy(run).boss).toBe(true);
    expect(advanceRun(run)).toBe('floorCleared');
  });

  it('最後の階のボスをたおすとゲームクリア', () => {
    const run = startRun(LAST_FLOOR);
    run.step = FLOORS[LAST_FLOOR - 1].battles;
    expect(advanceRun(run)).toBe('gameCleared');
  });
});
