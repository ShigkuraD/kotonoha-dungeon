import type { RomajiMatcher } from '../engine/romaji';
import type { TopicDisplay } from '../game/settings';
import { h } from './dom';

export interface TopicLike {
  text: string;
  yomi: string;
}

/** お題（表示テキスト・よみ・ローマ字ガイド）の表示。打ち終えた部分は色を変える */
export class TopicView {
  readonly el: HTMLElement;
  private readonly textEl: HTMLElement;
  private readonly yomiDone: HTMLElement;
  private readonly yomiRest: HTMLElement;
  private readonly romaDone: HTMLElement;
  private readonly romaNext: HTMLElement;
  private readonly romaRest: HTMLElement;
  private readonly romaLine: HTMLElement;
  private matcher: RomajiMatcher | null = null;
  showGuide = true;
  /** お題の出し方：漢字とよみ ／ 漢字だけ ／ ひらがなだけ */
  display: TopicDisplay = 'both';

  constructor() {
    this.textEl = h('div', { class: 'topic-text' });
    this.yomiDone = h('span', { class: 'done' });
    this.yomiRest = h('span', { class: 'rest' });
    this.romaDone = h('span', { class: 'done' });
    this.romaNext = h('span', { class: 'next' });
    this.romaRest = h('span', { class: 'rest' });
    this.romaLine = h('div', { class: 'topic-roma' }, [this.romaDone, this.romaNext, this.romaRest]);
    this.el = h('div', { class: 'topic' }, [
      this.textEl,
      h('div', { class: 'topic-yomi' }, [this.yomiDone, this.yomiRest]),
      this.romaLine,
    ]);
  }

  set(topic: TopicLike, matcher: RomajiMatcher, kind: 'attack' | 'spell' = 'attack') {
    this.matcher = matcher;
    this.textEl.textContent = topic.text;
    this.el.classList.toggle('spell', kind === 'spell');
    this.el.dataset.display = this.display;
    this.el.classList.remove('pop');
    void this.el.offsetWidth; // アニメーションをやり直すため
    this.el.classList.add('pop');
    this.update();
  }

  update() {
    const m = this.matcher;
    if (!m) return;
    const kana = Array.from(m.yomi);
    this.yomiDone.textContent = kana.slice(0, m.kanaDone).join('');
    this.yomiRest.textContent = kana.slice(m.kanaDone).join('');
    this.romaDone.textContent = m.typed;
    if (this.showGuide) {
      this.romaNext.textContent = m.remaining.charAt(0);
      this.romaRest.textContent = m.remaining.slice(1);
    } else {
      this.romaNext.textContent = m.isComplete ? '' : '_';
      this.romaRest.textContent = '';
    }
  }

  /** ミスタイプのときに一瞬赤くする */
  flashMiss() {
    this.romaLine.classList.remove('miss');
    void this.romaLine.offsetWidth;
    this.romaLine.classList.add('miss');
  }
}
