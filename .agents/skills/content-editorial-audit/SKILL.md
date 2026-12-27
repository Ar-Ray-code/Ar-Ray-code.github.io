---
name: content-editorial-audit
description: >-
  Guides editorial polishing and automated auditing of Markdown content in
  src/content/ (news, projects, topics, profile) for Ar-Ray-code.github.io.
  Use this skill when creating, editing, rewriting (e.g., adapting X/SNS posts
  into news articles), or auditing Markdown articles to ensure consistent tone,
  valid frontmatter/links, and protection against Astro v7 Sätteri Markdown
  syntax pitfalls such as unescaped colons (12:30) being dropped as text
  directives or unescaped dollar signs triggering inline math.
---

# Content Editorial & Audit Skill

Ar-Ray-code.github.io の記事（`src/content/news/`、`src/content/projects/`、`src/content/topics/`、`src/content/profile/`）を作成・編集・監査する際の手順です。

## 1. 文面・構成の整備ルール

記事を執筆・編集する前に、同じコレクションの既存記事（例: `src/content/news/20261214_000.md`、`src/content/projects/2026_000_kagigatadisk.md`）を参照してトーンと構成を揃えます。

- **文体・トーン**: 丁寧で簡潔な「です・ます」調を使う。事実ベースで記述し、確認していない仕様・数値・日時を推測で書き足さない。
- **SNS 告知文からの記事化**: X などの告知文をもとに記事化する場合は、絵文字・装飾記号・過剰な感嘆符を取り除き、公式サイト等の一次情報（日時・会場・アクセス・参加条件・公式 URL）を確認して整理する。
- **見出し階層**: 記事ページのテンプレート側で `title` が `<h1>` として描画されるため、本文の見出しは `##` から始める。
- **表・箇条書き**: 開催概要やスペック一覧は Markdown の表（`| 項目 | 内容 |`）、注意事項や要点は箇条書き（`- ...`）で簡潔にまとめる。
- **関連リンク**: 記事末尾に `## 関連リンク` を設け、`ラベル: [リンクテキスト](URL)` を段落ごとに記載する（外部リンクは `src/lib/external-links.ts` により自動で `target="_blank"` が付与される）。
- **画像・動画**:
  - 画像はリポジトリ内の相対パス（例: `./assets/...`）または永続的な URL（GitHub raw 等）を使う。一時的なフォーム API や `private, no-store` な外部 URL への直リンクは避ける。
  - 単一行の `.mp4` / `.webm` / `.mov` URL は `src/lib/video-embed.ts` により自動で `<video>` 埋め込みに変換される。

## 2. Astro / Sätteri 固有の Markdown 注意点

このサイトは `astro.config.ts` で `@astrojs/markdown-satteri` を `features: { directive: true, math: true }` で有効にしています。

1. **コロン直後の英数字（`textDirective` 誤解釈）**
   - `12:30〜18:00` のように `:` の直後に英数字が続く表記は、`:30`・`:00` がインラインの `textDirective` として解釈され、未処理のため出力から消える（`12〜18` になる）。
   - 時刻や比率などは `12\:30〜18\:00` のように `:` をバックスラッシュでエスケープする（`ラベル: 値` のように `:` の後ろに半角スペースがある場合は問題ない）。
2. **ドル記号 `$`（インライン数式の誤解釈）**
   - `math: true`（`singleDollarTextMath` 有効）のため、同一段落内にエスケープされていない `$` が 2 つ以上あると数式として解釈される。
   - 金額や環境変数などは `\$` でエスケープするか、インラインコード（`` `$HOME` ``）で囲む。
3. **コールアウト（`containerDirective`）**
   - `src/lib/callout.ts` が対応するのは `:::note`、`:::tip`、`:::warning`、`:::caution`、`:::important` の 5 種類のみ。それ以外の `:::name` は描画されない。

## 3. 監査手順

記事の作成・編集が完了したら、監査スクリプト [audit_markdown.mjs](./scripts/audit_markdown.mjs) を実行します。

```bash
# 全記事を監査
node .agents/skills/content-editorial-audit/scripts/audit_markdown.mjs

# 特定の記事だけ監査
node .agents/skills/content-editorial-audit/scripts/audit_markdown.mjs src/content/news/20261227_000.md
```

### スクリプトの検査内容

- **Frontmatter**: `src/content.config.ts` の各コレクション必須項目（`title`, `date`, `description`, `image`, `link`）とファイル名規則（news は `YYYYMMDD_NNN.md`）。
- **Sätteri 構文**: 未エスケープの `:英数字`（`textDirective` 化）、同一段落内の複数 `$`（数式誤解釈）、未対応の `:::directive` 名。`node_modules` に `satteri` が入っている場合は実際の AST 変換でも `textDirective` / `leafDirective` の発生を検査。
- **記事品質**: 本文内の `# `（H1）使用、SNS 由来の絵文字残存、相対画像パス・サイト内リンクのリンク切れ、一時的な外部画像 API URL の直リンク。

## 4. 最終検証

1. `audit_markdown.mjs` で **error が 0 件** であること、warning がすべて意図通りであることを確認する。
2. ローカルに依存パッケージが入っている場合は `npm run build`（`astro check && astro build`）を実行し、エラーが出ないこと・時刻やリンク等の出力 HTML に崩れがないことを確認する。
3. `git diff` で意図しない変更が混ざっていないことを確認してからコミットする。
