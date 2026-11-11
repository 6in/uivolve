# uivolve

ExtJS の画面定義(宣言的 config)に**互換な DSL** で画面モックを描画する、React 製のモックアップライブラリ(POC)。

ExtJS の優れた画面定義スタイルはそのままに、ライセンスフリーで「画面モックを素早く作る → その DSL を AI に渡して任意の UI ライブラリで本実装してもらう」というワークフローを実現することを目的とする。

> **免責事項**: 本プロジェクトは Sencha / Idera とは無関係の独立したプロジェクトであり、
> Ext JS のソースコード・CSS・画像等のアセットを一切含まない。公開ドキュメントを参照して
> config 名などの**規約 (インターフェース) に互換な独自実装**を行ったもの。
> "Ext JS" および "Sencha" は Sencha Inc. (Idera, Inc.) の商標である。

## クイックスタート

```bash
npm install
npm run dev   # Playground (エディタ + ライブプレビュー) が http://localhost:5173 で起動
```

左ペインの DSL を編集すると右ペインのモックが即座に更新される。「AI 用にコピー」ボタンで、AI に実装を依頼するためのプロンプト + **使用コンポーネントのリファレンス** (画面で使っている xtype / layout の説明と主要 config、`itemId` / `handler` の読み方) 付きで DSL をコピーできる。独自拡張の xtype でも AI が意味を取れる。

### AI アシスト (Playground 内で DSL を AI に修正させる)

エディタ下部の「🤖 AI アシスト」を開き、⚙ から接続先を設定すると、チャットで修正指示が出せる
(例:「受注一覧に単価列を追加して」)。修正案は**差分プレビュー**で確認してから適用する。

- **プロバイダ**: OpenAI 互換 (OpenAI / Ollama / LM Studio / vLLM など) または Anthropic 互換。
  BASE-URL / API キー / モデル名を設定 (LocalStorage にのみ保存。API キーは設定した
  エンドポイント以外には送信されない)
- **ステートレス方式**: 毎回のリクエストに「現在のエディタ内容 + 指示」を添付するので、
  手動編集と AI 修正を交互に行ってもズレない (会話履歴は表示用)
- system プロンプトには使用コンポーネントのリファレンスが自動で入る。応答の DSL は
  構文検証され、エラー時は 1 回だけ自動リトライする
- ローカル LLM (Ollama) を使う場合は CORS 許可が必要: `OLLAMA_ORIGINS='*' ollama serve`

エディタは Monaco (VS Code と同じエンジン) で、**入力補完**に対応:

- `xtype: ` / `layout: ` の値位置 → 候補一覧 (説明付き)
- オブジェクトのキー位置 → 囲んでいる xtype に応じた config 名の補完
- xtype 名を入力 → **基本プロパティ入りテンプレートを挿入** (Tab で入力箇所を移動)
- 構文エラーはエディタ上に赤線 + ステータスバーに位置付きで表示

## プロジェクト構成

```
packages/core/        — @uivolve/core: DSL パーサー + レンダラー (React)
packages/remark-mock/ — @uivolve/remark-mock: ```uivolve フェンス / <uivolve src> / 図・表フェンスを描画する remark プラグイン
packages/site/        — @uivolve/site: 仕様書フォルダ (MDX / Markdown + YAML) を静的サイトにする CLI と GitHub Action
apps/playground/      — エディタ + ビューア (Vite)。/mdx-playground/ に MDX Playground も同梱
apps/mdx-demo/        — Astro + MDX 統合デモ (Markdown 仕様書にモックを埋め込む)
apps/vscode-ext/      — VSCode 拡張「uivolve Preview」(DSL / MDX のライブプレビュー)
reference/            — リファレンス (components.md は JSDoc から自動生成)
scripts/              — reference 生成スクリプト
.github/workflows/    — GitHub Pages への自動デプロイ (pages.yml)
.claude/skills/       — 開発ワークフロースキル (add-component)
```

## GitHub Pages (オンラインデモ)

main に push すると GitHub Actions (.github/workflows/pages.yml) が自動でビルド・デプロイする。

- **Playground**: https://6in.github.io/uivolve/
- **MDX Playground (MDX を貼り付けてライブプレビュー)**: https://6in.github.io/uivolve/mdx-playground/
- **MDX デモ (画面仕様書の例)**: https://6in.github.io/uivolve/mdx/

```bash
npm run pages   # ローカルで同じビルドを実行 (site/ に出力、gitignore 対象)
```

## ドキュメント

- **[コンポーネント / レイアウト リファレンス](reference/components.md)** — ソースの JSDoc から `npm run docs` で自動生成
- [ExtJS レイアウト一覧と対応状況](reference/extjs-layouts.md)

コンポーネントの追加手順は Claude Code スキル **`/add-component`** にまとまっている
(`.claude/skills/add-component/SKILL.md`)。

## DSL の書き方

**JSON5** と **YAML** の 2 記法に対応し、先頭の文字から自動判別される。

- **JSON5**: ExtJS の config をほぼそのままコピーできる(クォートなしキー / シングルクォート / 末尾カンマ / コメント OK)。ExtJS 互換・AI 引き渡しの正準形式
- **YAML**: 括弧・カンマ不要で手書きしやすい。Playground の「YAML へ変換 / JSON5 へ変換」ボタンで相互変換できる(コメントは保持されない)

```yaml
# YAML 記法の例
xtype: panel
title: 問い合わせフォーム
items:
  - xtype: textfield
    fieldLabel: 件名
  - xtype: textarea
    fieldLabel: 内容
