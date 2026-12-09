import { describe, expect, it } from 'vitest';
import { toKanji } from './kanji';

describe('画面の文字を漢字にする', () => {
  it('ゲームでよく出る言葉を漢字にする', () => {
    expect(toKanji('1 まほう　2 どうぐ　3 にげる')).toBe('1 魔法　2 道具　3 逃げる');
    expect(toKanji('こうげき 10　ぼうぎょ 4')).toBe('攻撃 10　防御 4');
    expect(toKanji('モグリムシ をたおした！　[Enter] でつぎへ')).toBe('モグリムシ を倒した！　[Enter] で次へ');
    expect(toKanji('モグリムシ のこうげき！ 6 のダメージをうけた！')).toBe('モグリムシ の攻撃！ 6 のダメージを受けた！');
    expect(toKanji('町にもどる')).toBe('町に戻る');
    expect(toKanji('✦ はじめから')).toBe('✦ 初めから');
    expect(toKanji('▶ つづきから')).toBe('▶ 続きから');
    expect(toKanji('ほのおのたま を詠唱中…')).toBe('炎の玉 を詠唱中…');
    expect(toKanji('この階のボスが待ちかまえている…！')).toBe('この階のボスが待ち構えている…！');
    expect(toKanji('やみの王ノクターヴ')).toBe('闇の王ノクターヴ');
    expect(toKanji('にげられなかった！ すきをつかれた！')).toBe('逃げられなかった！ 隙を突かれた！');
  });

  it('ボタンの「かう」は、それだけのときに「買う」にする', () => {
    expect(toKanji('かう')).toBe('買う');
    expect(toKanji('たたかう')).toBe('戦う');
  });

  it('似た文字をふくむ別の言葉はこわさない', () => {
    expect(toKanji('道具が見つかりません')).toBe('道具が見つかりません');
    expect(toKanji('おつかれさまでした')).toBe('おつかれさまでした');
    expect(toKanji('宿屋の主人「またおいで」')).toBe('宿屋の主人「またおいで」');
    expect(toKanji('いますぐ')).toBe('いますぐ');
  });

  it('何度かけても同じ（漢字にしたものをもう一度かけても変わらない）', () => {
    const s = 'いまの装備：こうげき +2。つぎは 1 戦目からになる。町にもどりますか？';
    expect(toKanji(toKanji(s))).toBe(toKanji(s));
  });
});
