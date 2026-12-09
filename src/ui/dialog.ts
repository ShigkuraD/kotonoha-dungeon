import { sfx, type SoundName } from '../audio';
import { h, type Child } from './dom';

export interface DialogOptions {
  emoji?: string;
  title: string;
  /** 本文。1 つの要素が 1 段落になる */
  lines?: Child[];
  confirmLabel: string;
  cancelLabel?: string;
  /** 'warn' にすると注意をうながす色になる */
  tone?: 'normal' | 'warn';
  /** 個数をえらばせるとき（道具屋など） */
  quantity?: {
    max: number;
    /** 個数が変わるたびに描きなおす説明（合計金額など） */
    summary: (n: number) => Child[];
  };
  /** 決定したときの効果音（null なら鳴らさない） */
  confirmSound?: SoundName | null;
  onConfirm: (quantity: number) => void;
  onCancel?: () => void;
}

/** 開いた直後のキーやクリックを無視する時間。連打でうっかり決定しないため */
const INPUT_LOCK_MS = 300;

const CONFIRM = 0;
const CANCEL = 1;

/**
 * 「はい / いいえ」の確認ポップアップ。
 * カーソルは最初「やめる」側にあるので、Enter を連打しても決定されない。
 */
export class ConfirmDialog {
  readonly el: HTMLElement;
  private choice = CANCEL;
  private qty = 1;
  private readonly openedAt = performance.now();
  private readonly buttons: HTMLButtonElement[];
  private readonly qtyValue: HTMLElement | null = null;
  private readonly summary: HTMLElement | null = null;

  constructor(
    private readonly opts: DialogOptions,
    private readonly close: () => void,
  ) {
    this.buttons = [
      this.button(opts.confirmLabel, CONFIRM),
      this.button(opts.cancelLabel ?? 'やめる', CANCEL),
    ];

    let qtyRow: HTMLElement | null = null;
    if (opts.quantity) {
      this.qtyValue = h('span', { class: 'dialog-qty-value' });
      this.summary = h('div', { class: 'dialog-summary' });
      qtyRow = h('div', { class: 'dialog-qty' }, [
        h('button', { type: 'button', class: 'dialog-qty-btn', 'aria-label': '1こ へらす', onclick: () => this.changeQty(-1) }, '−'),
        this.qtyValue,
        h('button', { type: 'button', class: 'dialog-qty-btn', 'aria-label': '1こ ふやす', onclick: () => this.changeQty(1) }, '＋'),
        h('span', { class: 'dialog-qty-max' }, `（最大 ${opts.quantity.max}こ）`),
      ]);
    }

    const box = h('div', { class: `dialog${opts.tone === 'warn' ? ' warn' : ''}`, role: 'dialog', 'aria-modal': 'true' }, [
      opts.emoji ? h('div', { class: 'dialog-emoji' }, opts.emoji) : null,
      h('h3', { class: 'dialog-title' }, opts.title),
      ...(opts.lines ?? []).map((l) => h('p', { class: 'dialog-line' }, l)),
      qtyRow,
      this.summary,
      h('div', { class: 'dialog-buttons' }, this.buttons),
      h('div', { class: 'dialog-hint' }, [
        h('kbd', {}, '↑↓'),
        ' でえらぶ　',
        opts.quantity ? [h('kbd', {}, '←→'), ' で個数　'] : null,
        h('kbd', {}, 'Enter'),
        ' で決定　',
        h('kbd', {}, 'Esc'),
        ' でやめる',
      ].flat()),
    ]);
    this.el = h(
      'div',
      {
        class: 'dialog-backdrop',
        onclick: (e: Event) => {
          // 外側（暗いところ）をクリックしたらやめる
          if (e.target === this.el && !this.locked()) this.decide(CANCEL);
        },
      },
      [box],
    );
    this.render();
  }

  handleKey(e: KeyboardEvent) {
    const key = e.key;
    if (key === 'ArrowUp' || key === 'ArrowDown' || key === 'Tab') {
      this.moveChoice();
    } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
      if (this.opts.quantity) this.changeQty(key === 'ArrowLeft' ? -1 : 1);
      else this.moveChoice();
    } else if (key === 'Enter' || key === ' ') {
      if (!this.locked()) this.decide(this.choice);
    } else if (key === 'Escape' || key === 'n' || key === 'N') {
      this.decide(CANCEL);
    } else if (key === 'y' || key === 'Y') {
      if (!this.locked()) this.decide(CONFIRM);
    }
    // ポップアップが出ているあいだは、ほかの画面にキーを渡さない
    e.preventDefault();
  }

  private locked(): boolean {
    return performance.now() - this.openedAt < INPUT_LOCK_MS;
  }

  private button(label: string, choice: number): HTMLButtonElement {
    return h(
      'button',
      {
        type: 'button',
        class: `menu-item dialog-button${choice === CONFIRM ? ' confirm' : ''}`,
        onclick: () => {
          if (this.locked()) return;
          this.choice = choice;
          this.decide(choice);
        },
        onmouseenter: () => {
          if (this.choice !== choice) {
            this.choice = choice;
            this.render();
          }
        },
      },
      [h('span', { class: 'menu-label' }, label)],
    );
  }

  private moveChoice() {
    this.choice = this.choice === CONFIRM ? CANCEL : CONFIRM;
    sfx.play('select');
    this.render();
  }

  private changeQty(d: number) {
    const max = this.opts.quantity?.max ?? 1;
    const next = Math.max(1, Math.min(max, this.qty + d));
    if (next === this.qty) return;
    this.qty = next;
    sfx.play('select');
    this.render();
  }

  private decide(choice: number) {
    this.close();
    if (choice === CONFIRM) {
      if (this.opts.confirmSound !== null) sfx.play(this.opts.confirmSound ?? 'confirm');
      this.opts.onConfirm(this.qty);
    } else {
      sfx.play('select');
      this.opts.onCancel?.();
    }
  }

  private render() {
    this.buttons.forEach((b, i) => b.classList.toggle('selected', i === this.choice));
    if (this.opts.quantity && this.qtyValue && this.summary) {
      this.qtyValue.textContent = `${this.qty} こ`;
      this.summary.replaceChildren(...this.opts.quantity.summary(this.qty).filter((c): c is Node | string => !!c));
    }
  }
}
