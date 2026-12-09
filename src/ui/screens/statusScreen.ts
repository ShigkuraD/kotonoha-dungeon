import type { Screen } from '../../app';
import { sfx } from '../../audio';
import { getEquipment } from '../../data/equipment';
import { getItem, ITEMS, usableOutsideBattle } from '../../data/items';
import { SPELLS } from '../../data/spells';
import { type PlayerData } from '../../game/player';
import { useItemOutside } from '../../game/town';
import { h } from '../dom';
import { Menu, type MenuItem } from '../menu';
import { StatusPanel } from '../statusPanel';

export interface StatusScreenOptions {
  player: PlayerData;
  onBack: () => void;
  onChange?: () => void;
  /** 追加で表示するもの（プレイ統計など） */
  extra?: HTMLElement;
}

/** ステータス・装備・まほう・どうぐの確認と、回復アイテムの使用 */
export class StatusScreen implements Screen {
  readonly el: HTMLElement;
  private readonly menu: Menu;
  private readonly status: StatusPanel;
  private readonly messageEl: HTMLElement;

  constructor(private readonly opts: StatusScreenOptions) {
    const p = opts.player;
    this.status = new StatusPanel(p);
    this.menu = new Menu(this.items());
    this.messageEl = h('div', { class: 'town-message' }, '回復アイテムを選ぶと使える。');

    const weapon = getEquipment(p.weaponId);
    const armor = getEquipment(p.armorId);
    const spells = SPELLS.map((s) =>
      h('li', { class: s.learnLevel <= p.level ? '' : 'locked' }, [
        `${s.emoji} ${s.name}`,
        h('span', { class: 'muted small' }, s.learnLevel <= p.level ? `　MP ${s.mp}　${s.description}` : `　Lv ${s.learnLevel} でおぼえる`),
      ]),
    );

    this.el = h('div', { class: 'status-screen' }, [
      h('div', { class: 'town-title' }, [h('span', { class: 'town-emoji' }, '📜'), h('h2', {}, 'ステータス')]),
      h('div', { class: 'town-body' }, [
        h('div', { class: 'status-col' }, [
          this.status.el,
          h('div', { class: 'panel' }, [
            h('h3', {}, 'そうび'),
            h('div', {}, `ぶき：${weapon.emoji} ${weapon.name}（こうげき +${weapon.atk}）`),
            h('div', {}, `ぼうぐ：${armor.emoji} ${armor.name}（ぼうぎょ +${armor.def}）`),
            h('h3', { class: 'mt' }, 'まほう'),
            h('ul', { class: 'spell-list' }, spells),
          ]),
        ]),
        h('div', { class: 'status-col' }, [h('div', { class: 'panel' }, [h('h3', {}, 'どうぐ'), this.menu.el]), this.messageEl]),
      ]),
      opts.extra ?? null,
      h('div', { class: 'hint' }, [h('kbd', {}, 'Esc'), ' でもどる']),
    ]);
  }

  onKey(e: KeyboardEvent) {
    if (this.menu.handleKey(e)) return;
    if (e.key === 'Escape') this.opts.onBack();
  }

  private items(): MenuItem[] {
    const p = this.opts.player;
    const list: MenuItem[] = ITEMS.filter((i) => (p.items[i.id] ?? 0) > 0).map((item) => ({
      label: `${item.emoji} ${item.name}`,
      note: `×${p.items[item.id]}`,
      description: item.description + (usableOutsideBattle(item) ? '' : '（バトル中だけ使える）'),
      dim: !usableOutsideBattle(item),
      sound: null,
      action: () => this.use(item.id),
    }));
    list.push({ label: '↩ もどる', description: '', action: () => this.opts.onBack() });
    return list;
  }

  private use(id: string) {
    const item = getItem(id);
    if (!usableOutsideBattle(item)) {
      this.messageEl.textContent = `${item.name} はバトル中に使う道具だ。`;
      sfx.play('error');
      return;
    }
    const r = useItemOutside(this.opts.player, id);
    if (!r) {
      this.messageEl.textContent = 'いまは使う必要がなさそうだ。';
      sfx.play('error');
      return;
    }
    this.messageEl.textContent = `${item.name} を使った！ ${r.hp ? `HPが ${r.hp}` : `MPが ${r.mp}`} 回復した。`;
    sfx.play('heal');
    this.status.update();
    this.menu.setItems(this.items());
    this.opts.onChange?.();
  }
}
