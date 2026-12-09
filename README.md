# ことのはダンジョン

ブラウザで遊ぶ、ローマ字入力のタイピングRPGです。
表示されたお題を打って敵に攻撃し、5つの階層の最深部にいる「やみの王」をたおすとクリアです。

**遊ぶ：** https://shigkurad.github.io/kotonoha-dungeon/

## 動かし方

```powershell
npm install
npm run dev      # 開発サーバー（http://localhost:5173）
npm test         # テスト（Vitest）
npm run build    # dist/ に静的ファイルを出力
```

`dist/` は相対パスで出力しているので、どこに置いても `index.html` から動きます（`npm run preview` でも確認できます）。

`main` ブランチに push すると、GitHub Actions（`.github/workflows/deploy.yml`）がテスト→ビルドを行い、GitHub Pages に公開します。テストが失敗したときは公開されません。

## あそびかた

| 場面 | 操作 |
| --- | --- |
| メニュー | ↑↓ または数字キーで選んで Enter（マウスでも可） |
| バトル | お題をローマ字で打つと攻撃。ノーミスで打ち切るとクリティカル（1.5倍） |
| バトル中のコマンド | `1` まほう / `2` どうぐ / `3` にげる、`Esc` でもどる |

- IME はオフ（半角英数）にしてください。オンのままだと「IMEをオフにしてください」と表示されます。
- 敵の攻撃ゲージが満タンになるとダメージを受けます。ミスタイプでもゲージが少し進みます。
- 町にもどると自動でセーブされます（localStorage）。タイトルの「つづきから」で再開できます。
- 設定：効果音・BGM の ON/OFF と音量、画面の文字（ひらがな多め／漢字）、お題の出し方（漢字とよみ／漢字だけ／ひらがなだけ）、ローマ字ガイドの表示/非表示、難易度（敵の攻撃速度）。

## フォルダ構成

```
src/
  engine/   ローマ字判定エンジン（romaji.ts / romajiTable.ts）とキー入力の判定
  data/     お題・敵・階層・装備・道具・まほうのデータ
  game/     バトル・成長・町・セーブ・統計などのロジック（画面に依存しない）
  audio/    効果音と BGM のプレイヤー（曲は public/bgm/、効果音は public/se.pack）
  ui/       画面（screens/）と部品（メニュー・バーなど）
  controller.ts  画面のつなぎ方（ゲームの流れ）
```

## BGM

曲はすべて [魔王魂](https://maou.audio/) のフリー素材です（音楽：魔王魂）。`public/bgm/` に置き、`src/audio/bgm.ts` で場面ごとに割り当てています。

| 場面 | 曲 |
| --- | --- |
| タイトル・エンディング | 新世界へ（fantasy06） |
| 町・お店・宿屋 | やすらぎの丘（fantasy14） |
| ダンジョン・勝利後のリザルト | 深層で見た太陽（fantasy07） |
| ふつうのバトル | 駆け抜ける戦場の嵐（fantasy15） |
| ボス戦（やみの王もふくむ） | 戦慄の旋律（fantasy04） |

曲を足すときは、mp3 を `public/bgm/` に置き、`TRACKS` に追加して `SCENE_TRACKS` を書きかえます。
魔王魂の利用ルールにより、曲そのものを素材として再配布することはできません。

## 効果音

効果音は [効果音ラボ](https://soundeffect-lab.info/) のフリー素材です（効果音：効果音ラボ）。
効果音ラボから「できる限り音源ファイルを隠してほしい」とお願いされているため、mp3 をそのまま置かず、
`scripts/pack-se.ts` で 1 つのファイル（`public/se.pack`）にまとめ、簡単な目くらましをかけています。
元の mp3 は `assets-src/se/` に置き、Git には入れません（.gitignore）。

効果音を差しかえるときは、効果音ラボから mp3 をダウンロードして `assets-src/se/` に置き、
`scripts/pack-se.ts` の `SOUNDS` を書きかえてから `npm run pack:se` を実行します。
se.pack が読みこめないときは、Web Audio API で作った音で代わりに鳴ります。

## データを追加するには

- **お題**：`src/data/topics.ts` の各難易度のリストに `t('表示テキスト', 'よみ')` を足す。よみはひらがなと「ー、。！？」だけ。
- **敵**：`src/data/enemies.ts` に追加し、`src/data/floors.ts` の `enemies` に id を書く。
- **装備・道具・まほう**：`src/data/equipment.ts` / `items.ts` / `spells.ts` に追加する。

追加したら `npm test` を実行してください。お題が打てるか、データの形が正しいか、
ゲームが極端に難しく/簡単になっていないか（`src/game/balance.test.ts` のシミュレーション）を確かめます。

## ローマ字入力について

Google日本語入力の標準ローマ字テーブル相当の打ち方に対応しています。

- し：shi / si / ci、ち：chi / ti、つ：tsu / tu、ふ：fu / hu、じ：ji / zi など
- 拗音はまとめ打ち（sha / sya）も分け打ち（si + xya / shi + lya）もOK
- ん：nn / xn。次の文字の打ち方が a/i/u/e/o/n/y で始まらなければ n 一文字でもOK（語末は nn）
- っ：次の子音を重ねる（tta、cchi / tti）か、単独で xtu / ltu / xtsu / ltsu
- 打ち方が分かれる文字では、プレイヤーの打ち方に合わせてガイドが書き換わります
