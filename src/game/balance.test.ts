import { describe, expect, it } from 'vitest';
import { formatReport, simulateGame } from './simulation';

/**
 * バランスの確認：仮想プレイヤーに最初から最後まで遊ばせる。
 * 数値（敵・装備・計算式）を変えたときに、極端に難しく/簡単になっていないかを見張る。
 */
describe('バランスシミュレーション', () => {
  it('ふつうの速さ（150打/分・ミス8%）なら、ふつう難易度でクリアできる', () => {
    const r = simulateGame({ kpm: 150, missRate: 0.08, seed: 1 });
    console.log(formatReport('150KPM ふつう', r));
    expect(r.cleared).toBe(true);
    expect(r.totalDeaths).toBeLessThanOrEqual(6);
  });

  it('ゆっくり（90打/分・ミス12%）でも、やさしい難易度ならクリアできる', () => {
    const r = simulateGame({ kpm: 90, missRate: 0.12, enemySpeed: 0.7, seed: 2 });
    console.log(formatReport('90KPM やさしい', r));
    expect(r.cleared).toBe(true);
  });

  it('はやい人（300打/分・ミス4%）はむずかしい難易度でもクリアできる', () => {
    const r = simulateGame({ kpm: 300, missRate: 0.04, enemySpeed: 1.35, seed: 3 });
    console.log(formatReport('300KPM むずかしい', r));
    expect(r.cleared).toBe(true);
  });
});
