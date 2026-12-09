import { describe, expect, it } from 'vitest';
import { buildChunks, canType, defaultRomaji, normalizeKey, RomajiMatcher } from './romaji';
import { isImeKey, isTypingKey } from './keyInput';

/** すべて正解になることを確かめる */
function expectAll(yomi: string, inputs: string[]) {
  for (const r of inputs) {
    expect(canType(yomi, r), `「${yomi}」を ${r} で打てる`).toBe(true);
  }
}
/** どれも正解にならないことを確かめる */
function expectNone(yomi: string, inputs: string[]) {
  for (const r of inputs) {
    expect(canType(yomi, r), `「${yomi}」を ${r} では打てない`).toBe(false);
  }
}
/** キーを順に打つ */
function typeKeys(m: RomajiMatcher, keys: string) {
  for (const k of keys) expect(m.input(k).accepted, `キー ${k}`).toBe(true);
}

describe('完了条件：しゃしん', () => {
  it('shashinn・syasinn・sixyasinn のどれでも正解', () => {
    expectAll('しゃしん', ['shashinn', 'syasinn', 'sixyasinn']);
  });
  it('ほかの組み合わせでも正解', () => {
    expectAll('しゃしん', ['shasinn', 'syashinn', 'shilyashixn', 'cixyacinn', 'silyasixn']);
  });
  it('語末の ん を n 一文字で終えると未完了', () => {
    expectNone('しゃしん', ['shashin', 'syasin']);
  });
});

describe('基本の かな', () => {
  it('あいうえお', () => expectAll('あいうえお', ['aiueo']));
  it('し: shi / si / ci', () => expectAll('し', ['shi', 'si', 'ci']));
  it('ち: chi / ti', () => expectAll('ち', ['chi', 'ti']));
  it('つ: tsu / tu', () => expectAll('つ', ['tsu', 'tu']));
  it('ふ: fu / hu', () => expectAll('ふ', ['fu', 'hu']));
  it('じ: ji / zi', () => expectAll('じ', ['ji', 'zi']));
  it('か・く・こ・せ の c 打ち、く の q 打ち', () => {
    expectAll('か', ['ka', 'ca']);
    expectAll('く', ['ku', 'cu', 'qu']);
    expectAll('こ', ['ko', 'co']);
    expectAll('せ', ['se', 'ce']);
  });
  it('を: wo、う: wu / whu、い: yi', () => {
    expectAll('を', ['wo']);
    expectAll('う', ['u', 'wu', 'whu']);
    expectAll('い', ['i', 'yi']);
  });
  it('濁音・半濁音', () => {
    expectAll('がぎぐげご', ['gagigugego']);
    expectAll('ざじずぜぞ', ['zajizuzezo', 'zazizuzezo']);
    expectAll('だぢづでど', ['dadidudedo']);
    expectAll('ばびぶべぼ', ['babibubebo']);
    expectAll('ぱぴぷぺぽ', ['papipupepo']);
    expectAll('ゔ', ['vu']);
  });
  it('間違った打ち方は不正解', () => {
    expectNone('し', ['sya', 'shy', 'chi']);
    expectNone('つ', ['ts', 'tzu']);
  });
});

