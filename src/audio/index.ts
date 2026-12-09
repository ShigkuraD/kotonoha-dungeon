import { Bgm } from './bgm';
import { Sfx } from './sfx';

/** ゲーム全体で1つだけ使う効果音プレイヤー（設定の ON/OFF は controller が反映する） */
export const sfx = new Sfx();

/** ゲーム全体で1つだけ使う BGM プレイヤー（曲は public/bgm/ から読む） */
export const bgm = new Bgm(import.meta.env.BASE_URL);

/** ブラウザの自動再生制限のため、キー操作やクリックのたびに呼ぶ */
export function unlockAudio() {
  sfx.unlock();
  bgm.unlock();
}

export type { SoundName } from './sfx';
export type { BgmScene } from './bgm';