```

```json5
{
  xtype: 'panel',
  title: 'ユーザー登録',
  layout: 'border',
  items: [
    {
      region: 'north',
      xtype: 'toolbar',
      items: [{ text: '保存', ui: 'primary' }, '-', { text: 'キャンセル' }, '->', 'ステータス: 編集中'],
    },
    {
      region: 'center',
      xtype: 'form',
      items: [
        { xtype: 'textfield', fieldLabel: '氏名' },
        { xtype: 'checkbox', boxLabel: '有効' },
      ],
    },
  ],
}
```

### 対応レイアウト (`layout`)

| type | 説明 |
|---|---|
| `border` | north / south / east / west / center の 5 領域。`region` / west・east の `width` に対応。`split: true` でスプリットバーが付き、ドラッグでリージョンをリサイズ可能 |
| `fit` | 最初の子をコンテナ全面に拡大 |
| `grid` | CSS Grid ベースの独自レイアウト。`{ type: 'grid', columns: 3, gap: 12 }`、子の `colspan` / `rowspan` 対応 (`table` も同じエンジン) |
| `hbox` / `vbox` | Flexbox。`align` / `pack`、子の `flex` に対応 |
| `card` | activeItem の 1 枚だけを表示 (tabpanel の基盤) |
| `accordion` | 縦積みで一度に 1 つだけ展開 |
| `center` | 単一の子を中央配置 |
| `column` | `columnWidth`(0〜1 の割合)/ 固定 `width` の横並び・折り返し |
| `absolute` | 子の `x` / `y` による絶対位置指定 |
| `auto` / `anchor` / `form` | 縦フロー(デフォルト) |

ExtJS の全レイアウト一覧と対応状況は [reference/extjs-layouts.md](reference/extjs-layouts.md) を参照。

### 対応コンポーネント (`xtype`)

| xtype | 説明 |
|---|---|
| `panel` / `form` | タイトルバー、`collapsible` / `collapsed`(折りたたみ・展開)、`tbar` / `bbar`、`bodyPadding`、`html` |
| `container` / `fieldcontainer` | ヘッダーなしの汎用コンテナ。`tbar` / `bbar` も置ける (ツールバー領域を `container` + `tbar` だけで書ける) |
| `toolbar` | ショートハンド対応: `'->'`(右寄せ) / `'-'`(区切り) / 文字列(ラベル)。items の defaultType は button |
| `button` | `text` / `ui: 'primary'` / `disabled` / `iconCls` / `menu`(ドロップダウン) |
| `textfield` / `numberfield` / `datefield` | `fieldLabel` / `value` / `emptyText` / `readOnly`。バリデーション宣言: `allowBlank: false` (必須、ラベルに *) / `maxLength` / `minLength` / `regex` / `vtype: 'email'\|'url'\|'alpha'\|'alphanum'`、numberfield は `minValue` / `maxValue`。ネイティブ検証で違反入力は赤枠 |
| `textarea` | 上記 + `rows` / `maxLength` / `minLength` |
| `checkbox` / `radio` | `boxLabel` / `checked` / `name` |
| `combobox` | ドロップダウン。`options` または `store.data` |
| `listbox` / `multiselect` | リストボックス。`multiSelect` / `size` |
| `grid` / `gridpanel` | データグリッド。`columns`(`text` / `dataIndex` / `width` / `flex` / `align`)+ `store.data`。行選択・ストライプ表示。列の `xtype: 'checkcolumn'\|'actioncolumn'\|'widgetcolumn'` (チェック / アイコンボタン / progressbar 等の埋め込み)、`editor: true` や `{ xtype: 'numberfield'\|'combobox' }` でセル内編集 |
| `image` | `src` / `alt`。src 省略時はプレースホルダ表示 |
| `displayfield` / `label` | 静的テキスト |
| `component` / `box` | `html` / `text` をそのまま描画 |
| `tabpanel` | タブ切替。`activeTab` / タブの `closable`(見た目) |
| `fieldset` | グループ枠。`title` / `collapsible` / `checkboxToggle` |
| `window` | ダイアログ。ルートに置くとモーダル風に中央表示。`closable` |
| `treepanel` / `tree` | 階層ツリー。`root.children` のノード(`text` / `leaf` / `expanded` / `children`)、展開・折りたたみ可。`columns`(`treecolumn` が階層列)指定で**ツリーグリッド** |
| `menu` | メニューリスト。button / splitbutton の `menu` config で Popover API によるドロップダウン表示 |
| `splitbutton` | 本体と矢印部が分かれたボタン |
| `progressbar` | 進捗バー。`value`(0〜1)/ `text` |
| `slider` / `sliderfield` | スライダー。`value` / `minValue` / `maxValue` / `increment` |
| `datepicker` | インラインカレンダー。`value` / `showToday` / `todayText`、月移動・日付選択可 |
| `radiogroup` / `checkboxgroup` | `boxLabel` 付き項目を `columns` 列に並べる |
| `htmleditor` | リッチテキストエディタ。太字・斜体・下線・文字揃え・リスト・リンク・ソース編集が操作可。`enableFormat` 等の機能スイッチ対応 |
| `pagingtoolbar` | ページングツールバー。`total` / `pageSize` / `displayInfo` / `displayMsg`。グリッドの `bbar: { xtype: 'pagingtoolbar', ... }` で使用 |
| `uxiframe` / `iframe` | インラインフレーム (Ext.ux.IFrame 互換)。`src` の URL を埋め込み表示 |
| `markdown` | Markdown 描画 (**独自拡張**、ExtJS にはない)。`value` に Markdown テキスト。仕様メモや説明文の埋め込みに |
| `chatpanel` / `chat` | チャット画面 (**独自拡張**)。`messages: [{ from, name, text, time }]` の会話バルーン表示。`from: 'user'` は右寄せ、`text` は Markdown 描画、`typing` で入力中表示 |
| `chart` / `cartesian` / `polar` | 簡易チャート (SVG 自前描画)。`series: [{ type: 'bar'\|'line'\|'area'\|'pie', xField, yField }]` + `store.data`。`yField` 配列で複数系列 + 凡例。最初の series のみ・`axes` は無視 |
| `draw` | SVG 描画サーフェス (Ext.draw.Container 互換サブセット)。`sprites: [{ type: 'rect'\|'circle'\|'ellipse'\|'line'\|'path'\|'text', fillStyle, strokeStyle, ... }]` |
| `messagebox` / `msgbox` | シンプルダイアログ (Ext.Msg 互換)。`message` / `buttons: 'ok'\|'okcancel'\|'yesno'\|'yesnocancel'` / `icon: 'info'\|'question'\|'warning'\|'error'` / `prompt`。どこに置いてもバックドロップ + 中央表示 |
| `toast` | トースト通知 (Ext.toast 互換)。`html` / `message` / `title` / `align: 'tr'\|'tl'\|'br'\|'bl'\|'t'\|'b'`。プレビュー隅に重ねて表示、× で消せる |
| `mermaid` | Mermaid.js ダイアグラム (**独自拡張**)。`value` に Mermaid 記法 (YAML の `value: \|` が書きやすい)。mermaid 本体は初回描画時に動的ロード |
| `gitgraph` | Git マージツリー (**独自拡張**)。`branches` + `commits: [{ id, branch, parents, message, tag }]` を gitk 風にレーン + マージ曲線 + メッセージ一覧で描画 |
| `networkgraph` / `forcegraph` | ノード・エッジグラフ (**独自拡張**)。`nodes: [{ id, text, group, r }]` + `edges: [{ from, to }]` を d3-force で自動レイアウト。group 自動配色、ノードはドラッグ可 |
| `terminal` / `console` | コンソールログ風アニメーション (**独自拡張**)。`lines` を `speed` ms 間隔 (±ランダム揺らぎ) でサイクリックに流す。`$`/`✓`/`✗`/`⚠` 自動ハイライト、macOS 風ウィンドウバー |
| `video` | 動画プレイヤー (Ext.Video 互換)。`url` / `posterUrl` / `loop` / `muted` / `autoplay` / `controls` |
| `codeeditor` / `code` | ソースコードエディタ (**独自拡張**、Monaco Editor)。`language` (Monaco の言語 ID) / `theme: 'light'\|'dark'` / `readOnly` / `lineNumbers` / `minimap` / `fontSize`。Monaco 本体は CDN から遅延ロード (ローカルバンドルは `loader.config` で設定可) |
| `diffeditor` / `diff` | 差分表示 (**独自拡張**、Monaco Diff Editor)。`original` (変更前) ⇔ `value` (変更後) を比較。`sideBySide: false` でインライン表示。`language` / `theme` は codeeditor と同じ |

共通 config: `width` / `height` / `flex` / `margin` / `padding` / `hidden` / `disabled` / `style` / `cls`

### イベントの宣言 (`handler` / `listeners`)

イベントは**宣言のみ**対応 (モックでは実行されない):

```json5
{ xtype: 'button', itemId: 'btnSave', text: '保存', handler: 'onSaveClick' }
{ xtype: 'grid', itemId: 'orderGrid', listeners: { select: 'onOrderSelect' }, /* ... */ }
```

ハンドラは**参照名 (文字列)** で書く。AI へ実装を引き渡すときに「どの操作で何が起きるか」の
動線情報として使う (ボタンでは `handler: ...` がツールチップに表示される)。
ExtJS の function リテラルは JSON5 として解析できないため、コピペ時は文字列参照に書き換えること。

### アイコン (`iconCls`) — Font Awesome 対応

button / splitbutton / menu / panel タイトル / tabpanel のタブで `iconCls` に Font Awesome のクラスを指定できる。ExtJS の `'x-fa fa-plus'` 形式はそのまま `fa` に読み替えられるため ExtJS の config をコピペ可能。

```json5
{ xtype: 'button', text: '新規作成', iconCls: 'x-fa fa-plus' }   // ExtJS 形式
{ xtype: 'button', text: '保存', iconCls: 'fa-solid fa-floppy-disk' } // FA 標準形式
```

Font Awesome の CSS はホストアプリ側で読み込む(Playground には同梱済み):

```ts
import '@fortawesome/fontawesome-free/css/all.min.css'
```

### テーマ

`neptune`(既定)/ `classic` / `gray` / `dark` の 4 テーマを同梱。
テーマは CSS カスタムプロパティ(`--sx-*`)の上書きだけで実現しているので、独自テーマも
`.sx-root.sx-theme-mytheme { --sx-accent: ...; }` を定義して `theme="mytheme"` で使える。

- Playground: ツールバーの「テーマ」セレクタで切替
- React: `<ExtMockup theme="dark" ... />`
- MDX: フェンスの meta で ` ```uivolve height=380 theme=dark `

