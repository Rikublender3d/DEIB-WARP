# Bridge-Works プロジェクトコンテキスト

## プロダクト概要
Bridge-Works は AI-powered DEIB（Diversity, Equity, Inclusion, Belonging）SaaS。
企業の人事・組織データを分析し、職場の多様性・公平性改善を支援する。
METI「ゼロイチ」プログラム、Tokyo Startup Gateway 2025、ANOBAKA U-25 AI Accelerator 採択済み。

---

## ディレクトリ構成

```
bridge-works/
├── CLAUDE.md                      ← このファイル
│
├── src/                           ← Next.js 本体
│   ├── app/                       ← App Router
│   │   ├── (auth)/                ← 認証ページ群
│   │   ├── (marketing)/           ← コーポレートサイト（AWS クレジット申請用）
│   │   ├── dashboard/             ← メインダッシュボード
│   │   │   ├── upload/            ← CSVアップロードUI
│   │   │   └── result/            ← 分析結果・DEIBスコア表示
│   │   └── api/                   ← Vercel Functions（バックエンド）
│   │       ├── ai/
│   │       │   ├── deib-insight/  ← DEIBスコア → Claude API → 改善提案生成
│   │       │   └── sandbox/       ← Vercel Sandbox 起動エンドポイント
│   │       ├── csv/
│   │       │   └── analyze/       ← CSVパース・DEIBスコア計算
│   │       └── hr/                ← 人事データCRUD（AWS RDS接続）
│   │
│   ├── components/                ← UIコンポーネント
│   │   ├── ui/                    ← shadcn/ui ベースの基本コンポーネント
│   │   ├── dashboard/             ← ダッシュボード専用コンポーネント
│   │   └── upload/                ← アップロードUI専用コンポーネント
│   │
│   └── lib/                       ← ロジック・ユーティリティ
│       ├── ai/
│       │   ├── provider.ts        ← AI呼び出し抽象化レイヤー（重要）
│       │   └── mcp-policy.ts      ← MCPに送って良いデータかチェック
│       ├── db/
│       │   └── client.ts          ← Prisma クライアント（AWS RDS接続）
│       └── validators/            ← Zod スキーマ
│
├── db/                            ← AWS RDS 用マイグレーション・初期データ
│   └── migrations/
│
├── prisma/
│   └── schema.prisma              ← DBスキーマ定義
│
├── public/
├── .env.local                     ← ローカル環境変数（gitignore済み）
├── .env.example                   ← 環境変数のサンプル（コミット可）
├── next.config.ts
├── package.json
└── docker-compose.dev.yml         ← ローカルdev用PostgreSQL
```

---

## 技術スタック

| レイヤー | 技術 |
|---|---|
| フロントエンド | Next.js 15 (App Router), TypeScript, Tailwind CSS, shadcn/ui |
| バックエンド | Next.js API Routes（Vercel Functions） |
| DB | AWS RDS PostgreSQL 東京リージョン（本番）/ Docker PostgreSQL（開発） |
| ORM | Prisma |
| AI | Vercel AI SDK → Anthropic Claude API（直叩き・現時点はこれで固定） |
| Sandbox | Vercel Sandbox（AIが生成したコードを隔離実行・CSVレポート生成等） |
| MCP | 会計・HR系SaaSとのMCP連携（公式・利用実績豊富なもののみ） |
| CMS | microCMS |
| パッケージマネージャー | pnpm |

---

## デプロイ戦略

- **処理はVercelに全振り** — アプリ・API・AI処理・Sandbox、すべてVercel上で完結
- **データだけAWS** — DB（人事データ等）は AWS RDS 東京リージョン
  - 理由: B2B顧客の「データが日本国内に保存されること」要件への対応
- **Vercel Sandbox** — AIが生成したコードの隔離実行・長時間処理・インタラクティブプレビュー
- **将来の切り替え** — `AI_PROVIDER` 環境変数1つで Bedrock / Vertex AI に切り替えられる設計を今から維持

---

## AI 呼び出しルール

**必ず `src/lib/ai/provider.ts` の抽象化レイヤー経由で呼ぶこと。直接 API を叩かない。**

```typescript
// src/lib/ai/provider.ts の使い方
import { aiClient } from '@/lib/ai/provider'

const result = await aiClient.chat(messages)
```

現時点の実装: Vercel AI SDK → Anthropic Claude API
将来: 環境変数 `AI_PROVIDER=bedrock` or `vertex` に変えるだけで切り替え可能にする

---

## セキュリティ方針

- 人事データ（氏名・給与・評価等）はサードパーティ MCP サーバーに渡さない
- 人事データを扱う処理は `/api/hr/` 以下の自社 API Route 経由のみ
- Vercel Sandbox でコードを実行する際、ホスト環境の環境変数が漏れないことを確認する
- MCP 利用は公式または利用実績が豊富なもののみ（トラフィック確認も行う）
- データが AWS 東京リージョンに保存されることを保証できる設計にする

---

## コーディング規約

- TypeScript strict mode
- コンポーネント: `src/components/` に機能別フォルダで管理
- API Routes: `src/app/api/` 以下
- AI 呼び出し: 必ず `src/lib/ai/provider.ts` 経由
- 環境変数: `.env.local` / Vercel 環境変数で管理（コードにハードコードしない）
- コミットメッセージ: `[タスクID] タイトル 変更内容` / 本文に `Task: taskmanager.test/id=[id]`
- ブランチ名: `tm/[id]_英語名`

---

## 環境変数（.env.example）

```bash
# AI
AI_PROVIDER=anthropic          # anthropic | bedrock | vertex
ANTHROPIC_API_KEY=

# DB（AWS RDS 東京リージョン）
DATABASE_URL=postgresql://user:pass@host:5432/bridge_works

# Vercel Sandbox（vercel env pull で自動取得）
# VERCEL_OIDC_TOKEN は vercel env pull で .env.local に自動で入る

# microCMS
MICROCMS_API_KEY=
MICROCMS_SERVICE_DOMAIN=
```

---

## Agent Teams ルール（Claude Code 使用時）

- 同一ファイルを複数エージェントで同時編集しない
- 各エージェントは担当ディレクトリ外のファイルを勝手に編集しない

| エージェント | 担当ディレクトリ |
|---|---|
| Frontend | `src/app/(auth)/` `src/app/dashboard/` `src/components/` |
| Backend | `src/app/api/` `src/lib/db/` `prisma/` `db/` |
| AI/MCP | `src/lib/ai/` `src/app/api/ai/` |
| Infrastructure | `next.config.ts` `.env.example` `docker-compose.dev.yml` `src/app/(marketing)/` |

---

## 禁止事項

- 機密人事データをサードパーティ MCP に送信すること
- `src/lib/ai/provider.ts` を介さずに AI API を直接呼ぶこと
- API キーをコードにハードコードすること
- 複数エージェントによる同一ファイルの同時編集
