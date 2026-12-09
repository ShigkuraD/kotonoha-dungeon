import { expToNext, playerStats, type PlayerData } from '../game/player';
import { Bar } from './bar';
import { h } from './dom';

/** レベル・HP・MP・経験値・ゴールドなどをまとめて表示するパネル */
export class StatusPanel {
  readonly el: HTMLElement;
  private readonly hp = new Bar('hp', 'HP');
  private readonly mp = new Bar('mp', 'MP');
  private readonly exp = new Bar('exp', 'EXP');
  private readonly head: HTMLElement;
  private readonly detail: HTMLElement;

  constructor(private readonly player: PlayerData) {
    this.head = h('div', { class: 'status-head' });
    this.detail = h('div', { class: 'status-detail' });
    this.el = h('div', { class: 'panel status-panel' }, [this.head, this.hp.el, this.mp.el, this.exp.el, this.detail]);
    this.update();
  }

  update() {
    const p = this.player;
    const s = playerStats(p);
    this.head.replaceChildren(
      h('span', { class: 'status-level' }, `Lv ${p.level}`),
      h('span', { class: 'status-gold' }, `💰 ${p.gold} G`),
    );
    this.hp.set(p.hp, s.maxHp);
    this.mp.set(p.mp, s.maxMp);
    const need = expToNext(p.level);
    this.exp.set(p.exp, need, `あと ${need - p.exp}`);
    this.detail.textContent = `こうげき ${s.atk}　ぼうぎょ ${s.def}`;
  }
}