## ライブラリとしての利用

```tsx
import { ExtMockup } from '@uivolve/core'
import '@uivolve/core/styles.css'

<ExtMockup code={dslSource} height={480} theme="dark" />
// または <ExtMockup config={parsedConfig} />
```

### 拡張ポイント

xtype・レイアウトはどちらもレジストリ方式で、後から追加・上書きできる:

```tsx
import { registerComponent, registerLayout } from '@uivolve/core'

registerComponent('tabpanel', MyTabPanel)
registerLayout('accordion', MyAccordionLayout)
```

## Markdown / MDX 統合 (Astro)

Mermaid.js と同じ感覚で、Markdown 内のコードフェンスに DSL を書くとその場にモックが描画される。
「画面仕様書 (Markdown) とモック定義 (DSL) を同一ソースで管理し、そのまま AI に渡す」という
このプロジェクトの本命ユースケース。

### デモの起動

```bash
npm run mdx:dev     # デモサイト (画面仕様書の例) を http://localhost:4321 で起動
npm run mdx:build   # 静的ビルド (apps/mdx-demo/dist/ に出力)
```

Playground (5173) とはポートが別なので同時起動できる。
デモの実体は `apps/mdx-demo/src/pages/index.mdx`。編集すればホットリロードで反映される。

### MDX Playground (貼り付けてライブプレビュー)

