import type { ConfirmFn, Screen } from '../../app';
import { sfx } from '../../audio';
import { ARMORS, getEquipment, WEAPONS, type EquipmentDef } from '../../data/equipment';
import { ITEMS, MAX_ITEM_COUNT, usableOutsideBattle, type ItemDef } from '../../data/items';
import { playerStats, type PlayerData } from '../../game/player';
import { buyEquipment, buyItem, maxBuyable } from '../../game/town';
import { h } from '../dom';
import { Menu, type MenuItem } from '../menu';
import { StatusPanel } from '../statusPanel';

export type ShopKind = 'weapon' | 'armor' | 'item';

export interface ShopScreenOptions {
  kind: ShopKind;
  player: PlayerData;
  /** 買う前の確認ポップアップを出す */
  confirm: ConfirmFn;
  onBack: () => void;
  onChange?: () => void;
}

const SHOP_INFO: Record<ShopKind, { emoji: string; name: string; greeting: string }> = {
  weapon: { emoji: '🗡️', name: '武器屋「はがねの音」', greeting: '店主「いい剣は、いい打鍵から生まれるんだ」' },
  armor: { emoji: '🛡️', name: '防具屋「まもりの盾」', greeting: '店主「守りをかためれば、落ちついて打てるさ」' },
  item: { emoji: '🧺', name: '道具屋「ふくろう堂」', greeting: '店主「旅のおともに、どうぞごひいきに」' },
};

type ShopEntry = { type: 'item'; def: ItemDef } | { type: 'equipment'; def: EquipmentDef } | { type: 'back' };

/** 武器屋・防具屋・道具屋 */
export class ShopScreen implements Screen {
  readonly el: HTMLElement;
  private readonly menu: Menu;
  private readonly status: StatusPanel;
  private readonly messageEl: HTMLElement;
  private readonly detailEl: HTMLElement;
  private readonly entries: ShopEntry[];

  constructor(private readonly opts: ShopScreenOptions) {
    const info = SHOP_INFO[opts.kind];
    this.entries = [
      ...(opts.kind === 'item'
        ? ITEMS.map((def): ShopEntry => ({ type: 'item', def }))
        : (opts.kind === 'weapon' ? WEAPONS : ARMORS).map((def): ShopEntry => ({ type: 'equipment', def }))),
      { type: 'back' },
    ];
    this.status = new StatusPanel(opts.player);
    this.detailEl = h('div', { class: 'panel shop-detail' });
    this.menu = new Menu(this.items(), { numbered: true, showDescription: false, onSelect: (i) => this.renderDetail(i) });
    this.messageEl = h('div', { class: 'town-message' }, info.greeting);
    this.el = h('div', { class: 'shop' }, [
      h('div', { class: 'town-title' }, [h('span', { class: 'town-emoji' }, info.emoji), h('h2', {}, info.name)]),
      this.messageEl,
      h('div', { class: 'shop-body' }, [h('div', { class: 'panel shop-list' }, [this.menu.el]), this.detailEl, this.status.el]),
      h('div', { class: 'hint' }, [
        h('kbd', {}, '↑↓'),
        ' でえらぶと右にくわしく出ます　',
        h('kbd', {}, 'Enter'),
        ' で買う（確認が出ます）　',
        h('kbd', {}, 'Esc'),
        ' でもどる',
      ]),
    ]);
    this.renderDetail(this.menu.selectedIndex);
  }

  onKey(e: KeyboardEvent) {
    if (this.menu.handleKey(e)) return;
    if (e.key === 'Escape') this.opts.onBack();
  }

  // ---------------- 一覧 ----------------

  private items(): MenuItem[] {
    const p = this.opts.player;
    return this.entries.map((entry): MenuItem => {
      if (entry.type === 'back') return { label: '↩ 町にもどる', action: () => this.opts.onBack() };
      if (entry.type === 'item') {
        const item = entry.def;
        return {
          label: `${item.emoji} ${item.name}`,
          note: `${item.price} G`,
          dim: maxBuyable(p, item.id) === 0,
          sound: null,
          action: () => this.askItem(item),
        };
      }
      const eq = entry.def;
      const owned = p.ownedEquipment.includes(eq.id);
      const equipped = p.weaponId === eq.id || p.armorId === eq.id;
      return {
        label: `${eq.emoji} ${eq.name}`,
        note: equipped ? 'そうびちゅう' : owned ? 'もっている' : `${eq.price} G`,
        disabled: equipped,
        dim: !owned && p.gold < eq.price,
        sound: null,
        action: () => this.askEquipment(eq),
      };
    });
  }

