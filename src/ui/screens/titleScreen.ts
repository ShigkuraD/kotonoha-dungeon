import type { Screen } from '../../app';
import { setBackdrop } from '../backdrop';
import { h } from '../dom';
import { Menu, type MenuItem } from '../menu';

export interface TitleScreenOptions {
  /** セーブデータがあれば「つづきから」を出す */
  continueInfo?: string;
  onNewGame: () => void;
  onContinue?: () => void;
  onSettings?: () => void;
}

/** タイトル画面 */
export class TitleScreen implements Screen {
  readonly el: HTMLElement;
  private readonly menu: Menu;

  constructor(opts: TitleScreenOptions) {
    const items: MenuItem[] = [];
    if (opts.onContinue) {
      items.push({ label: '▶ つづきから', note: opts.continueInfo, action: () => opts.onContinue!() });
    }
    items.push({ label: '✦ はじめから', description: opts.onContinue ? '新しく冒険をはじめる（いまのセーブデータは上書きされる）' : '', action: () => opts.onNewGame() });
    if (opts.onSettings) items.push({ label: '⚙ せってい', action: () => opts.onSettings!() });
    this.menu = new Menu(items, { numbered: false });

    this.el = h('div', { class: 'title-screen' }, [
      h('div', { class: 'title-deco' }, '⚔️'),
      h('div', { class: 'title-sub' }, 'ローマ字タイピングRPG'),
      h('h1', { class: 'title-logo' }, [h('span', {}, 'ことのは'), h('span', { class: 'accent' }, 'ダンジョン')]),
      h('p', { class: 'title-story' }, 'ことばを奪う「やみの王」が、世界を沈黙でおおった。打つことばを力にかえて、5つの階層を進め！'),
      h('div', { class: 'panel narrow' }, [this.menu.el]),
      h('div', { class: 'hint' }, [
        '↑↓ でえらんで ',
        h('kbd', {}, 'Enter'),
        '　／　IMEはオフ（半角英数）にしてね',
      ]),
      h('p', { class: 'credit' }, '音楽：魔王魂　／　効果音：効果音ラボ'),
    ]);
    setBackdrop('radial-gradient(ellipse at 50% 20%, #3b2c7a 0%, #161230 45%, #0b0915 100%)');
  }

  onKey(e: KeyboardEvent) {
    this.menu.handleKey(e);
  }
}
