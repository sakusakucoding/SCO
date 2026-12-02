# 株式会社SCO 自社サイト

Astro（静的サイト）＋ Cloudflare Pages。会社紹介と、考えや気づきを書きためる「ノート」。

## ノートの書き方

`src/content/notes/` に Markdown ファイルを1つ追加するだけです。ファイル名がそのまま URL になります
（`2026-12-02-first-note.md` → `/notes/2026-12-02-first-note`）。

```markdown
---
title: タイトル
date: 2026-12-02
tags: [考え, 気づき]
description: 一覧やSNSに出る短い説明（省略可）
author: 佐久間 哲        # 省略しても「佐久間 哲」名義になる
draft: false             # true にすると公開されない下書き
---

本文を Markdown で書く。
```

注意：`title` や `description` に「: 」（コロン＋空白）を含める場合は、`"..."` で囲んでください。
`_sample.md` は書き方サンプルです（`draft: true`）。

### 公開の流れ
1. ファイルを追加して Git に push（GitHub の画面から直接追加・編集してもOK）
2. Cloudflare Pages が自動でビルドして公開（1〜2分）。ブランチごとにプレビューURLも作られます。

## ローカルで確認

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # dist/ に出力
```

## 会社情報の変更

`src/site.ts` を直すと、全ページに反映されます。公開URLを変える場合は `astro.config.mjs` の `site` と `public/robots.txt` も合わせてください。

## Cloudflare Pages の設定

- Framework preset: **Astro** / Build command: `npm run build` / Output directory: `dist`
- Node.js は 22 系（環境変数 `NODE_VERSION=22`）
- `functions/` は Pages Functions として自動で認識されます（問い合わせフォームのサーバー側）

### 問い合わせフォーム（自前）
送信は `functions/api/contact.ts` が受け、[Resend](https://resend.com) でメール送信します。
Pages の Settings → Variables and Secrets に次を設定してください。

| 名前 | 内容 |
|---|---|
| `RESEND_API_KEY` | Resend の API キー（Secret） |
| `CONTACT_TO` | 問い合わせの受信先メールアドレス |
| `CONTACT_FROM` | 送信元。Resend で認証したドメインのアドレス（例：`株式会社SCO <noreply@ドメイン>`） |
| `TURNSTILE_SECRET` | （推奨）Cloudflare Turnstile のシークレット |
| `PUBLIC_TURNSTILE_SITE_KEY` | （推奨）Turnstile のサイトキー。**ビルド時**に読まれるので、設定後に再デプロイが必要 |

受信先アドレスは公開サイトのコードには入りません。ハニーポットと Origin チェックも入っています。

### アクセス解析
Cloudflare ダッシュボードの Web Analytics で、このサイトの自動設定を有効にするだけです（コード変更不要・Cookieなし・無料）。

## プライバシーポリシーについて
`src/pages/privacy.astro` は、フォームと解析の実態に合わせた雛形です。運用に合わせて見直してください。
