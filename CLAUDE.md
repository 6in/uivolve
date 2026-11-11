# CLAUDE.md

## プロジェクトの目的

**uivolve** は、ExtJS の画面定義 (宣言的 config) に**互換な DSL** で画面モックを描画する、
ライセンスフリーの React 製ライブラリ。

ワークフロー: **DSL でモックを素早く作成 → その DSL を AI に渡す → 任意の UI ライブラリで本実装**。
Mermaid.js のように Markdown/MDX 内のコードフェンスでモックを埋め込むこともできる (Astro MDX 統合済み)。

UI ライブラリを本気で作るのではなく「モック + AI への仕様引き渡し」が目的。
データ通信や本物の振る舞いは実装しない (見た目 + 折りたたみ/タブ切替/ドラッグ等の軽いインタラクションまで)。

## 構成 (npm workspaces モノレポ)

```
packages/core/          @uivolve/core — DSL パーサー + レンダラー本体
  src/parser.ts           JSON5 / YAML パーサー (detectFormat で自動判別、stringifyDsl で相互変換)
  src/meta.ts             xtype/layout のメタデータ (エディタ補完・JSON Schema 生成の単一ソース。
                          React 非依存の純データのみ — schema スクリプトが strip-types で直接 import)
  src/registry.ts         xtype → React コンポーネントのレジストリ (registerComponent)
  src/XRender.tsx          config 1 つを描画するディスパッチャ (未知の xtype はプレースホルダ)
  src/ExtMockup.tsx        トップレベル API (<ExtMockup code={dsl} />、ErrorBoundary 内蔵)
  src/types.ts             ComponentConfig (ExtJS 互換 config の型)
  src/layouts/index.tsx    レイアウトエンジン + レジストリ (registerLayout)
  src/components/          各 xtype の実装 (Panel, GridPanel, fields, misc など)
  src/blocks/              MDX の図・表フェンス (```mermaid / dbml / dot / math / csv / tsv / table /
                          echarts / vega-lite / wavedrom) を描く <FenceBlock lang code meta/> と
                          registerFence。renderers/ が各言語の実装 (ライブラリは動的 import)、
                          theme.ts が --sx-* を実色に解決してライブラリへ渡す。xtype とは別系統
  src/styles.css           テーマ (@layer sx、CSS カスタムプロパティ --sx-*)
