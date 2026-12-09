import { Sfx } from './sfx';

/** ゲーム全体で1つだけ使う効果音プレイヤー（設定の ON/OFF は controller が反映する） */
export const sfx = new Sfx();
export type { SoundName } from './sfx';
