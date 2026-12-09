import type { Screen } from '../../app';
import { sfx } from '../../audio';
import type { EnemyDef } from '../../data/types';
import { getFloor } from '../../data/floors';
import type { LevelUp, PlayerData } from '../../game/player';
import { h } from '../dom';
import { Menu, type MenuItem } from '../menu';
import { StatusPanel } from '../statusPanel';

export interface ResultScreenOptions {
  player: PlayerData;
  enemy: EnemyDef;
  exp: number;
  gold: number;
  levelUps: LevelUp[];
  outcome: 'next' | 'floorCleared' | 'gameCleared';
  floor: number;
  /** バトルの統計など、追加で表示するもの */
  extra?: HTMLElement;
  choices: MenuItem[];
}

/** バトルに勝ったあとのリザルト画面 */
export class ResultScreen implements Screen {
  readonly el: HTMLElement;
  private readonly menu: Menu;

  constructor(private readonly opts: ResultScreenOptions) {
    this.menu = new Menu(opts.choices);
    const title =
      opts.outcome === 'gameCleared'
        ? '闇の王をたおした！'
        : opts.outcome === 'floorCleared'
          ? `${opts.floor}階「${getFloor(opts.floor).name}」クリア！`
          : 'しょうり！';

    const levelUps = opts.levelUps.map((u) =>
      h('div', { class: 'levelup-box' }, [
        h('div', { class: 'levelup-title' }, `LEVEL UP!  Lv ${u.level}`),
        h('div', { class: 'levelup-stats' }, [
          stat('HP', u.before.maxHp, u.after.maxHp),
          stat('MP', u.before.maxMp, u.after.maxMp),
          stat('こうげき', u.before.atk, u.after.atk),
          stat('ぼうぎょ', u.before.def, u.after.def),
        ]),
      ]),
    );

    this.el = h('div', { class: 'result' }, [
      h('h2', { class: `result-title${opts.outcome !== 'next' ? ' big' : ''}` }, title),
      h('div', { class: 'result-enemy' }, [h('span', { class: 'result-emoji' }, opts.enemy.emoji), `${opts.enemy.name} をたおした！`]),
      h('div', { class: 'result-rewards' }, [
        h('div', {}, [h('span', { class: 'muted' }, 'けいけんち '), h('b', {}, `+${opts.exp}`)]),
        h('div', {}, [h('span', { class: 'muted' }, 'ゴールド '), h('b', {}, `+${opts.gold} G`)]),
      ]),
      ...levelUps,
      opts.extra ?? null,
      h('div', { class: 'result-bottom' }, [new StatusPanel(opts.player).el, h('div', { class: 'panel' }, [this.menu.el])]),
    ]);
  }

  onMount() {
    if (this.opts.outcome !== 'next') sfx.play('clear');
    if (this.opts.levelUps.length > 0) {
      // レベルアップの演出：光の輪と大きな文字
      setTimeout(() => sfx.play('levelUp'), this.opts.outcome !== 'next' ? 900 : 150);
      const burst = h('div', { class: 'levelup-burst' }, [h('div', { class: 'levelup-ring' }), h('div', { class: 'levelup-big' }, 'LEVEL UP!')]);
      this.el.append(burst);
      setTimeout(() => burst.remove(), 1600);
    }
  }

  onKey(e: KeyboardEvent) {
    this.menu.handleKey(e);
  }
}

function stat(name: string, before: number, after: number): HTMLElement {
  return h('div', {}, [h('span', { class: 'muted' }, `${name} `), `${before} → `, h('b', {}, String(after)), h('span', { class: 'up' }, ` (+${after - before})`)]);
}
