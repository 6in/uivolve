# @uivolve/site — 画面仕様書を静的サイトにする

MDX / Markdown で書いた画面仕様書のフォルダを、そのまま静的サイト (GitHub Pages など) にする CLI。
uivolve を入れていない別のリポジトリの仕様書を公開するためのもの。

```
docs/                          _site/
├── index.mdx          →       ├── index.html            (トップ。なければ一覧を自動生成)
├── codes.md           →       ├── codes/index.html
└── screens/                   └── screens/
    ├── index.mdx      →           ├── index.html        (目次のグループ名になる)
    ├── order-list.mdx →           ├── order-list/index.html
    └── dsl/                       └── dsl/
        └── order.yaml →               └── order.yaml    (DSL・画像などはそのままコピー)
```

- ` ```uivolve ` フェンス・図・表フェンス (` ```mermaid ` / ` ```csv ` など 9 種)・
  `<uivolve src="./dsl/order.yaml" />` が描画される。**.mdx でも .md でも同じ**
- `[受注一覧](./order-list.mdx)` のような仕様書どうしのリンクは、ページの URL に書き換わる
  (GitHub 上でファイルを見ても、サイトで見てもリンクが効く)
- 左に目次が付く。フォルダごとにまとまり、フォルダの `index.mdx` の見出しがグループ名になる
- 利用側には設定ファイルも依存パッケージも要らない (中身は Astro だが、設定はこのパッケージが持つ)

## GitHub Pages で公開する

1. 使う側のリポジトリの Settings → Pages → Source を **GitHub Actions** にする
2. [templates/github-pages.yml](templates/github-pages.yml) を `.github/workflows/spec-pages.yml` にコピーし、
   `src` (仕様書のフォルダ) と `title` を直す
3. main に push すると `https://<owner>.github.io/<リポジトリ名>/` に公開される

ワークフローの中身は、このパッケージの Action を呼ぶだけ:

```yaml
- uses: actions/checkout@v4
- uses: 6in/uivolve/packages/site@main
  with:
    src: docs          # 仕様書のフォルダ (既定: docs)
    title: 画面仕様書  # サイト名
    # out: _site       # 出力先 (既定: _site)
    # base: /myrepo/   # 公開パス (既定: /<リポジトリ名>/。<owner>.github.io なら /)
- uses: actions/upload-pages-artifact@v3
  with:
    path: _site
```

Action は uivolve のうちサイトのビルドに要るもの (site / core / remark-mock) だけを `npm ci` する。

## npx で実行する (インストール不要)

GitHub Release に置いた tgz を npx で直接実行できる。uivolve の clone も npm の公開パッケージも要らない。

```bash
npx https://github.com/6in/uivolve/releases/download/site-v0.1.0/uivolve-site-0.1.0.tgz build docs --out _site --base /myrepo/
npx https://github.com/6in/uivolve/releases/download/site-v0.1.0/uivolve-site-0.1.0.tgz dev docs
```

初回は Astro・Mermaid などの依存を取ってくるので 1〜2 分かかる。2 回目からは npx のキャッシュが効く。

tgz は `npm run site:pack` (scripts/pack.mjs) で作る。core と remark-mock は npm に公開していないので
tgz の中に同梱し (bundleDependencies)、それ以外の依存は手元で試した版に固定して npm から取らせる。
手元で作った tgz を試すときは `./` 付きの相対パスか `--package` で渡す
(絶対パスをそのまま渡すと npx はコマンドとみなす):

```bash
npm run site:pack                                                     # → packages/site/dist/uivolve-site-<version>.tgz
npx ./packages/site/dist/uivolve-site-0.1.0.tgz build ../myrepo/docs --out ../myrepo/_site
npx --package /abs/path/uivolve-site-0.1.0.tgz uivolve-site build docs
```

リリースは packages/site/package.json の version を上げて `site-v<version>` タグを push すると、
.github/workflows/release-site.yml が tgz を作り、npx で同梱サンプルをビルドできることを確かめてから
Release に添付する。

## 手元で動かす (uivolve を clone している場合)

uivolve を clone して `npm ci` したうえで:

```bash
npm run site -- dev   ../myrepo/docs                       # ライブプレビュー (http://localhost:4321)
npm run site -- build ../myrepo/docs --out ../myrepo/_site --base /myrepo/
npm run site -- preview ../myrepo/docs --out ../myrepo/_site --base /myrepo/
```

パスは `npm run` を実行した場所からの相対で解釈する。`--help` で全オプションが出る。

## 書き方の決まり

| 項目 | 内容 |
|---|---|
| 対象 | `<dir>` 以下の `.mdx` / `.md`。`_` で始まるファイル・フォルダと `node_modules` は除く (下書き置き場に使える) |
| URL | 拡張子を除いたパス + `/` (`a/b.mdx` → `a/b/`、`a/index.mdx` → `a/`) |
| タイトル | frontmatter の `title`、なければ最初の `# 見出し`、なければファイル名 |
| frontmatter | `title` / `description` (一覧に出る) / `order` (目次の並び。小さいほど上) / `draft: true` (出さない) |
| コピーするファイル | `.yaml` `.yml` `.json` `.json5` `.csv` `.tsv` `.txt` と画像 (`.png` `.jpg` `.gif` `.svg` `.webp`)・`.pdf` |

apps/mdx-demo のページにある `layout:` frontmatter は無視される (レイアウトはこのパッケージが持つ)。

## 仕組み

| ファイル | 役割 |
|---|---|
| `bin/uivolve-site.mjs` | CLI。入力フォルダなどを環境変数で渡し、Astro の `build` / `dev` / `preview` を呼ぶ |
| `astro.config.mjs` | remark プラグインの登録。利用側の MDX から注入される import をこのパッケージから解決させる (`vite.resolve.dedupe`) |
| `site/content.config.ts` | 入力フォルダを Astro のコンテンツコレクションとして読む (glob ローダー) |
| `site/pages/[...slug].astro` | 1 ファイル 1 ページ。トップに index がなければ一覧を作る |
| `remark-md-mocks.mjs` + `site/lib/mount-md.ts` | .md 用。JSX が使えないので、フェンスを `<div data-uivolve>` に変え、ブラウザ側で描く |
| `remark-links.mjs` | 相対リンクの書き換え |
| `action.yml` | GitHub Actions から呼ぶための composite action |

ビルドはいったんこのパッケージの `.build/` に出してから `--out` へコピーする
(Astro の事前描画は出力先の中で依存を import するため、node_modules のない場所には直接出せない)。