packages/remark-mock/   ```uivolve フェンスと <uivolve src="./dsl/x.yaml"/> (外部 DSL 参照。readFile
                        オプションで読込を差し替え可) を <ExtMockup/> に、図・表フェンス
                        (DEFAULT_FENCE_LANGS) を <FenceBlock/> に変換する remark プラグイン (依存ゼロ)
packages/site/          別リポジトリの仕様書フォルダ (.mdx / .md + 参照する YAML) を静的サイトにする
                        CLI (bin/uivolve-site.mjs、中身は Astro) と GitHub Action (action.yml)。
                        利用側の MDX から注入される import は vite.resolve.dedupe でこのパッケージから解決させる。
                        .md は JSX が使えないので remark-md-mocks がプレースホルダにし、ブラウザ側
                        (site/lib/mount-md.ts) で描く。ビルドは .build/ に出してから --out へコピーする
                        (Astro の事前描画が出力先の中で依存を import するため)。example/ が動作見本。
                        scripts/pack.mjs が core / remark-mock を同梱した npx 実行用 tgz を作る
                        (依存はロックの版に固定)。site-v<version> タグで release-site.yml が Release に添付
apps/playground/        エディタ + ライブプレビュー (Vite + Monaco)
  src/monaco-setup.ts     Monaco のローカルバンドル設定 (worker / 診断オフ)
  src/dsl-completion.ts   xtype/layout/プロパティの入力補完とスニペット (meta.ts から生成)
  mdx-playground/         MDX Playground の第 2 エントリ (vite.config.ts のマルチページ設定)
  src/mdx/                MDX Playground 本体 — MDX を貼るとブラウザ内で @mdx-js/mdx の
                          evaluate + remark-mock (injectImport: false) でその場プレビュー。
                          サンプルは mdx-demo の実ファイルを ?raw import して共有
apps/mdx-demo/          Astro + MDX 統合デモ (Markdown 仕様書にモック埋め込み)。src/dsl/ は
                        pages/external.mdx が <uivolve src> で参照する外部 DSL ファイル。
                        pages/blocks.mdx は図・表フェンスの紹介。Astro 7 は既定プロセッサが remark
                        プラグインを実行しないので、astro.config の markdown.processor: unified() で通す
apps/vscode-ext/        VSCode 拡張「uivolve Preview」— DSL / MDX 仕様書のライブプレビュー。
                        esbuild で extension host と Webview (React + core + mdx) をバンドル。
                        Webview は ESM + コード分割 (図・表の描画ライブラリは dist/chunks/)。
                        npm run ext:build / ext:vsix (VSIX 生成)
reference/components.md      コンポーネント/レイアウトのリファレンス — JSDoc から自動生成。直接編集禁止
reference/extjs-layouts.md   ExtJS 7.9 全レイアウトの調査資料と対応状況
skills/uivolve-mock/         配布用の生成スキル (他プロジェクトで画面仕様書を書く用)。
                             references/ (components.md / dsl.schema.json / samples/ —
                             Playground 全サンプル + MDX 仕様書例を INDEX.md 付きで展開)
                             は npm run docs / schema が自動生成・同期する — 直接編集禁止
.github/workflows/pages.yml  main への push で Playground + MDX デモを GitHub Pages へ自動デプロイ
.github/workflows/release-vscode-ext.yml  vscode-ext-v<version> タグの push で VSIX をビルドし
                             GitHub Release に添付 (apps/vscode-ext/package.json の version と一致必須)
scripts/gen-component-docs.mjs  reference/components.md の生成スクリプト
scripts/validate-dsl.mjs     DSL / MDX の検証 (構文 + xtype/layout 照合、図・表フェンスのデータ構文と
                             csv の列数)。npm run validate
scripts/fixtures/            検証用ファイル (blocks-error.mdx: 各フェンスにわざと構文エラーを入れたもの)
scripts/shot-uivolve.mjs     DSL / MDX を Playground に流し込みスクリーンショットを撮る
scripts/deck/                説明資料 docs/uivolve-overview-deck.pptx の生成 (pptxgenjs。独立した package)。
                             capture.mjs が Playground から shots/ を撮り (npm run dev が必要)、
                             build.js が組み立てる: cd scripts/deck && npm ci && npm run build。
                             書式は ../fre-components の *-overview-deck に合わせている
```

公開 URL: https://6in.github.io/uivolve/ (Playground)、/mdx-playground/ (MDX Playground)、
/mdx/ (MDX デモ)。

## コマンド

```bash
npm run dev         # playground を http://localhost:5173 で起動
npm run build       # tsc --noEmit + vite build (playground 経由で core も検証される)
npm run typecheck   # 型チェックのみ
npm run docs        # JSDoc から reference/components.md を再生成 (スキルの references/ へも同期)
npm run schema      # meta.ts から reference/dsl.schema.json を再生成 (同上)
npm run validate -- <file>  # DSL / MDX の検証 (構文 + 未知 xtype/layout + itemId 警告)
npm run ext:build   # VSCode 拡張をビルド (dist/)
npm run ext:vsix    # VSCode 拡張を VSIX にパッケージ (apps/vscode-ext/uivolve-vscode.vsix)
npm run mdx:dev     # MDX デモを http://localhost:4321 で起動
npm run mdx:build   # MDX デモの静的ビルド (remark プラグインの検証を兼ねる)
npm run site -- build <dir> [--out _site] [--base /repo/]  # 仕様書フォルダを静的サイトに (dev / preview も)
npm run site:pack   # npx で直接実行できる tgz を packages/site/dist/ に作る
npm run pages       # Pages 用ビルドをローカル実行 (site/ へ出力。公開は main への push で Actions が自動実行)
```

core はビルド不要 (exports が src/index.ts を直接指す。Vite が処理する)。

## 開発規約

