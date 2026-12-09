import type { Screen } from '../../app';
import { getEnemy } from '../../data/enemies';
import { getFloor } from '../../data/floors';
import type { DungeonRun } from '../../game/dungeon';
import type { PlayerData } from '../../game/player';
import { setBackdrop } from '../backdrop';
import { h } from '../dom';
import { Menu, type MenuItem } from '../menu';
import { StatusPanel } from '../statusPanel';

export interface DungeonScreenOptions {
  player: PlayerData;
  run: DungeonRun;
  onProceed: () => void;
  onItems?: () => void;
  onReturnToTown?: () => void;
}

/** ダンジョンの階層画面：いまの階と進み具合を表示する */
export class DungeonScreen implements Screen {
  readonly el: HTMLElement;
  private readonly menu: Menu;

  constructor(private readonly opts: DungeonScreenOptions) {
    const { run } = opts;
    const floor = getFloor(run.floor);
    const steps: HTMLElement[] = [];
    for (let i = 0; i <= floor.battles; i++) {
      const isBoss = i === floor.battles;
      const cls = i < run.step ? 'done' : i === run.step ? 'current' : '';
      steps.push(h('div', { class: `step ${cls}${isBoss ? ' boss' : ''}` }, isBoss ? '👑' : '⚔️'));
      if (!isBoss) steps.push(h('div', { class: `step-line ${i < run.step ? 'done' : ''}` }));
    }
    const isBoss = run.step >= floor.battles;
    const items: MenuItem[] = [
      {
        label: isBoss ? `ボス「${getEnemy(floor.boss).name}」にいどむ` : 'おくへ すすむ',
        description: isBoss ? 'この階のボスが待ちかまえている…！' : `${run.step + 1} 戦目。魔物があらわれるかもしれない。`,
        action: () => opts.onProceed(),
      },
    ];
    if (opts.onItems) {
      items.push({ label: 'ステータス・どうぐ', description: '回復アイテムを使って、つぎの戦いにそなえる', action: () => opts.onItems!() });
    }
    if (opts.onReturnToTown) {
      items.push({
        label: '町にもどる',
        description:
          run.step > 0
            ? '町で休んだり買い物をしたりできる。ただし、この階の進み具合はリセットされる'
            : '町にもどって休んだり買い物をしたりできる',
        action: () => opts.onReturnToTown!(),
      });
    }
    this.menu = new Menu(items);
    this.el = h('div', { class: 'dungeon' }, [
      h('div', { class: 'floor-title' }, [
        h('span', { class: 'floor-emoji' }, floor.emoji),
        h('div', {}, [h('div', { class: 'floor-number' }, `${floor.floor} 階`), h('h2', {}, floor.name)]),
      ]),
      h('p', { class: 'floor-desc' }, floor.description),
      h('div', { class: 'progress-track' }, steps),
      h('div', { class: 'dungeon-body' }, [new StatusPanel(opts.player).el, h('div', { class: 'panel' }, [this.menu.el])]),
    ]);
    setBackdrop(floor.background);
  }

  onKey(e: KeyboardEvent) {
    if (this.menu.handleKey(e)) return;
    if (e.key === 'Escape' && this.opts.onReturnToTown) this.opts.onReturnToTown();
  }
}
