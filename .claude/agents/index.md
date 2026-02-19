# Bridge-Works エージェントチーム

AI-powered DEIB SaaS「Bridge-Works」開発チームの構成。
METI「ゼロイチ」プログラム、Tokyo Startup Gateway 2025、ANOBAKA U-25 AI Accelerator 採択済み。

---

## チーム構成

| Agent | 担当領域 | 主要ディレクトリ |
|-------|----------|------------------|
| [Frontend](./frontend.md) | UI/UX、認証、ダッシュボード | `src/app/(auth)/` `src/app/dashboard/` `src/components/` |
| [Backend](./backend.md) | API、DB、CSVパース | `src/app/api/` `src/lib/db/` `prisma/` `db/` |
| [AI/MCP](./ai-mcp.md) | AI機能、MCP連携 | `src/lib/ai/` `src/app/api/ai/` |
| [Infrastructure](./infrastructure.md) | 環境、デプロイ、コーポレートサイト | `next.config.ts` `.env.example` `src/app/(marketing)/` |

---

## アーキテクチャ概要

```
┌─────────────────────────────────────────────────────────────────┐
│                           Vercel                                 │
│  ┌────────────────┐  ┌────────────────┐  ┌────────────────┐     │
│  │   Next.js App  │  │  API Routes    │  │ Vercel Sandbox │     │
│  │   (Frontend)   │  │  (Backend)     │  │   (AI Agent)   │     │
│  │                │  │                │  │                │     │
│  │ - (auth)/      │  │ - /api/csv/    │  │ - コード隔離実行│     │
│  │ - dashboard/   │  │ - /api/hr/     │  │ - レポート生成 │     │
│  │ - components/  │  │ - /api/ai/     │  │                │     │
│  └────────────────┘  └────────────────┘  └────────────────┘     │
│           │                  │                   │               │
│           └──────────────────┼───────────────────┘               │
│                              │                                   │
│                    ┌─────────▼─────────┐                        │
│                    │   Claude API      │                        │
│                    │ (via provider.ts) │                        │
│                    └───────────────────┘                        │
└─────────────────────────────────────────────────────────────────┘
                               │
                     ┌─────────▼─────────┐
                     │    AWS RDS        │
                     │   PostgreSQL      │
                     │ (Tokyo Region)    │
                     │                   │
                     │ 人事データ保存    │
                     └───────────────────┘
```

---

## 開発フロー

```
1. 企画・設計      → 全エージェント協議
2. DB設計         → Backend Agent
3. API実装        → Backend Agent（csv/, hr/）+ AI/MCP Agent（ai/）
4. フロントエンド  → Frontend Agent
5. AI機能実装     → AI/MCP Agent
6. 環境・デプロイ  → Infrastructure Agent
```

---

## 同時編集禁止ルール

**同一ファイルを複数エージェントで同時編集しない**

各エージェントは担当ディレクトリ外のファイルを勝手に編集しないこと。
編集が必要な場合は、担当エージェントに依頼する。

---

## 共通の禁止事項

- 機密人事データをサードパーティ MCP に送信すること
- `src/lib/ai/provider.ts` を介さずに AI API を直接呼ぶこと
- API キーをコードにハードコードすること
- 複数エージェントによる同一ファイルの同時編集

---

## コミュニケーション規約

### ブランチ戦略
- `main` - 本番
- `staging` - ステージング
- `tm/[id]_英語名` - 機能開発

### コミットメッセージ
```
[タスクID] タイトル 変更内容

Task: taskmanager.test/id=[id]
```

---

## セキュリティ原則

- 人事データ（氏名・給与・評価等）はMCPサーバーに渡さない
- 人事データは `/api/hr/` 経由のみでアクセス
- APIキーはハードコードしない（環境変数使用）
- データは日本国内（AWS東京リージョン）に保存
- 本番DBへの直接変更禁止（マイグレーション経由）