  // ---------------- くわしい説明 ----------------

  private renderDetail(index: number) {
    const entry = this.entries[index];
    if (!entry) return;
    if (entry.type === 'back') {
      this.detailEl.replaceChildren(
        detailHead('↩', '町にもどる', null),
        h('p', { class: 'shop-detail-desc' }, 'お店を出て、町の広場にもどる。'),
      );
      return;
    }
    if (entry.type === 'item') this.renderItemDetail(entry.def);
    else this.renderEquipmentDetail(entry.def);
  }

  private renderItemDetail(item: ItemDef) {
    const p = this.opts.player;
    const count = p.items[item.id] ?? 0;
    const where = usableOutsideBattle(item) ? 'バトル中・町・ダンジョンの通路' : 'バトル中だけ';
    this.detailEl.replaceChildren(
      detailHead(item.emoji, item.name, `${item.price} G`),
      h('p', { class: 'shop-detail-desc' }, item.description),
      h('dl', { class: 'shop-detail-facts' }, [
        h('dt', {}, 'もっている数'),
        h('dd', {}, `${count} こ`),
        h('dt', {}, '使える場所'),
        h('dd', {}, where),
      ]),
      this.itemState(item, count),
    );
  }

  private itemState(item: ItemDef, count: number): HTMLElement {
    const p = this.opts.player;
    if (count >= MAX_ITEM_COUNT) return state('bad', `これ以上は持てない（最大 ${MAX_ITEM_COUNT} こ）`);
    if (p.gold < item.price) return state('bad', `ゴールドが あと ${item.price - p.gold} G 足りない`);
    return state('ok', 'Enter で買う（いくつ買うかは次の画面でえらべます）');
  }

  private renderEquipmentDetail(eq: EquipmentDef) {
    const p = this.opts.player;
    const owned = p.ownedEquipment.includes(eq.id);
    const equipped = p.weaponId === eq.id || p.armorId === eq.id;
    const current = getEquipment(eq.kind === 'weapon' ? p.weaponId : p.armorId);
    const bonusName = eq.kind === 'weapon' ? 'こうげき' : 'ぼうぎょ';
    const bonus = (x: EquipmentDef) => (eq.kind === 'weapon' ? x.atk : x.def);
    const priceText = equipped ? 'そうびちゅう' : owned ? 'もっている' : `${eq.price} G`;

    let st: HTMLElement;
    if (equipped) st = state('muted', 'いま装備している');
    else if (owned) st = state('ok', 'Enter で装備しなおす（お金はかからない）');
    else if (p.gold < eq.price) st = state('bad', `ゴールドが あと ${eq.price - p.gold} G 足りない`);
    else st = state('ok', 'Enter で買う（買うとすぐに装備します）');

    this.detailEl.replaceChildren(
      detailHead(eq.emoji, eq.name, priceText),
      h('p', { class: 'shop-detail-desc' }, eq.description),
      compareLine(p, eq),
      h('dl', { class: 'shop-detail-facts' }, [
        h('dt', {}, `${bonusName}の上乗せ`),
        h('dd', {}, `+${bonus(eq)}`),
        h('dt', {}, 'いまの装備'),
        h('dd', {}, `${current.emoji} ${current.name}（+${bonus(current)}）`),
      ]),
      st,
    );
  }

  // ---------------- 買う ----------------

