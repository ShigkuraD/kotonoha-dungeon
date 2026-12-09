import { unlockAudio } from './audio';
import { isImeKey } from './engine/keyInput';
import { ConfirmDialog, type DialogOptions } from './ui/dialog';
import { h } from './ui/dom';
import { KanjiLayer } from './ui/kanji';

/** 画面（タイトル・町・バトルなど）の共通の形 */
export interface Screen {
  el: HTMLElement;
  onKey?(e: KeyboardEvent): void;
  onMount?(): void;
  onUnmount?(): void;
}

/** 確認ポップアップを出す関数（画面に渡して使う） */
export type ConfirmFn = (opts: DialogOptions) => void;

/** 画面の切り替えとキー入力の振り分けを行う */
export class App {
  private current: Screen | null = null;
  private dialog: ConfirmDialog | null = null;
  private readonly host: HTMLElement;
  private readonly imeBanner: HTMLElement;
  /** 画面の文字を漢字にする（設定） */
  readonly kanji: KanjiLayer;

  constructor(readonly root: HTMLElement) {
    this.host = h('div', { class: 'screen-host' });
    this.imeBanner = h('div', { class: 'ime-banner' }, '⚠ IMEをオフにしてください（半角英数モードにしてね）');
    root.replaceChildren(this.host, this.imeBanner);
    this.kanji = new KanjiLayer(root);
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('pointerdown', () => unlockAudio());
  }

  show(screen: Screen) {
    this.closeDialog();
    this.current?.onUnmount?.();
    this.current = screen;
    this.host.replaceChildren(screen.el);
    window.scrollTo(0, 0);
    screen.onMount?.();
  }

  /** 確認のポップアップを出す。出ているあいだ、キー入力はポップアップだけが受けとる */
  readonly confirm: ConfirmFn = (opts) => {
    this.closeDialog();
    const dialog = new ConfirmDialog(opts, () => {
      if (this.dialog === dialog) this.closeDialog();
    });
    this.dialog = dialog;
    this.root.append(dialog.el);
  };

  private closeDialog() {
    this.dialog?.el.remove();
    this.dialog = null;
  }

  private onKeyDown(e: KeyboardEvent) {
    unlockAudio(); // ブラウザの自動再生制限のため、キー操作のときに音声を有効にする
    if (isImeKey(e)) {
      this.imeBanner.classList.add('show');
      return;
    }
    this.imeBanner.classList.remove('show');
    if (e.repeat && e.key.length === 1) return; // 押しっぱなしの連打は無視
    if (this.dialog) {
      this.dialog.handleKey(e);
      return;
    }
    this.current?.onKey?.(e);
  }
}
