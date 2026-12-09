import { accuracy, keyLabel, kpm, totalKeys, weakKeys, type TypingStatsData } from '../game/stats';
import { h } from './dom';

/** タイピング統計の表（リザルト・エンディング・ステータスで使う） */
export function statsView(title: string, s: TypingStatsData, opts: { showTime?: boolean } = {}): HTMLElement {
  const weak = weakKeys(s, 5);
  const cell = (label: string, value: string) =>
    h('div', { class: 'stat-cell' }, [h('div', { class: 'stat-label' }, label), h('div', { class: 'stat-value' }, value)]);
  const cells = [
    cell('総打鍵数', `${totalKeys(s)}`),
    cell('正確率', `${accuracy(s).toFixed(1)}%`),
    cell('平均KPM', `${Math.round(kpm(s))}`),
    cell('最大コンボ', `${s.maxCombo}`),
    cell('ミス', `${s.misses}`),
  ];
  if (opts.showTime) cells.push(cell('打っていた時間', formatDuration(s.typingMs)));
  return h('div', { class: 'panel stats-view' }, [
    h('h3', {}, title),
    h('div', { class: 'stat-grid' }, cells),
    h('div', { class: 'weak-keys' }, [
      h('span', { class: 'muted' }, '苦手キー：'),
      ...(weak.length === 0
        ? [h('span', { class: 'good' }, 'なし！ パーフェクト')]
        : weak.map((w) => h('span', { class: 'weak-key' }, [h('kbd', {}, keyLabel(w.key)), ` ×${w.count}`]))),
    ]),
  ]);
}

export function formatDuration(ms: number): string {
  const total = Math.round(ms / 1000);
  const m = Math.floor(total / 60);
  const sec = total % 60;
  return m > 0 ? `${m}分${sec}秒` : `${sec}秒`;
}
