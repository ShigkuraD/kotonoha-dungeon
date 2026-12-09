import type { App } from './app';
import { bgm, sfx } from './audio';
import { getFloor, LAST_FLOOR } from './data/floors';
import { spellsForLevel } from './data/spells';
import type { EnemyDef } from './data/types';
import { advanceRun, isBossStep, nextEnemy, startRun, type DungeonRun } from './game/dungeon';
import { applyGameOver, gainExp, newPlayer, playerStats, type PlayerData } from './game/player';
import { loadGame, saveGame } from './game/save';
import { DIFFICULTY_SPEED, loadSettings, saveSettings, type Settings } from './game/settings';
import { emptyStats, mergeStats, type TypingSession, type TypingStatsData } from './game/stats';
import { setBackdrop } from './ui/backdrop';
import { h } from './ui/dom';
import type { MenuItem } from './ui/menu';
import { BattleScreen, type BattleResult } from './ui/screens/battleScreen';
import { DungeonScreen } from './ui/screens/dungeonScreen';
import { EndingScreen } from './ui/screens/endingScreen';
import { MessageScreen } from './ui/screens/messageScreen';
import { ResultScreen } from './ui/screens/resultScreen';
import { SettingsScreen } from './ui/screens/settingsScreen';
import { ShopScreen, type ShopKind } from './ui/screens/shopScreen';
import { StatusScreen } from './ui/screens/statusScreen';
import { TitleScreen } from './ui/screens/titleScreen';
import { TownScreen } from './ui/screens/townScreen';
import { statsView } from './ui/statsView';

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** ゲーム全体の流れ（画面のつなぎ方）とセーブを受け持つ */
export class GameController {
  private player: PlayerData = newPlayer();
  private stats: TypingStatsData = emptyStats();
  private gameCleared = false;
  private run: DungeonRun | null = null;
  private readonly settings: Settings;

  constructor(
    private readonly app: App,
    private readonly storage: StorageLike = window.localStorage,
  ) {
    this.settings = loadSettings(storage);
    this.applyAudioSettings();
    this.app.kanji.setEnabled(this.settings.kanji);
  }

  private applyAudioSettings() {
    sfx.enabled = this.settings.sound;
    sfx.setVolume(this.settings.soundVolume / 100);
    bgm.setEnabled(this.settings.music);
    bgm.setVolume(this.settings.musicVolume / 100);
  }

  start() {
    this.showTitle();
  }

  // ---------------- セーブ ----------------

  private save() {
    saveGame(this.storage, { player: this.player, stats: this.stats, gameCleared: this.gameCleared });
  }

  // ---------------- タイトル・設定 ----------------

  private showTitle() {
    bgm.play('title');
    const save = loadGame(this.storage);
    const floorInfo = save ? `Lv ${save.player.level}・${save.player.clearedFloor > 0 ? `${save.player.clearedFloor}階クリア` : '冒険のはじまり'}` : undefined;
    this.app.show(
      new TitleScreen({
        continueInfo: floorInfo,
        onContinue: save
          ? () => {
              const s = loadGame(this.storage);
              if (!s) return this.showTitle();
              this.player = s.player;
              this.stats = s.stats;
              this.gameCleared = s.gameCleared;
              this.showTown('おかえりなさい。冒険のつづきをはじめよう。');
            }
          : undefined,
        onNewGame: () => (save ? this.confirmNewGame() : this.newGame()),
        onSettings: () => this.showSettings(() => this.showTitle()),
      }),
    );
  }

  private confirmNewGame() {
    this.app.show(
      new MessageScreen({
        emoji: '⚠️',
        title: 'はじめから あそぶ？',
        lines: ['いまのセーブデータは、町に着いたときに上書きされます。'],
        choices: [
          { label: 'はじめから あそぶ', action: () => this.newGame() },
          { label: 'やめる', action: () => this.showTitle() },
        ],
      }),
    );
  }

  private newGame() {
    this.player = newPlayer();
    this.stats = emptyStats();
    this.gameCleared = false;
    this.showTown('旅のはじまりだ。まずは道具屋で薬草を買っておくといい。');
  }

  private showSettings(onBack: () => void) {
    this.app.show(
      new SettingsScreen({
        settings: this.settings,
        onChange: (s) => {
          this.applyAudioSettings();
          this.app.kanji.setEnabled(s.kanji);
          saveSettings(this.storage, s);
        },
        onBack,
      }),
    );
  }

  // ---------------- 町 ----------------

  /** 町にもどる。もどったときに自動でセーブする */
  private showTown(message?: string) {
    this.run = null;
    this.save();
    bgm.play('town');
    this.app.show(
      new TownScreen({
        player: this.player,
        message,
        onDungeon: (floor) => this.enterFloor(floor),
        onShop: (kind) => this.showShop(kind),
        onStatus: () => this.showStatus(() => this.showTown()),
        onSettings: () => this.showSettings(() => this.showTown()),
        onTitle: () => this.showTitle(),
        onChange: () => this.save(),
      }),
    );
  }

  private showShop(kind: ShopKind) {
    this.app.show(
      new ShopScreen({ kind, player: this.player, confirm: this.app.confirm, onBack: () => this.showTown(), onChange: () => this.save() }),
    );
  }

  private showStatus(onBack: () => void) {
    this.app.show(
      new StatusScreen({
        player: this.player,
        onBack,
        onChange: () => {
          if (!this.run) this.save();
        },
        extra: statsView('これまでのタイピング', this.stats, { showTime: true }),
      }),
    );
  }

  // ---------------- ダンジョン ----------------

  private enterFloor(floor: number) {
    this.run = startRun(floor);
    this.showDungeon();
  }

