import { describe, expect, it } from 'vitest';
import { Battle, ESCAPE_FAIL_GAUGE, MISS_GAUGE_PENALTY, START_GRACE_MS, type BattleEvent, type BattlePlayer } from './battle';
import { attackDamage, comboMultiplier, CRITICAL_MULTIPLIER, enemyDamage, lengthFactor } from './formulas';
import type { EnemyDef } from '../data/types';
import { SPELLS } from '../data/spells';

const enemy: EnemyDef = {
  id: 'test',
  name: 'テストン',
  emoji: '🧪',
  maxHp: 30,
  atk: 10,
  def: 0,
  exp: 10,
  gold: 10,
  attackInterval: 5,
  topicLevels: [1],
};

const newPlayer = (): BattlePlayer => ({ hp: 40, maxHp: 40, mp: 10, maxMp: 10, atk: 10, def: 4 });

/** 今のお題をガイドどおりに打ち切る */
function typeTopic(b: Battle): BattleEvent[] {
  const events: BattleEvent[] = [];
  const roma = b.matcher.remaining;
  for (const k of roma) events.push(...b.type(k));
  return events;
}

describe('計算式', () => {
  const base = { atk: 20, kanaLength: 6, combo: 0, enemyDef: 0, variance: 0.5 };
  it('クリティカルは1.5倍', () => {
    const normal = attackDamage({ ...base, critical: false });
    const crit = attackDamage({ ...base, critical: true });
    expect(CRITICAL_MULTIPLIER).toBe(1.5);
    expect(crit).toBe(Math.round(normal * 1.5));
  });
  it('長いお題ほどダメージが大きい', () => {
    expect(lengthFactor(10)).toBeGreaterThan(lengthFactor(4));
    expect(attackDamage({ ...base, critical: false, kanaLength: 20 })).toBeGreaterThan(
      attackDamage({ ...base, critical: false, kanaLength: 4 }),
    );
  });
  it('コンボが増えるとダメージが上がる（上限あり）', () => {
    expect(comboMultiplier(0)).toBe(1);
    expect(comboMultiplier(50)).toBeGreaterThan(comboMultiplier(10));
    expect(comboMultiplier(1000)).toBe(comboMultiplier(100));
    expect(attackDamage({ ...base, critical: false, combo: 80 })).toBeGreaterThan(
      attackDamage({ ...base, critical: false, combo: 0 }),
    );
  });
  it('防御力で減るが最低1ダメージ', () => {
    expect(attackDamage({ ...base, critical: false, enemyDef: 9999 })).toBe(1);
    expect(enemyDamage(5, 9999, 0.5)).toBe(1);
    expect(enemyDamage(20, 10, 0.5)).toBe(15);
  });
});

describe('バトル：攻撃', () => {
  it('お題を打ち切ると敵にダメージ', () => {
    const b = new Battle(enemy, newPlayer(), { rng: () => 0.5 });
    const events = typeTopic(b);
    expect(events.some((e) => e.type === 'attack')).toBe(true);
    expect(b.enemyHp).toBeLessThan(enemy.maxHp);
  });

  it('ミスタイプは攻撃にならず、入力位置も進まない', () => {
    const b = new Battle(enemy, newPlayer(), { rng: () => 0.5 });
    const before = b.matcher.typed;
    const ev = b.type('#');
    expect(ev[0].type).toBe('miss');
    expect(b.matcher.typed).toBe(before);
    expect(b.enemyHp).toBe(enemy.maxHp);
  });

  it('ノーミスで打ち切るとクリティカル、ミスがあると通常攻撃', () => {
    const b = new Battle(enemy, newPlayer(), { rng: () => 0.5 });
    const crit = typeTopic(b).find((e) => e.type === 'attack');
    expect(crit).toMatchObject({ critical: true });
    b.type('#');
    const normal = typeTopic(b).find((e) => e.type === 'attack');
    expect(normal).toMatchObject({ critical: false });
  });

  it('コンボは正解キーで増え、ミスで0に戻る', () => {
    const b = new Battle(enemy, newPlayer(), { rng: () => 0.5 });
    b.type(b.matcher.expectedKey);
    b.type(b.matcher.expectedKey);
    expect(b.combo).toBe(2);
    b.type('#');
    expect(b.combo).toBe(0);
    expect(b.maxCombo).toBe(2);
  });

  it('打ち続けると敵をたおせる', () => {
    const b = new Battle(enemy, newPlayer(), { rng: () => 0.5 });
    let guard = 0;
    while (!b.isOver && guard++ < 50) typeTopic(b);
    expect(b.result).toBe('victory');
    expect(b.enemyHp).toBe(0);
  });
});

