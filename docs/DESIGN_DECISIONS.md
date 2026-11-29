# デザイン判断基準・レビュー目線 — Corp Mock Harness / vNext

更新日: 2026-10-21  
対象: [vNext カタログ](https://shasegawa-de.github.io/corp-mock-harness/next/) と画像生成ハーネス  
位置づけ: **人間のレビューを次の変更へ引き継ぐための判断基準と決定記録**。実装仕様を上書きする別の正本ではない。

> この文書は任意参照の補助資料であり、画像生成前に全文を読むことが必須のファイルは従来どおり **[AGENTS.md](../AGENTS.md)・[STYLE.md](../STYLE.md)・[configs/devices.json](../configs/devices.json)・[configs/presets.json](../configs/presets.json) の4つだけ**。ID・組合せはJSON、実画像の制約はAGENTS/STYLE、最新UI挙動はコードとブラウザテストを優先。ここに古い数値が残れば追従して更新する。

## 1. 北極星 — 何をよいデザインとするか

1. **参照・比較・判断ができることを最優先にする。** 作例カタログは「完成画像、撮影条件、元プロンプト、レビュー状態を比較する場所」。画像生成そのものや、多機能な編集画面を前面に出さない。
2. **必要な要素を見せ、不要な要素は削る。** 一つの役割に操作を重複させない。画像拡大、検索欄、案内文、装飾的カード、過剰なCTAなどは、実際の比較・判断に寄与しなければ置かない。「もっと機能を増やす」より認知負荷と迷いを減らす。
3. **既存の視覚品質と情報密度を崩さず改善する。** 新しい配色やトンマナへ安易に置換しない。ユーザーが支持したタグの形状・色・サイズ・選択状態、カード、画像の比率は理由なく変えない。
4. **UIの意味・状態・証拠を正確に表す。** 原画像／参考プレビュー、採用されたアートディレクション／画像QA、送信プロンプトの一致／未検証を混同しない。実行していない画像生成や公開を実施済みと見せない。
5. **変更は局所的、検証は全体的。** ヘッダーの修正でサイドバーやモバイルを壊さない。UIの変更後は実ブラウザで操作・キーボード・画像読込・レイアウトを確認し、成功した公開まで確認する。

上の5点は、このプロジェクトでの複数の個別レビューから整理した**運用上の原則**。個々の設定値は以下の採用決定を参照する。

## 2. vNext カタログの確定したUI判断

| 領域 | 採用した仕様・判断 | 判断の根拠・避ける状態 |
| --- | --- | --- |
| カタログの役割 | 30件の既存作例をギャラリー／一覧表で参照。画像・条件・QAを同時に比較できる。 | カードを消して独立フォームに置換しない。組立プロンプトの結果を新規生成画像として表示しない。 |
| ギャラリー | **カード全体がプロンプトモーダルの入口**。画像・本文クリック、Enter／Spaceで開く。 | 画像拡大・ライトボックスと「プロンプト確認」ボタンの二重導線は廃止。モーダル閉鎖後に操作元へフォーカスを戻す。 |
| プロンプトモーダル | 右から開くサイドモーダル。既存作例の元プロンプトと、変更した条件から組み立てる文面を区別して表示。全文コピーを可能にする。 | 条件が一致する作例がなければ「ない」とする。候補プレビューを新たに生成した結果と称しない。 |
| PC絞り込み | **左端に接する独立エリア**。幅272px・白背景・右に1pxの境界線・高さ100dvh・スクロール追従。タグ部分のみ内部スクロール。 | フローティングなカード、四辺の枠線、角丸、影、背景のグレー化を行わない。 |
| 絞り込みの見出し | 「絞り込み」を左、「クリア」を右端へ。選択がない時はクリアを無効化。 | クリアをタグ一覧の末尾に重複設置しない。 |
| タグの外観 | **元のタグデザインを保持**。通常 #f1f3f3、選択時は暗色、角丸5px、文字11px、余白6px/10px（現行CSSを確認）。 | サイドバーに移したことを理由に、タグを一律縮小・再配色しない。 |
| 絞り込みの意味 | 8つの画像条件＋品質評価の **9項目**。複数選択軸はANDで既存30作例のメタデータと照合。各項目は「すべて」を持つ。 | 検索のために存在しない作例を作らない。正本と別のラベル一覧を増やさない。 |
| 構図・カメラ | 全17種の常時列挙をやめ、**プロンプト編集モーダルと同じ候補算出**を使用。デフォルトは6種＋「すべて」。対象・配置・姿勢に応じて候補を切り替える。 | 互換性のない構図を大量に見せない。条件変更で無効になった構図選択は解除する。 |
| スマホの絞り込み | 1080px未満は左固定領域を使わず、必要時だけ開くモーダル。PCと同じフィルター状態を利用。 | スマホ幅を常設フィルターで圧迫しない。 |
| 見出し書体 | 欧文タイトル・セクション見出し・カード見出しに **Google Fonts Outfit 700**。日本語は既存フォントへフォールバック。 | Adobe Fonts Brandon Grotesqueから変更済み。本文全体にOutfitを強制しない。 |
| タイトルとヘッダー | タイトル Outfit 700、字間0.03em、サイズ18〜21px。ヘッダー上下10px/12px、左右PC24px・スマホ16px。GitHubボタンは上下中央。 | 大きなヒーローヘッダーや広い左右余白に戻さない。 |
| ヘッダーのレスポンシブ | PC・601〜900pxはタイトル左／GitHub右で同じ行。600px以下はタイトルの下にGitHubボタンを**右寄せ**。 | 幅が狭い際にボタンだけ左下へ落ちる配置、横スクロールを避ける。 |
| モーション | 右サイドモーダルのスライド約420ms、フェード約360ms、背景フェード約420ms。prefers-reduced-motionではアニメーションを抑止。 | 240msは速すぎるというレビューを反映。画面内の情報を動かしすぎない。 |
| フッター等 | カタログ下部の説明・注意書きセクションは削除。検索UI・装飾的な余分な案内も置かない。 | すでにカードで分かる操作を長文で繰り返さない。必要な注意は対象カードのQA表示へ。 |

**重要:「9項目を7項目に削る／一部を詳細フィルターへ畳む」は検討案であって採用決定ではない。** 現在の9項目を維持し、変更するなら対象作例数や選択の依存関係を確認して改めてレビューを受ける。

### 実装の責務と変更禁止領域

- [catalog/index.html](../catalog/index.html) は**元のカタログ**。vNextの調整を反映するためにこの大きな原本を直接書き換えない。
- [scripts/render-next-catalog.mjs](../scripts/render-next-catalog.mjs) は原本からvNextのヘッダー／フィルター／カード列を構成。
- [catalog-next/style.css](../catalog-next/style.css) はヘッダー、タグ、モーダル等。 [catalog-next/left-sidebar.css](../catalog-next/left-sidebar.css) は左端のPCフィルター領域。 [catalog-next/filters.mjs](../catalog-next/filters.mjs) は9項目、依存関係、検索。 [catalog-next/app.mjs](../catalog-next/app.mjs) はカード→プロンプトモーダル。
- [catalog-next/engine.mjs](../catalog-next/engine.mjs) と [configs/presets.json](../configs/presets.json) は条件ID・ラベル・組合せのロジック。カタログ独自の互換性判定を増やさない。

## 3. 画像・モックの品質判断（UIとは別軸）

**ビジュアルの好みと、技術的な正しさと、生成経路の保証は別々の判定。** 最優先の厳密ルールは [STYLE.md](../STYLE.md) と [AGENTS.md](../AGENTS.md)。

- **単独16:9写真・一つのカメラ視点**。要求ごとに端末0／1／2台を厳守。ボード、2×2コラージュ、複数カメラは不採用。
- **端末あり**: 標準黒iPhone 17（Proではない）と／または開いたMacBook Pro 14。純白でUIのない全画面が見えること。端末比率を保ち、Macは画面・キーボード・トラックパッドが見える。寝かせたiPhoneは必要に応じ40〜55°の斜め上カメラを使う。
- **端末なし**: 壁・床・接合線・目地・光の構造を描き、デバイスや製品影を作らない。素材のマクロスウォッチではなく、建築スケールで施工された空間として成立させる。
- **素材と空間**: 無彩色〜ハーフグレー。マイクロセメント、繊維セメント、プラスター、白／グラファイト大理石等を整合した面に使う。大理石は細い自然な石目・抑えたサテン反射。強い装飾性や素材のすり替えは不可。
- **空間モードと支持**: groundedは接地、on-blockは必要な機能的鉱物ブロック、hoverは床が見える低浮遊、suspendedは床・地平線・床影・台座が一切ない浮遊。矛盾を許さない。
- **除外**: 木目机、家具、人物・手、植物、コーヒー、ロゴ、文字、小道具、不要な展示ブロック。自然な拡散光と柔らかい影を優先。
- **プロンプト経路**: 全4正本読込→単一シーンの英文を確定→1回の生成呼び出し→画像QA。ツールに渡った実効文面を見られない場合は **PROMPT_UNVERIFIED**。モデルが指示を書き換えたらPROMPT_DRIFTとして修正。厳密送信が必要なら専用のAPI/Actions経路を使う。

### 画像の状態を分ける

| 項目 | 何を確かめるか | 混同しないもの |
| --- | --- | --- |
| visual review | 人間が見た構図・素材・光がよいか | 筐体寸法やモデルへの実効入力の完全一致 |
| image QA | 画像の端末数、構造、画角、除外物、PNGの寸法等 | 画像が気に入ったという方向性の承認 |
| prompt fidelity | 生成ツールに届いた英文が固定した原文と一致したか | PROMPT_UNVERIFIEDはMATCHではない |
| binary provenance | 実際のPNG原本、SHA-256、登録先、ページの読込 | プレビューだけ／ZIPだけの登録 |
| publication | GitHub mainとPages上で個別PNGが読めるか | GitHubにQA記録があるだけの状態 |

2026-10-21時点で**4つの環境専用作例**（MR1 Carrara／MR2 graphite／TX1 microcement／TX2 fiber cement）はユーザーが視覚採用し、元PNGの個別登録とカタログ表示も検証済み。**画像が採用されたことは、生成時の実効プロンプト一致を証明しない**。原本のSHA-256と寸法は [approved-manifest.json](../assets/architectural-surfaces/approved-manifest.json)、レビュー経緯は [IMAGE_GAP_AUDIT.md](IMAGE_GAP_AUDIT.md) に記載。

## 4. 採用／却下の背景（再び迷わないための短いログ）

| テーマ | 今回の判断 |
| --- | --- |
| 絞り込み | 右側のカード型／浮遊UIより、**左端固定・白・縦区切りだけ**の情報エリアが適切。フィルターの存在を隠さず閲覧との関係が一目で分かる。 |
| タグ | サイドバー化に伴う小型化・背景変更は**却下**。タグ自体の視認性と既存の操作感を維持。 |
| カード | 拡大導線＋確認ボタンの併存より**全体タップで詳細**。同一カード内の意思決定を一つの行動にまとめる。 |
| 構図・カメラ | 生成可能な全選択肢の羅列より、**文脈に適合する候補**を提示。 |
| フォント | Brandon Grotesqueから、Google Fontsで運用しやすい**Outfit Bold**へ変更。英大文字の骨格と可読性を優先。 |
| ヘッダー | 大きく広いブランドヒーローではなく**コンパクトなナビゲーション領域**。左右余白を狭くし、タブレット・スマホのボタン配置を制御。 |
| モーダル | 急な登場より**落ち着いた420msのスライド**。不要なアニメーションは足さない。 |
| 案内文 | 操作の重複説明になっていた下部フッターは削除。 |
| 生成 | 一度に4構図を含むイメージボードより、**1画像1シーンの独立生成**。意図外の生成を「よさそうだから」と採用しない。 |

## 5. 新規提案・レビューの手順

1. **どの問題を減らすのか**を一文で定義する（発見しにくい／迷う／誤認する／画像品質が不安定など）。条件追加やビジュアル変更そのものを目的にしない。
2. **今ある承認判断を確認**する。本書と現在のCSS／JSON／QAの差を確認し、既存の採用デザインを無断で変更しない。案と実装済み決定を混同しない。
3. **変更範囲を限定**する。UIならvNextの対象ファイルに絞り、画像生成の厳密ルールは正本4ファイルに従う。原本カタログを保全する。
4. **視覚的な検証項目と操作的な検証項目を分ける**（例:「白のまま」「カード型ではない」「クリックできる」「選択状態が保たれる」）。「おしゃれ」などの主観だけでは完了としない。
5. **回帰確認**: デスクトップ1280px、タブレット687px、スマホ390pxを基準に、横はみ出し、見出し、カード、9フィルター、絞り込み0件・クリア、サイドモーダル、キーボード操作、採用済み画像をチェックする。
6. **GitHub Actionsでテスト→GitHub Pages公開を確認**する。失敗した途中のワークフローは履歴に残る。最終実行の成功が確認できるまで「公開完了」と言わない。
7. **判断が確定したら記録更新**。採用／保留／却下、その理由、影響ファイル、検証状態、残った未確認点を書く。仕様値はコードに反映し、文書の値が古くならないよう同期する。

## 6. まだ確定していない論点

- 9フィルターの構造自体を減らすか。7項目＋条件付き詳細表示は**提案段階**。採用と書かない。
- 既存30作例のうち、MR1/MR2/TX1/TX2以外の原画像と実効プロンプトの全件照合は完了していない。すべてのカードを「完成検証済み」にしない。
- 撮影条件を変更したときの新規生成品質は未検証。候補カードは**一致条件の既存参照**であり、新画像の保証ではない。
- カタログを超える一括生成、運用自動化、追加デバイス等は別の企画・レビューとする。

関連資料: [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md)（過去の経緯。vNextの古い記述が含まれる）／[PROMPT_BUILDER.md](PROMPT_BUILDER.md)（設計とテスト）／[IMAGE_GAP_AUDIT.md](IMAGE_GAP_AUDIT.md)（画像の証拠）／[tests/browser-smoke.mjs](../tests/browser-smoke.mjs)（実装検証）。

## 2026-10-28 — MacBook Pro ×2 の正式追加

- **採用**: 対象「Mac + Mac（2台）」を独立した対象ID `mac-pair` として追加。14インチMacBook Proを同型2台とし、両画面・両キーボード・両トラックパッドを遮らない。iPhoneや第三の端末は混入させない。
- **構図**: 左右配置（接地）と、奥行き差を設ける床なし浮遊の2シーン。1枚16:9・1視点、両Macは常に開いた状態。
- **ハーネス**: 必須4ファイルの `AGENTS.md` / `STYLE.md` / `configs/devices.json` / `configs/presets.json` に反映。 `catalog-next/engine.mjs` はMac + iPhoneとは異なるプロンプトを組み立てる。
- **カタログ**: 旧版原本30件を保持したまま、公開版に `MM1` と `MM2` の2カードを追加し、全32件にする。対応する一覧行・フィルターとプロンプトモーダルにも組み込む。画像は未生成で、QAと厳密なプロンプト一致は未検証。
- **画像の扱い**: 他のMac単体画像を流用せず、プレースホルダーに「画像未生成」を表示。将来採用する写真は別途QA・原本記録とハッシュ検証を必要とする。
- **過去記録との区別**: この文書の「30件」は2026-10-21時点の仕様を示す。旧版 `/legacy/` は30件、公開版は32件。

### 2026-10-28 追記 — MM1・MM2の生成画像をカタログへ追加

- **画像生成・表示**: MM1（床に直接接地した同型14インチMac 2台の左右配置）とMM2（床と台座のない2台の前後浮遊）を、Adobe Fireflyで**各1シーンの独立画像**として生成。元画像を2016×1134pxの正確な16:9に幾何学的トリミングし、GitではJPEG版を`assets/macbook-pair/`に保存。
- **プロンプト整合**: 生成経路と最終の生成文面は、`prompts/macbookpro14-macbookpro14/`に登録したテキストとの厳密一致を検証できない。引き続き`PROMPT_UNVERIFIED`。
- **品質ステータス**: 「生成済み・要レビュー」。2台数・白画面・画面／キーボードの可視性・MM1接地とMM2床なしは目視で暫定チェック。Mac筐体の実寸正確性、細部、ユーザーによる採否判断は**未検証／未承認**。「ユーザー承認済み」には変更しない。
- **保全**: [generation-manifest.json](../assets/macbook-pair/generation-manifest.json)にGit blob SHA1、JPG出自、2016×1134px、レビュー状態を記録。GitHub Pagesビルドでは2枚のJPEGと記録を`/assets/macbook-pair/`にコピーし、読み込めた場合のみカタログのプレースホルダーを切り替える。実画像・メタデータの自動テストで改変や欠落を検知する。
- **原本の注意**: Fireflyからの初期出力PNGはGitに保存していない。登録したJPEGを「未加工PNG原本」と説明しない。旧版`catalog/index.html`は未変更。

### 2026-10-28 追記 — MM2背景の再生成判断（要レビュー）

- **却下**: [MM2 v2](../assets/macbook-pair/candidates/mm2-offset-float-v2.jpg) は背景の反復した縦帯・素材の不自然なパターンが強く、ユーザーが不採用と判断。床が見えないという構造条件だけでは、建築写真としての品質を満たさない。
- **再生成候補**: [MM2 v3](../assets/macbook-pair/candidates/mm2-float-natural-wall-v3.jpg) は、左下と右上の端末配置を保ちつつ、単一の自然なハーフグレーのマイクロセメント壁面、床・台座・床影なしを優先。1648×927px / 16:9のJPEGレビュー候補。
- **状態**: v3は**ユーザー未承認**。元のカタログMM2画像は差し替えない。Mac筐体の寸法厳密性と生成時の実効入力は未検証（`PROMPT_UNVERIFIED`）。旧v2は却下理由の証拠として維持するが、公開用の採用候補と取り違えない。

### 2026-10-28 追記 — MM1背景の再生成判断（要レビュー）

- **却下**: [MM1 v2](../assets/macbook-pair/candidates/mm1-diagonal-depth-v2.jpg) は、背景に不自然な暗いグラデーションと床／壁のつながりがあり、ユーザーが不採用と判断。Mac 2台の配置・向きが見えていても、建築空間としての素材と照明が破綻していれば採用しない。
- **再生成候補**: [MM1 v3](../assets/macbook-pair/candidates/mm1-natural-microcement-v3.jpg)。左手前＋右奥の配置を残し、継ぎ目が一本の自然なハーフグレーのマイクロセメント壁・床、拡散光、ブロック／机なしの接地構図へ。2688×1512px (16:9) のJPEGレビュー候補。
- **状態**: v3は**ユーザー未承認**、端末の厳密な筐体形状と実効プロンプトも未検証（`PROMPT_UNVERIFIED`）。公開カタログのMM1画像は変更せず、v2は却下経緯として保全。

### 2026-10-28 追記 — MM1 v4 光表現の比較候補

- **課題認識**: v3は背景の連続性を改善した反面、v2にあった斜め方向の光・反射・接地影による立体感を失った。背景の自然さと写真表現の魅力を独立した評価軸として扱う。
- **今回の候補**: [MM1 v4](../assets/macbook-pair/candidates/mm1-directional-light-v4.jpg)。v3の左手前／右奥配置と床・壁の形状を保持し、左上から斜めに入る拡散光、筐体上のサテン反射、影の方向性を加えた。初回の独立画像案は壁の反復模様が不適合のため不採用とし、v3を編集する経路へ切り替えた。
- **出自／解像度**: v3画像を基にAdobe Fireflyで照明編集。編集時に約2048px幅へ縮小された画像を使用し、JPEGレビュー版は **2048×1149px（約16:9）**。2688pxの元画像と同等の実解像度を称さない。
- **ステータス**: v4は**ユーザー未承認**。カタログのMM1は差し替えていない。筐体形状の厳密な検証と、正式なハーネスプロンプトとの一致は未検証（`PROMPT_UNVERIFIED`）。背景の人工的な反復模様がないことも引き続き採否基準とする。

### 2026-10-29 追記 — MM1の構図・光表現を採用方向として公開

- **最新採用方向**: [MM1 v5](../assets/macbook-pair/mm1-adopted-v5.jpg) は、左手前／右奥の2台に異なる角度を与え、左上の方向光による立体感を確保し、植物の影を除去した構図。ユーザーの「いいと思うよ」を**ビジュアルの方向性の了承**として記録。
- **画面への反映**: vNextカタログのMM1は新画像に切替。MM2は従来のまま。古いMM1画像やv2〜v4の比較候補は削除しない。
- **区別する評価**: 構図・光の評価と、端末実寸・精密な筐体再現・プロンプト実効入力の照合は別。後者は`PROMPT_UNVERIFIED`を含めて未検証のため、**完全QA済みと表示しない**。
- **素材出自**: OpenAI生成PNGは1672×941、カタログ掲載JPEGも1672×941。JPEGはPNG原本ではない。ハッシュなどは[生成画像マニフェスト](../assets/macbook-pair/generation-manifest.json)に保管。

### 2026-10-29 — MM2-v3を公開カタログのレビュー画像に反映

- **掲載**: ユーザーからの依頼により [MM2-v3](../assets/macbook-pair/candidates/mm2-float-natural-wall-v3.jpg) をカタログのMM2カードに表示。旧版は[別ファイル](../assets/macbook-pair/mm2-suspended.jpg)で保持。
- **判断**: 床・台座のない浮遊構図と、反復模様を抑えた自然なハーフグレー壁面を採用候補として提示。掲載指示は**最終画像QAの承認ではない**ため「生成済み・要レビュー」を維持。
- **品質・出自**: 1648×927px、OpenAI画像生成のJPEG版。Mac筐体寸法の精査、モデルの実効プロンプト一致、ユーザーによる最終採否は未検証（`PROMPT_UNVERIFIED`）。画像マニフェストにバイナリのGit blobハッシュを記録。
- **変更範囲**: vNextのみ表示変更。旧`catalog/index.html`と旧画像は保持し、32件のカード・フィルター・モーダルの回帰をテストする。

## 2026-11-11 — editorial mock directions (proposal only)

- **Proposed:** Four new independently selectable single-Mac scenes. Two use an off-white / pale fog-gray seamless studio and controlled **high-oblique** / **low-side** camera directions. Two use **one walnut wooden chair** as the actual laptop support, with either directional window sunlight or calmer top-left daylight.
- **Narrow exception:** Existing blanket prohibition on furniture/wood remains the default. Only the new `furniture-supported` spatial mode permits exactly one wooden chair. It is allowed only for one open MacBook Pro 14; never for iPhone, paired devices or environment-only scenes. Floor-grounded, plinth and floorless contracts remain unchanged.
- **Camera:** New Mac-specific oblique camera IDs preserve full white screen, keyboard, and trackpad; this does not restore the retired generic top-down/high-view composition. Product geometry and one 16:9 camera remain mandatory.
- **References:** Based on six user-supplied visual examples, interpreted only for broad art-direction cues (off-white stage, high/low camera, walnut furniture, sunlight). Screen UI/logotypes seen in examples are deliberately excluded. User examples are not committed to the public GitHub repository; no third-party imagery is copied.
- **Status:** Configuration, isolated prompt fixtures and verification only. Not an approved image set. The current 32 published cards, their files, base photographs and UI remain unchanged. New images must be generated and visually reviewed before any gallery publication.

## 2026-11-11 — iPhone repeated diagonal pattern (proposal only)

- **Proposed:** add an explicit `repeated-grid` layout for exactly **six identical standard iPhone 17** instances in a regular diagonal 2×3 arrangement in ONE coherent 16:9 photograph, one camera and one lighting setup. This is a pattern/motif, not a split-screen, board of separately rendered views or a new device family.
- **Four directions:** warm ivory / neutral pale gray × elevated oblique (40–50°) / **lower oblique (24–32°)**. The lower camera addresses the newly supplied under-side perspective reference, prioritizing device side-frame depth without losing central-screen visibility.
- **Narrow exceptions:** normally images must have 0/1/2 devices and every screen fully visible; ONLY in repeated-grid can six otherwise identical handsets appear, with cropping of **perimeter** handsets at the frame edge. All central screens remain wholly visible, featureless pure white. Default single-phone flat 40–55° view remains unchanged. The photos' visible marketing UI/logos are **not copied**, and user reference images remain outside the public repository.
- **Compatibility:** repeated-grid is only for `iphone17` + `grounded` + `flat-face-up`. No Mac, mixed pair, furniture, elevated plinth, suspended mode, extra objects or collages; no adoption into 32-card gallery without separate image QA.
- **UI boundary:** repeated-grid is offered within the iPhone prompt editor, not as a gallery filter while no corresponding approved/published imagery exists. Selecting a pattern must not display a single-iPhone card as a supposedly matching output.
- **State:** experimental prompt presets/fixtures and UI choice only. No API generation, image approval, main merge or published card changes. Generated mock quality, precise device repetition and camera match remain unverified.

## 2026-11-12 — provisional generated previews published for eight new directions

- The owner explicitly requested temporary generated pictures in the catalog. Added EX01–EX08 to the vNext gallery and table. Existing 32 entries are preserved byte-for-byte; all new entries are visually marked **仮検証・未承認**.
- Source: one newly generated ChatGPT ImageGen conceptual **eight-panel board** was cropped into individual low-resolution preview assets. The prompt fixtures for EX01–EX08 were **NOT** individually used to generate these images. The board is **not** an approved photo QA run, and images are not evidence of prompt fidelity.
- Noncompliance: EX02/EX04 insufficient keyboard visibility. EX05/EX06 show around four phones, not six. EX07/EX08 show one phone, not the required six repeated. These failures remain visible in each image QA caption; do not relabel as PASS or replace canonical fixtures.
- Publication condition: image files live under `assets/experimental-previews/`, deliberately separate from `assets/macbook-pair` and approved `assets/architectural-surfaces`. No key, original user reference or service credential in repo. Image transport used separately managed transfer service and GitHub blobs; future re-generation is pending.

## 2026-11-12 — corrected same-model staggered repetition (supersedes mixed-model test)

- [決定] Six face-up smartphones per image **all one model**: six standard iPhone 17 OR six iPhone 17 Pro. Each variant is independently selectable; **no mixed-model repetition**. The earlier alternating 3+3 proposal was explicitly rejected.
- [決定] All six front displays face camera and remain blank pure-white, including edge-cropped phone portions. No rear face/rear camera in a repetition shot.
- [決定] Two rows of three, the second row translated horizontally by ~35% of phone width, keeping precise within-row spacing; distinctive stagger/rhythm rather than a symmetric rectangular matrix.
- [決定] Three selective camera heights: elevated 58–68°, ordinary 40–50°, low 24–32°. One camera image, not six independent renders. High camera is oblique, not strict top-down.
- [暫定] Reworked preview EX05/EX06 are image-generation concepts, **not** outputs of the exact committed presets and not geometric certifications. EX07/EX08 remain previous rejected previews until their individual re-render.
- [前提修正] Apple sources for iPhone 17 and iPhone 17 Pro measurements: https://www.apple.com/jp/iphone-17/specs/ and https://www.apple.com/jp/iphone-17-pro/specs/.

## 2026-11-12 — explicit aligned and 50%-staggered layouts (supersedes prior 35%)

- [前提修正] Prior ~35% stagger contract is superseded. Two separate selectable layouts: `repeated-grid` = exactly 0% horizontal row offset (column alignment); `repeated-grid-half-offset` = exactly 50% of the **projected handset body width** row offset. Not 50% of the column pitch or blank gap.
- [決定] Same phone model for all six, all FRONT SCREEN UP, all blank white, two rows of three, identical rotation and physical scale. Both layout modes available for iPhone 17 and 17 Pro, all registered studio environments and camera heights.
- [暫定] Two geometry-demo EX05/EX06 image composites made from the *same* generated phone silhouette rather than separate model calls. In the 1536×864 local composition the apparent handset body width was 212 px; offsets were exactly 0 and 106 px. This verifies raster placement only, **not actual iPhone hardware fidelity, lighting quality or GPT Image prompt-following**. Source references and exact prompt fixtures remain separate.

## 2026-11-12 — superseding column-stagger geometry and close-up reference

- [前提修正] Previous **horizontal shift of the second row by 50% of BODY WIDTH** was an incorrect interpretation. It is superseded and must not drive new renders. The historical EX06 geometry demo is **invalid for current specification**; it is retained as an unapproved comparison, with explicit disclosure.
- [決定] **Three VERTICAL COLUMNS × two phones**, exact same vertical pitch inside every column, constant x coordinates for every column. `repeated-grid`: vertical phase 0% in all columns. `repeated-grid-half-offset`: the **center column moves DOWN by exactly 50% of the projected handset LONG BODY LENGTH**, outer columns aligned. Never shift rows horizontally.
- [決定] Same phone model across all instances, blank white front screens UP, physically thin rigid frame, generous horizontal/vertical margins, oblique single-camera imaging, edge cropping accepted without squeezing all devices into frame.
- [暫定] Added `iphone-tile-detail-closeup`, one explicit fixture `repeated-ivory-detail-vertical-half-offset.txt`, and **EX09** provisional catalog still supplied through ChatGPT ImageGen. The source is 1448×1086 (4:3), while target fixture is 16:9. Exact vertical 50% placement, hardware detail and camera angle are **UNVERIFIED**; this image is neither direct fixture execution nor QA approval.
- [未決] Pixel-exact physical column offset and full 16:9 photo require a separate deterministic placement or reviewed render. No API cost or secret involved in this registration.

## 2026-11-12 — EX09 16:9 preview replacement

- [決定] Replaced only EX09's provisional catalog JPEG using the new user-selected ChatGPT-generated 1672×941 PNG, preserving its original composition. JPEG encoding is for gallery delivery; output retains 1672×941 dimensions (approximately 16:9).
- [決定] The card's stale 4:3 warning is removed; 16:9 preview metadata and natural preview aspect ratio are updated. All other eight provisional images and 32 reviewed images remain untouched.
- [未確認] Accurate vertical 50% long-body offset, iPhone hardware details, and prompt-to-image fidelity are still **unverified**. The image remains **仮検証・未承認**. This replacement was not an API execution of the committed fixture.

## 2026-11-25 — Remove two obsolete repeated-layout output examples from catalog

- [決定] Remove **EX05「iPhone 17反復・ずれなし／整列0％」** and **EX06「iPhone反復・旧横ずれプレビュー（要修正）」** from the public catalog gallery, table and active image manifest at the user's request.
- [決定] Preserve the `repeated-grid` (aligned 0%) and `repeated-grid-half-offset` (vertical long-body 50%) **prompt-builder modes** and all their validated scene fixtures. Removing rejected output examples must not delete reusable generation options.
- [決定] Preserve existing 32 reviewed cards and the other seven provisional previews (EX01–04, EX07–09), for a new total **39 cards**. Preview image lookup must use the stable card ID rather than list index, so deletion never silently swaps images.
- [再検討] The old EX05/EX06 binaries and historical invalidated horizontal geometry data remain solely for source provenance and are **not** published catalog examples; delete archived source files only on a separate explicit request.

## 2026-11-25 — Remove remaining rejected low-angle iPhone repeat examples

- [決定] Remove EX07「iPhone反復・アイボリー／低い視点」 and EX08「iPhone反復・グレー／低い視点」 from the active gallery, table and manifest. Both were single-phone previews rather than the requested repeated-device scenes.
- [決定] Preserve all reusable prompt presets, including low-oblique composition and both repetition layouts, and retain historical assets/QA records for traceability. Keep EX09 and EX01–EX04 unchanged. Total 37 cards (32 existing + 5 provisional).

## 2026-11-30 — Design Evals separate from generation
- [決定] New machine-readable evaluation records live only under `evals/`. Current style/configs remain generation authority; rubric is the evaluation authority. Historical Markdown and asset manifests remain primary evidence for existing decisions; the legacy index references them, never invents missing scores.
- [決定] Human, AI and code graders are separate; direction acceptance, full QA and publication are distinct. No paid generation or judge API without permission. Preserve existing catalog UI and approved binaries.
- [暫定] Benchmark sample minimum and aspect-ratio tolerance are evaluation v1 policy; calibrate AI judges and test actual images before ranking or promotion. See [Evals](../evals/README.md).
