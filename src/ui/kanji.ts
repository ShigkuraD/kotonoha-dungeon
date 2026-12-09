/**
 * 画面の文字を「漢字」にする設定のための置きかえ表。
 *
 * ゲームの文言はひらがな多めで書いてあり、漢字モードのときだけ、
 * 画面に出る文字をこの表で置きかえる（お題の表示は置きかえない）。
 * 短いひらがなを置きかえると別の言葉までこわれるので（「つか」→「使」だと
 * 「みつかりません」がこわれる、など）、言葉や文のかたまりで書くこと。
 */

/** [ひらがな, 漢字]。上から順に置きかえる（長いもの・特別なものを先に） */
const PAIRS: [string, string][] = [
  // 特別な言いまわし（短いきまりより先に）
  ['すきをつかれた', '隙を突かれた'],
  ['となえはじめた', '唱え始めた'],
  ['はじめから', '初めから'],
  ['はじめよう', '始めよう'],
  ['はじまり', '始まり'],
  ['つづきから', '続きから'],
  ['つづき', '続き'],
  ['ちからつきた', '力尽きた'],
  ['まちかまえ', '待ち構え'],
  ['ちかまえ', 'ち構え'],
  ['みとうは', '未踏破'],
  ['ほのおのたま', '炎の玉'],
  ['いやしのひかり', '癒しの光'],
  ['こおりのやいば', '氷の刃'],
  ['いかずちのやり', '雷の槍'],
  ['だいちのめぐみ', '大地の恵み'],
  ['そうびちゅう', '装備中'],
  ['けいけんち', '経験値'],
  ['しょうり', '勝利'],
  ['せってい', '設定'],
  ['こうげき', '攻撃'],
  ['ぼうぎょ', '防御'],
  ['まほう', '魔法'],
  ['どうぐ', '道具'],
  ['ぼうぐ', '防具'],
  ['そうび', '装備'],
  ['たたかい', '戦い'],
  ['たたかう', '戦う'],
  // 動き
  ['にげられ', '逃げられ'],
  ['にげきれ', '逃げきれ'],
  ['にげる', '逃げる'],
  ['にげて', '逃げて'],
  ['もどる', '戻る'],
  ['もどり', '戻り'],
  ['もどっ', '戻っ'],
  ['もどす', '戻す'],
  ['すすむ', '進む'],
  ['すすんで', '進んで'],
  ['たおした', '倒した'],
  ['たおす', '倒す'],
  ['たおれ', '倒れ'],
  ['たおせ', '倒せ'],
  ['あらわれ', '現れ'],
  ['うけた', '受けた'],
  ['うけとる', '受け取る'],
  ['えらぶ', '選ぶ'],
  ['えらんで', '選んで'],
  ['えらべ', '選べ'],
  ['えらば', '選ば'],
  ['もってい', '持ってい'],
  ['をつかった', 'を使った'],
  ['つかう', '使う'],
  ['つかえる', '使える'],
  ['おぼえ', '覚え'],
  ['いどむ', '挑む'],
  ['そなえる', '備える'],
  ['にとまる', 'に泊まる'],
  ['もぐる', '潜る'],
  ['のこる', '残る'],
  ['はらって', '払って'],
  ['あそぶ', '遊ぶ'],
  ['かため', '固め'],
  ['ちつい', 'ち着い'],
  ['にかえて', 'に変えて'],
  ['おおった', '覆った'],
  ['おおわ', '覆わ'],
  ['わすれられた', '忘れられた'],
  ['きざまれた', '刻まれた'],
  ['ふきあがる', '噴き上がる'],
  ['きたえた', '鍛えた'],
  ['かがやく', '輝く'],
  ['あつかい', '扱い'],
  ['たよれる', '頼れる'],
  ['すばやく', '素早く'],
  ['あみこんだ', '編みこんだ'],
  ['たりない', '足りない'],
  // ようす・もの
  ['やみの', '闇の'],
  ['やみに', '闇に'],
  ['ほのお', '炎'],
  ['ことば', '言葉'],
  ['いまの', '今の'],
  ['いまは', '今は'],
  ['いま流れ', '今流れ'],
  ['つぎ', '次'],
  ['おくへ', '奥へ'],
  ['まっくら', '真っ暗'],
  ['むりは', '無理は'],
  ['むずかしい', '難しい'],
  ['やさしい', '易しい'],
  ['ふつう', '普通'],
  ['ぜんぶ', '全部'],
  ['かならず', '必ず'],
  ['けむり', '煙'],
  ['はがねの', '鋼の'],
  ['きょてん', '拠点'],
  ['ふだん', '普段'],
  ['じょうぶな', '丈夫な'],
  ['うろこ', '鱗'],
  ['ふしぎな', '不思議な'],
  ['洞くつ', '洞窟'],
];

/** 文字全体がこれと同じときだけ置きかえる（短くて、ほかの言葉にまぎれやすいもの） */
const EXACT: Record<string, string> = {
  かう: '買う',
};

/** 漢字モードの文字にする */
export function toKanji(text: string): string {
  const exact = EXACT[text.trim()];
  if (exact !== undefined) return text.replace(text.trim(), exact);
  let out = text;
  for (const [kana, kanji] of PAIRS) {
    if (out.includes(kana)) out = out.split(kana).join(kanji);
  }
  return out;
}

/** 置きかえない場所（お題の表示など） */
const RAW_SELECTOR = '.topic, [data-raw]';

/**
 * root の中の文字を、漢字モードのあいだずっと置きかえつづける。
 * 画面が作りなおされたり文字が書きかわったりしても、そのたびに置きかえる。
 */
export class KanjiLayer {
  private observer: MutationObserver | null = null;

  constructor(private readonly root: HTMLElement) {}

  get enabled(): boolean {
    return this.observer !== null;
  }

  setEnabled(on: boolean) {
    if (on === this.enabled) return;
    if (!on) {
      this.observer?.disconnect();
      this.observer = null;
      return;
    }
    this.convertTree(this.root);
    this.observer = new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === 'characterData') this.convertText(r.target as Text);
        else r.addedNodes.forEach((n) => this.convertTree(n));
      }
    });
    this.observer.observe(this.root, { subtree: true, childList: true, characterData: true });
  }

  private convertTree(node: Node) {
    if (node.nodeType === Node.TEXT_NODE) {
      this.convertText(node as Text);
      return;
    }
    if (!(node instanceof Element) || node.closest(RAW_SELECTOR)) return;
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    const texts: Text[] = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) texts.push(n as Text);
    texts.forEach((t) => this.convertText(t));
  }

  private convertText(t: Text) {
    if (t.parentElement?.closest(RAW_SELECTOR)) return;
    const next = toKanji(t.data);
    if (next !== t.data) t.data = next;
  }
}
