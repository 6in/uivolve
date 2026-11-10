// docs/uivolve-overview-deck.pptx を作る。uivolve の概要説明: 何をするものか・利用場面・サポートツール・用意している部品。
// 見た目は ../fre-components の各 *-overview-deck に合わせる: 紺の表紙・白地・Meiryo・ワイド（13.33 x 7.5）。
// 色はテーマ色ではなく 16 進で直接書く（どこで開いても同じ色になる）。
// スクリーンショットは shots/（capture.mjs が Playground から撮る）を読むだけ。
//   cd scripts/deck && npm ci && npm run build
const fs = require("fs");
const path = require("path");
const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const lu = require("react-icons/lu");

const OUT = process.argv[2] || "deck.pptx";
const SHOTS = path.join(__dirname, "shots");
const NAVY = "1E2761", MUTED = "5A6B8C", BODY = "333333", CARD = "EFF4FD", ICE = "CADCFC", NAVY2 = "2A3575", WHITE = "FFFFFF";
const NG = "9B2C2C", NGCARD = "FBEFEF", LINE = "D5DDEB", CODEBG = "F6F8FB";
const FONT = "Meiryo", MONO = "Consolas";
const FOOT = "uivolve  ·  ExtJS 互換 DSL で画面モックを描き、AI に渡す  ·  2026-11";

function iconComp(names) {
  for (const n of [].concat(names)) if (lu[n]) return lu[n];
  throw new Error("icon not found: " + names);
}
async function icon(names, color = "#FFFFFF") {
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(iconComp(names), { color, size: 256, strokeWidth: 2 }));
  return "image/png;base64," + (await sharp(Buffer.from(svg)).resize(256, 256).png().toBuffer()).toString("base64");
}

