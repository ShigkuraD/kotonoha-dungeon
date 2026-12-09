/**
 * ローマ字テーブル（Google日本語入力の標準ローマ字テーブル相当）
 *
 * 各配列の先頭がガイドに表示される「おすすめの打ち方」。
 * 「ん」と「っ」は次の文字によって打ち方が変わるため romaji.ts 側で特別扱いする。
 */

/** 1文字のかな → ローマ字候補 */
export const SINGLE: Record<string, string[]> = {
  あ: ['a'], い: ['i', 'yi'], う: ['u', 'wu', 'whu'], え: ['e'], お: ['o'],
  か: ['ka', 'ca'], き: ['ki'], く: ['ku', 'cu', 'qu'], け: ['ke'], こ: ['ko', 'co'],
  さ: ['sa'], し: ['shi', 'si', 'ci'], す: ['su'], せ: ['se', 'ce'], そ: ['so'],
  た: ['ta'], ち: ['chi', 'ti'], つ: ['tsu', 'tu'], て: ['te'], と: ['to'],
  な: ['na'], に: ['ni'], ぬ: ['nu'], ね: ['ne'], の: ['no'],
  は: ['ha'], ひ: ['hi'], ふ: ['fu', 'hu'], へ: ['he'], ほ: ['ho'],
  ま: ['ma'], み: ['mi'], む: ['mu'], め: ['me'], も: ['mo'],
  や: ['ya'], ゆ: ['yu'], よ: ['yo'],
  ら: ['ra'], り: ['ri'], る: ['ru'], れ: ['re'], ろ: ['ro'],
  わ: ['wa'], ゐ: ['wyi'], ゑ: ['wye'], を: ['wo'],
  ん: ['nn', 'xn'],
  が: ['ga'], ぎ: ['gi'], ぐ: ['gu'], げ: ['ge'], ご: ['go'],
  ざ: ['za'], じ: ['ji', 'zi'], ず: ['zu'], ぜ: ['ze'], ぞ: ['zo'],
  だ: ['da'], ぢ: ['di'], づ: ['du'], で: ['de'], ど: ['do'],
  ば: ['ba'], び: ['bi'], ぶ: ['bu'], べ: ['be'], ぼ: ['bo'],
  ぱ: ['pa'], ぴ: ['pi'], ぷ: ['pu'], ぺ: ['pe'], ぽ: ['po'],
  ゔ: ['vu'],
  // 小さい文字
  ぁ: ['xa', 'la'], ぃ: ['xi', 'li', 'xyi', 'lyi'], ぅ: ['xu', 'lu'],
  ぇ: ['xe', 'le', 'xye', 'lye'], ぉ: ['xo', 'lo'],
  ゃ: ['xya', 'lya'], ゅ: ['xyu', 'lyu'], ょ: ['xyo', 'lyo'],
  ゎ: ['xwa', 'lwa'], ゕ: ['xka', 'lka'], ゖ: ['xke', 'lke'],
  っ: ['xtu', 'ltu', 'xtsu', 'ltsu'],
};

/** 2文字のかな（拗音など）→ ローマ字候補 */
export const DOUBLE: Record<string, string[]> = {
  しゃ: ['sha', 'sya'], しぃ: ['syi'], しゅ: ['shu', 'syu'], しぇ: ['she', 'sye'], しょ: ['sho', 'syo'],
  じゃ: ['ja', 'jya', 'zya'], じぃ: ['jyi', 'zyi'], じゅ: ['ju', 'jyu', 'zyu'],
  じぇ: ['je', 'jye', 'zye'], じょ: ['jo', 'jyo', 'zyo'],
  ちゃ: ['cha', 'tya', 'cya'], ちぃ: ['tyi', 'cyi'], ちゅ: ['chu', 'tyu', 'cyu'],
  ちぇ: ['che', 'tye', 'cye'], ちょ: ['cho', 'tyo', 'cyo'],
  ふぁ: ['fa', 'fwa'], ふぃ: ['fi', 'fwi', 'fyi'], ふぅ: ['fwu'], ふぇ: ['fe', 'fwe', 'fye'],
  ふぉ: ['fo', 'fwo'], ふゃ: ['fya'], ふゅ: ['fyu'], ふょ: ['fyo'],
  てゃ: ['tha'], てぃ: ['thi'], てゅ: ['thu'], てぇ: ['the'], てょ: ['tho'],
  でゃ: ['dha'], でぃ: ['dhi'], でゅ: ['dhu'], でぇ: ['dhe'], でょ: ['dho'],
  とぁ: ['twa'], とぃ: ['twi'], とぅ: ['twu'], とぇ: ['twe'], とぉ: ['two'],
  どぁ: ['dwa'], どぃ: ['dwi'], どぅ: ['dwu'], どぇ: ['dwe'], どぉ: ['dwo'],
  すぁ: ['swa'], すぃ: ['swi'], すぅ: ['swu'], すぇ: ['swe'], すぉ: ['swo'],
  くぁ: ['qa', 'qwa', 'kwa'], くぃ: ['qi', 'qwi', 'qyi'], くぅ: ['qwu'],
  くぇ: ['qe', 'qwe', 'qye'], くぉ: ['qo', 'qwo'], くゃ: ['qya'], くゅ: ['qyu'], くょ: ['qyo'],
  ぐぁ: ['gwa'], ぐぃ: ['gwi'], ぐぅ: ['gwu'], ぐぇ: ['gwe'], ぐぉ: ['gwo'],
  うぁ: ['wha'], うぃ: ['wi', 'whi'], うぇ: ['we', 'whe'], うぉ: ['who'],
  いぇ: ['ye'],
  ゔぁ: ['va'], ゔぃ: ['vi', 'vyi'], ゔぇ: ['ve', 'vye'], ゔぉ: ['vo'],
  ゔゃ: ['vya'], ゔゅ: ['vyu'], ゔょ: ['vyo'],
  つぁ: ['tsa'], つぃ: ['tsi'], つぇ: ['tse'], つぉ: ['tso'],
};

// き・ぎ・に・ひ・び・ぴ・み・り・ぢ の拗音（kya / kyi / kyu / kye / kyo …）
const YOUON_ROWS: Record<string, string> = {
  き: 'k', ぎ: 'g', に: 'n', ひ: 'h', び: 'b', ぴ: 'p', み: 'm', り: 'r', ぢ: 'd',
};
const YOUON_SMALL: Record<string, string> = { ゃ: 'ya', ぃ: 'yi', ゅ: 'yu', ぇ: 'ye', ょ: 'yo' };
for (const [kana, consonant] of Object.entries(YOUON_ROWS)) {
  for (const [small, tail] of Object.entries(YOUON_SMALL)) {
    DOUBLE[kana + small] = [consonant + tail];
  }
}

/** 記号 → 入力するキー */
export const SYMBOLS: Record<string, string[]> = {
  'ー': ['-'], '－': ['-'], '、': [','], '，': [','], '。': ['.'], '．': ['.'],
  '！': ['!'], '？': ['?'], '「': ['['], '」': [']'], '・': ['/'],
  '～': ['~'], '〜': ['~'], '　': [' '],
};
