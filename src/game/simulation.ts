/**
 * バランス確認用のシミュレーター。
 * 「1分に kpm キー打ち、missRate の割合でミスする」仮想プレイヤーに最初から最後まで遊ばせる。
 * テスト（balance.test.ts）から使う。ゲーム本体では使わない。
 */
import { ARMORS, WEAPONS } from '../data/equipment';
import { LAST_FLOOR } from '../data/floors';
import { spellsForLevel } from '../data/spells';
import { Battle } from './battle';
import { advanceRun, nextEnemy, startRun } from './dungeon';
import { applyGameOver, gainExp, newPlayer, playerStats } from './player';
import { TopicPicker } from './topicPicker';
import { buyEquipment, buyItem, stayAtInn, useItemOutside } from './town';

export interface SimOptions {
  kpm: number;
  missRate: number;
  enemySpeed?: number;
  seed?: number;
  /** バトル数の上限（無限ループよけ） */
  maxBattles?: number;
}

export interface FloorReport {
  floor: number;
  levelAtStart: number;
  levelAtClear: number;
  deaths: number;
  battles: number;
  minutes: number;
}

export interface SimReport {
  cleared: boolean;
  totalDeaths: number;
  totalBattles: number;
  totalMinutes: number;
  finalLevel: number;
  floors: FloorReport[];
}

export function makeRng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    // xorshift32
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 0x100000000;
  };
}

export function simulateGame(opts: SimOptions): SimReport {
  const rng = makeRng(opts.seed ?? 42);
  const picker = new TopicPicker(rng);
  const keyMs = 60000 / opts.kpm;
  const p = newPlayer();
  const maxBattles = opts.maxBattles ?? 400;
  const floors: FloorReport[] = [];
  let totalMs = 0;
  let totalBattles = 0;

  const shop = (floor: number) => {
    stayAtInn(p);
    // 武器と防具を交互に、買える一番よいものへ
    for (let changed = true; changed; ) {
      changed = false;
      for (const list of [WEAPONS, ARMORS]) {
        const current = list.findIndex((e) => e.id === p.weaponId || e.id === p.armorId);
        const next = list[current + 1];
        if (next && p.gold >= next.price + 20) {
          buyEquipment(p, next.id);
          changed = true;
        }
      }
    }
    const want: [string, number][] = [['herb', 5]];
    if (floor >= 2) want.push(['magic_water', 2]);
    if (floor >= 3) want.push(['vital_fruit', 3]);
    for (const [id, n] of want) while ((p.items[id] ?? 0) < n && buyItem(p, id) === 'ok');
  };

  /** 1回のバトル。勝てば true */
  const fight = (enemyFloor: number): boolean => {
    const run = currentRun!;
    const enemy = nextEnemy(run, rng);
    const s = playerStats(p);
    const spells = spellsForLevel(p.level);
    const combat = { hp: p.hp, mp: p.mp, maxHp: s.maxHp, maxMp: s.maxMp, atk: s.atk, def: s.def, spells, items: p.items };
    const b = new Battle(enemy, combat, { rng, picker, enemySpeed: opts.enemySpeed ?? 1 });
    const heal = [...spells].reverse().find((sp) => sp.effect.type === 'heal');
    const attack = [...spells].reverse().find((sp) => sp.effect.type === 'attack');
    let guard = 0;
    while (!b.isOver && guard++ < 5000) {
      if (b.mode === 'attack' && b.matcher.typed === '') {
        // 行動を決める
        if (combat.hp < combat.maxHp * 0.35) {
          if (heal && combat.mp >= heal.mp) {
            b.command(1);
            b.choose(spells.indexOf(heal));
          } else {
            const items = b.battleItems;
            const idx = items.findIndex((i) => i.effect.type === 'healHp' || i.effect.type === 'healHpFull');
            if (idx >= 0) {
              b.command(2);
              b.choose(idx);
            }
          }
        } else if (attack && combat.mp >= attack.mp + (heal ? heal.mp : 0)) {
          b.command(1);
          b.choose(spells.indexOf(attack));
        }
      }
      if (b.isOver) break;
      // 1キー打つ（ミスすることもある）
      if (rng() < opts.missRate) {
        b.tick(keyMs);
        totalMs += keyMs;
        b.type('#');
        if (b.isOver) break;
      }
      b.tick(keyMs);
      totalMs += keyMs;
      if (b.isOver) break;
      b.type(b.matcher.expectedKey);
    }
    totalBattles++;
    p.hp = combat.hp;
    p.mp = combat.mp;
    if (b.result !== 'victory') return false;
    p.gold += enemy.gold;
    gainExp(p, enemy.exp);
    void enemyFloor;
    return true;
  };

  let currentRun: ReturnType<typeof startRun> | null = null;
  let cleared = false;

  for (let floor = 1; floor <= LAST_FLOOR && totalBattles < maxBattles; ) {
    const report: FloorReport = floor > floors.length
      ? { floor, levelAtStart: p.level, levelAtClear: 0, deaths: 0, battles: 0, minutes: 0 }
      : floors[floor - 1];
    if (floor > floors.length) floors.push(report);
    const startMs = totalMs;
    const startBattles = totalBattles;
    shop(floor);
    currentRun = startRun(floor);
    let result: 'clear' | 'dead' | 'continue' = 'continue';
    while (result === 'continue' && totalBattles < maxBattles) {
      if (p.hp < playerStats(p).maxHp * 0.5) {
        for (const id of ['herb', 'vital_fruit']) while (p.hp < playerStats(p).maxHp * 0.6 && useItemOutside(p, id));
      }
      if (!fight(floor)) {
        result = 'dead';
        break;
      }
      const outcome = advanceRun(currentRun);
      if (outcome !== 'next') {
        result = 'clear';
        p.clearedFloor = Math.max(p.clearedFloor, floor);
        if (outcome === 'gameCleared') cleared = true;
      }
    }
    report.minutes += (totalMs - startMs) / 60000;
    report.battles += totalBattles - startBattles;
    if (result === 'dead') {
      report.deaths++;
      applyGameOver(p);
      continue;
    }
    report.levelAtClear = p.level;
    floor++;
  }

  return {
    cleared,
    totalDeaths: floors.reduce((s, f) => s + f.deaths, 0),
    totalBattles,
    totalMinutes: totalMs / 60000,
    finalLevel: p.level,
    floors,
  };
}

/** 表にして見やすくする（テストの出力用） */
export function formatReport(label: string, r: SimReport): string {
  const rows = r.floors.map(
    (f) =>
      `  ${f.floor}階: Lv${f.levelAtStart}→${f.levelAtClear || '-'}  戦闘${f.battles}  死亡${f.deaths}  ${f.minutes.toFixed(1)}分`,
  );
  return [`${label}: ${r.cleared ? 'クリア' : '未クリア'}  合計${r.totalMinutes.toFixed(1)}分 戦闘${r.totalBattles} 死亡${r.totalDeaths} 最終Lv${r.finalLevel}`, ...rows].join('\n');
}
