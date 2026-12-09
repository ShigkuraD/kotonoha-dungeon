import { describe, expect, it } from 'vitest';
import { deleteSave, hasSave, loadGame, SAVE_KEY, saveGame } from './save';
import { defaultSettings, loadSettings, saveSettings, SETTINGS_KEY } from './settings';
import { accuracy, emptyStats, kpm, mergeStats, totalKeys, TypingSession, weakKeys } from './stats';
import { newPlayer } from './player';
import { buyEquipment } from './town';

/** localStorage のかわりに使うメモリ上のストレージ */
class MemoryStorage {
  private map = new Map<string, string>();
  getItem(k: string) {
    return this.map.has(k) ? this.map.get(k)! : null;
  }
  setItem(k: string, v: string) {
    this.map.set(k, String(v));
  }
  removeItem(k: string) {
    this.map.delete(k);
  }
}

describe('セーブ・ロード', () => {
  it('保存した内容をそのまま読み込める（リロードしても残る）', () => {
    const storage = new MemoryStorage();
    const p = newPlayer();
    p.gold = 999;
    buyEquipment(p, 'bronze_dagger');
    p.level = 4;
    p.clearedFloor = 2;
    p.items = { herb: 5, blast_seed: 2 };
    const stats = emptyStats();
    stats.correct = 1234;
    stats.missKeys = { s: 3 };
    expect(saveGame(storage, { player: p, stats, gameCleared: false }, 1000)).toBe(true);
    expect(hasSave(storage)).toBe(true);

    // 別のオブジェクトとして読み直す（ページのリロードに相当）
    const loaded = loadGame(storage)!;
    expect(loaded.savedAt).toBe(1000);
    expect(loaded.player.level).toBe(4);
    expect(loaded.player.gold).toBe(p.gold);
    expect(loaded.player.weaponId).toBe('bronze_dagger');
    expect(loaded.player.ownedEquipment).toContain('bronze_dagger');
    expect(loaded.player.items).toEqual({ herb: 5, blast_seed: 2 });
    expect(loaded.player.clearedFloor).toBe(2);
    expect(loaded.stats.correct).toBe(1234);
    expect(loaded.stats.missKeys).toEqual({ s: 3 });
  });

  it('セーブがなければ null', () => {
    expect(loadGame(new MemoryStorage())).toBeNull();
    expect(hasSave(new MemoryStorage())).toBe(false);
  });

  it('壊れたデータは読み込まない', () => {
    const storage = new MemoryStorage();
    storage.setItem(SAVE_KEY, '{こわれた');
    expect(loadGame(storage)).toBeNull();
    storage.setItem(SAVE_KEY, JSON.stringify({ hello: 1 }));
    expect(loadGame(storage)).toBeNull();
  });

  it('おかしな値は直して読み込む', () => {
    const storage = new MemoryStorage();
    storage.setItem(
      SAVE_KEY,
      JSON.stringify({ player: { level: 999, gold: -5, weaponId: 'nazo', items: { herb: 500, unknown: 3 }, hp: 99999 } }),
    );
    const p = loadGame(storage)!.player;
    expect(p.level).toBe(50);
    expect(p.gold).toBe(0);
    expect(p.weaponId).toBe('stick');
    expect(p.items).toEqual({ herb: 99 });
    expect(p.hp).toBeGreaterThan(0);
  });

  it('消すと「つづきから」がなくなる', () => {
    const storage = new MemoryStorage();
    saveGame(storage, { player: newPlayer(), stats: emptyStats(), gameCleared: false });
    deleteSave(storage);
    expect(hasSave(storage)).toBe(false);
  });

  it('保存に失敗しても例外にならない', () => {
    const broken = { getItem: () => null, setItem: () => { throw new Error('full'); }, removeItem: () => {} };
    expect(saveGame(broken, { player: newPlayer(), stats: emptyStats(), gameCleared: false })).toBe(false);
  });
});

describe('設定', () => {
  it('保存して読み込める', () => {
    const storage = new MemoryStorage();
    const s = {
      sound: false,
      soundVolume: 40,
      music: false,
      musicVolume: 30,
      kanji: true,
      topicDisplay: 'kana',
      showGuide: false,
      difficulty: 'hard',
    } as const;
    saveSettings(storage, s);
    expect(loadSettings(storage)).toEqual(s);
  });
  it('ないとき・壊れているときは初期値', () => {
    const storage = new MemoryStorage();
    expect(loadSettings(storage)).toEqual(defaultSettings());
    storage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ difficulty: 'ultra', sound: 'yes', music: 1, musicVolume: 'big', kanji: 'on', topicDisplay: 'romaji' }),
    );
    expect(loadSettings(storage)).toEqual(defaultSettings());
  });
  it('BGM の設定がない古い設定も読める。音量は 0〜100 の 10 きざみにそろえる', () => {
    const storage = new MemoryStorage();
    storage.setItem(SETTINGS_KEY, JSON.stringify({ sound: false, showGuide: true, difficulty: 'easy' }));
    expect(loadSettings(storage)).toEqual({ ...defaultSettings(), sound: false, difficulty: 'easy' });
    storage.setItem(SETTINGS_KEY, JSON.stringify({ musicVolume: 147 }));
    expect(loadSettings(storage).musicVolume).toBe(100);
    storage.setItem(SETTINGS_KEY, JSON.stringify({ musicVolume: 34 }));
    expect(loadSettings(storage).musicVolume).toBe(30);
  });
});

describe('タイピング統計', () => {
  it('KPM・正確率・総打鍵数', () => {
    const s = emptyStats();
    s.correct = 300;
    s.misses = 20;
    s.typingMs = 60000;
    expect(kpm(s)).toBe(300);
    expect(totalKeys(s)).toBe(320);
    expect(accuracy(s)).toBeCloseTo(93.75);
    expect(accuracy(emptyStats())).toBe(100);
    expect(kpm(emptyStats())).toBe(0);
  });

  it('苦手キーはミスの多い順', () => {
    const s = emptyStats();
    s.missKeys = { a: 1, s: 5, k: 3, n: 5 };
    expect(weakKeys(s, 3)).toEqual([
      { key: 'n', count: 5 },
      { key: 's', count: 5 },
      { key: 'k', count: 3 },
    ]);
  });

  it('記録係：キーごとのミス、打った時間、最大コンボ', () => {
    let t = 0;
    const session = new TypingSession(() => t);
    session.correct(1);
    t = 200;
    session.correct(2);
    t = 400;
    session.miss('k');
    t = 600;
    session.miss('k');
    t = 60000; // 長い休み（メニュー操作など）は5秒までしか数えない
    session.correct(1);
    expect(session.data.correct).toBe(3);
    expect(session.data.misses).toBe(2);
    expect(session.data.missKeys).toEqual({ k: 2 });
    expect(session.data.maxCombo).toBe(2);
    expect(session.data.typingMs).toBe(600 + TypingSession.IDLE_LIMIT_MS);
  });

  it('バトルごとの記録を合計に足しこめる', () => {
    const total = emptyStats();
    const a = { ...emptyStats(), correct: 10, misses: 1, missKeys: { s: 1 }, typingMs: 1000, maxCombo: 8 };
    const b = { ...emptyStats(), correct: 5, misses: 2, missKeys: { s: 1, t: 1 }, typingMs: 500, maxCombo: 12 };
    mergeStats(total, a);
    mergeStats(total, b);
    expect(total).toEqual({ correct: 15, misses: 3, missKeys: { s: 2, t: 1 }, typingMs: 1500, maxCombo: 12 });
  });
});
