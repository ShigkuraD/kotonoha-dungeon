import { sfx, type SoundName } from '../audio';
import { h } from './dom';

export interface MenuItem {
  /** 決定したときの効果音（null なら鳴らさない。お店などは自分で鳴らす） */
  sound?: SoundName | null;
  label: string;
  /** 右側に出す補足（値段など） */
  note?: string;
  /** 下に出す説明 */
  description?: string;
  /** 選べない（決定しても何も起きない） */
  disabled?: boolean;
  /** 選べるが、うすく表示する（お金が足りないなど） */
  dim?: boolean;
  action: () => void;
}

/**
 * キーボード（↑↓ / 数字キー / Enter）とマウスで選べるメニュー。
 * 数字キーは 1〜9 が上から順に対応する。
 */
export class Menu {
  readonly el: HTMLElement;
  private items: MenuItem[] = [];
  private index = 0;
  private readonly list: HTMLElement;
  private readonly desc: HTMLElement;
  onMove?: () => void;

  constructor(
    items: MenuItem[],
    private readonly opts: {
      numbered?: boolean;
      columns?: boolean;
      /** 下に説明文を出すか（お店のように別の場所にくわしく出すときは false） */
      showDescription?: boolean;
      /** カーソルが動いたとき（キーでもマウスでも）に呼ばれる */
      onSelect?: (index: number) => void;
    } = {},
  ) {
    this.list = h('div', { class: `menu-list${opts.columns ? ' columns' : ''}` });
    this.desc = h('div', { class: 'menu-desc' });
    this.el = h('div', { class: 'menu' }, opts.showDescription === false ? [this.list] : [this.list, this.desc]);
    this.setItems(items);
  }

  setItems(items: MenuItem[], keepIndex = true) {
    this.items = items;
    if (!keepIndex || this.index >= items.length) this.index = 0;
    this.render();
  }

  get selectedIndex(): number {
    return this.index;
  }

  /** カーソルを指定の位置に動かす */
  select(index: number) {
    this.index = Math.max(0, Math.min(this.items.length - 1, index));
    this.render();
  }

  /** キーを処理したら true を返す */
  handleKey(e: KeyboardEvent): boolean {
    if (this.items.length === 0) return false;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      this.move(1);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      this.move(-1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      this.activate(this.index);
    } else if (this.opts.numbered !== false && /^[1-9]$/.test(e.key)) {
      const i = Number(e.key) - 1;
      if (i >= this.items.length) return false;
      this.index = i;
      this.render();
      this.activate(i);
    } else {
      return false;
    }
    e.preventDefault();
    return true;
  }

  private move(d: number) {
    this.index = (this.index + d + this.items.length) % this.items.length;
    sfx.play('select');
    this.onMove?.();
    this.render();
  }

  private activate(i: number) {
    const item = this.items[i];
    if (!item) return;
    if (item.disabled) {
      sfx.play('error');
      return;
    }
    if (item.sound !== null) sfx.play(item.sound ?? 'confirm');
    item.action();
  }

  private render() {
    this.list.replaceChildren(
      ...this.items.map((item, i) =>
        h(
          'button',
          {
            class: `menu-item${i === this.index ? ' selected' : ''}${item.disabled ? ' disabled' : ''}${item.dim ? ' dim' : ''}`,
            type: 'button',
            onclick: () => {
              this.index = i;
              this.render();
              this.activate(i);
            },
            onmouseenter: () => {
              if (this.index !== i) {
                this.index = i;
                this.render();
              }
            },
          },
          [
            this.opts.numbered !== false && i < 9 ? h('kbd', {}, String(i + 1)) : null,
            h('span', { class: 'menu-label' }, item.label),
            item.note ? h('span', { class: 'menu-note' }, item.note) : null,
          ],
        ),
      ),
    );
    this.desc.textContent = this.items[this.index]?.description ?? '';
    this.opts.onSelect?.(this.index);
  }
}
