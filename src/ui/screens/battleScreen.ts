import type { Screen } from '../../app';
import { bgm, sfx, type SoundName } from '../../audio';
import { isTypingKey } from '../../engine/keyInput';
import { Battle, type BattleEvent, type BattleOptions, type BattlePlayer } from '../../game/battle';
import { accuracy, TypingSession } from '../../game/stats';
import type { EnemyDef } from '../../data/types';
import { Bar } from '../bar';
import { h } from '../dom';
import type { TopicDisplay } from '../../game/settings';
import { TopicView } from '../topicView';

export type BattleResult = 'victory' | 'defeat' | 'escape';

export interface BattleScreenOptions {
  enemy: EnemyDef;
  player: BattlePlayer;
  /** 画面上部に出す見出し（「1階 ささやきの森 2/3」など） */
  header?: string;
  battleOptions?: BattleOptions;
  /** ローマ字ガイドを表示するか */
  showGuide?: boolean;
  /** お題の出し方 */
  topicDisplay?: TopicDisplay;
  onEnd: (result: BattleResult, battle: Battle, session: TypingSession) => void;
}

/** バトル画面：上に敵、中央にお題、下にプレイヤーのHP/MPとコンボ */
export class BattleScreen implements Screen {
  readonly el: HTMLElement;
  private readonly battle: Battle;
  private readonly session = new TypingSession();
  private readonly topicView = new TopicView();
  private readonly enemyHpBar = new Bar('enemy-hp');
  private readonly gaugeBar = new Bar('gauge', '攻撃');
  private readonly hpBar = new Bar('hp', 'HP');
  private readonly mpBar = new Bar('mp', 'MP');
  private readonly comboEl: HTMLElement;
  private readonly enemyEmoji: HTMLElement;
  private readonly message: HTMLElement;
  private readonly fx: HTMLElement;
  private readonly castLabel: HTMLElement;
  private readonly menuEl: HTMLElement;
  private readonly commandBar: HTMLElement;
  private readonly hud: HTMLElement;
  private readonly liveStats: HTMLElement;
  private timer = 0;
  private last = 0;

  constructor(private readonly opts: BattleScreenOptions) {
    this.battle = new Battle(opts.enemy, opts.player, opts.battleOptions);
    this.topicView.showGuide = opts.showGuide ?? true;
    this.topicView.display = opts.topicDisplay ?? 'both';
    const e = opts.enemy;
    this.enemyEmoji = h('div', { class: `enemy-emoji${e.boss ? ' boss' : ''}` }, e.emoji);
    this.message = h('div', { class: 'battle-message' }, e.intro ? `${e.name}「${e.intro}」` : `${e.name} があらわれた！`);
    this.fx = h('div', { class: 'fx-layer' });
    this.comboEl = h('div', { class: 'combo' });
    this.castLabel = h('div', { class: 'cast-label' });
    this.menuEl = h('div', { class: 'battle-menu' });
    this.commandBar = h('div', { class: 'command-bar' });
    this.liveStats = h('div', { class: 'live-stats' });
    this.hud = h('div', { class: 'player-hud' }, [
      h('div', { class: 'player-bars' }, [this.hpBar.el, this.mpBar.el]),
      this.comboEl,
    ]);
    this.el = h('div', { class: `battle${e.boss ? ' boss-battle' : ''}` }, [
      h('div', { class: 'battle-header' }, [
        h('span', {}, [opts.header ?? '', e.boss ? h('span', { class: 'boss-tag' }, 'BOSS') : null]),
        this.liveStats,
      ]),
      h('div', { class: 'enemy-area' }, [
        this.enemyEmoji,
        h('div', { class: 'enemy-name' }, e.name),
        this.enemyHpBar.el,
        this.gaugeBar.el,
        this.fx,
      ]),
      h('div', { class: 'topic-area' }, [this.castLabel, this.topicView.el, this.menuEl]),
      this.commandBar,
      this.message,
      this.hud,
    ]);
    this.topicView.set(this.battle.topic, this.battle.matcher);
    this.renderMode();
    this.render();
  }

