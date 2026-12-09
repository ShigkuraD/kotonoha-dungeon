import { DOUBLE, SINGLE, SYMBOLS } from './romajiTable';

/**
 * よみ（ひらがな）を1キーずつ判定するローマ字入力エンジン。
 *
 * しくみ：
 *  よみの各位置 i について「そこから始まる打ち方（Chunk）」の一覧を作る。
 *  例）「しゃしん」の 0 文字目 → しゃ:sha/sya、し:shi/si/ci
 *  入力中は「いま何文字目のチャンクを、何キーまで打ったか」という状態を複数持ち、
 *  キーが来るたびに先へ進めない状態を捨てていく。状態が1つも残らなければミス。
 *
 *  「ん」と「っ」は次の文字と結合したチャンクも作る。
 *   - ん + か → "nka"（n 一文字の ん）。次が a/i/u/e/o/n/y で始まる打ち方とは結合しない
 *   - っ + た → "tta"（子音を重ねる）
 */

export interface Chunk {
  /** このチャンクで消費するかなの数 */
  len: number;
  /** 打つローマ字 */
  roma: string;
  /**
   * 結合チャンク（ん/っ + 次の文字）で、先頭側のかなが打ち終わったとみなす位置。
   * 例）"nka"（ん+か）なら [1]：1キー目で「ん」が打ち終わり。
   */
  marks: number[];
}

interface State {
  /** 次に打つチャンクが始まるかなの位置 */
  pos: number;
  /** そのチャンクで打ち終えたキー */
  buf: string;
}

/** 「っ」で重ねられる子音（n・x・l は重ねない） */
const SOKUON_DOUBLE = /^[kstcyhfmrwgzjdbpvq]/;
/** この文字で始まる打ち方の前では「ん」を n 一文字にできない */
const N_SINGLE_NG = /^[aiueony]/;

/** カタカナ → ひらがな、Unicode 正規化 */
export function normalizeYomi(yomi: string): string {
  return Array.from(yomi.normalize('NFC'))
    .map((c) => {
      const code = c.codePointAt(0)!;
      // ァ(30A1)〜ヶ(30F6) → ぁ〜ゖ
      if (code >= 0x30a1 && code <= 0x30f6) return String.fromCodePoint(code - 0x60);
      return c;
    })
    .join('');
}

/** keydown の e.key を判定用の1文字にそろえる（大文字・全角英数は半角小文字へ） */
export function normalizeKey(key: string): string {
  if (key.length !== 1) return key;
  const code = key.charCodeAt(0);
  if (code >= 0xff01 && code <= 0xff5e) return String.fromCharCode(code - 0xfee0).toLowerCase();
  return key.toLowerCase();
}

/** かな以外の1文字（記号・英数字）の打ち方 */
function symbolRomaji(c: string): string[] | null {
  if (SYMBOLS[c]) return SYMBOLS[c];
  const code = c.charCodeAt(0);
  if (code >= 0xff01 && code <= 0xff5e) return [String.fromCharCode(code - 0xfee0).toLowerCase()];
  if (code >= 0x20 && code <= 0x7e) return [c.toLowerCase()];
  return null;
}

function addUnique(list: Chunk[], chunk: Chunk) {
  if (!list.some((c) => c.len === chunk.len && c.roma === chunk.roma)) list.push(chunk);
}

/** 「ん」「っ」と次のチャンクを結合する。次のおすすめの打ち方と結合できるならそれを最優先にする */
function withCombined(base: Chunk[], next: Chunk[] | undefined, combinable: RegExp, negate: boolean, prefix: (roma: string) => string): Chunk[] {
  if (!next) return base;
  const ok = (ch: Chunk) => (negate ? !combinable.test(ch.roma) : combinable.test(ch.roma));
  const combined = next.filter(ok).map((ch) => ({
    len: ch.len + 1,
    roma: prefix(ch.roma) + ch.roma,
    marks: [1, ...ch.marks.map((m) => m + 1)],
  }));
  const result: Chunk[] = [];
  const preferCombined = next.length > 0 && ok(next[0]);
  if (preferCombined && combined.length > 0) addUnique(result, combined[0]);
  for (const b of base) addUnique(result, b);
  for (const c of combined) addUnique(result, c);
  return result;
}

/** よみの各位置から始まるチャンク一覧を作る（後ろから順に作る） */
export function buildChunks(yomiRaw: string): Chunk[][] {
  const kana = Array.from(normalizeYomi(yomiRaw));
  const n = kana.length;
  const table: Chunk[][] = new Array(n);

  for (let i = n - 1; i >= 0; i--) {
    const c = kana[i];
    const next = i + 1 < n ? table[i + 1] : undefined;
    const list: Chunk[] = [];

    if (c === 'ん') {
      const base = SINGLE['ん'].map((roma) => ({ len: 1, roma, marks: [] }));
      // 語末の「ん」は nn / xn のみ。それ以外は次の打ち方が a/i/u/e/o/n/y で始まらなければ n 一文字でOK
      table[i] = withCombined(base, next, N_SINGLE_NG, true, () => 'n');
      continue;
    }

    if (c === 'っ') {
      const base = SINGLE['っ'].map((roma) => ({ len: 1, roma, marks: [] }));
      table[i] = withCombined(base, next, SOKUON_DOUBLE, false, (roma) => roma[0]);
      continue;
    }

    // 2文字の組み合わせ（拗音など）を優先
    if (i + 1 < n) {
      const pair = DOUBLE[c + kana[i + 1]];
      if (pair) for (const roma of pair) addUnique(list, { len: 2, roma, marks: [] });
    }
    const single = SINGLE[c] ?? symbolRomaji(c);
    if (!single) {
      throw new Error(`ローマ字に変換できない文字があります: 「${c}」（${yomiRaw}）`);
    }
    for (const roma of single) addUnique(list, { len: 1, roma, marks: [] });
    table[i] = list;
  }
  return table;
}