describe('バトル：敵の攻撃', () => {
  it('開始直後は猶予があり、ゲージが満タンになると攻撃してくる', () => {
    const p = newPlayer();
    const b = new Battle(enemy, p, { rng: () => 0.5 });
    expect(b.tick(START_GRACE_MS)).toEqual([]);
    expect(b.gauge).toBe(0);
    const events = b.tick(enemy.attackInterval * 1000);
    const atk = events.find((e) => e.type === 'enemyAttack');
    expect(atk).toBeDefined();
    expect(p.hp).toBe(40 - enemyDamage(enemy.atk, p.def, 0.5));
    expect(b.gauge).toBe(0);
  });

  it('ミスタイプでゲージが少し進む', () => {
    const b = new Battle(enemy, newPlayer(), { rng: () => 0.5 });
    b.type('#');
    expect(b.gauge).toBeCloseTo(MISS_GAUGE_PENALTY);
  });

  it('難易度（敵の攻撃速度）でゲージの進み方が変わる', () => {
    const slow = new Battle(enemy, newPlayer(), { enemySpeed: 0.5 });
    const fast = new Battle(enemy, newPlayer(), { enemySpeed: 1.5 });
    slow.tick(START_GRACE_MS + 1000);
    fast.tick(START_GRACE_MS + 1000);
    expect(fast.gauge).toBeCloseTo(slow.gauge * 3);
  });

  it('HPが0になるとゲームオーバー', () => {
    const p = { ...newPlayer(), hp: 1 };
    const b = new Battle(enemy, p, { rng: () => 0.5 });
    const events = b.tick(START_GRACE_MS + enemy.attackInterval * 1000);
    expect(events.map((e) => e.type)).toContain('defeat');
    expect(b.result).toBe('defeat');
    expect(p.hp).toBe(0);
    expect(b.type('a')).toEqual([]); // 終わったら入力を受け付けない
  });
});

