import type { Screen } from '../../app';
import { h } from '../dom';
import { Menu, type MenuItem } from '../menu';

export interface MessageScreenOptions {
  emoji: string;
  title: string;
  lines: string[];
  choices: MenuItem[];
  className?: string;
}

/** ゲームオーバーなど、見出しと文章と選択肢だけの画面 */
export class MessageScreen implements Screen {
  readonly el: HTMLElement;
  private readonly menu: Menu;

  constructor(opts: MessageScreenOptions) {
    this.menu = new Menu(opts.choices);
    this.el = h('div', { class: `message-screen ${opts.className ?? ''}` }, [
      h('div', { class: 'message-emoji' }, opts.emoji),
      h('h2', {}, opts.title),
      ...opts.lines.map((l) => h('p', {}, l)),
      h('div', { class: 'panel narrow' }, [this.menu.el]),
    ]);
  }

  onKey(e: KeyboardEvent) {
    this.menu.handleKey(e);
  }
}