MDX ファイルを作らなくても、**MDX Playground** (`npm run dev` → http://localhost:5173/mdx-playground/ 、
公開版は https://6in.github.io/uivolve/mdx-playground/ ) の左ペインに MDX / Markdown を
貼り付ければ、右ペインに展開後のドキュメントがそのまま表示される。
MDX のコンパイルはブラウザ内 (`@mdx-js/mdx` の `evaluate`) で完結し、frontmatter は無視、
GFM のテーブルにも対応。手元の仕様書 MDX の書き捨て確認に使える。

### 書き方

MDX ファイル内に ` ```uivolve ` のコードフェンスで DSL を書くだけ
(言語名は `extjs` / `sx` もエイリアスとして使える)。
import は remark プラグインが自動注入するので不要。

````mdx
---
layout: ../layouts/DocLayout.astro
title: ○○画面 仕様書
---

# ○○画面 仕様書

ここは普通の Markdown。見出し・表・リストが書ける。

```uivolve height=420
{
  xtype: 'panel',
  title: '受注管理システム',
  layout: 'border',
  items: [ ... ],
}
```
````

フェンスの meta (言語名の後ろ) にオプションを指定できる:

| meta | 説明 |
|---|---|
| `height=420` | 表示領域の高さ (数値は px、`height=60vh` など CSS 長さも可)。省略時 360px |
| `theme=dark` | テーマ (`neptune` / `classic` / `gray` / `dark`) |

例: ` ```uivolve height=380 theme=dark `

### 図・表フェンス (mermaid / dbml / echarts / csv ...)

画面モックのほかに、仕様書でよく使う図・チャート・表も **その言語の DSL だけ**をフェンスに
書けば描画される (uivolve の YAML で包む必要はない)。GitHub と同じく、言語名を書いたフェンスは
必ず図になる。ソースのまま見せたいときは ` ```text ` などにする。

| フェンス | 本文 | 描画ライブラリ (ライセンス) |
|---|---|---|
| ` ```mermaid ` | Mermaid 記法 | Mermaid (MIT) |
| ` ```dbml ` | DBML (テーブル定義 → ER 図) | @dbml/parse (Apache-2.0) + Mermaid |
| ` ```dot ` / ` ```graphviz ` | DOT 言語 (meta の `engine=neato` 等でレイアウト切替) | @hpcc-js/wasm-graphviz (Apache-2.0) |
| ` ```math ` | TeX | KaTeX (MIT、MathML 出力) |
| ` ```csv ` / ` ```tsv ` | 1 行目が見出しの CSV / TSV | 自前 (並べ替え・絞り込み付き) |
| ` ```table ` | 行の配列 + 列定義 (`dataIndex` / `text` / `width` / `flex` / `align`) の JSON5 / YAML | 自前 (同上) |
| ` ```echarts ` | ECharts の option (JSON5 / YAML) | Apache ECharts (Apache-2.0) |
| ` ```vega-lite ` | Vega-Lite の spec (JSON5 / YAML) | Vega / Vega-Lite (BSD-3-Clause) |
| ` ```wavedrom ` | WaveJSON (JSON5 / YAML) | WaveDrom (MIT) |

- meta の `height=` / `theme=` は ` ```uivolve ` と同じ (`height` 省略時は中身なり、チャートは 320px)。
  色は uivolve のテーマ (`--sx-*`) に合わせて切り替わる
- 描画ライブラリは使うときだけ読み込む (図のないページでは読まれない)
- 書き間違えるとブロック内にエラー内容と元のソースが出る (ほかのブロックは影響を受けない)
- `npm run validate -- spec.mdx` はデータ型 (echarts / vega-lite / table / wavedrom) の構文と
  csv / tsv の列数も検証する
- デモ: https://6in.github.io/uivolve/mdx/blocks/

remark-mock の `fenceLangs` オプションで対象の言語を絞れる (`false` で無効化)。

### DSL を別ファイルに置く (`<uivolve src>`)

フェンスに書かず、`.yaml` / `.json5` に分けた DSL ファイルをタグで参照できる (MDX のみ)。
パスは **MDX ファイルからの相対パス** (http(s) URL も可)。`src` 以外の属性はそのまま
`ExtMockup` に渡るので、`height` / `theme` はフェンスの meta と同じ感覚で書ける。

```mdx
<uivolve src="./dsl/order-main.yaml" height={440} />
<uivolve src="./dsl/order-entry.json5" height="380" theme="dark" />
```

参照先は remark プラグインがコンパイル時に読み込んで `code` 属性へインライン展開するので、
描画結果はフェンスと同じ。同じモックを複数の仕様書から参照したいときや、DSL 単体を
エディタ / Playground で編集したいときに便利。デモ: https://6in.github.io/uivolve/mdx/external/

| 環境 | `<uivolve src>` の解決 |
|---|---|
| Astro (ビルド) | MDX ファイル相対で fs から読む (既定動作) |
| VSCode 拡張 | extension host が読んで返す。参照先を編集するとプレビューも追従 |
| MDX Playground | ブラウザはファイルを読めないのでプレースホルダ表示 (デモサンプルの参照と URL は解決) |

ブラウザ内 `evaluate()` など独自環境では、プラグインの `readFile` オプションで読み込み方法を差し替える
(`null` を返すと `code` なしの `<ExtMockup src="..." />` が出力されるので、`components` で ExtMockup を
ラップしてプレースホルダを描画できる)。

フェンスではなく React コンポーネントとして直接使うこともできる (props で細かく制御したい場合):

```mdx
import { ExtMockup } from '@uivolve/core'

<ExtMockup client:load height={300} theme="gray" code={`{ xtype: 'panel', title: 'Hello' }`} />
```

### ページの追加

`apps/mdx-demo/src/pages/` に `.mdx` ファイルを置くとそのままルートになる
(例: `pages/orders.mdx` → `/orders`)。frontmatter で `layout: ../layouts/DocLayout.astro` を
指定すると、仕様書スタイル (タイポグラフィ + モックの枠) が適用される。

### 自分の Astro プロジェクトへの組み込み

仕組みは `@uivolve/remark-mock` (remark プラグイン) が ` ```uivolve ` フェンスを
`<ExtMockup client:load />` に、図・表フェンスを `<FenceBlock client:load />` に変換 +
import を自動注入するだけなので、Astro に限らず MDX パイプラインなら組み込める。

セットアップ (Astro 7)。Astro 7 の既定の Markdown プロセッサは remark プラグインを実行しないので、
`@astrojs/markdown-remark` の `unified` プロセッサ経由で渡す (MDX もこの設定を引き継ぐ):

```js
// astro.config.mjs  (npm i -D @astrojs/markdown-remark)
import { unified } from '@astrojs/markdown-remark'
import mdx from '@astrojs/mdx'
import react from '@astrojs/react'
import remarkUivolve from '@uivolve/remark-mock'

export default defineConfig({
  markdown: { processor: unified({ remarkPlugins: [remarkUivolve] }) },
  integrations: [react(), mdx()],
})
```

Astro 5 以前は `mdx({ remarkPlugins: [remarkUivolve] })` でよい。

レイアウト側で `@uivolve/core/styles.css` (と必要なら Font Awesome) を読み込む。

import を注入しない使い方 (`injectImport: false` でブラウザ内 `evaluate()` する場合など) では、
`components` に `ExtMockup` と `FenceBlock` の両方を渡す。

## 仕様書フォルダを静的サイトにする (@uivolve/site)

別のリポジトリにある MDX / Markdown の画面仕様書フォルダを、Astro の設定なしでそのまま静的サイトにする
CLI と GitHub Action。フェンス・図・表・`<uivolve src>` で参照する YAML (.md でも可) が描画され、
仕様書どうしのリンクの書き換えと目次の生成もする。

```yaml
# 使う側のリポジトリの .github/workflows/*.yml (雛形: packages/site/templates/github-pages.yml)
- uses: actions/checkout@v4
- uses: 6in/uivolve/packages/site@main
  with: { src: docs, title: 画面仕様書 }
- uses: actions/upload-pages-artifact@v3
  with: { path: _site }
```

```bash
# インストール不要: GitHub Release の tgz を npx で直接実行する
npx https://github.com/6in/uivolve/releases/download/site-v0.1.0/uivolve-site-0.1.0.tgz build docs --base /myrepo/

# uivolve を clone している場合
npm run site -- dev ../myrepo/docs                                       # 手元でライブプレビュー
npm run site -- build ../myrepo/docs --out ../myrepo/_site --base /myrepo/
npm run site:pack                                                        # 配布用の tgz を作る
```

詳細は [packages/site/README.md](packages/site/README.md)。

## VSCode 拡張 (uivolve Preview)

エディタで開いた DSL (`.yaml` / `.json5`) や ` ```uivolve ` フェンス / `<uivolve src>` 入りの
Markdown / MDX を、エディタ横のパネルにライブプレビューする拡張。

- 開き方: エディタ右上のプレビューアイコン、`Ctrl+Shift+V` (`.mdx` / DSL)、`Ctrl+K U` (`.md` 含む全対応ファイル)、
  またはコマンドパレットの「uivolve: プレビューを開く」
- 一度開けば別の対応ファイルに切り替えたときも追従する。設定 `uivolve.preview.autoOpen` を on に
  すると対応ファイルを開くだけでプレビューが開く
- `<uivolve src>` の参照先は MDX 相対で読み、参照先を編集するとプレビューも更新される

インストールは [Releases](https://github.com/6in/uivolve/releases) から VSIX をダウンロードするか、
ソースからビルドする:

```bash
code --install-extension uivolve-vscode-<version>.vsix   # Releases から落とした場合

npm run ext:vsix                                          # ソースからビルドする場合
code --install-extension apps/vscode-ext/uivolve-vscode.vsix
```

リリースは `apps/vscode-ext/package.json` の version を上げて `vscode-ext-v<version>` タグを push すると
`.github/workflows/release-vscode-ext.yml` が VSIX をビルドして GitHub Release に添付する。
詳細は [apps/vscode-ext/README.md](apps/vscode-ext/README.md) を参照。

## AI 生成スキル (Claude Code)

「○○画面のモックを作って」「画面仕様書を書いて」という依頼から uivolve DSL /
MDX 仕様書を生成するための **Claude Code 用スキル**を同梱している。

- **配布用** `skills/uivolve-mock/` — uivolve を使っていないプロジェクトでも動く自己完結版。
  書き方規約 (`references/dsl-guide.md`)・xtype リファレンス・JSON Schema に加えて、
  **サンプル集** (`references/samples/` — Playground の全 26 画面 + MDX 仕様書フル例 2 本を
  カテゴリ別一覧と xtype / layout 逆引きの INDEX.md 付きで収録) を同梱し、
  生成物は公開 Playground に貼り付けて確認する。
  導入はディレクトリごとコピーするだけ:

  ```bash
  cp -r skills/uivolve-mock <your-project>/.claude/skills/   # プロジェクト単位
  cp -r skills/uivolve-mock ~/.claude/skills/                # ユーザー全体
  ```

- **このリポジトリ用** `.claude/skills/uivolve-mock/` — 上記に加えてローカルの検証ツール
  (`npm run validate` による構文 + xtype 照合、`scripts/shot-uivolve.mjs` による
  Playground 流し込みスクリーンショット) を使うワークフロー。

`skills/uivolve-mock/references/` の components.md / dsl.schema.json / samples/ は
`npm run docs` / `npm run schema` (scripts/sync-skill-refs.mjs) が
Playground のサンプルと MDX デモから自動生成・同期するので直接編集しない。

## JSON Schema

`reference/dsl.schema.json` に DSL の JSON Schema がある (`npm run schema` で
`packages/core/src/meta.ts` から自動生成)。AI が生成した DSL の検証や、
VS Code の JSON エディタでの補完 (`$schema` 指定) に使える。

## 今後の構想

- DSL⇄Figma ブリッジなどの外部ツール連携
- VS Code 拡張やドキュメントサイトへの組み込み
