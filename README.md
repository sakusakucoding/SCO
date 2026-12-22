# 株式会社SCO 自社サイト

Astro（静的サイト）＋ Cloudflare（Workers の静的アセット配信）。会社紹介と、考えや気づきを書きためる「ノート」。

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
source: https://claude.ai/...   # 元の下書きカードのURL（省略可。管理用でサイトには表示されない）
---

本文を Markdown で書く。
```

注意：`title` や `description` に「: 」（コロン＋空白）を含める場合は、`"..."` で囲んでください。
`_sample.md` は書き方サンプルです（`draft: true`）。

### 記事を更新する
同じファイル名で内容を上書きすれば、同じ URL の記事が更新されます。更新したときは `updated: 2026-12-10` のように日付を足すと、記事に「更新：」と表示されます。

### 空き家再生プロジェクトの記事
タグに `空き家再生` を付けると、`/akiya` のページに自動で一覧表示されます（`tags: [空き家再生, 動画]` のように書く）。

### YouTube 動画を貼る
本文の好きな位置に、次の1行を書きます（`動画ID` は YouTube の URL の `v=` の後ろ、または `youtu.be/` の後ろの部分）。

```html
<iframe src="https://www.youtube-nocookie.com/embed/動画ID" title="動画のタイトル" loading="lazy" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe>
```

### 公開の流れ
1. ファイルを追加して Git に push（GitHub の画面から直接追加・編集してもOK）
2. Cloudflare が自動でビルドして公開（1〜2分）。ブランチごとにプレビューURLも作られます。

## 年間スケジュール（/schedule）の更新

- 項目は `src/data/schedule-items.ts` に1項目1行です。期限・出し先・公式リンクを直し、点検した日を `checkedAt` に入れます（空欄は「未確認」と表示されます）。
- **毎年1月ごろ**：全項目を公式ページで点検し、`checkedAt` を更新します。あわせて `src/data/holidays.json`（内閣府「国民の祝日」）に翌年以降の祝日を足します（今は2026〜2028年。2026・2027年は内閣府の公表値と照合済み。**2028年は内閣府の公表前の予定値**なので、公表されたら照合して直します）。祝日が入っていない年は、土日だけでずれを計算します。
- 月カレンダー・購読（`/schedule/ics`、Worker で生成）・埋め込み（`/schedule/embed`）は、同じデータから作られます。埋め込みだけ `public/_headers` で X-Frame-Options を外しています。
- 日付の計算は `src/lib/schedule-calc.ts` にあり、`npm test` で受け入れテストを実行できます。

## ローカルで確認

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # dist/ に出力
```

## 会社情報の変更

`src/site.ts` を直すと、全ページに反映されます。公開URLを変える場合は `astro.config.mjs` の `site` と `public/robots.txt` も合わせてください。

## Cloudflare への接続

Cloudflare ダッシュボード → Workers & Pages → Create application → **From Git repository**

- リポジトリ：`sakusakucoding/SCO`、本番ブランチ：公開したいブランチ（`main` など）
- プロジェクト名：`sco-site`（`wrangler.jsonc` の `name` と同じにする）
- Build command：`npm run build`
- Deploy command：`npx wrangler deploy`
- 以後、本番ブランチへの push のたびに自動でビルド・公開されます（他のブランチにはプレビューが作られます）。

静的ファイルは Cloudflare が直接配信し、`worker/` のコードは `/api/*`（問い合わせフォーム）のときだけ動きます。
設定は `wrangler.jsonc` にまとまっています。

ローカルで Cloudflare 上と同じ動きを確認する場合：`.dev.vars.example` を `.dev.vars` にコピーして値を入れ、`npm run cf:dev`。

### 問い合わせフォーム（自前）
送信は `worker/contact.ts` が受け、[Resend](https://resend.com) でメール送信します。
Workers プロジェクトの Settings → Variables and Secrets に次を設定してください。

| 名前 | 内容 |
|---|---|
| `RESEND_API_KEY` | Resend の API キー（Secret） |
| `CONTACT_TO` | 問い合わせの受信先メールアドレス |
| `CONTACT_FROM` | 送信元。Resend で認証したドメインのアドレス（例：`株式会社SCO <noreply@ドメイン>`） |
| `TURNSTILE_SECRET` | （推奨）Cloudflare Turnstile のシークレット |
| `PUBLIC_TURNSTILE_SITE_KEY` | （推奨）Turnstile のサイトキー。**ビルド時**に読まれるので、設定後に再デプロイが必要 |

受信先アドレスは公開サイトのコードには入りません。ハニーポットと Origin チェックも入っています。

### アクセス解析
Cloudflare ダッシュボードの Web Analytics で、このサイトの自動設定を有効にします（Cookieなし・無料）。有効にできない場合は、Web Analytics でサイトを追加して表示されるタグを `src/layouts/Base.astro` に貼ってください。

## プライバシーポリシーについて
`src/pages/privacy.astro` は、フォームと解析の実態に合わせた雛形です。運用に合わせて見直してください。
