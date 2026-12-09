import type { Screen } from '../../app';
import { bgm, sfx } from '../../audio';
import {
  DIFFICULTY_NAMES,
  DIFFICULTY_SPEED,
  TOPIC_DISPLAY_NAMES,
  type Difficulty,
  type Settings,
  type TopicDisplay,
} from '../../game/settings';
import { h } from '../dom';
import { Menu, type MenuItem } from '../menu';

export interface SettingsScreenOptions {
  settings: Settings;
  /** 値が変わるたびに呼ばれる（保存と反映）。changed は変わった項目 */
  onChange: (s: Settings, changed: Partial<Settings>) => void;
  onBack: () => void;
  /** 最初にカーソルを置く行 */
  initialIndex?: number;
}

const DIFFICULTY_ORDER: Difficulty[] = ['easy', 'normal', 'hard'];
const DISPLAY_ORDER: TopicDisplay[] = ['both', 'kanji', 'kana'];

type VolumeKey = 'soundVolume' | 'musicVolume';

/** 設定画面：効果音・BGM・文字の表示・ローマ字ガイド・難易度 */
export class SettingsScreen implements Screen {
  readonly el: HTMLElement;
  private readonly menu: Menu;
  /** ←→ で音量を変えられる行（行の番号 → どの音量か） */
  private volumeRows = new Map<number, VolumeKey>();

  constructor(private readonly opts: SettingsScreenOptions) {
    this.menu = new Menu(this.items());
    if (opts.initialIndex !== undefined) this.menu.select(opts.initialIndex);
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
      h('p', { class: 'credit' }, '音楽：魔王魂　／　効果音：効果音ラボ'),
    ]);
  }

  get selectedIndex(): number {
    return this.menu.selectedIndex;
  }

  onKey(e: KeyboardEvent) {
    // 音量の行では ←→ で音量を変える（ほかの行ではメニューの移動）
    const volume = this.volumeRows.get(this.menu.selectedIndex);
    if (volume && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      this.changeVolume(volume, e.key === 'ArrowLeft' ? -10 : 10);
      return;
    }
    if (this.menu.handleKey(e)) return;
    if (e.key === 'Escape') this.opts.onBack();
  }

  private items(): MenuItem[] {
    const s = this.opts.settings;
    const now = bgm.nowPlaying;
    const items: MenuItem[] = [
      {
        label: '🔊 効果音',
        note: s.sound ? 'ON' : 'OFF',
        description: 'キーを打つ音や攻撃の音を鳴らす。（効果音：効果音ラボ）',
        action: () => this.update({ sound: !s.sound }),
      },
      this.volumeItem('🔉 効果音の音量', 'soundVolume'),
      {
        label: '🎵 BGM',
        note: s.music ? 'ON' : 'OFF',
        description: now ? `いま流れている曲：「${now.title}」（音楽：魔王魂）` : '場面に合わせて音楽を流す。（音楽：魔王魂）',
        action: () => this.update({ music: !s.music }),
      },
      this.volumeItem('🎚️ BGM の音量', 'musicVolume'),
      {
        label: '🈁 画面の文字',
        note: s.kanji ? '漢字' : 'ひらがな多め',
        description: 'メニューや文章の言葉を漢字で出す（例：攻撃・魔法・道具・逃げる）。お題の表示は変わらない。',
        action: () => this.update({ kanji: !s.kanji }),
      },
      {
        label: '📝 お題の出し方',
        note: TOPIC_DISPLAY_NAMES[s.topicDisplay],
        description: '漢字とよみ ／ 漢字だけ（読みを知っている人向け）／ ひらがなだけ（漢字が苦手な人向け）',
        action: () => this.update({ topicDisplay: next(DISPLAY_ORDER, s.topicDisplay) }),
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
        action: () => this.update({ difficulty: next(DIFFICULTY_ORDER, s.difficulty) }),
      },
      { label: '↩ もどる', action: () => this.opts.onBack() },
    ];
    this.volumeRows = new Map([
      [1, 'soundVolume'],
      [3, 'musicVolume'],
    ]);
    return items;
  }

  private volumeItem(label: string, key: VolumeKey): MenuItem {
    const v = this.opts.settings[key];
    return {
      label,
      note: volumeBar(v),
      description: '←→ で 10 ずつ変えられる（Enter でも上がる）。',
      sound: null,
      action: () => this.changeVolume(key, v >= 100 ? -100 : 10),
    };
  }

  private changeVolume(key: VolumeKey, d: number) {
    const v = Math.max(0, Math.min(100, this.opts.settings[key] + d));
    if (v === this.opts.settings[key]) return;
    this.update({ [key]: v });
    // 効果音の音量は、変えたあとの大きさで鳴らして聞かせる
    sfx.play(key === 'soundVolume' ? 'confirm' : 'select');
  }

  private update(patch: Partial<Settings>) {
    Object.assign(this.opts.settings, patch);
    this.opts.onChange(this.opts.settings, patch);
    if (patch.sound) sfx.play('confirm'); // ON にしたときに音で知らせる
    this.menu.setItems(this.items());
  }
}

function next<T>(order: T[], current: T): T {
  return order[(order.indexOf(current) + 1) % order.length];
}

/** 音量を「■■■■■□□□□□ 50」のように表す */
function volumeBar(v: number): string {
  const n = Math.round(v / 10);
  return `${'■'.repeat(n)}${'□'.repeat(10 - n)} ${v}`;
}
