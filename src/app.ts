import { sfx } from './audio';
import { isImeKey } from './engine/keyInput';
import { h } from './ui/dom';

/** 画面（タイトル・町・バトルなど）の共通の形 */
export interface Screen {
  el: HTMLElement;
  onKey?(e: KeyboardEvent): void;
  onMount?(): void;
  onUnmount?(): void;
}

/** 画面の切り替えとキー入力の振り分けを行う */
export class App {
  private current: Screen | null = null;
  private readonly host: HTMLElement;
  private readonly imeBanner: HTMLElement;

  constructor(readonly root: HTMLElement) {
    this.host = h('div', { class: 'screen-host' });
    this.imeBanner = h('div', { class: 'ime-banner' }, '⚠ IMEをオフにしてください（半角英数モードにしてね）');
    root.replaceChildren(this.host, this.imeBanner);
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('pointerdown', () => sfx.unlock());
  }

  show(screen: Screen) {
    this.current?.onUnmount?.();
    this.current = screen;
    this.host.replaceChildren(screen.el);
    window.scrollTo(0, 0);
    screen.onMount?.();
  }

  private onKeyDown(e: KeyboardEvent) {
    sfx.unlock(); // ブラウザの自動再生制限のため、キー操作のときに音声を有効にする
    if (isImeKey(e)) {
      this.imeBanner.classList.add('show');
      return;
    }
    this.imeBanner.classList.remove('show');
    if (e.repeat && e.key.length === 1) return; // 押しっぱなしの連打は無視
    this.current?.onKey?.(e);
  }
}