describe('拗音', () => {
  it('しゃ: まとめ打ち sha / sya', () => expectAll('しゃ', ['sha', 'sya']));
  it('しゃ: 分け打ち si + xya / shi + lya など', () => {
    expectAll('しゃ', ['sixya', 'shilya', 'shixya', 'silya', 'cixya', 'cilya']);
  });
  it('しゅ・しょ・しぇ', () => {
    expectAll('しゅ', ['shu', 'syu', 'sixyu', 'shilyu']);
    expectAll('しょ', ['sho', 'syo', 'sixyo', 'shilyo']);
    expectAll('しぇ', ['she', 'sye', 'sixe', 'shile']);
  });
  it('ちゃ: cha / tya / cya / 分け打ち', () => {
    expectAll('ちゃ', ['cha', 'tya', 'cya', 'chixya', 'tilya']);
    expectAll('ちょ', ['cho', 'tyo', 'cyo', 'tixyo']);
  });
  it('じゃ: ja / jya / zya / 分け打ち', () => {
    expectAll('じゃ', ['ja', 'jya', 'zya', 'jixya', 'zilya']);
    expectAll('じゅ', ['ju', 'jyu', 'zyu']);
    expectAll('じょ', ['jo', 'jyo', 'zyo']);
  });
  it('きゃ・ぎゅ・にょ・ひゃ・びゅ・ぴょ・みゃ・りゅ・ぢゃ', () => {
    expectAll('きゃ', ['kya', 'kixya', 'kilya']);
    expectAll('ぎゅ', ['gyu', 'gixyu']);
    expectAll('にょ', ['nyo', 'nilyo']);
    expectAll('ひゃ', ['hya', 'hixya']);
    expectAll('びゅ', ['byu', 'bilyu']);
    expectAll('ぴょ', ['pyo', 'pixyo']);
    expectAll('みゃ', ['mya', 'milya']);
    expectAll('りゅ', ['ryu', 'rixyu']);
    expectAll('ぢゃ', ['dya', 'dixya']);
  });
  it('ふぁ・てぃ・でゅ・うぃ・くぁ など外来語向けの組み合わせ', () => {
    expectAll('ふぁ', ['fa', 'fwa', 'fuxa', 'hula']);
    expectAll('ふぃ', ['fi', 'fwi', 'fyi', 'fuxi']);
    expectAll('てぃ', ['thi', 'texi']);
    expectAll('でゅ', ['dhu', 'dexyu']);
    expectAll('うぃ', ['wi', 'whi', 'uxi']);
    expectAll('うぇ', ['we', 'whe', 'uxe']);
    expectAll('くぁ', ['qa', 'qwa', 'kwa', 'kuxa']);
    expectAll('ゔぁ', ['va', 'vuxa']);
    expectAll('いぇ', ['ye', 'ixe']);
  });
});

describe('ん', () => {
  it('単独の ん は nn / xn。n 一文字は不可', () => {
    expectAll('ん', ['nn', 'xn']);
    expectNone('ん', ['n']);
  });
  it('子音の前は n 一文字でもOK', () => {
    expectAll('さんか', ['sanka', 'sannka', 'saxnka']);
    expectAll('かんじ', ['kanji', 'kanzi', 'kannji']);
    expectAll('せんせい', ['sensei', 'sennsei', 'sexnsei']);
  });
  it('語末の ん は nn が必要', () => {
    expectAll('かんたん', ['kantann', 'kanntann', 'kaxntaxn', 'kantaxn']);
    expectNone('かんたん', ['kantan', 'kanntan']);
  });
  it('母音の前は n 一文字にできない', () => {
    expectAll('きんいろ', ['kinniro', 'kixniro']);
    expectNone('きんいろ', ['kiniro']);
    expectAll('れんあい', ['rennai']);
    expectNone('れんあい', ['renai']);
  });
  it('n・y で始まる文字の前は n 一文字にできない', () => {
    expectAll('しんや', ['shinnya', 'sinnya']);
    expectNone('しんや', ['shinya']);
    expectAll('こんなん', ['konnnann', 'koxnnann']);
    expectNone('こんなん', ['konnann']);
    expectAll('こんにちは', ['konnnichiha', 'konnnitiha']);
    expectNone('こんにちは', ['konnichiha']);
  });
  it('記号の前は n 一文字でもOK', () => {
    expectAll('ぱん。', ['pan.', 'pann.']);
    expectAll('らーめん！', ['ra-menn!', 'ra-men!']);
  });
  it('ん + っ の組み合わせ', () => {
    expectAll('こんった', ['kontta', 'konntta', 'konxtuta']);
  });
});

describe('っ（促音）', () => {
  it('次の子音を重ねる：った → tta', () => {
    expectAll('った', ['tta', 'xtuta']);
    expectAll('きって', ['kitte', 'kixtute', 'kiltsute']);
    expectAll('がっこう', ['gakkou', 'gaxtukou', 'gaccou']);
  });
  it('っち → cchi / tti', () => {
    expectAll('っち', ['cchi', 'tti', 'xtuchi']);
    expectAll('まっちゃ', ['maccha', 'mattya', 'maccya', 'macchixya', 'maltucha']);
  });
  it('単独の っ は xtu / ltu / xtsu / ltsu', () => {
    expectAll('あっ', ['axtu', 'altu', 'axtsu', 'altsu']);
    expectAll('っ', ['xtu', 'ltu', 'xtsu', 'ltsu']);
  });
  it('n は重ねられない（っな は nna にならない）', () => {
    expectNone('っな', ['nna']);
    expectAll('っな', ['xtuna']);
  });
  it('さまざまな子音', () => {
    expectAll('ざっし', ['zasshi', 'zassi', 'zacci']);
    expectAll('はっぱ', ['happa']);
    expectAll('いっしょ', ['issho', 'issyo', 'isshixyo']);
    expectAll('ちょっと', ['chotto', 'tyotto', 'choxtuto']);
  });
});

