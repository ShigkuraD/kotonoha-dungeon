import { RomajiMatcher } from '../engine/romaji';
import type { EnemyDef, Topic } from '../data/types';
import { ITEMS, type ItemDef } from '../data/items';
import type { SpellDef } from '../data/spells';
import { attackDamage, enemyDamage } from './formulas';
import { TopicPicker } from './topicPicker';
import { applyHeal, consumeItem } from './town';

/** いまの操作モード */
export type BattleMode = 'attack' | 'spellMenu' | 'itemMenu' | 'casting';

/** バトル中に起きたこと。画面側はこれを見て演出や効果音を出す */
export type BattleEvent =
  | { type: 'correct'; key: string }
  | { type: 'miss'; key: string; expected: string }
  | { type: 'attack'; damage: number; critical: boolean }
  | { type: 'enemyAttack'; damage: number }
  | { type: 'newTopic' }
  | { type: 'mode'; mode: BattleMode }
  | { type: 'notice'; text: string }
  | { type: 'castStart'; spell: SpellDef }
  | { type: 'spell'; spell: SpellDef; critical: boolean; damage?: number; heal?: number }
  | { type: 'item'; item: ItemDef; hp?: number; mp?: number; damage?: number }
  | { type: 'escapeFail' }
  | { type: 'victory' }
  | { type: 'defeat' }
  | { type: 'escape' };

/** バトルに参加するプレイヤー。hp・mp・items はバトル中に書き換わる */
export interface BattlePlayer {
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  atk: number;
  def: number;
  /** 使えるまほう */
  spells?: SpellDef[];
  /** 持ち物（id → 個数） */
  items?: Record<string, number>;
}

export interface BattleOptions {
  rng?: () => number;
  picker?: TopicPicker;
  /** 敵の攻撃速度の倍率（難易度） */
  enemySpeed?: number;
  /** にげるの成功率 */
  escapeChance?: number;
}

/** ミスタイプ1回で進む攻撃ゲージの量（満タン = 1） */
export const MISS_GAUGE_PENALTY = 0.05;
/** にげるのに失敗したときに進む攻撃ゲージの量 */
export const ESCAPE_FAIL_GAUGE = 0.35;
/** バトル開始直後、敵が動き出すまでの猶予（ミリ秒） */
export const START_GRACE_MS = 1200;
export const DEFAULT_ESCAPE_CHANCE = 0.6;

interface TopicSlot {
  topic: Topic;
  matcher: RomajiMatcher;
  misses: number;
}

/** 1回のバトルの進行（画面に依存しないロジック） */
export class Battle {
  readonly enemyDef: EnemyDef;
  enemyHp: number;
  /** 敵の攻撃ゲージ（0〜1） */
  gauge = 0;
  mode: BattleMode = 'attack';
  result: 'victory' | 'defeat' | 'escape' | null = null;
  /** 連続で正解しているキーの数 */
  combo = 0;
  maxCombo = 0;
  /** 詠唱中のまほう */
  casting: SpellDef | null = null;
  private attackSlot!: TopicSlot;
  private castSlot: TopicSlot | null = null;
  private graceMs = START_GRACE_MS;
  private readonly rng: () => number;
  private readonly picker: TopicPicker;
  private readonly enemySpeed: number;
  private readonly escapeChance: number;

  constructor(enemy: EnemyDef, readonly player: BattlePlayer, options: BattleOptions = {}) {
    this.enemyDef = enemy;
    this.enemyHp = enemy.maxHp;
    this.rng = options.rng ?? Math.random;
    this.picker = options.picker ?? new TopicPicker(this.rng);
    this.enemySpeed = options.enemySpeed ?? 1;
    this.escapeChance = options.escapeChance ?? DEFAULT_ESCAPE_CHANCE;
    this.newAttackTopic();
  }

  get isOver(): boolean {
    return this.result !== null;
  }

  /** いま画面に出すお題 */
  get topic(): Topic {
    return this.currentSlot.topic;
  }

  get matcher(): RomajiMatcher {
    return this.currentSlot.matcher;
  }