(async () => {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE";
  pres.title = "uivolve — ExtJS 互換 DSL で画面モックを描き、AI に渡す";
  pres.author = "uivolve";
  pres.theme = { headFontFace: FONT, bodyFontFace: FONT };

  pres.defineSlideMaster({
    title: "TITLE_DARK",
    background: { color: NAVY },
    objects: [
      { placeholder: { options: { name: "title", type: "title", x: 0.9, y: 1.35, w: 11.5, h: 1.0, fontSize: 44, bold: true, color: WHITE, align: "left", valign: "middle", margin: 0 }, text: "" } },
      { placeholder: { options: { name: "body", type: "body", x: 0.9, y: 2.4, w: 11.5, h: 0.55, fontSize: 21, color: ICE, align: "left", valign: "middle", margin: 0 }, text: "" } },
    ],
  });
  pres.defineSlideMaster({
    title: "CONTENT",
    background: { color: WHITE },
    margin: [0.5, 0.6, 0.7, 0.6],
    objects: [
      { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.4, w: 12.1, h: 0.75, fontSize: 30, bold: true, color: NAVY, align: "left", valign: "middle", margin: 0 }, text: "" } },
      { placeholder: { options: { name: "body", type: "body", x: 0.6, y: 1.15, w: 12.1, h: 0.4, fontSize: 13, color: MUTED, align: "left", valign: "middle", margin: 0 }, text: "" } },
      { text: { text: FOOT, options: { x: 0.6, y: 6.95, w: 9, h: 0.3, fontSize: 9, color: MUTED, margin: 0 } } },
    ],
    slideNumber: { x: 12.2, y: 6.95, w: 0.5, h: 0.3, fontSize: 9, color: MUTED, align: "right" },
  });

  const content = (title, sub, section) => {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: section });
    s.addText(title, { placeholder: "title" });
    if (sub) s.addText(sub, { placeholder: "body" });
    return s;
  };
  const text = (s, t, o) => s.addText(t, Object.assign({ margin: 0, isTextBox: true, color: BODY, fontSize: 13 }, o));
  const box = (s, x, y, w, h, name, fill = CARD, radius = 0.12) =>
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: radius, fill: { color: fill }, line: { type: "none" }, objectName: name });
  const circleIcon = async (s, x, y, d, names, name, fill = NAVY) => {
    s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { type: "none" }, objectName: name + "-circle" });
    s.addImage({ data: await icon(names), x: x + d * 0.27, y: y + d * 0.27, w: d * 0.46, h: d * 0.46, objectName: name + "-icon", altText: name });
  };
  const iconRow = async (s, y, names, head, body, name, opt = {}) => {
    const x = opt.x ?? 0.9, w = opt.w ?? 10.3, gap = opt.gap ?? 1.25;
    await circleIcon(s, x, y, 0.8, names, name);
    text(s, head, { x: x + 1.15, y: y - 0.05, w, h: 0.45, fontSize: opt.headSize ?? 19, bold: true, color: NAVY, objectName: name + "-head" });
    text(s, body, { x: x + 1.15, y: y + 0.42, w, h: gap - 0.5, fontSize: opt.bodySize ?? 13.5, valign: "top", objectName: name + "-body" });
  };
  const cardGrid = async (s, items, cols, top, h, name, opt = {}) => {
    const left = opt.x ?? 0.6, total = opt.w ?? 12.1, gapX = 0.2, w = (total - gapX * (cols - 1)) / cols;
    for (let i = 0; i < items.length; i++) {
      const [ic, head, body] = items[i];
      const x = left + (i % cols) * (w + gapX), y = top + Math.floor(i / cols) * (h + 0.2);
      box(s, x, y, w, h, `${name}-${i}`);
      await circleIcon(s, x + 0.25, y + 0.25, 0.62, ic, `${name}-${i}`);
      text(s, head, { x: x + 1.02, y: y + 0.25, w: w - 1.2, h: 0.62, fontSize: opt.headSize ?? 15, bold: true, color: NAVY, valign: "middle", objectName: `${name}-head-${i}` });
      text(s, body, { x: x + 0.3, y: y + 1.0, w: w - 0.55, h: h - 1.15, fontSize: opt.bodySize ?? 12.5, valign: "top", objectName: `${name}-body-${i}` });
    }
  };
  // スクリーンショットを枠 (x, y, w, h) に縦横比を保って収める。薄い枠線を付ける
  const shot = async (s, file, x, y, w, h, name, align = "center") => {
    const p = path.join(SHOTS, file);
    const { width, height } = await sharp(p).metadata();
    const r = Math.min(w / width, h / height), iw = width * r, ih = height * r;
    const ix = align === "left" ? x : x + (w - iw) / 2, iy = y + (h - ih) / 2;
    s.addImage({ path: p, x: ix, y: iy, w: iw, h: ih, objectName: name, altText: name });
    s.addShape(pres.shapes.RECTANGLE, { x: ix, y: iy, w: iw, h: ih, fill: { type: "none" }, line: { color: LINE, width: 0.75 }, objectName: name + "-frame" });
    return { x: ix, y: iy, w: iw, h: ih };
  };
  const code = (s, src, x, y, w, h, name, fontSize = 11.5) => {
    box(s, x, y, w, h, name, CODEBG, 0.08);
    text(s, src, { x: x + 0.25, y: y + 0.18, w: w - 0.4, h: h - 0.3, fontFace: MONO, fontSize, color: "1F3A5F", valign: "top", objectName: name + "-text" });
  };
  const caption = (s, t, x, y, w, name) => text(s, t, { x, y, w, h: 0.3, fontSize: 11, color: MUTED, align: "center", objectName: name });

  // 1. 表紙
  pres.addSection({ title: "表紙" });
  {
    const s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: "表紙" });
    s.addText("uivolve", { placeholder: "title" });
    s.addText("ExtJS 互換の DSL で画面モックを描き、そのまま AI に渡す", { placeholder: "body" });
    text(s, "ExtJS の画面定義（宣言的な config）と同じ書き方で、画面のモックをその場で描画する React 製のライブラリ。ライセンスフリー。DSL でモックを素早く作り、その DSL を AI に渡して、任意の UI ライブラリで本実装してもらう。",
      { x: 0.9, y: 3.1, w: 11.4, h: 0.95, fontSize: 14, color: ICE, valign: "top", objectName: "lead" });
    const stats = [["41", "部品（xtype）"], ["11", "レイアウト"], ["9", "図・表フェンス"], ["26", "サンプル画面"]];
    stats.forEach(([n, l], i) => {
      const x = 0.85 + i * 2.6;
      box(s, x, 4.3, 2.35, 1.35, "stat-" + i, NAVY2);
      text(s, n, { x, y: 4.4, w: 2.35, h: 0.7, fontSize: 32, bold: true, color: WHITE, align: "center", objectName: "stat-num-" + i });
      text(s, l, { x, y: 5.1, w: 2.35, h: 0.4, fontSize: 11, color: ICE, align: "center", objectName: "stat-label-" + i });
    });
    await circleIcon(s, 0.85, 6.15, 0.65, ["LuLayoutDashboard", "LuLayoutPanelTop"], "meta", NAVY2);
    text(s, "React 18 / 19 + TypeScript / MIT ライセンス / 公開デモ https://6in.github.io/uivolve/  /  2026-11",
      { x: 1.75, y: 6.22, w: 10.8, h: 0.5, fontSize: 13, color: MUTED, objectName: "meta-text" });
  }

  // 2. これは何？
  pres.addSection({ title: "これは何か" });
  {
    const s = content("これは何？ — 動くモックと、AI が読める DSL", "画面の仕様を 2 つの形で同時に持つ。打ち合わせで描いたものが、そのまま実装の指示書になる", "これは何か");
    await iconRow(s, 1.9, ["LuCode"], "ExtJS の config と同じ書き方で画面を書く", "xtype・layout・items を入れ子にするだけ。JSON5 と YAML のどちらでも書け、先頭の文字で自動判別する。ExtJS の config をコピーしてくれば、ほぼそのまま描ける");
    await iconRow(s, 3.4, ["LuMousePointerClick", "LuMousePointer"], "書いた瞬間に、触れるモックになる", "パネルの折りたたみ、タブの切替、スプリットバーのドラッグ、グリッドの行選択まで動く。入力欄にも打ち込める。データ通信や本物の振る舞いは持たない");
    await iconRow(s, 4.9, ["LuBot"], "同じ DSL を AI に渡して本実装してもらう", "部品ごとの itemId と、ボタンの handler 名（参照名だけ）を書いておけば、「どの部品で何が起きるか」まで AI に伝わる。実装先の UI ライブラリは問わない");
  }

  // 3. ワークフロー
  {
    const s = content("使い方の流れ — 描く・見せる・渡す・作る", "モックは捨てる絵ではなく、実装まで持っていく仕様の本体。Markdown の仕様書にも Mermaid と同じ感覚で埋め込める", "これは何か");
    const steps = [
      ["LuPencil", "① DSL で描く", "Playground・VSCode・MDX に DSL を書く。入力補完とテンプレートで、部品名を覚えていなくても書ける"],
      ["LuEye", "② その場で見せる", "右のプレビューがすぐ変わる。打ち合わせ中に列を足し、ボタンを動かして合意を取る"],
      ["LuSend", "③ AI に渡す", "「AI 用にコピー」で、使っている部品の説明を添えた依頼文ごとクリップボードへ"],
      ["LuRocket", "④ 本実装", "React・Vue・Angular・ExtJS 本体など、好きな UI ライブラリで AI に作らせる"],
    ];
    const w = 2.75, gap = 0.37;
    for (let i = 0; i < steps.length; i++) {
      const [ic, h, b] = steps[i], x = 0.6 + i * (w + gap);
      box(s, x, 1.85, w, 3.0, "step-" + i, i === 2 ? NAVY : CARD);
      await circleIcon(s, x + (w - 0.9) / 2, 2.1, 0.9, ic, "step-" + i, i === 2 ? NAVY2 : NAVY);
      text(s, h, { x: x + 0.15, y: 3.1, w: w - 0.3, h: 0.45, fontSize: 17, bold: true, color: i === 2 ? WHITE : NAVY, align: "center", objectName: `step-head-${i}` });
      text(s, b, { x: x + 0.25, y: 3.6, w: w - 0.5, h: 1.15, fontSize: 12, color: i === 2 ? ICE : BODY, valign: "top", objectName: `step-body-${i}` });
      if (i < steps.length - 1) s.addShape(pres.shapes.RIGHT_ARROW, { x: x + w + 0.05, y: 3.15, w: 0.27, h: 0.4, fill: { color: NAVY }, line: { type: "none" }, objectName: "step-arrow-" + i });
    }
    box(s, 0.6, 5.1, 12.1, 1.55, "note", CODEBG);
    text(s, [
      { text: "なぜ ExtJS の書き方なのか", options: { bold: true, fontSize: 15, color: NAVY, breakLine: true } },
      { text: "業務画面を宣言的に書く語彙（パネル・グリッド・フォーム・border レイアウト…）として長く使われ、名前の意味が AI にも人にも通じる。uivolve は公開ドキュメントの API 名・config 名という「規約」だけに合わせた独自実装で、ExtJS のソース・CSS・画像は一切含まない。", options: { fontSize: 12.5, color: BODY } },
    ], { x: 0.9, y: 5.1, w: 11.5, h: 1.55, valign: "middle", objectName: "note-text" });
  }

  // 4. する / しない
  {
    const s = content("何をして、何をしないか", "目的は「モック＋AI への仕様の引き渡し」。UI ライブラリを本気で作ることではない", "これは何か");
    box(s, 0.6, 1.75, 5.95, 0.55, "do-head", NAVY, 0.08);
    text(s, "uivolve がすること", { x: 0.6, y: 1.75, w: 5.95, h: 0.55, fontSize: 16, bold: true, color: WHITE, align: "center", valign: "middle", objectName: "do-head-text" });
    box(s, 6.75, 1.75, 5.95, 0.55, "dont-head", NG, 0.08);
    text(s, "uivolve がしないこと（どうするか）", { x: 6.75, y: 1.75, w: 5.95, h: 0.55, fontSize: 16, bold: true, color: WHITE, align: "center", valign: "middle", objectName: "dont-head-text" });
    const dos = [
      ["見た目", "業務画面の部品とレイアウトを、テーマ付きで描く"],
      ["軽い操作", "折りたたみ・タブ切替・ドラッグ・行選択・入力"],
      ["動線の宣言", "itemId と handler / listeners を名前で書いておける"],
      ["仕様書への埋め込み", "Markdown / MDX のフェンスにモックと図・表を書ける"],
      ["AI への引き渡し", "部品の説明を添えたプロンプト・JSON Schema・生成スキル"],
    ];
    const donts = [
      ["データ通信", "store は data の直書きだけ。API は本実装で作る"],
      ["イベントの実行", "handler は名前だけ。中身は AI に書かせる"],
      ["ExtJS の完全互換", "よく使う config だけ。未知の xtype は枠で表示"],
      ["本番の UI 部品", "モックの道具。本番は好きなライブラリで作る"],
      ["ExtJS の資産の利用", "ソース・CSS・画像は見ない・使わない"],
    ];
    const row = (items, x, fill, headColor, name, hw) => items.forEach(([h, b], i) => {
      const y = 2.45 + i * 0.86;
      box(s, x, y, 5.95, 0.76, `${name}-${i}`, fill, 0.08);
      text(s, h, { x: x + 0.25, y, w: hw, h: 0.76, fontSize: 13.5, bold: true, color: headColor, valign: "middle", objectName: `${name}-h-${i}` });
      text(s, b, { x: x + 0.3 + hw, y, w: 5.5 - hw, h: 0.76, fontSize: 12, valign: "middle", objectName: `${name}-b-${i}` });
    });
    row(dos, 0.6, CARD, NAVY, "do", 2.1);
    row(donts, 6.75, NGCARD, NG, "dont", 2.1);
  }

  // 5. 利用場面
  pres.addSection({ title: "利用場面" });
  {
    const s = content("利用場面 — 画面を言葉で決めたいところ、どこでも", "絵を描く人と実装する人（AI を含む）の間に立つ。どの場面でも残るのは同じ DSL 1 つ", "利用場面");
    await cardGrid(s, [
      [["LuMessagesSquare", "LuMessageSquare"], "要件ヒアリングの場で", "お客さまの前で画面を描き、その場で列や項目を足す。終わったときには合意した画面が DSL で手元に残る"],
      ["LuFileText", "画面仕様書を書く", "Markdown / MDX の仕様書にモックを埋め込む。説明文・画面遷移図・ER 図・コード値表と同じファイルで管理できる"],
      ["LuBot", "AI に実装を頼む", "DSL を渡して「React + MUI で作って」。itemId と handler 名が、部品と操作の対応表になる"],
      ["LuSparkles", "AI に画面案を作らせる", "生成スキルで「受注一覧画面のモックを作って」から DSL と仕様書を作り、人は見て直すだけ"],
      ["LuRefreshCw", "ExtJS 画面の移行", "既存 ExtJS 画面の config を貼れば今の画面が見える。それを元に別ライブラリへの作り替えを AI に頼める"],
      ["LuPresentation", "提案・デモ・レビュー", "テーマを切り替えて見せ、Pages に置いた MDX をそのまま回覧する。レビューの指摘は DSL の差分になる"],
    ], 3, 1.75, 2.35, "scene");
  }

  // 6. DSL の書き方
  pres.addSection({ title: "DSL" });
  {
    const s = content("DSL の書き方 — 入れ子の config を書くだけ", "左の YAML が右の画面になる。同じ内容は JSON5（ExtJS の config そのままの形）でも書け、Playground のボタンで相互に変換できる", "DSL");
    code(s, [
      "xtype: panel",
      "title: 問い合わせフォーム",
      "bodyPadding: 12",
      "items:",
      "  - xtype: textfield",
      "    fieldLabel: 件名",
      "    allowBlank: false   # 必須 → ラベルに *",
      "  - xtype: combobox",
      "    fieldLabel: 種別",
      "    options: [質問, 不具合, 要望]",
      "  - xtype: textarea",
      "    fieldLabel: 内容",
      "    rows: 4",
      "bbar:",
      "  - '->'               # 以降を右寄せ",
      "  - { text: キャンセル }",
      "  - { text: 送信, ui: primary }",
    ].join("\n"), 0.6, 1.75, 4.6, 4.95, "dsl-code", 12);
    await shot(s, "small-form.png", 5.45, 1.75, 7.25, 3.05, "dsl-shot");
    const pts = [
      ["ExtJS の config をそのまま", "キーのクォートなし・シングルクォート・末尾カンマ・コメント OK。ExtJS の iconCls 'x-fa fa-plus' も読める"],
      ["イベントは名前だけ宣言", "handler: 'onSaveClick' や listeners: { select: '…' }。モックでは実行せず、AI への動線情報になる"],
    ];
    pts.forEach(([h, b], i) => {
      const y = 5.0 + i * 0.86;
      box(s, 5.45, y, 7.25, 0.76, "pt-" + i, CARD, 0.08);
      text(s, h, { x: 5.65, y, w: 2.55, h: 0.76, fontSize: 13, bold: true, color: NAVY, valign: "middle", objectName: "pt-h-" + i });
      text(s, b, { x: 8.25, y, w: 4.3, h: 0.76, fontSize: 11.5, valign: "middle", objectName: "pt-b-" + i });
    });
  }

  // 7. 画面の例
  {
    const s = content("描ける画面の例 — 業務画面の定番はひと通り", "Playground の同梱サンプル（基本 7・業務画面 11・部品カタログ 8 の計 26 画面）から。どれも DSL だけで描いている", "DSL");
    const a = await shot(s, "dashboard.png", 0.6, 1.75, 5.95, 4.75, "ex-dashboard");
    caption(s, "監視ダッシュボード — grid レイアウト・chart・progressbar・terminal・toast", 0.6, a.y + a.h + 0.08, 5.95, "ex-dashboard-cap");
    const b = await shot(s, "tree-grid.png", 6.75, 1.75, 5.95, 4.75, "ex-tree");
    caption(s, "問い合わせ管理 — border レイアウト・ツリーグリッド・htmleditor・pagingtoolbar", 6.75, b.y + b.h + 0.08, 5.95, "ex-tree-cap");
  }

  // 8. 部品（xtype）
  pres.addSection({ title: "用意している部品" });
  {
    const s = content("用意している部品 — 41 種の xtype", "名前と config は ExtJS 7.9 の公開 API に合わせている。ExtJS にない便利な部品は「独自拡張」として明記して足している", "用意している部品");
    const groups = [
      [["LuPanelsTopLeft", "LuLayoutPanelTop"], "コンテナ・パネル", "panel / form ・ container ・ tabpanel ・ fieldset ・ window ・ toolbar ・ pagingtoolbar"],
      [["LuTextCursorInput", "LuFormInput"], "入力フィールド", "textfield / numberfield / datefield ・ textarea ・ combobox ・ listbox ・ checkbox / radio（group も）・ slider ・ datepicker ・ htmleditor ・ displayfield"],
      [["LuMousePointerClick", "LuMousePointer"], "ボタン・メニュー", "button ・ splitbutton ・ menu（Popover で重ねて表示）"],
      [["LuTable"], "データ表示", "grid（checkcolumn / actioncolumn / widgetcolumn・セル編集）・ treepanel（ツリーグリッド）・ chart ・ progressbar ・ image ・ draw"],
      [["LuMessageSquareWarning", "LuBell"], "ダイアログ・通知", "window（モーダル）・ messagebox（Ext.Msg 互換）・ toast（Ext.toast 互換）"],
      [["LuSparkles"], "独自拡張・リッチ部品", "markdown ・ chatpanel ・ mermaid ・ gitgraph ・ networkgraph ・ terminal ・ codeeditor ・ diffeditor ・ video ・ uxiframe"],
    ];
    await cardGrid(s, groups, 3, 1.75, 2.35, "xt", { bodySize: 12 });
  }

  // 9. レイアウト
  {
    const s = content("レイアウト — 11 種で画面の骨組みを組む", "コンテナの layout に書き、子の region / flex / columnWidth / colspan で置き場所を決める", "用意している部品");
    const ls = [
      ["border", "上下左右＋中央の 5 領域。split でドラッグして幅を変えられる"],
      ["fit", "最初の子をコンテナいっぱいに広げる"],
      ["hbox / vbox", "横・縦に並べる。flex で余白を分け合う"],
      ["grid（独自）", "CSS Grid。columns と子の colspan / rowspan"],
      ["column", "columnWidth（割合）や固定幅で横に並べ、折り返す"],
      ["card", "1 枚だけ見せる。tabpanel の土台"],
      ["accordion", "縦に積み、一度に 1 つだけ開く"],
      ["center", "1 つの子を真ん中に置く"],
      ["absolute", "子の x / y で位置を決める"],
      ["auto / anchor / form", "上から順に縦に流す（既定）"],
    ];
    const cols = 2, w = 5.95, h = 0.86;
    ls.forEach(([n, d], i) => {
      const x = 0.6 + (i % cols) * (w + 0.2), y = 1.75 + Math.floor(i / cols) * (h + 0.12);
      box(s, x, y, w, h, "lay-" + i, CARD, 0.08);
      text(s, n, { x: x + 0.25, y, w: 2.0, h, fontSize: 14, bold: true, color: NAVY, valign: "middle", objectName: "lay-n-" + i });
      text(s, d, { x: x + 2.3, y, w: w - 2.5, h, fontSize: 12, valign: "middle", objectName: "lay-d-" + i });
    });
  }

  // 10. 見た目と拡張
  {
    const s = content("見た目と拡張 — テーマも部品も差し替えられる", "モックが「それっぽく」見えることは大事。ただし色や部品は利用側で好きに変えられるようにしてある", "用意している部品");
    await cardGrid(s, [
      ["LuPalette", "テーマ 4 種", "neptune（既定）・classic・gray・dark。色はすべて CSS 変数 --sx-* なので、上書きすれば独自テーマになる"],
      [["LuSmile", "LuShapes"], "Font Awesome のアイコン", "iconCls に指定する。ExtJS の 'x-fa fa-plus' 形式も、FA 標準の形式もそのまま使える"],
      [["LuPuzzle"], "部品とレイアウトの追加・上書き", "registerComponent / registerLayout で xtype やレイアウトを足す・置き換える。未知の xtype は枠だけ表示して止まらない"],
      [["LuMonitorSmartphone", "LuMonitor"], "どこにでも置ける", "React の <ExtMockup code={dsl} /> 1 つ。高さ・テーマを props で渡す。エラーは枠内に閉じ込め、ページを壊さない"],
    ], 2, 1.75, 1.95, "ext", { bodySize: 13 });
    code(s, "import { ExtMockup, registerComponent } from '@uivolve/core'\nregisterComponent('mywidget', MyWidget)      // 独自の xtype を足す\n<ExtMockup code={dsl} height={480} theme=\"dark\" />", 0.6, 5.9, 12.1, 0.85, "ext-code", 11.5);
  }

  // 11. サポートツール全体像
  pres.addSection({ title: "サポートツール" });
  {
    const s = content("サポートツール — 書く・見る・載せる・確かめる", "どれも同じ DSL を読む。どこで書いても、同じ見た目で描かれる", "サポートツール");
    await cardGrid(s, [
      ["LuSquareCode", "Playground", "Web のエディタ＋ライブプレビュー。入力補完・テンプレート・サンプル 26 画面・テーマ切替・AI 用コピー・AI アシスト"],
      [["LuFileCode", "LuFileText"], "MDX Playground", "MDX / Markdown を貼ると仕様書として描く。手元の仕様書の書き捨て確認に。ブラウザだけで完結"],
      [["LuPanelRight", "LuColumns2"], "VSCode 拡張 uivolve Preview", "DSL・MDX をエディタ横でライブプレビュー。別ファイルの DSL 参照も追従。VSIX で配布"],
      [["LuFileStack", "LuBookOpen"], "remark プラグイン（Astro / MDX）", "@uivolve/remark-mock。```uivolve フェンスと <uivolve src> を描画に変える。静的サイトの仕様書になる"],
      ["LuBot", "Claude Code スキル uivolve-mock", "「○○画面のモックを作って」から DSL・MDX 仕様書を生成。書き方の規約・部品の説明・サンプル集を同梱"],
      [["LuShieldCheck"], "検証の道具", "npm run validate（構文・未知の部品・itemId）、JSON Schema、Playground に流してスクリーンショットを撮るスクリプト"],
    ], 3, 1.75, 2.35, "tools", { headSize: 14, bodySize: 12 });
  }

  // 12. Playground
  {
    const s = content("Playground — 書いた瞬間にプレビュー", "https://6in.github.io/uivolve/ 。インストール不要。左で DSL を書き、右のモックを触って確かめる", "サポートツール");
    await shot(s, "playground.png", 0.6, 1.75, 7.6, 4.95, "pg-shot", "left");
    const feats = [
      ["入力補完とテンプレート", "xtype / layout の候補を説明付きで出す。部品名を打つと基本の config 入りで展開"],
      ["AI 用にコピー", "使っている部品の説明・itemId と handler の読み方を添えた依頼文ごとコピー"],
      ["AI アシスト", "「単価の列を足して」とチャットで頼む。修正案は差分で見てから当てる。OpenAI 互換 / Anthropic 互換"],
      ["サンプル・テーマ・変換", "26 画面のサンプル、テーマ 4 種、YAML ⇔ JSON5 の変換。構文エラーは行の位置まで出す"],
    ];
    feats.forEach(([h, b], i) => {
      const y = 1.75 + i * 1.27;
      box(s, 8.45, y, 4.25, 1.15, "pg-f-" + i, CARD, 0.08);
      text(s, [{ text: h, options: { bold: true, fontSize: 13.5, color: NAVY, breakLine: true } }, { text: b, options: { fontSize: 11, color: BODY } }],
        { x: 8.65, y, w: 3.9, h: 1.15, valign: "middle", objectName: "pg-f-text-" + i });
    });
  }

  // 13. MDX 仕様書
  {
    const s = content("MDX 仕様書 — Markdown の中にモックを置く", "```uivolve のフェンスに DSL を書くと、その場にモックが出る。説明とモックを 1 ファイルで管理し、そのまま AI に渡す", "サポートツール");
    await shot(s, "mdx-spec.png", 0.6, 1.75, 7.6, 4.95, "mdx-shot", "left");
    code(s, [
      "## 1. メイン画面",
      "",
      "左のメニューで機能を選び、",
      "中央のグリッドで受注を管理する。",
      "",
      "```uivolve height=440",
      "{ xtype: 'panel', layout: 'border',",
      "  items: [ ... ] }",
      "```",
      "",
      "<uivolve src=\"./dsl/order.yaml\" />",
    ].join("\n"), 8.45, 1.75, 4.25, 2.95, "mdx-code", 10.5);
    const pts = [
      ["meta で高さとテーマ", "height=440 theme=dark のように書く"],
      ["DSL を別ファイルに", "<uivolve src> で .yaml / .json5 を参照。複数の仕様書で共有できる"],
      ["どこで描くか", "Astro のビルド・VSCode 拡張・MDX Playground"],
    ];
    pts.forEach(([h, b], i) => {
      const y = 4.85 + i * 0.63;
      text(s, [{ text: h + "  ", options: { bold: true, fontSize: 12, color: NAVY } }, { text: b, options: { fontSize: 11, color: BODY } }],
        { x: 8.5, y, w: 4.2, h: 0.58, valign: "middle", objectName: "mdx-pt-" + i });
    });
  }

  // 14. 図・表フェンス
  {
    const s = content("図・表フェンス — 仕様書によく出る図と表も、その言語のまま", "言語名を書いたフェンスは図になる（GitHub と同じ）。描画ライブラリは使うときだけ読み込み、色は uivolve のテーマに合わせる", "サポートツール");
    const rows = [
      ["mermaid", "画面遷移・処理フロー・シーケンス"],
      ["dbml", "テーブル定義から ER 図"],
      ["dot / graphviz", "依存関係・構成図"],
      ["math", "TeX の数式（KaTeX）"],
      ["csv / tsv", "コード値一覧・項目定義（並べ替え・絞り込み付き）"],
      ["table", "列の幅や寄せを決めたい表（JSON5 / YAML）"],
      ["echarts", "ダッシュボードの KPI・グラフ"],
      ["vega-lite", "宣言的なグラフ"],
      ["wavedrom", "タイミングチャート・ビットフィールド"],
    ];
    rows.forEach(([n, d], i) => {
      const y = 1.75 + i * 0.55;
      box(s, 0.6, y, 5.6, 0.47, "fence-" + i, i % 2 ? WHITE : CARD, 0.06);
      text(s, "```" + n, { x: 0.8, y, w: 1.9, h: 0.47, fontFace: MONO, fontSize: 12, bold: true, color: NAVY, valign: "middle", objectName: "fence-n-" + i });
      text(s, d, { x: 2.75, y, w: 3.4, h: 0.47, fontSize: 11.5, valign: "middle", objectName: "fence-d-" + i });
    });
    await shot(s, "mdx-blocks.png", 6.45, 1.75, 6.25, 4.95, "fence-shot");
  }

  // 15. AI との連携
  pres.addSection({ title: "AI との連携" });
  {
    const s = content("AI との連携 — 作らせる・直させる・渡す", "DSL は短く、意味のある名前でできているので AI が読み書きしやすい。部品の説明を添える仕組みを各所に入れてある", "AI との連携");
    await iconRow(s, 1.85, ["LuSparkles"], "作らせる — Claude Code スキル uivolve-mock", "「○○画面のモックを作って」から DSL / MDX 仕様書を生成する。規約・部品の説明・サンプル集を同梱し、フォルダごとコピーすればどのプロジェクトでも動く", "ai-gen", { gap: 1.25, bodySize: 12.5 });
    await iconRow(s, 3.15, ["LuWandSparkles", "LuWand"], "直させる — Playground の AI アシスト", "毎回「今のエディタの内容＋指示」を送るので、手で直しても AI とずれない。応答の DSL は構文を確かめ、エラーなら 1 回だけやり直させる。ローカル LLM（Ollama など）も使える", "ai-fix", { gap: 1.25, bodySize: 12.5 });
    await iconRow(s, 4.45, ["LuSend"], "渡す — AI 用にコピー", "DSL に、画面で使っている部品だけの説明と主な config、itemId / handler の読み方を添えて依頼文にする。独自拡張の部品でも AI が意味を取れる", "ai-pass", { gap: 1.25, bodySize: 12.5 });
    await iconRow(s, 5.75, ["LuShieldCheck"], "確かめる — JSON Schema と validate", "AI が書いた DSL を、Schema や npm run validate（構文・未知の部品・itemId の抜け）で機械的に検める", "ai-check", { gap: 1.0, bodySize: 12.5 });
  }

  // 16. 構成
  pres.addSection({ title: "構成とはじめ方" });
  {
    const s = content("構成 — npm workspaces のモノレポ", "中心は @uivolve/core 1 つ。ほかのツールはすべて core を読み込んで同じ描画をする", "構成とはじめ方");
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y: 1.8, w: 12.1, h: 1.45, rectRadius: 0.16, fill: { color: NAVY }, line: { type: "none" }, objectName: "core" });
    text(s, "@uivolve/core（packages/core）", { x: 0.85, y: 1.86, w: 8, h: 0.45, fontSize: 17, bold: true, color: WHITE, objectName: "core-title" });
    ["DSL パーサー（JSON5 / YAML）", "部品・レイアウトのレジストリ", "図・表フェンス", "テーマ（CSS 変数）", "メタデータ（補完・Schema の元）"].forEach((t, i) => {
      s.addShape(pres.shapes.RECTANGLE, { x: 0.85 + i * 2.35, y: 2.38, w: 2.22, h: 0.68, fill: { color: NAVY2 }, line: { type: "none" }, objectName: "core-part-" + i });
      text(s, t, { x: 0.85 + i * 2.35, y: 2.38, w: 2.22, h: 0.68, fontSize: 11.5, color: WHITE, align: "center", valign: "middle", objectName: "core-part-text-" + i });
    });
    s.addShape(pres.shapes.UP_ARROW, { x: 6.45, y: 3.35, w: 0.42, h: 0.38, fill: { color: NAVY }, line: { type: "none" }, objectName: "core-arrow" });
    text(s, "読み込んで描く", { x: 7.0, y: 3.33, w: 3, h: 0.42, fontSize: 11, bold: true, color: NAVY, valign: "middle", objectName: "core-arrow-label" });
    const pk = [
      ["remark-mock", "packages/remark-mock", "フェンスと <uivolve src> を描画に変える remark プラグイン。依存ゼロ"],
      ["playground", "apps/playground", "Playground と MDX Playground（Vite + Monaco）"],
      ["mdx-demo", "apps/mdx-demo", "Astro + MDX の仕様書デモ。GitHub Pages に公開"],
      ["vscode-ext", "apps/vscode-ext", "VSCode 拡張 uivolve Preview（esbuild で束ねる）"],
    ];
    pk.forEach(([n, p, d], i) => {
      const x = 0.6 + i * 3.075;
      box(s, x, 3.85, 2.9, 2.05, "pkg-" + i);
      text(s, [{ text: n, options: { bold: true, fontSize: 15, color: NAVY, breakLine: true } }, { text: p, options: { fontSize: 10, color: MUTED, fontFace: MONO, breakLine: true } }, { text: " ", options: { fontSize: 6, breakLine: true } }, { text: d, options: { fontSize: 11.5, color: BODY } }],
        { x: x + 0.2, y: 3.95, w: 2.55, h: 1.85, valign: "top", objectName: "pkg-text-" + i });
    });
    text(s, [
      { text: "そのほか  ", options: { bold: true, color: NAVY } },
      { text: "reference/（部品リファレンス — JSDoc から自動生成、JSON Schema）・ skills/uivolve-mock/（配布用スキル）・ scripts/（検証・撮影・生成）・ .github/workflows/（Pages の自動公開・VSIX のリリース）" },
    ], { x: 0.6, y: 6.05, w: 12.1, h: 0.6, fontSize: 11.5, valign: "middle", objectName: "others" });
  }

  // 17. 守っている約束
  {
    const s = content("守っている約束 — ライセンスとモックの線引き", "安心して社内外に出せるように、作り方そのものに決まりを置いている", "構成とはじめ方");
    await cardGrid(s, [
      ["LuScale", "ExtJS の規約にだけ合わせる", "参照するのは公開ドキュメントの API 名・config 名だけ。ソース・CSS・画像は見ない・写さない。ドキュメント本文も写さない"],
      [["LuBadgeCheck", "LuCheckCheck"], "ライブラリも許諾の緩いものだけ", "本体は MIT。図・表の描画には MIT / Apache-2.0 / BSD のライブラリを使い、必要なときだけ読み込む"],
      [["LuUnplug", "LuPlug"], "通信も本物の振る舞いも持たない", "データは DSL に直書き、イベントは名前の宣言だけ。入力は非制御で、触れるが保存はしない"],
      [["LuBookMarked", "LuBook"], "ドキュメントは 1 か所から作る", "部品の説明は実装の JSDoc、補完と Schema は meta.ts から自動生成。Playground・スキル・資料の内容がずれない"],
    ], 2, 1.75, 1.95, "rule", { bodySize: 13 });
    text(s, "uivolve は Sencha / Idera とは関係のない独立したプロジェクト。「Ext JS」「Sencha」は Sencha Inc.（Idera, Inc.）の商標。", { x: 0.6, y: 6.05, w: 12.1, h: 0.5, fontSize: 11.5, color: MUTED, valign: "middle", objectName: "disclaimer" });
  }

  // 18. はじめ方
  {
    const s = content("はじめ方 — まずは公開版で触ってみる", "インストールなしで試せる。チームで使うときは VSCode 拡張と生成スキルを入れる", "構成とはじめ方");
    const links = [
      ["LuSquareCode", "Playground", "https://6in.github.io/uivolve/"],
      [["LuFileCode", "LuFileText"], "MDX Playground", "https://6in.github.io/uivolve/mdx-playground/"],
      [["LuBookOpen"], "MDX 仕様書のデモ", "https://6in.github.io/uivolve/mdx/"],
      [["LuDownload"], "VSCode 拡張（VSIX）", "https://github.com/6in/uivolve/releases"],
    ];
    for (let i = 0; i < links.length; i++) {
      const [ic, h, u] = links[i], y = 1.8 + i * 1.2;
      box(s, 0.6, y, 5.95, 1.05, "link-" + i);
      await circleIcon(s, 0.8, y + 0.18, 0.7, ic, "link-" + i);
      text(s, [{ text: h, options: { bold: true, fontSize: 15, color: NAVY, breakLine: true } }, { text: u, options: { fontSize: 11.5, color: MUTED, hyperlink: { url: u } } }],
        { x: 1.75, y, w: 4.7, h: 1.05, valign: "middle", objectName: "link-text-" + i });
    }
    code(s, [
      "# 手元で動かす",
      "npm install",
      "npm run dev        # Playground  :5173",
      "npm run mdx:dev    # MDX デモ    :4321",
      "",
      "# DSL / MDX を確かめる",
      "npm run validate -- spec.mdx",
      "",
      "# 生成スキルを入れる (Claude Code)",
      "cp -r skills/uivolve-mock \\",
      "      ~/.claude/skills/",
      "",
      "# React から使う",
      "<ExtMockup code={dsl} theme=\"dark\" />",
    ].join("\n"), 6.75, 1.8, 5.95, 4.65, "start-code", 12);
  }

  await pres.writeFile({ fileName: OUT });
  console.log("wrote " + OUT);
})().catch((e) => { console.error(e); process.exit(1); });