  private askItem(item: ItemDef) {
    const p = this.opts.player;
    const count = p.items[item.id] ?? 0;
    if (count >= MAX_ITEM_COUNT) return this.fail('これ以上は持てない。');
    const max = maxBuyable(p, item.id);
    if (max === 0) return this.fail('店主「ゴールドが足りないみたいだね」');
    sfx.play('select');
    this.opts.confirm({
      emoji: item.emoji,
      title: `${item.name} を買いますか？`,
      lines: [item.description],
      quantity: {
        max,
        summary: (n) => [
          h('div', { class: 'dialog-total' }, `合計 ${item.price * n} G`),
          h('div', {}, `所持金 ${p.gold} G → ${p.gold - item.price * n} G`),
          h('div', {}, `もっている数 ${count} → ${count + n} こ`),
        ],
      },
      confirmLabel: 'かう',
      confirmSound: null,
      onConfirm: (n) => this.buyItem(item, n),
    });
  }

  private askEquipment(eq: EquipmentDef) {
    const p = this.opts.player;
    if (p.ownedEquipment.includes(eq.id)) {
      // 持っている装備はお金がかからないので、確認なしで装備しなおす
      buyEquipment(p, eq.id);
      this.messageEl.textContent = `${eq.name} を装備した。`;
      sfx.play('buy');
      this.refresh();
      return;
    }
    if (p.gold < eq.price) return this.fail('店主「ゴールドが足りないみたいだね」');
    sfx.play('select');
    this.opts.confirm({
      emoji: eq.emoji,
      title: `${eq.name} を買いますか？`,
      lines: [`${eq.price} G で買って、すぐに装備します。`, compareLine(p, eq), `所持金 ${p.gold} G → ${p.gold - eq.price} G`],
      confirmLabel: 'かう',
      confirmSound: null,
      onConfirm: () => this.buyEquipment(eq),
    });
  }

  private buyEquipment(eq: EquipmentDef) {
    const r = buyEquipment(this.opts.player, eq.id);
    if (r === 'ok') {
      this.messageEl.textContent = `${eq.name} を買って装備した！　店主「まいどあり！」`;
      sfx.play('buy');
    } else {
      this.fail('店主「ゴールドが足りないみたいだね」');
    }
    this.refresh();
  }

  private buyItem(item: ItemDef, n: number) {
    const r = buyItem(this.opts.player, item.id, n);
    if (r === 'ok') {
      this.messageEl.textContent = `${item.name} を ${n}こ 買った！（もっている数 ${this.opts.player.items[item.id]}こ）`;
      sfx.play('buy');
    } else {
      this.fail(r === 'full' ? 'これ以上は持てない。' : '店主「ゴールドが足りないみたいだね」');
    }
    this.refresh();
  }

  private fail(message: string) {
    this.messageEl.textContent = message;
    sfx.play('error');
  }

  private refresh() {
    this.status.update();
    this.menu.setItems(this.items());
    this.opts.onChange?.();
  }
}

function detailHead(emoji: string, name: string, price: string | null): HTMLElement {
  return h('div', { class: 'shop-detail-head' }, [
    h('span', { class: 'shop-detail-emoji' }, emoji),
    h('div', {}, [h('div', { class: 'shop-detail-name' }, name), price ? h('div', { class: 'shop-detail-price' }, price) : null]),
  ]);
}

function state(kind: 'ok' | 'bad' | 'muted', text: string): HTMLElement {
  return h('div', { class: `shop-detail-state ${kind}` }, text);
}

/** 「こうげき 10 → 19（+9）」のように、装備したときの変化を出す */
function compareLine(p: PlayerData, eq: EquipmentDef): HTMLElement {
  const stats = playerStats(p);
  const current = getEquipment(eq.kind === 'weapon' ? p.weaponId : p.armorId);
  const name = eq.kind === 'weapon' ? 'こうげき' : 'ぼうぎょ';
  const before = eq.kind === 'weapon' ? stats.atk : stats.def;
  const after = eq.kind === 'weapon' ? before - current.atk + eq.atk : before - current.def + eq.def;
  const diff = after - before;
  const cls = diff > 0 ? 'up' : diff < 0 ? 'down' : 'muted';
  const sign = diff > 0 ? `+${diff}` : diff < 0 ? `${diff}` : '±0';
  return h('div', { class: 'compare-line' }, [
    h('span', { class: 'muted' }, `${name} `),
    `${before} → `,
    h('b', {}, String(after)),
    h('span', { class: cls }, `（${sign}）`),
  ]);
}
