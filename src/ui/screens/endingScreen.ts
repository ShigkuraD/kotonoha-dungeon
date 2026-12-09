import type { Screen } from '../../app';
import type { PlayerData } from '../../game/player';
import type { TypingStatsData } from '../../game/stats';
import { setBackdrop } from '../backdrop';
import { h } from '../dom';
import { Menu } from '../menu';
import { statsView } from '../statsView';

export interface EndingScreenOptions {
  player: PlayerData;
  stats: TypingStatsData;
  onFinish: () => void;
}

const STORY = [
  'やみの王ノクターヴは、ことばの光にのみこまれて消えた。',
  '沈黙におおわれていた町に、ふたたび声がもどってくる。',
  'パン屋のあいさつ。子どもたちの笑い声。',
  '図書館でページをめくる、小さな音。',
  'あなたが打ったひとつひとつのことばが、',
  'ばらばらになった世界を、もういちどつなぎなおしたのだ。',
  '',
  '— ことのはダンジョン　クリア —',
  '',
  'おつかれさまでした！',
];

/** エンディング：物語が流れたあと、プレイ統計を表示する */
export class EndingScreen implements Screen {
  readonly el: HTMLElement;
  private readonly roll: HTMLElement;
  private readonly result: HTMLElement;
  private showingStats = false;
  private timer = 0;
  private readonly menu: Menu;

  constructor(opts: EndingScreenOptions) {
    this.roll = h('div', { class: 'ending-roll' }, [
      h('div', { class: 'ending-sun' }, '🌅'),
      ...STORY.map((line, i) => h('p', { style: `animation-delay:${0.4 + i * 0.9}s` }, line || ' ')),
      h('div', { class: 'hint ending-skip' }, [h('kbd', {}, 'Enter'), ' でつぎへ']),
    ]);
    this.menu = new Menu([{ label: 'タイトルへ', action: () => opts.onFinish() }], { numbered: false });
    this.result = h('div', { class: 'ending-result' }, [
      h('h2', { class: 'result-title big' }, '🏆 プレイ記録'),
      h('div', { class: 'ending-level' }, `最終レベル ${opts.player.level}　／　所持金 ${opts.player.gold} G`),
      statsView('冒険ぜんたいのタイピング', opts.stats, { showTime: true }),
      h('div', { class: 'panel narrow' }, [this.menu.el]),
      h('p', { class: 'credit' }, '音楽：魔王魂　／　効果音：効果音ラボ'),
    ]);
    this.result.style.display = 'none';
    this.el = h('div', { class: 'ending' }, [this.roll, this.result]);
    setBackdrop('radial-gradient(ellipse at 50% 0%, #6a4a2a 0%, #2a1d3a 45%, #0d0b18 100%)');
  }

  onMount() {
    // 物語が流れ終わったら自動で統計へ
    this.timer = window.setTimeout(() => this.showStats(), (0.4 + STORY.length * 0.9 + 2.5) * 1000);
  }

  onUnmount() {
    clearTimeout(this.timer);
  }

  onKey(e: KeyboardEvent) {
    if (!this.showingStats) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') this.showStats();
      return;
    }
    this.menu.handleKey(e);
  }

  private showStats() {
    if (this.showingStats) return;
    this.showingStats = true;
    clearTimeout(this.timer);
    this.roll.style.display = 'none';
    this.result.style.display = '';
  }
}