  /** 今のお題でのミス数（0のまま打ち切るとクリティカル） */
  get topicMisses(): number {
    return this.currentSlot.misses;
  }

  private get currentSlot(): TopicSlot {
    return this.mode === 'casting' && this.castSlot ? this.castSlot : this.attackSlot;
  }

  /** バトルで使える道具（持っているものだけ） */
  get battleItems(): ItemDef[] {
    const bag = this.player.items ?? {};
    return ITEMS.filter((i) => (bag[i.id] ?? 0) > 0);
  }

  get spells(): SpellDef[] {
    return this.player.spells ?? [];
  }

  /** 時間を進める。攻撃ゲージが満タンになると敵が攻撃する */
  tick(dtMs: number): BattleEvent[] {
    if (this.isOver) return [];
    if (this.graceMs > 0) {
      const used = Math.min(this.graceMs, dtMs);
      this.graceMs -= used;
      dtMs -= used;
    }
    this.gauge += (dtMs / 1000 / this.enemyDef.attackInterval) * this.enemySpeed;
    const events: BattleEvent[] = [];
    this.checkGauge(events);
    return events;
  }

  /** お題の文字を1つ入力する（attack / casting モードのとき） */
  type(key: string): BattleEvent[] {
    if (this.isOver || (this.mode !== 'attack' && this.mode !== 'casting')) return [];
    const slot = this.currentSlot;
    const events: BattleEvent[] = [];
    const expected = slot.matcher.expectedKey;
    const r = slot.matcher.input(key);
    if (!r.accepted) {
      this.combo = 0;
      slot.misses++;
      this.gauge += MISS_GAUGE_PENALTY;
      events.push({ type: 'miss', key, expected });
      this.checkGauge(events);
      return events;
    }
    this.combo++;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    events.push({ type: 'correct', key });
    if (r.completed) {
      if (this.mode === 'casting') this.finishCast(events);
      else this.finishAttack(events);
    }
    return events;
  }

  /** 数字キーのコマンド：1 = まほう、2 = どうぐ、3 = にげる */
  command(n: 1 | 2 | 3): BattleEvent[] {
    if (this.isOver) return [];
    const events: BattleEvent[] = [];
    if (n === 1) {
      if (this.spells.length === 0) return [{ type: 'notice', text: 'まだ まほうを おぼえていない' }];
      this.setMode('spellMenu', events);
    } else if (n === 2) {
      if (this.battleItems.length === 0) return [{ type: 'notice', text: 'つかえる どうぐを もっていない' }];
      this.setMode('itemMenu', events);
    } else {
      this.tryEscape(events);
    }
    return events;
  }

  /** メニューで番号を選ぶ（0 から） */
  choose(index: number): BattleEvent[] {
    if (this.isOver) return [];
    if (this.mode === 'spellMenu') return this.chooseSpell(index);
    if (this.mode === 'itemMenu') return this.chooseItem(index);
    return [];
  }

  /** メニューや詠唱をやめて、ふつうの攻撃にもどる */
  cancel(): BattleEvent[] {
    if (this.isOver || this.mode === 'attack') return [];
    const events: BattleEvent[] = [];
    this.castSlot = null;
    this.casting = null;
    this.setMode('attack', events);
    return events;
  }

  private setMode(mode: BattleMode, events: BattleEvent[]) {
    if (this.mode === mode) return;
    const topicChanges = this.mode === 'casting' || mode === 'casting';
    this.mode = mode;
    events.push({ type: 'mode', mode });
    if (topicChanges) events.push({ type: 'newTopic' });
  }

  private chooseSpell(index: number): BattleEvent[] {
    const spell = this.spells[index];
    if (!spell) return [];
    if (this.player.mp < spell.mp) return [{ type: 'notice', text: 'MPが たりない！' }];
    const events: BattleEvent[] = [];
    this.casting = spell;
    this.castSlot = { topic: spell.incantation, matcher: new RomajiMatcher(spell.incantation.yomi), misses: 0 };
    events.push({ type: 'castStart', spell });
    this.setMode('casting', events);
    return events;
  }

