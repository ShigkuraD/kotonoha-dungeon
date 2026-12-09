/**
 * 効果音をまとめた 1 つのファイル（se.pack）の読み書き。
 *
 * 効果音は「効果音ラボ」（https://soundeffect-lab.info/）のフリー素材。
 * 効果音ラボから「できる限り音源ファイルを隠してほしい」とお願いされているので、
 * mp3 をそのまま置かず、1 つにまとめて簡単な目くらましをかけて置いている。
 *
 * 形式：'KTSE'（4 バイト）・版（1 バイト）・見出しの長さ（4 バイト、リトルエンディアン）・
 *       見出し（JSON：名前と位置）・本体（mp3 をつなげて目くらましをかけたもの）
 */

const MAGIC = [0x4b, 0x54, 0x53, 0x45]; // 'KTSE'
const VERSION = 1;
const KEY = 'kotonoha-dungeon';

interface HeaderEntry {
  name: string;
  offset: number;
  length: number;
}

/** 目くらまし（同じ処理をもう一度かけると元にもどる） */
function mask(bytes: Uint8Array) {
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] ^= (KEY.charCodeAt(i % KEY.length) ^ (i * 31)) & 0xff;
  }
}

export function encodePack(entries: { name: string; data: Uint8Array }[]): Uint8Array<ArrayBuffer> {
  const header: HeaderEntry[] = [];
  let offset = 0;
  for (const e of entries) {
    header.push({ name: e.name, offset, length: e.data.length });
    offset += e.data.length;
  }
  const headerBytes = new TextEncoder().encode(JSON.stringify(header));
  const body = new Uint8Array(offset);
  for (const [i, e] of entries.entries()) body.set(e.data, header[i].offset);
  mask(body);

  const out = new Uint8Array(4 + 1 + 4 + headerBytes.length + body.length);
  out.set(MAGIC, 0);
  out[4] = VERSION;
  new DataView(out.buffer).setUint32(5, headerBytes.length, true);
  out.set(headerBytes, 9);
  out.set(body, 9 + headerBytes.length);
  return out;
}

/** se.pack を読んで、名前 → mp3 のバイト列 にする。形式がちがえば例外 */
export function decodePack(input: ArrayBuffer | Uint8Array): Map<string, Uint8Array> {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (bytes.length < 9 || MAGIC.some((b, i) => bytes[i] !== b)) throw new Error('se.pack ではありません');
  if (bytes[4] !== VERSION) throw new Error(`se.pack の版がちがいます: ${bytes[4]}`);
  const headerLength = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(5, true);
  const header = JSON.parse(new TextDecoder().decode(bytes.subarray(9, 9 + headerLength))) as HeaderEntry[];
  const body = bytes.slice(9 + headerLength);
  mask(body);
  const out = new Map<string, Uint8Array>();
  for (const e of header) {
    if (e.offset < 0 || e.offset + e.length > body.length) throw new Error(`se.pack が壊れています: ${e.name}`);
    out.set(e.name, body.slice(e.offset, e.offset + e.length));
  }
  return out;
}
