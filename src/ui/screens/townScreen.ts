import type { Screen } from '../../app';
import { sfx } from '../../audio';
import { FLOORS, LAST_FLOOR } from '../../data/floors';
import type { PlayerData } from '../../game/player';
import { innPrice, stayAtInn } from '../../game/town';
import { setBackdrop } from '../backdrop';
import { h } from '../dom';
import { Menu, type MenuItem } from '../menu';
import { StatusPanel } from '../statusPanel';

export interface TownScreenOptions {
  player: PlayerData;
  /** 最初に出すメッセージ */
  message?: string;
  onDungeon: (floor: number) => void;
  onShop: (kind: 'weapon' | 'armor' | 'item') => void;
  onStatus: () => void;
  onSettings?: () => void;
  onTitle: () => void;
  /** 宿屋などで状態が変わったとき（セーブ用） */
  onChange?: () => void;
}

/** 町（拠点）の画面 */
export class TownScreen implements Screen {
  readonly el: HTMLElement;
  private readonly menu: Menu;
  private readonly status: StatusPanel;
  private readonly messageEl: HTMLElement;
  private choosingFloor = false;

  constructor(private readonly opts: TownScreenOptions) {
    this.status = new StatusPanel(opts.player);
    this.menu = new Menu(this.mainItems());
    this.messageEl = h('div', { class: 'town-message' }, opts.message ?? 'ようこそ、ことばの町「コトノハ」へ。');
    this.el = h('div', { class: 'town' }, [
      h('div', { class: 'town-title' }, [
        h('span', { class: 'town-emoji' }, '🏘️'),
        h('div', {}, [h('div', { class: 'floor-number' }, 'きょてん'), h('h2', {}, 'ことばの町 コトノハ')]),
      ]),
      this.messageEl,
      h('div', { class: 'town-body' }, [h('div', { class: 'panel' }, [this.menu.el]), this.status.el]),
      h('div', { class: 'hint' }, ['↑↓ か 数字キーでえらんで ', h('kbd', {}, 'Enter'), ' で決定']),
    ]);
    setBackdrop('radial-gradient(ellipse at top, #2d2550 0%, #12101f 65%)');
  }

  onKey(e: KeyboardEvent) {
    if (this.menu.handleKey(e)) return;
    if (e.key === 'Escape' && this.choosingFloor) this.showMain();
  }

  private say(text: string) {
    this.messageEl.textContent = text;
  }

  private mainItems(): MenuItem[] {
    const p = this.opts.player;
    const price = innPrice(p);
    const items: MenuItem[] = [
      { label: '⚔️ ダンジョンへ', description: 'ダンジョンにもぐる。クリアした階の次まで選べる。', action: () => this.showFloors() },
      { label: '🗡️ 武器屋', description: '攻撃力を上げる武器を売っている。', action: () => this.opts.onShop('weapon') },
      { label: '🛡️ 防具屋', description: '防御力を上げる防具を売っている。', action: () => this.opts.onShop('armor') },
      { label: '🧺 道具屋', description: '回復アイテムなどを売っている。', action: () => this.opts.onShop('item') },
      {
        label: '🛏️ 宿屋にとまる',
        note: `${price} G`,
        description: 'HPとMPをぜんぶ回復する。',
        sound: null,
        action: () => this.inn(),
      },
      { label: '📜 ステータス・どうぐ', description: '能力・装備・まほうの確認と、回復アイテムの使用。', action: () => this.opts.onStatus() },
    ];
    if (this.opts.onSettings) {
      items.push({ label: '⚙️ せってい', description: '効果音・ローマ字ガイド・難易度をかえる。', action: () => this.opts.onSettings!() });
    }
    items.push({ label: '🏠 タイトルへ', description: 'タイトル画面にもどる（町に着いたときに自動でセーブ済み）。', action: () => this.opts.onTitle() });
    return items;
  }

  private showMain() {
    this.choosingFloor = false;
    this.menu.setItems(this.mainItems(), false);
  }

  private showFloors() {
    const p = this.opts.player;
    const max = Math.min(LAST_FLOOR, p.clearedFloor + 1);
    const items: MenuItem[] = FLOORS.filter((f) => f.floor <= max).map((f) => ({
      label: `${f.emoji} ${f.floor}階 ${f.name}`,
      note: f.floor <= p.clearedFloor ? 'クリア済み' : 'みとうは',
      description: f.description,
      action: () => this.opts.onDungeon(f.floor),
    }));
    items.push({ label: '↩ もどる', description: '', action: () => this.showMain() });
    this.choosingFloor = true;
    this.menu.setItems(items, false);
    this.menu.select(max - 1); // まだクリアしていない一番深い階を最初に選んでおく
    this.say('どの階へ行く？　[Esc] でもどる');
  }

  private inn() {
    const p = this.opts.player;
    const price = innPrice(p);
    const r = stayAtInn(p);
    if (r === 'ok') {
      this.say(`${price} G はらって ぐっすり休んだ。HPとMPが全回復した！`);
      sfx.play('heal');
      this.opts.onChange?.();
    } else if (r === 'alreadyFull') {
      this.say('宿屋の主人「元気いっぱいのようだね。またおいで」');
    } else {
      this.say('宿屋の主人「おや、お金が足りないようだね…」');
      sfx.play('error');
    }
    this.status.update();
    this.menu.setItems(this.mainItems());
  }
}
