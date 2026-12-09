/**
 * assets-src/se/ にある効果音（効果音ラボの mp3）を、public/se.pack にまとめる。
 *   npm run pack:se
 *
 * assets-src/ は効果音ラボの元ファイルなので Git には入れない（.gitignore）。
 * 効果音を差しかえたら、このスクリプトを実行して public/se.pack を作りなおす。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { encodePack } from '../src/audio/sePack.ts';

/** ゲームの効果音の名前 → 効果音ラボのファイル名 */
const SOUNDS: Record<string, string> = {
  type: 'keyboard1', // キーボード1（かなキー）
  miss: 'cancel2', // キャンセル2（ビッ）
  attack: 'sword-slash2', // 剣で斬る2（ゲーム向けの短めの音）
  critical: 'ax-slash-2', // 斧で斬る2（クリティカルヒット時）
  hurt: 'blow2', // 打撃2
  victory: 'trumpet1', // ラッパのファンファーレ
  levelUp: 'levelup1', // レベルアップ
  spellFire: 'magic-flame1', // 火炎魔法1（火の球を飛ばす）
  spellIce: 'magic-ice1', // 氷魔法1（氷のつぶて）
  spellThunder: 'magic-electron4', // 雷魔法4（太い雷が落ちる）
  cureSmall: 'magic-cure1', // 回復魔法1（小回復）
  cureBig: 'magic-cure3', // 回復魔法3（大回復）
  cast: 'magic-circle1', // 魔法陣を展開（呪文の詠唱）
  heal: 'gauge-recovery1', // ゲージ回復1（体力回復）
  select: 'cursor5', // カーソル移動5（ゲーム系）
  confirm: 'decision2', // 決定ボタンを押す2
  buy: 'amount-display1', // 金額表示（レジの清算音）
  error: 'beep1', // ビープ音1（選択不可のエラー音）
  escape: 'flee1', // 逃走
  gameOver: 'curse-melody1', // 呪いの旋律
  boss: 'enemy-advent1', // 敵ユニット出現
  clear: 'jajean1', // ジャジャーン
};

const root = join(import.meta.dirname, '..');
const entries = Object.entries(SOUNDS).map(([name, file]) => ({
  name,
  data: new Uint8Array(readFileSync(join(root, 'assets-src', 'se', `${file}.mp3`))),
}));
const pack = encodePack(entries);
writeFileSync(join(root, 'public', 'se.pack'), pack);
console.log(`public/se.pack に ${entries.length} 個の効果音をまとめました（${(pack.length / 1024).toFixed(0)} KB）`);