  private showDungeon() {
    bgm.play('dungeon');
    this.app.show(
      new DungeonScreen({
        player: this.player,
        run: this.run!,
        onProceed: () => this.startBattle(),
        onItems: () => this.showStatus(() => this.showDungeon()),
        onReturnToTown: () => this.confirmReturnToTown(),
      }),
    );
  }

  /**
   * ダンジョンのとちゅうで町にもどる。
   * この階の進み具合が消えてしまうときは、先に確認のポップアップを出す。
   */
  private confirmReturnToTown() {
    const run = this.run;
    if (!run || run.step === 0) {
      this.showTown('町にもどってきた。');
      return;
    }
    const floor = getFloor(run.floor);
    const progress = isBossStep(run)
      ? `いま ${floor.floor}階「${floor.name}」のボスの手前まで進んでいます。`
      : `いま ${floor.floor}階「${floor.name}」で、${floor.battles} 戦のうち ${run.step} 戦に勝っています。`;
    this.app.confirm({
      emoji: '⚠️',
      tone: 'warn',
      title: '町にもどりますか？',
      lines: [
        progress,
        h('b', {}, `町にもどると、この階の進み具合はリセットされ、つぎは 1 戦目からになります。`),
        'レベル・ゴールド・どうぐ・装備は そのまま残ります。',
      ],
      confirmLabel: '町にもどる（進み具合はリセット）',
      cancelLabel: 'ダンジョンにのこる',
      onConfirm: () => this.showTown(`町にもどってきた。${floor.floor}階は 1 戦目からになる。`),
    });
  }

  private startBattle() {
    const run = this.run!;
    const floor = getFloor(run.floor);
    const enemy = nextEnemy(run);
    const p = this.player;
    const s = playerStats(p);
    const combat = {
      hp: p.hp,
      mp: p.mp,
      maxHp: s.maxHp,
      maxMp: s.maxMp,
      atk: s.atk,
      def: s.def,
      spells: spellsForLevel(p.level),
      items: p.items,
    };
    bgm.play(isBossStep(run) ? (run.floor === LAST_FLOOR ? 'lastBoss' : 'boss') : 'battle');
    const header = isBossStep(run)
      ? `${floor.floor}階 ${floor.name}　最深部`
      : `${floor.floor}階 ${floor.name}　${run.step + 1} / ${floor.battles} 戦目`;
    this.app.show(
      new BattleScreen({
        enemy,
        player: combat,
        header,
        showGuide: this.settings.showGuide,
        topicDisplay: this.settings.topicDisplay,
        battleOptions: { enemySpeed: DIFFICULTY_SPEED[this.settings.difficulty] },
        onEnd: (result, _battle, session) => {
          p.hp = combat.hp;
          p.mp = combat.mp;
          mergeStats(this.stats, session.data);
          this.onBattleEnd(result, enemy, session);
        },
      }),
    );
  }

  private onBattleEnd(result: BattleResult, enemy: EnemyDef, session: TypingSession) {
    if (result === 'victory') this.onVictory(enemy, session);
    else if (result === 'escape') this.showDungeon();
    else this.onDefeat();
  }

  private onVictory(enemy: EnemyDef, session: TypingSession) {
    const run = this.run!;
    const p = this.player;
    p.gold += enemy.gold;
    const levelUps = gainExp(p, enemy.exp);
    const outcome = advanceRun(run);
    if (outcome !== 'next') p.clearedFloor = Math.max(p.clearedFloor, run.floor);

    // 勝ったあとは、ダンジョンの曲（ゲームクリアならエンディングの曲）にもどす
    bgm.play(outcome === 'gameCleared' ? 'ending' : 'dungeon');

    const choices: MenuItem[] = [];
    if (outcome === 'next') {
      choices.push({ label: 'つぎへ すすむ', action: () => this.showDungeon() });
      choices.push({
        label: '町にもどる',
        description: 'この階の進み具合はリセットされ、つぎは 1 戦目からになる',
        action: () => this.confirmReturnToTown(),
      });
    } else if (outcome === 'floorCleared') {
      const next = getFloor(run.floor + 1);
      choices.push({ label: '町にもどる', description: '休んで装備をととのえよう', action: () => this.showTown(`${run.floor}階をクリアした！ ${next.floor}階への道がひらけた。`) });
      choices.push({ label: `${next.floor}階「${next.name}」へ`, action: () => this.enterFloor(next.floor) });
    } else {
      this.gameCleared = true;
      this.save();
      choices.push({ label: 'エンディングへ', action: () => this.showEnding() });
    }

    this.app.show(
      new ResultScreen({
        player: p,
        enemy,
        exp: enemy.exp,
        gold: enemy.gold,
        levelUps,
        outcome,
        floor: run.floor,
        extra: statsView('このバトルのタイピング', session.data),
        choices,
      }),
    );
  }

  private onDefeat() {
    bgm.stop();
    setBackdrop('radial-gradient(ellipse at top, #3a1020 0%, #0a0810 60%)');
    const before = this.player.gold;
    applyGameOver(this.player);
    this.app.show(
      new MessageScreen({
        emoji: '💀',
        title: 'ちからつきた…',
        lines: ['目の前が まっくらに なった。', `気がつくと町にいた。所持金が半分になってしまった（${before} G → ${this.player.gold} G）。`],
        className: 'gameover',
        choices: [{ label: '町へ', action: () => this.showTown('宿屋の主人「たおれていたところを運んできたよ。むりは禁物だ」') }],
      }),
    );
  }

  private showEnding() {
    this.run = null;
    bgm.play('ending');
    sfx.play('clear');
    this.app.show(
      new EndingScreen({
        player: this.player,
        stats: this.stats,
        onFinish: () => this.showTitle(),
      }),
    );
  }
}
