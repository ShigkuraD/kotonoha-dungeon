import type { Screen } from '../../app';
import { sfx } from '../../audio';
import { DIFFICULTY_NAMES, DIFFICULTY_SPEED, type Difficulty, type Settings } from '../../game/settings';
import { h } from '../dom';
import { Menu, type MenuItem } from '../menu';

export interface SettingsScreenOptions {
  settings: Settings;
  /** 値が変わるたびに呼ばれる（保存と反映） */
  onChange: (s: Settings) => void;
  onBack: () => void;
}

const ORDER: Difficulty[] = ['easy', 'normal', 'hard'];

/** 設定画面：効果音・ローマ字ガイド・難易度 */
export class SettingsScreen implements Screen {
  readonly el: HTMLElement;
  private readonly menu: Menu;

  constructor(private readonly opts: SettingsScreenOptions) {
    this.menu = new Menu(this.items());
    this.el = h('div', { class: 'settings' }, [
      h('div', { class: 'town-title' }, [h('span', { class: 'town-emoji' }, '⚙️'), h('h2', {}, 'せってい')]),
      h('div', { class: 'panel narrow wide' }, [this.menu.el]),
      h('div', { class: 'hint' }, [h('kbd', {}, 'Enter'), ' で切りかえ　', h('kbd', {}, 'Esc'), ' でもどる']),
    ]);
  }

  onKey(e: KeyboardEvent) {
    if (this.menu.handleKey(e)) return;
    if (e.key === 'Escape') this.opts.onBack();
  }

  private items(): MenuItem[] {
    const s = this.opts.settings;
    return [
      {
        label: '🔊 効果音',
        note: s.sound ? 'ON' : 'OFF',
        description: 'キーを打つ音や攻撃の音を鳴らす。',
        action: () => this.update({ sound: !s.sound }),
      },
      {
        label: '🔤 ローマ字ガイド',
        note: s.showGuide ? '表示' : '非表示',
        description: 'お題の下に打ち方（ローマ字）を表示する。慣れてきたら非表示にしてみよう。',
        action: () => this.update({ showGuide: !s.showGuide }),
      },
      {
        label: '⚔️ 難易度',
        note: DIFFICULTY_NAMES[s.difficulty],
        description: `敵の攻撃の速さ。やさしい ×${DIFFICULTY_SPEED.easy} ／ ふつう ×${DIFFICULTY_SPEED.normal} ／ むずかしい ×${DIFFICULTY_SPEED.hard}`,
        action: () => this.update({ difficulty: ORDER[(ORDER.indexOf(s.difficulty) + 1) % ORDER.length] }),
      },
      { label: '↩ もどる', action: () => this.opts.onBack() },
    ];
  }

  private update(patch: Partial<Settings>) {
    Object.assign(this.opts.settings, patch);
    this.opts.onChange(this.opts.settings);
    if (patch.sound) sfx.play('confirm'); // ON にしたときに音で知らせる
    this.menu.setItems(this.items());
  }
}