describe('バトル：まほう（1）', () => {
  const fire = SPELLS.find((s) => s.id === 'fireball')!;
  const heal = SPELLS.find((s) => s.id === 'healing_light')!;

  it('おぼえていないと使えない', () => {
    const b = new Battle(enemy, newPlayer());
    expect(b.command(1)).toEqual([{ type: 'notice', text: expect.any(String) }]);
    expect(b.mode).toBe('attack');
  });

  it('まほうを選ぶと呪文のお題になり、打ち切るとMPを使って大ダメージ', () => {
    const p = { ...newPlayer(), spells: [fire] };
    const b = new Battle({ ...enemy, maxHp: 999 }, p, { rng: () => 0.5 });
    b.command(1);
    expect(b.mode).toBe('spellMenu');
    b.choose(0);
    expect(b.mode).toBe('casting');
    expect(b.topic.yomi).toBe(fire.incantation.yomi);
    const events = typeTopic(b);
    const cast = events.find((e) => e.type === 'spell');
    expect(cast).toMatchObject({ type: 'spell', critical: true });
    expect(p.mp).toBe(10 - fire.mp);
    // 呪文は通常攻撃よりダメージが大きい
    const normal = attackDamage({ atk: 10, kanaLength: 4, critical: true, combo: 0, enemyDef: 0, variance: 0.5 });
    expect((cast as { damage: number }).damage).toBeGreaterThan(normal * 2);
    expect(b.mode).toBe('attack');
  });

  it('回復まほうでHPが回復する', () => {
    const p = { ...newPlayer(), hp: 10, spells: [heal] };
    const b = new Battle(enemy, p, { rng: () => 0.5 });
    b.command(1);
    b.choose(0);
    typeTopic(b);
    expect(p.hp).toBeGreaterThan(10);
    expect(p.mp).toBe(10 - heal.mp);
  });

  it('MPが足りないと詠唱できない', () => {
    const p = { ...newPlayer(), mp: 1, spells: [fire] };
    const b = new Battle(enemy, p);
    b.command(1);
    expect(b.choose(0)).toEqual([{ type: 'notice', text: 'MPが たりない！' }]);
    expect(b.mode).toBe('spellMenu');
  });

  it('Esc で詠唱をやめると、打ちかけの攻撃のお題にもどる', () => {
    const p = { ...newPlayer(), spells: [fire] };
    const b = new Battle(enemy, p);
    const attackTopic = b.topic;
    b.type(b.matcher.expectedKey);
    const typed = b.matcher.typed;
    b.command(1);
    b.choose(0);
    b.cancel();
    expect(b.mode).toBe('attack');
    expect(b.topic).toBe(attackTopic);
    expect(b.matcher.typed).toBe(typed);
    expect(p.mp).toBe(10);
  });
});

describe('バトル：どうぐ（2）', () => {
  it('回復アイテムでHPが回復し、個数が減る', () => {
    const p = { ...newPlayer(), hp: 5, items: { herb: 2 } };
    const b = new Battle(enemy, p);
    b.command(2);
    expect(b.mode).toBe('itemMenu');
    const ev = b.choose(0);
    expect(ev[0]).toMatchObject({ type: 'item', hp: 35 });
    expect(p.hp).toBe(40);
    expect(p.items.herb).toBe(1);
    expect(b.mode).toBe('attack');
  });

  it('HPが満タンなら薬草はむだにならない', () => {
    const p = { ...newPlayer(), items: { herb: 1 } };
    const b = new Battle(enemy, p);
    b.command(2);
    expect(b.choose(0)[0].type).toBe('notice');
    expect(p.items.herb).toBe(1);
  });

  it('爆裂の種で敵にダメージ。たおせば勝利', () => {
    const p = { ...newPlayer(), items: { blast_seed: 1 } };
    const b = new Battle({ ...enemy, maxHp: 50 }, p);
    b.command(2);
    const ev = b.choose(0);
    expect(ev.map((e) => e.type)).toContain('victory');
    expect(p.items.blast_seed).toBeUndefined();
  });

  it('持っていないと開けない', () => {
    const b = new Battle(enemy, { ...newPlayer(), items: {} });
    expect(b.command(2)[0].type).toBe('notice');
  });
});

describe('バトル：にげる（3）', () => {
  it('乱数が成功率より小さければ逃げられる', () => {
    const b = new Battle(enemy, newPlayer(), { rng: () => 0.1, escapeChance: 0.6 });
    expect(b.command(3).map((e) => e.type)).toEqual(['escape']);
    expect(b.result).toBe('escape');
  });

  it('失敗するとゲージが進む', () => {
    const b = new Battle(enemy, newPlayer(), { rng: () => 0.9, escapeChance: 0.6 });
    expect(b.command(3)[0].type).toBe('escapeFail');
    expect(b.result).toBeNull();
    expect(b.gauge).toBeCloseTo(ESCAPE_FAIL_GAUGE);
  });

  it('ボスからは逃げられない', () => {
    const b = new Battle({ ...enemy, boss: true }, newPlayer(), { rng: () => 0 });
    expect(b.command(3)[0].type).toBe('notice');
    expect(b.result).toBeNull();
  });
});
