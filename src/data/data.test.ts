import { describe, expect, it } from 'vitest';
import { TOPICS } from './topics';
import { ENEMIES, getEnemy } from './enemies';
import { FLOORS } from './floors';
import type { TopicLevel } from './types';
import { canType, defaultRomaji, RomajiMatcher } from '../engine/romaji';

const LEVELS: TopicLevel[] = [1, 2, 3, 4];
/** よみに使ってよい文字：ひらがな・長音・句読点・！？ */
const YOMI_CHARS = /^[ぁ-ゖー、。！？]+$/u;

describe('お題データ', () => {
  it.each(LEVELS)('難易度%iは30個以上', (lv) => {
    expect(TOPICS[lv].length).toBeGreaterThanOrEqual(30);
  });

  it('よみはひらがなと記号だけ、ガイドどおりに打ち切れる', () => {
    for (const lv of LEVELS) {
      for (const topic of TOPICS[lv]) {
        expect(topic.yomi, topic.text).toMatch(YOMI_CHARS);
        expect(canType(topic.yomi, defaultRomaji(topic.yomi)), topic.text).toBe(true);
      }
    }
  });

  it('同じ難易度の中でよみが重複していない', () => {
    for (const lv of LEVELS) {
      const yomis = TOPICS[lv].map((t) => t.yomi);
      expect(new Set(yomis).size).toBe(yomis.length);
    }
  });

  it('難易度が上がるほどお題が長くなる', () => {
    const avg = (lv: TopicLevel) =>
      TOPICS[lv].reduce((s, t) => s + new RomajiMatcher(t.yomi).kanaLength, 0) / TOPICS[lv].length;
    expect(avg(1)).toBeLessThan(avg(2));
    expect(avg(2)).toBeLessThan(avg(3));
    expect(avg(3)).toBeLessThan(avg(4));
  });
});

describe('敵・階層データ', () => {
  it('敵の id が重複していない', () => {
    const ids = ENEMIES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('階層で使う敵がすべて存在し、ボスにはボスの印がある', () => {
    for (const f of FLOORS) {
      for (const id of f.enemies) expect(getEnemy(id).boss).toBeFalsy();
      expect(getEnemy(f.boss).boss).toBe(true);
    }
  });

  it('深い階ほど敵が強い', () => {
    const power = (floor: number) => {
      const f = FLOORS[floor - 1];
      return f.enemies.reduce((s, id) => s + getEnemy(id).maxHp * getEnemy(id).atk, 0) / f.enemies.length;
    };
    for (let i = 1; i < FLOORS.length; i++) expect(power(i + 1)).toBeGreaterThan(power(i));
  });
});