export interface InputResult {
  /** 正しいキーだったか */
  accepted: boolean;
  /** このキーで最後まで打ち終えたか */
  completed: boolean;
}

export class RomajiMatcher {
  readonly yomi: string;
  readonly kanaLength: number;
  private readonly chunks: Chunk[][];
  /** 各位置から最後までの「おすすめの打ち方」 */
  private readonly bestPath: string[];
  private states: State[] = [{ pos: 0, buf: '' }];
  private typedRoma = '';
  private guideCache: { remaining: string; kanaDone: number } | null = null;

  constructor(yomi: string) {
    this.yomi = normalizeYomi(yomi);
    this.chunks = buildChunks(this.yomi);
    this.kanaLength = this.chunks.length;
    this.bestPath = new Array(this.kanaLength + 1);
    this.bestPath[this.kanaLength] = '';
    for (let i = this.kanaLength - 1; i >= 0; i--) {
      const first = this.chunks[i][0];
      this.bestPath[i] = first.roma + this.bestPath[i + first.len];
    }
  }

  /** ここまでに正しく打ったローマ字 */
  get typed(): string {
    return this.typedRoma;
  }

  /** 残りのローマ字ガイド（プレイヤーの打ち方に合わせて変わる） */
  get remaining(): string {
    return this.guide().remaining;
  }

  /** 打ち終えたかなの数（よみの色付け用） */
  get kanaDone(): number {
    return this.guide().kanaDone;
  }

  /** 次に打つべきキー（苦手キーの記録用） */
  get expectedKey(): string {
    return this.remaining.charAt(0);
  }

  get isComplete(): boolean {
    return this.states.some((s) => s.pos >= this.kanaLength && s.buf === '');
  }

  /** そのキーが正解かどうかだけを調べる（状態は変えない） */
  canAccept(rawKey: string): boolean {
    return this.step(normalizeKey(rawKey)).length > 0;
  }

  /** 1キー入力する。正しければ進み、間違いなら何も変わらない */
  input(rawKey: string): InputResult {
    if (this.isComplete) return { accepted: false, completed: true };
    const key = normalizeKey(rawKey);
    if (key.length !== 1) return { accepted: false, completed: false };
    const next = this.step(key);
    if (next.length === 0) return { accepted: false, completed: false };
    this.states = next;
    this.typedRoma += key;
    this.guideCache = null;
    return { accepted: true, completed: this.isComplete };
  }

  private step(key: string): State[] {
    const result: State[] = [];
    const seen = new Set<string>();
    for (const s of this.states) {
      if (s.pos >= this.kanaLength) continue;
      const cand = s.buf + key;
      for (const ch of this.chunks[s.pos]) {
        if (!ch.roma.startsWith(cand)) continue;
        const ns: State = ch.roma.length === cand.length ? { pos: s.pos + ch.len, buf: '' } : { pos: s.pos, buf: cand };
        const id = `${ns.pos}:${ns.buf}`;
        if (!seen.has(id)) {
          seen.add(id);
          result.push(ns);
        }
      }
    }
    return result;
  }

  private guide(): { remaining: string; kanaDone: number } {
    if (this.guideCache) return this.guideCache;
    let best: { remaining: string; kanaDone: number } | null = null;
    for (const s of this.states) {
      let g: { remaining: string; kanaDone: number };
      if (s.buf === '') {
        g = { remaining: this.bestPath[s.pos] ?? '', kanaDone: s.pos };
      } else {
        const ch = this.chunks[s.pos].find((c) => c.roma.startsWith(s.buf))!;
        g = {
          remaining: ch.roma.slice(s.buf.length) + this.bestPath[s.pos + ch.len],
          kanaDone: s.pos + ch.marks.filter((m) => m <= s.buf.length).length,
        };
      }
      if (!best || g.remaining.length < best.remaining.length) best = g;
    }
    this.guideCache = best!;
    return this.guideCache;
  }
}

/** romaji を最初から最後まで打ったとき、よみを打ち切れるか（テスト・検証用） */
export function canType(yomi: string, romaji: string): boolean {
  const m = new RomajiMatcher(yomi);
  for (const key of romaji) {
    if (!m.input(key).accepted) return false;
  }
  return m.isComplete;
}

/** おすすめの打ち方（ガイドの初期表示） */
export function defaultRomaji(yomi: string): string {
  return new RomajiMatcher(yomi).remaining;
}