  private chooseItem(index: number): BattleEvent[] {
    const item = this.battleItems[index];
    if (!item) return [];
    const bag = this.player.items!;
    const events: BattleEvent[] = [];
    const e = item.effect;
    if (e.type === 'damage') {
      consumeItem(bag, item.id);
      this.enemyHp = Math.max(0, this.enemyHp - e.amount);
      events.push({ type: 'item', item, damage: e.amount });
      if (this.enemyHp <= 0) {
        this.win(events);
        return events;
      }
    } else if (e.type === 'escape') {
      if (this.enemyDef.boss) return [{ type: 'notice', text: 'ボスからは にげられない！' }];
      consumeItem(bag, item.id);
      events.push({ type: 'item', item });
      this.result = 'escape';
      events.push({ type: 'escape' });
      return events;
    } else {
      const healed = applyHeal(this.player, e);
      if (healed.hp === 0 && healed.mp === 0) return [{ type: 'notice', text: 'これ以上 回復できない' }];
      consumeItem(bag, item.id);
      events.push({ type: 'item', item, hp: healed.hp, mp: healed.mp });
    }
    this.setMode('attack', events);
    return events;
  }

  private tryEscape(events: BattleEvent[]) {
    if (this.enemyDef.boss) {
      events.push({ type: 'notice', text: 'ボスからは にげられない！' });
      return;
    }
    if (this.rng() < this.escapeChance) {
      this.result = 'escape';
      events.push({ type: 'escape' });
      return;
    }
    events.push({ type: 'escapeFail' });
    this.gauge += ESCAPE_FAIL_GAUGE;
    this.checkGauge(events);
  }

  private checkGauge(events: BattleEvent[]) {
    if (this.gauge < 1 || this.isOver) return;
    this.gauge = 0;
    const damage = enemyDamage(this.enemyDef.atk, this.player.def, this.rng());
    this.player.hp = Math.max(0, this.player.hp - damage);
    events.push({ type: 'enemyAttack', damage });
    if (this.player.hp <= 0) {
      this.result = 'defeat';
      events.push({ type: 'defeat' });
    }
  }

  private finishAttack(events: BattleEvent[]) {
    const slot = this.attackSlot;
    const critical = slot.misses === 0;
    const damage = attackDamage({
      atk: this.player.atk,
      kanaLength: slot.matcher.kanaLength,
      critical,
      combo: this.combo,
      enemyDef: this.enemyDef.def,
      variance: this.rng(),
    });
    this.enemyHp = Math.max(0, this.enemyHp - damage);
    events.push({ type: 'attack', damage, critical });
    if (this.enemyHp <= 0) {
      this.win(events);
      return;
    }
    this.newAttackTopic();
    events.push({ type: 'newTopic' });
  }

  private finishCast(events: BattleEvent[]) {
    const spell = this.casting!;
    const slot = this.castSlot!;
    const critical = slot.misses === 0;
    this.player.mp = Math.max(0, this.player.mp - spell.mp);
    if (spell.effect.type === 'attack') {
      const damage = attackDamage({
        atk: this.player.atk,
        kanaLength: slot.matcher.kanaLength,
        critical,
        combo: this.combo,
        enemyDef: this.enemyDef.def,
        power: spell.effect.power,
        ignoreDef: true,
        variance: this.rng(),
      });
      this.enemyHp = Math.max(0, this.enemyHp - damage);
      events.push({ type: 'spell', spell, critical, damage });
    } else {
      const amount = Math.round(this.player.maxHp * spell.effect.ratio * (critical ? 1.2 : 1));
      const before = this.player.hp;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + amount);
      events.push({ type: 'spell', spell, critical, heal: this.player.hp - before });
    }
    this.casting = null;
    this.castSlot = null;
    if (this.enemyHp <= 0) {
      this.win(events);
      return;
    }
    this.setMode('attack', events);
  }

  private win(events: BattleEvent[]) {
    this.result = 'victory';
    events.push({ type: 'victory' });
  }

  private newAttackTopic() {
    const topic = this.picker.pick(this.enemyDef.topicLevels);
    this.attackSlot = { topic, matcher: new RomajiMatcher(topic.yomi), misses: 0 };
  }
}
