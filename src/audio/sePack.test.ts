import { describe, expect, it } from 'vitest';
import { decodePack, encodePack } from './sePack';

describe('効果音パック', () => {
  it('まとめたものを元にもどせる', () => {
    const a = new Uint8Array([0xff, 0xfb, 0x90, 1, 2, 3]);
    const b = new Uint8Array(1000).map((_, i) => i % 256);
    const pack = encodePack([
      { name: 'attack', data: a },
      { name: 'type', data: b },
    ]);
    const out = decodePack(pack.buffer);
    expect([...out.keys()]).toEqual(['attack', 'type']);
    expect(out.get('attack')).toEqual(a);
    expect(out.get('type')).toEqual(b);
  });

  it('中身はそのままの mp3 としては読めない（目くらましがかかっている）', () => {
    const mp3Head = new Uint8Array([0x49, 0x44, 0x33, 0x04, 0x00]); // 'ID3'
    const pack = encodePack([{ name: 'x', data: mp3Head }]);
    const text = new TextDecoder('latin1').decode(pack);
    expect(text.includes('ID3')).toBe(false);
  });

  it('ちがう形式のファイルは読まない', () => {
    expect(() => decodePack(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9]))).toThrow();
  });
});