  onMount() {
    if (this.opts.enemy.boss) sfx.play('boss');
    this.last = performance.now();
    this.timer = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(100, now - this.last); // 処理が止まっていた分はまとめて進めない
      this.last = now;
      if (document.hidden) return; // タブが裏にあるあいだは一時停止
      this.handle(this.battle.tick(dt));
    }, 33);
  }

  onUnmount() {
    clearInterval(this.timer);
  }

  onKey(e: KeyboardEvent) {
    const b = this.battle;
    if (b.isOver) {
      if (e.key === 'Enter') this.opts.onEnd(b.result!, b, this.session);
      return;
    }
    if (e.key === 'Escape') {
      this.handle(b.cancel());
      return;
    }
    if (b.mode === 'spellMenu' || b.mode === 'itemMenu') {
      if (/^[1-9]$/.test(e.key)) this.handle(b.choose(Number(e.key) - 1));
      else if (e.key === '0' || e.key === 'Backspace') this.handle(b.cancel());
      e.preventDefault();
      return;
    }
    if (/^[123]$/.test(e.key)) {
      this.handle(b.command(Number(e.key) as 1 | 2 | 3));
      return;
    }
    if (!isTypingKey(e)) return;
    e.preventDefault();
    this.handle(b.type(e.key));
  }

  private handle(events: BattleEvent[]) {
    const name = this.opts.enemy.name;
    let modeChanged = false;
    for (const ev of events) {
      switch (ev.type) {
        case 'correct':
          this.session.correct(this.battle.combo);
          sfx.play('type');
          break;
        case 'miss':
          this.session.miss(ev.expected);
          this.topicView.flashMiss();
          sfx.play('miss');
          break;
        case 'attack':
          this.popDamage(ev.damage, ev.critical);
          sfx.play(ev.critical ? 'critical' : 'attack');
          if (ev.critical) this.flash('critical');
          this.say(ev.critical ? `クリティカル！ ${name} に ${ev.damage} のダメージ！` : `${name} に ${ev.damage} のダメージ！`);
          break;
        case 'enemyAttack':
          this.shake();
          sfx.play('hurt');
          this.popPlayerDamage(`-${ev.damage}`, 'damage');
          this.say(`${name} のこうげき！ ${ev.damage} のダメージをうけた！`);
          break;
        case 'newTopic':
          this.topicView.set(this.battle.topic, this.battle.matcher, this.battle.mode === 'casting' ? 'spell' : 'attack');
          break;
        case 'mode':
          modeChanged = true;
          if (ev.mode !== 'attack') sfx.play('select');
          break;
        case 'notice':
          sfx.play('error');
          this.say(ev.text);
          break;
        case 'castStart':
          sfx.play('cast');
          this.say(`${ev.spell.emoji} ${ev.spell.name} の呪文をとなえはじめた…`);
          break;
        case 'spell':
          if (ev.damage !== undefined) {
            sfx.play(spellSound(ev.spell.id));
            this.flash('magic');
            this.popDamage(ev.damage, ev.critical, 'magic');
            this.say(`${ev.spell.emoji} ${ev.spell.name}！ ${name} に ${ev.damage} のダメージ！`);
          } else {
            sfx.play(spellSound(ev.spell.id));
            this.flash('heal');
            this.popPlayerDamage(`+${ev.heal ?? 0}`, 'heal');
            this.say(`${ev.spell.emoji} ${ev.spell.name}！ HPが ${ev.heal} 回復した！`);
          }
          break;
        case 'item':
          if (ev.damage !== undefined) {
            sfx.play('attack');
            this.popDamage(ev.damage, false);
            this.say(`${ev.item.emoji} ${ev.item.name} をつかった！ ${name} に ${ev.damage} のダメージ！`);
          } else if (ev.hp || ev.mp) {
            sfx.play('heal');
            this.flash('heal');
            this.popPlayerDamage(ev.hp ? `+${ev.hp}` : `MP+${ev.mp}`, 'heal');
            this.say(`${ev.item.emoji} ${ev.item.name} をつかった！ ${ev.hp ? `HPが ${ev.hp}` : `MPが ${ev.mp}`} 回復した！`);
          } else {
            this.say(`${ev.item.emoji} ${ev.item.name} をつかった！`);
          }
          break;
        case 'escapeFail':
          sfx.play('error');
          this.say('にげられなかった！ すきをつかれた！');
          break;
        case 'escape':
          sfx.play('escape');
          this.el.classList.add('escaped');
          this.say('うまく にげきれた！　[Enter] でつぎへ');
          break;
        case 'victory':
          sfx.play('victory');
          bgm.stop(); // 勝ったら戦闘曲をフェードアウトして、ファンファーレを聞かせる
          this.castLabel.style.display = 'none';
          this.enemyEmoji.classList.add('defeated');
          this.say(`${name} をたおした！　[Enter] でつぎへ`);
          break;
        case 'defeat':
          sfx.play('gameOver');
          bgm.stop();
          this.el.classList.add('defeat');
          this.say('ちからつきた…　[Enter] でつづける');
          break;
      }
    }
    if (modeChanged) this.renderMode();
    if (events.length > 0) this.topicView.update();
    this.render();
  }

  private say(text: string) {
    this.message.textContent = text;
  }

  /** まほう・どうぐメニューやコマンドの表示を、いまのモードに合わせる */
  private renderMode() {
    const b = this.battle;
    const p = this.opts.player;
    const inMenu = b.mode === 'spellMenu' || b.mode === 'itemMenu';
    this.topicView.el.style.display = inMenu ? 'none' : '';
    this.menuEl.style.display = inMenu ? '' : 'none';
    this.castLabel.style.display = b.mode === 'casting' ? '' : 'none';
    if (b.casting) this.castLabel.textContent = `${b.casting.emoji} ${b.casting.name} を詠唱中…（MP ${b.casting.mp}）　[Esc] でやめる`;

    if (b.mode === 'spellMenu') {
      this.menuEl.replaceChildren(
        h('div', { class: 'battle-menu-title' }, '🪄 まほう — 番号キーでえらぶ　[Esc] もどる'),
        ...b.spells.map((s, i) =>
          h('div', { class: `battle-menu-item${p.mp < s.mp ? ' disabled' : ''}` }, [
            h('kbd', {}, String(i + 1)),
            h('span', { class: 'menu-label' }, `${s.emoji} ${s.name}`),
            h('span', { class: 'muted small' }, s.description),
            h('span', { class: 'menu-note' }, `MP ${s.mp}`),
          ]),
        ),
      );
    } else if (b.mode === 'itemMenu') {
      const bag = p.items ?? {};
      this.menuEl.replaceChildren(
        h('div', { class: 'battle-menu-title' }, '🎒 どうぐ — 番号キーでつかう　[Esc] もどる'),
        ...b.battleItems.map((item, i) =>
          h('div', { class: 'battle-menu-item' }, [
            h('kbd', {}, String(i + 1)),
            h('span', { class: 'menu-label' }, `${item.emoji} ${item.name}`),
            h('span', { class: 'muted small' }, item.description),
            h('span', { class: 'menu-note' }, `×${bag[item.id]}`),
          ]),
        ),
      );
    }

    const cmd = (key: string, label: string, active: boolean) =>
      h('span', { class: `command${active ? ' active' : ''}` }, [h('kbd', {}, key), ` ${label}`]);
    this.commandBar.replaceChildren(
      cmd('1', 'まほう', b.mode === 'spellMenu' || b.mode === 'casting'),
      cmd('2', 'どうぐ', b.mode === 'itemMenu'),
      cmd('3', 'にげる', false),
    );
  }

  private render() {
    const p = this.opts.player;
    this.enemyHpBar.set(this.battle.enemyHp, this.opts.enemy.maxHp);
    this.gaugeBar.set(this.battle.gauge, 1, '');
    this.gaugeBar.el.classList.toggle('danger', this.battle.gauge > 0.8);
    this.hpBar.set(p.hp, p.maxHp);
    this.mpBar.set(p.mp, p.maxMp);
    const c = this.battle.combo;
    this.comboEl.textContent = `${c} COMBO`;
    this.comboEl.classList.toggle('hot', c >= 30);
    const s = this.session.data;
    this.liveStats.textContent = `KPM ${Math.round(this.session.liveKpm())}　正確率 ${accuracy(s).toFixed(1)}%`;
  }

  private popDamage(damage: number, critical: boolean, kind: 'normal' | 'magic' = 'normal') {
    const pop = h('div', { class: `damage-pop${critical ? ' critical' : ''}${kind === 'magic' ? ' magic' : ''}` }, String(damage));
    pop.style.left = `${42 + Math.random() * 16}%`;
    this.fx.append(pop);
    if (critical) {
      const label = h('div', { class: 'critical-label' }, 'CRITICAL!');
      this.fx.append(label);
      setTimeout(() => label.remove(), 900);
    }
    this.enemyEmoji.classList.remove('hit');
    void this.enemyEmoji.offsetWidth;
    this.enemyEmoji.classList.add('hit');
    setTimeout(() => pop.remove(), 900);
  }

  private popPlayerDamage(text: string, kind: 'damage' | 'heal') {
    const pop = h('div', { class: `damage-pop player ${kind}` }, text);
    this.hud.append(pop);
    setTimeout(() => pop.remove(), 900);
  }

  /** 画面全体を一瞬光らせる */
  private flash(kind: 'critical' | 'magic' | 'heal') {
    const f = h('div', { class: `screen-flash ${kind}` });
    this.el.append(f);
    setTimeout(() => f.remove(), 500);
  }

  private shake() {
    this.el.classList.remove('shake');
    void this.el.offsetWidth;
    this.el.classList.add('shake');
  }
}

/** まほうごとの効果音 */
function spellSound(id: string): SoundName {
  switch (id) {
    case 'fireball':
      return 'spellFire';
    case 'ice_blade':
      return 'spellIce';
    case 'thunder_spear':
      return 'spellThunder';
    case 'healing_light':
      return 'cureSmall';
    case 'earth_blessing':
      return 'cureBig';
    default:
      return 'spell';
  }
}
