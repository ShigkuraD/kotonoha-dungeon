import { h } from './dom';

/** HP・MP・攻撃ゲージなどの横棒 */
export class Bar {
  readonly el: HTMLElement;
  private readonly fill: HTMLElement;
  private readonly label: HTMLElement;

  constructor(kind: 'hp' | 'mp' | 'gauge' | 'enemy-hp' | 'exp', title = '') {
    this.fill = h('div', { class: 'bar-fill' });
    this.label = h('span', { class: 'bar-label' });
    this.el = h('div', { class: `bar bar-${kind}` }, [
      title ? h('span', { class: 'bar-title' }, title) : null,
      h('div', { class: 'bar-track' }, [this.fill, this.label]),
    ]);
  }

  set(value: number, max: number, text?: string) {
    const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
    this.fill.style.width = `${ratio * 100}%`;
    this.label.textContent = text ?? `${Math.ceil(value)} / ${max}`;
    this.el.classList.toggle('low', ratio <= 0.25);
  }
}