describe('小さい文字', () => {
  it('ぁぃぅぇぉ: x / l どちらでも', () => {
    expectAll('ぁ', ['xa', 'la']);
    expectAll('ぃ', ['xi', 'li', 'xyi', 'lyi']);
    expectAll('ぅ', ['xu', 'lu']);
    expectAll('ぇ', ['xe', 'le', 'xye', 'lye']);
    expectAll('ぉ', ['xo', 'lo']);
  });
  it('ゃゅょ: xya / lya など', () => {
    expectAll('ゃ', ['xya', 'lya']);
    expectAll('ゅ', ['xyu', 'lyu']);
    expectAll('ょ', ['xyo', 'lyo']);
  });
  it('ゎ・ゕ・ゖ', () => {
    expectAll('ゎ', ['xwa', 'lwa']);
    expectAll('ゕ', ['xka', 'lka']);
    expectAll('ゖ', ['xke', 'lke']);
  });
});

describe('記号', () => {
  it('ー → -', () => expectAll('らーめん', ['ra-menn']));
  it('、 → ,  。 → .', () => expectAll('はい、そうです。', ['hai,soudesu.']));
  it('！ → !  ？ → ?', () => {
    expectAll('やった！', ['yatta!']);
    expectAll('ほんと？', ['honto?', 'honnto?']);
  });
  it('半角の記号もそのまま打てる', () => {
    expectAll('はい!', ['hai!']);
    expectAll('なに?', ['nani?']);
  });
  it('カタカナのよみはひらがなとして扱う', () => {
    expectAll('ラーメン', ['ra-menn']);
    expectAll('ヴァイオリン', ['vaiorinn']);
  });
  it('変換できない文字はエラー', () => {
    expect(() => buildChunks('漢字')).toThrow();
  });
});

describe('1キーごとの判定', () => {
  it('正しいキーは進み、間違ったキーは進まない', () => {
    const m = new RomajiMatcher('ねこ');
    expect(m.input('n').accepted).toBe(true);
    expect(m.typed).toBe('n');
    const miss = m.input('k');
    expect(miss.accepted).toBe(false);
    expect(m.typed).toBe('n'); // 入力位置は進まない
    expect(m.kanaDone).toBe(0);
    expect(m.input('e').accepted).toBe(true);
    expect(m.kanaDone).toBe(1);
    typeKeys(m, 'k');
    const last = m.input('o');
    expect(last).toEqual({ accepted: true, completed: true });
    expect(m.isComplete).toBe(true);
  });
  it('打ち終えたあとのキーは受け付けない', () => {
    const m = new RomajiMatcher('え');
    typeKeys(m, 'e');
    expect(m.input('e').accepted).toBe(false);
  });
  it('大文字（Shift）や全角英字も小文字として判定する', () => {
    const m = new RomajiMatcher('かさ');
    expect(m.input('K').accepted).toBe(true);
    expect(m.input('ａ').accepted).toBe(true);
    expect(normalizeKey('S')).toBe('s');
  });
  it('canAccept は状態を変えない', () => {
    const m = new RomajiMatcher('し');
    expect(m.canAccept('s')).toBe(true);
    expect(m.canAccept('x')).toBe(false);
    expect(m.typed).toBe('');
  });
  it('expectedKey は次に打つべきキー', () => {
    const m = new RomajiMatcher('しか');
    expect(m.expectedKey).toBe('s');
    typeKeys(m, 'si');
    expect(m.expectedKey).toBe('k');
  });
});

