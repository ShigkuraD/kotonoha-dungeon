import type { Screen } from '../../app';
import { sfx } from '../../audio';
import { ARMORS, getEquipment, WEAPONS, type EquipmentDef } from '../../data/equipment';
import { ITEMS, MAX_ITEM_COUNT } from '../../data/items';
import { playerStats, type PlayerData } from '../../game/player';
import { buyEquipment, buyItem } from '../../game/town';
import { h } from '../dom';
import { Menu, type MenuItem } from '../menu';
import { StatusPanel } from '../statusPanel';

export type ShopKind = 'weapon' | 'armor' | 'item';

export interface ShopScreenOptions {
  kind: ShopKind;
  player: PlayerData;
  onBack: () => void;
  onChange?: () => void;
}

const SHOP_INFO: Record<ShopKind, { emoji: string; name: string; greeting: string }> = {
  weapon: { emoji: '🗡️', name: '武器屋「はがねの音」', greeting: '店主「いい剣は、いい打鍵から生まれるんだ」' },
  armor: { emoji: '🛡️', name: '防具屋「まもりの盾」', greeting: '店主「守りをかためれば、落ちついて打てるさ」' },
  item: { emoji: '🧺', name: '道具屋「ふくろう堂」', greeting: '店主「旅のおともに、どうぞごひいきに」' },
};

/** 武器屋・防具屋・道具屋 */
export class ShopScreen implements Screen {
  readonly el: HTMLElement;
  private readonly menu: Menu;
  private readonly status: StatusPanel;
  private readonly messageEl: HTMLElement;

  constructor(private readonly opts: ShopScreenOptions) {
    const info = SHOP_INFO[opts.kind];
    this.status = new StatusPanel(opts.player);
    this.menu = new Menu(this.items(), { numbered: true });
    this.messageEl = h('div', { class: 'town-message' }, info.greeting);
    this.el = h('div', { class: 'shop' }, [
      h('div', { class: 'town-title' }, [h('span', { class: 'town-emoji' }, info.emoji), h('h2', {}, info.name)]),
      this.messageEl,
      h('div', { class: 'town-body' }, [h('div', { class: 'panel' }, [this.menu.el]), this.status.el]),
      h('div', { class: 'hint' }, [h('kbd', {}, 'Enter'), ' で買う・装備する　', h('kbd', {}, 'Esc'), ' でもどる']),
    ]);
  }

  onKey(e: KeyboardEvent) {
    if (this.menu.handleKey(e)) return;
    if (e.key === 'Escape') this.opts.onBack();
  }

  private items(): MenuItem[] {
    const p = this.opts.player;
    const list: MenuItem[] =
      this.opts.kind === 'item'
        ? ITEMS.map((item) => ({
            label: `${item.emoji} ${item.name}`,
            note: `${item.price} G（${p.items[item.id] ?? 0}こ）`,
            description: item.description,
            dim: p.gold < item.price || (p.items[item.id] ?? 0) >= MAX_ITEM_COUNT,
            sound: null,
            action: () => this.buyItem(item.id),
          }))
        : (this.opts.kind === 'weapon' ? WEAPONS : ARMORS).map((eq) => this.equipmentItem(eq));
    list.push({ label: '↩ 町にもどる', description: '', action: () => this.opts.onBack() });
    return list;
  }

  private equipmentItem(eq: EquipmentDef): MenuItem {
    const p = this.opts.player;
    const owned = p.ownedEquipment.includes(eq.id);
    const equipped = p.weaponId === eq.id || p.armorId === eq.id;
    const stats = playerStats(p);
    const current = getEquipment(eq.kind === 'weapon' ? p.weaponId : p.armorId);
    const compare =
      eq.kind === 'weapon'
        ? `こうげき ${stats.atk} → ${stats.atk - current.atk + eq.atk}`
        : `ぼうぎょ ${stats.def} → ${stats.def - current.def + eq.def}`;
    return {
      label: `${eq.emoji} ${eq.name}`,
      note: equipped ? 'そうびちゅう' : owned ? 'もっている' : `${eq.price} G`,
      description: `${eq.description}　${compare}`,
      disabled: equipped,
      dim: !owned && p.gold < eq.price,
      sound: null,
      action: () => this.buyEquipment(eq.id),
    };
  }

  private buyEquipment(id: string) {
    const eq = getEquipment(id);
    const r = buyEquipment(this.opts.player, id);
    if (r === 'ok') {
      this.messageEl.textContent = `${eq.name} を買って装備した！　店主「まいどあり！」`;
      sfx.play('buy');
    } else if (r === 'equipped') {
      this.messageEl.textContent = `${eq.name} を装備した。`;
      sfx.play('buy');
    } else {
      this.messageEl.textContent = '店主「ゴールドが足りないみたいだね」';
      sfx.play('error');
    }
    this.refresh();
  }

  private buyItem(id: string) {
    const item = ITEMS.find((i) => i.id === id)!;
    const r = buyItem(this.opts.player, id);
    if (r === 'ok') {
      this.messageEl.textContent = `${item.name} を買った！（${this.opts.player.items[id]}こ）`;
      sfx.play('buy');
    } else {
      this.messageEl.textContent = r === 'full' ? 'これ以上は持てない。' : '店主「ゴールドが足りないみたいだね」';
      sfx.play('error');
    }
    this.refresh();
  }

  private refresh() {
    this.status.update();
    this.menu.setItems(this.items());
    this.opts.onChange?.();
  }
}