1. **ExtJS 互換を最優先**: xtype 名・config 名は ExtJS 本家 (docs.sencha.com/extjs/7.9.0) に合わせる。
   ExtJS の config をコピペしたら動くのが理想。独自拡張 (例: `grid` レイアウト) は docs に明記する。
   **ライセンス上の原則**: ExtJS のソースコード・CSS・アセットは見ない/コピーしない。
   参照してよいのは公開ドキュメントの API 名・config 名 (= 規約) のみ。ドキュメント本文の
   逐語コピーも不可 (自分の言葉で要約する)。
2. **JSDoc 必須**: 実装関数直前の JSDoc から reference/components.md が自動生成される。
   1 行目は `xtype: 'foo' — 説明` 形式 (レイアウトは `foo: 説明`)。変更後は `npm run docs`。
3. **meta.ts の更新**: xtype / layout を追加したら src/meta.ts にもメタデータ
   (description / defaults / props) を追加し、`npm run schema` を実行する。
   これがエディタ補完とスニペットの供給源。
4. **モダン CSS**: styles.css の `@layer sx` 内にネスト記法で書く。色は `--sx-*` カスタムプロパティ
   経由 (テーマ変更可能に保つ)。color-mix() / subgrid / :has() / Popover API を積極活用。
5. **入力は非制御** (defaultValue / defaultChecked): モックとして触れるようにするため。
6. コンポーネント/レイアウトの追加は **`/add-component` スキル**の手順に従う
   (.claude/skills/add-component/SKILL.md)。実装パターン (PanelShell / FieldRow / Icon / MenuTrigger
   の再利用、高さ連鎖の注意点) もそこに記載。
   画面モック / MDX 仕様書の生成依頼は **`/uivolve-mock` スキル**の手順に従う
   (書き方規約は skills/uivolve-mock/references/dsl-guide.md が単一ソース)。
7. 会話・コミットメッセージは日本語。コミットは `feat(core): ...` / `feat(playground): ...` 形式で
   機能単位にまとめる。

## 検証の流れ

1. `npm run typecheck && npm run build`
2. DSL / MDX 単体の確認は `npm run dev` を起動して
   `node scripts/shot-uivolve.mjs <file> [out.png] [--bottom]` でスクリーンショットを撮り
   **目視確認**する (.yaml/.json5 → Playground、.md/.mdx → MDX Playground に自動で流し込む。
   playwright-core と Chromium は ms-playwright キャッシュから自動検出、
   $PLAYWRIGHT_CORE / $UIVOLVE_CHROME で上書き可)。
   それ以外のページ確認は headless Chromium の自作スクリプトで撮る
   (両 Playground は `window.__uivolve.setCode(code)` フックを公開している)。
3. コンソールエラーがないこと、レイアウト内 (border リージョン / fit / vbox) での伸縮も確認する。

## 実装上の要注意ポイント

- **高さの連鎖**: コンテナを埋めるレイアウトは `block-size: 100%` + 子側の `min-block-size: 0` が必要。
  安易に `.sx-container { block-size: 100% }` のような広い指定を足すと vbox 内の auto 高さが壊れる (前科あり)。
- **オーバーフローとポップアップ**: パネル body は overflow するので、ドロップダウン類は
  Popover API (top layer) で描画する (components/misc.tsx の MenuTrigger 参照)。
- **PanelShell**: タイトルバー付きコンポーネントの共通ガワ。折りたたみは外部制御も可能
  (collapsed / onToggleCollapse — accordion レイアウトが使用)。
- **循環 import**: layouts → components 方向の依存は不可。PanelShell に依存するレイアウトは
  components/ 側に置いて registerLayout する (例: components/Accordion.tsx)。
- **図・表フェンスの追加**: blocks/renderers/ に実装して blocks/index.ts で registerFence し、
  remark-mock の DEFAULT_FENCE_LANGS にも言語名を足す (validate-dsl もここを参照する)。
  埋め込み先ページの table / pre などの CSS は @layer sx より強いので、それらの要素で組まない。
  ライブラリが出す SVG に <style> や固定 id があればページから隔離する (renderers/wavedrom.tsx 参照)。