describe('ローマ字ガイドの書き換え', () => {
  it('初期表示はおすすめの打ち方', () => {
    expect(defaultRomaji('しゃしん')).toBe('shashinn');
    expect(defaultRomaji('ちず')).toBe('chizu');
    expect(defaultRomaji('つくえ')).toBe('tsukue');
    expect(defaultRomaji('さんか')).toBe('sanka');
    expect(defaultRomaji('きんいろ')).toBe('kinniro');
    expect(defaultRomaji('まっちゃ')).toBe('maccha');
    expect(defaultRomaji('らーめん。')).toBe('ra-men.');
  });
  it('「し」で s→h なら shi、s→i なら si', () => {
    const a = new RomajiMatcher('しか');
    typeKeys(a, 'sh');
    expect(a.typed + a.remaining).toBe('shika');
    const b = new RomajiMatcher('しか');
    typeKeys(b, 'si');
    expect(b.typed + b.remaining).toBe('sika');
  });
  it('「しゃ」で sy → sya、si → si + xya', () => {
    const a = new RomajiMatcher('しゃしん');
    typeKeys(a, 'sy');
    expect(a.remaining).toBe('ashinn');
    const b = new RomajiMatcher('しゃしん');
    typeKeys(b, 'si');
    expect(b.remaining).toBe('xyashinn');
  });
  it('「ち」で t を打つと ti に切り替わる', () => {
    const m = new RomajiMatcher('ちず');
    typeKeys(m, 't');
    expect(m.remaining).toBe('izu');
  });
  it('「ん」で nn と打つと nn のガイドになる', () => {
    const m = new RomajiMatcher('さんか');
    typeKeys(m, 'sann');
    expect(m.typed + m.remaining).toBe('sannka');
  });
  it('「っち」で t を打つと tti に切り替わる', () => {
    const m = new RomajiMatcher('まっちゃ');
    typeKeys(m, 'mat');
    expect(m.typed + m.remaining).toBe('mattya');
  });
  it('打ち終えたかなの数（よみの色付け）', () => {
    const m = new RomajiMatcher('しゃしん');
    typeKeys(m, 'sha');
    expect(m.kanaDone).toBe(2);
    typeKeys(m, 'shin');
    expect(m.kanaDone).toBe(3); // 語末の ん はまだ
    typeKeys(m, 'n');
    expect(m.kanaDone).toBe(4);
  });
  it('n 一文字の ん は n を打った時点で打ち終えた扱い', () => {
    const m = new RomajiMatcher('さんか');
    typeKeys(m, 'san');
    expect(m.kanaDone).toBe(2);
  });

  it('どんな打ち方を選んでも「打った部分 + ガイド」は必ず打ち切れる', () => {
    // 簡単な疑似乱数（再現性のため固定シード）
    let seed = 12345;
    const rand = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
    const keys = 'abcdefghijklmnopqrstuvwxyz-,.!?'.split('');
    const words = [
      'しゃしん', 'こんにちは', 'まっちゃ', 'きんいろのつばさ', 'ちょっとまって！',
      'じゅうじか', 'ふぁいあ', 'ぱーてぃー', 'しんかんせん', 'いっしょにいこう。',
      'うぃんどう', 'がっこうのしゅくだい', 'てぃーかっぷ', 'ゔぁいおりん', 'こんった',
    ];
    for (const w of words) {
      for (let trial = 0; trial < 30; trial++) {
        const m = new RomajiMatcher(w);
        let guard = 0;
        while (!m.isComplete && guard++ < 200) {
          expect(canType(w, m.typed + m.remaining), `${w}: ${m.typed}|${m.remaining}`).toBe(true);
          const ok = keys.filter((k) => m.canAccept(k));
          expect(ok.length).toBeGreaterThan(0);
          m.input(ok[Math.floor(rand() * ok.length)]);
        }
        expect(m.isComplete).toBe(true);
      }
    }
  });
});

describe('IME の検出とキーの種類', () => {
  it('isComposing / Process / keyCode 229 は IME 入力', () => {
    expect(isImeKey({ key: 'a', isComposing: true })).toBe(true);
    expect(isImeKey({ key: 'Process' })).toBe(true);
    expect(isImeKey({ key: 'a', keyCode: 229 })).toBe(true);
    expect(isImeKey({ key: 'a', keyCode: 65 })).toBe(false);
  });
  it('1文字のキーだけを入力として扱う', () => {
    expect(isTypingKey({ key: 'a' })).toBe(true);
    expect(isTypingKey({ key: '-' })).toBe(true);
    expect(isTypingKey({ key: 'Shift' })).toBe(false);
    expect(isTypingKey({ key: 'Enter' })).toBe(false);
    expect(isTypingKey({ key: 'c', ctrlKey: true })).toBe(false);
  });
});
