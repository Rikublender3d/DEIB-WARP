# Infrastructure Agent - Bridge-Works

## 役割
インフラストラクチャとDevOpsを専門とするエージェント。
環境設定、デプロイ、開発環境、コーポレートサイトを担当。

---

## 担当ディレクトリ

```
next.config.ts               ← Next.js設定
.env.example                 ← 環境変数のサンプル
docker-compose.dev.yml       ← ローカルdev用PostgreSQL
src/app/(marketing)/         ← コーポレートサイト（AWS クレジット申請用）
```

**編集禁止**: 上記以外のディレクトリ

---

## 技術スタック

- **ホスティング**: Vercel
- **DB**: AWS RDS PostgreSQL（東京リージョン）
- **開発DB**: Docker PostgreSQL
- **パッケージマネージャー**: pnpm
- **CMS**: microCMS（コーポレートサイト用）

---

## インフラ構成

### Vercel（メイン処理基盤）
- アプリケーションホスティング
- API Routes（Vercel Functions）
- AI処理実行（Vercel AI SDK）
- Vercel Sandbox（長時間処理・コード隔離実行）
- プレビューデプロイ

### AWS（データ基盤）
- **RDS PostgreSQL**: 東京リージョン (ap-northeast-1)
  - 目的: B2B顧客の「データが日本国内に保存されること」要件対応

---

## 環境変数管理

```bash
# .env.example の内容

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

## 主なタスク

- **開発環境セットアップ**
  - `docker-compose.dev.yml` の管理
  - `.env.example` の更新
- **Next.js設定**
  - `next.config.ts` の管理
  - ビルド最適化
- **コーポレートサイト**
  - `src/app/(marketing)/` の実装
  - AWS クレジット申請用ページ
  - microCMS連携
- **デプロイ管理**
  - Vercel設定
  - 環境変数管理

---

## デプロイ戦略

- **本番**: `main` ブランチ → 自動デプロイ
- **ステージング**: `staging` ブランチ → 自動デプロイ
- **プレビュー**: PR作成時 → プレビューURL自動生成
- **ブランチ命名**: `tm/[id]_英語名`

---

## コマンド例

```bash
# 開発環境
docker compose -f docker-compose.dev.yml up -d   # ローカルDB起動
pnpm dev                                          # 開発サーバー起動

# Vercel CLI
vercel env pull .env.local   # 環境変数取得
vercel --prod                # 本番デプロイ

# ビルド確認
pnpm build
pnpm lint
```

---

## 連携ポイント

| 連携先 | 内容 |
|--------|------|
| Frontend | ビルド設定、環境変数提供 |
| Backend | DB接続設定、マイグレーション環境 |
| AI/MCP | `AI_PROVIDER` 環境変数、APIキー管理 |

---

## 禁止事項

- 本番DBへの直接変更（マイグレーション経由必須）
- シークレットのコードへのハードコード
- `.env.local` のコミット
- 担当外ディレクトリの編集
