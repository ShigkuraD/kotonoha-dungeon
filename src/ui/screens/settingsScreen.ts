import type { Screen } from '../../app';
import { bgm, sfx } from '../../audio';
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
/** メニューの中で「BGM の音量」が何番目か */
const VOLUME_INDEX = 2;

/** 設定画面：効果音・BGM・ローマ字ガイド・難易度 */
export class SettingsScreen implements Screen {
  readonly el: HTMLElement;
  private readonly menu: Menu;

  constructor(private readonly opts: SettingsScreenOptions) {
    this.menu = new Menu(this.items());
    this.el = h('div', { class: 'settings' }, [
      h('div', { class: 'town-title' }, [h('span', { class: 'town-emoji' }, '⚙️'), h('h2', {}, 'せってい')]),
      h('div', { class: 'panel narrow wide' }, [this.menu.el]),
      h('div', { class: 'hint' }, [
        h('kbd', {}, 'Enter'),
        ' で切りかえ　',
        h('kbd', {}, '←→'),
        ' で音量　',
        h('kbd', {}, 'Esc'),
        ' でもどる',
      ]),
      h('p', { class: 'credit' }, '音楽：魔王魂'),
    ]);
  }

  onKey(e: KeyboardEvent) {
    // 音量の行では ←→ で音量を変える（ほかの行ではメニューの移動）
    if (this.menu.selectedIndex === VOLUME_INDEX && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      this.changeVolume(e.key === 'ArrowLeft' ? -10 : 10);
      return;
    }
    if (this.menu.handleKey(e)) return;
    if (e.key === 'Escape') this.opts.onBack();
  }

  private items(): MenuItem[] {
    const s = this.opts.settings;
    const now = bgm.nowPlaying;
    return [
      {
        label: '🔊 効果音',
        note: s.sound ? 'ON' : 'OFF',
        description: 'キーを打つ音や攻撃の音を鳴らす。',
        action: () => this.update({ sound: !s.sound }),
      },
      {
        label: '🎵 BGM',
        note: s.music ? 'ON' : 'OFF',
        description: now ? `いま流れている曲：「${now.title}」（音楽：魔王魂）` : '場面に合わせて音楽を流す。（音楽：魔王魂）',
        action: () => this.update({ music: !s.music }),
      },
      {
        label: '🎚️ BGM の音量',
        note: volumeBar(s.musicVolume),
        description: '←→ で 10 ずつ変えられる（Enter でも上がる）。',
        sound: null,
        action: () => this.changeVolume(s.musicVolume >= 100 ? -100 : 10),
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

  private changeVolume(d: number) {
    const v = Math.max(0, Math.min(100, this.opts.settings.musicVolume + d));
    if (v === this.opts.settings.musicVolume) return;
    sfx.play('select');
    this.update({ musicVolume: v });
  }

  private update(patch: Partial<Settings>) {
    Object.assign(this.opts.settings, patch);
    this.opts.onChange(this.opts.settings);
    if (patch.sound) sfx.play('confirm'); // ON にしたときに音で知らせる
    this.menu.setItems(this.items());
  }
}

/** 音量を「■■■■■□□□□□ 50」のように表す */
function volumeBar(v: number): string {
  const n = Math.round(v / 10);
  return `${'■'.repeat(n)}${'□'.repeat(10 - n)} ${v}`;
}
