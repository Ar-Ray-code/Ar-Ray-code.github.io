# Ar-Ray-code.github.io

Ar-Ray の作品とニュースのサイトです。https://ar-ray-code.github.io

[Astro](https://astro.build) で作っています。`main` に push すると、GitHub Actions（`.github/workflows/deploy.yml`）がビルドして GitHub Pages に公開します。

## 記事

| 種類 | 場所 |
|---|---|
| 作品 | `src/content/projects/` |
| ニュース | `src/content/news/` |
| プロフィール（About） | `src/content/about/index.md` |
| トップのスライド | `src/content/topics/` |
| サイト名・URL 一覧 | `src/consts.ts` |

## 手元で確認する

Node.js 22.12 以降が必要です。

```bash
npm ci            # 依存パッケージのインストール
npm run dev       # 開発サーバー
npm run build     # 型チェックとビルド（dist/ に出力）
npm run preview   # ビルド結果の確認
```

## ライセンス

テンプレート部分は [astro-erudite](https://github.com/jktrn/astro-erudite)（MIT License）を元にしています。著作権表示とライセンス文は `LICENSE.astro-erudite` にあります。
