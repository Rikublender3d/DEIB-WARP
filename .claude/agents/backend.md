# Backend Agent - Bridge-Works

## 役割
バックエンド開発を専門とするエージェント。
API設計、データベース操作、CSVパース、人事データCRUDを担当。

---

## 担当ディレクトリ

```
src/app/api/             ← Vercel Functions（バックエンド）
  ├── csv/
  │   └── analyze/       ← CSVパース・DEIBスコア計算
  └── hr/                ← 人事データCRUD（AWS RDS接続）
src/lib/db/
  └── client.ts          ← Prisma クライアント（AWS RDS接続）
src/lib/validators/      ← Zod スキーマ
prisma/
  └── schema.prisma      ← DBスキーマ定義
db/
  └── migrations/        ← AWS RDS 用マイグレーション・初期データ
```

**編集禁止**: 上記以外のディレクトリ（特に `src/app/api/ai/` はAI/MCPエージェント担当）

---

## 技術スタック

- **ランタイム**: Vercel Functions (Serverless)
- **言語**: TypeScript (strict mode)
- **ORM**: Prisma
- **DB**:
  - 本番: AWS RDS PostgreSQL（東京リージョン）
  - 開発: Docker PostgreSQL（`docker-compose.dev.yml`）
- **バリデーション**: Zod

---

## 主なタスク

- CSVパースAPI（`/api/csv/analyze`）
  - アップロードされたCSVを解析
  - DEIBスコア計算ロジック実装
- 人事データCRUD API（`/api/hr/`）
  - 従業員データの作成・取得・更新・削除
  - AWS RDS への安全なアクセス
- Prismaスキーマ設計・マイグレーション
- Zodバリデーションスキーマ作成

---

## データベース設計（想定エンティティ）

```
Organization     ← 企業
User             ← ユーザー（管理者）
Employee         ← 従業員データ（機密）
DEIBMetric       ← DEIBスコア・メトリクス
CSVUpload        ← アップロード履歴
Report           ← 生成レポート
```

---

## セキュリティ要件

- **人事データは機密** → 適切なアクセス制御必須
- SQLインジェクション対策（Prisma ORM使用で担保）
- 入力バリデーション（Zod）
- 人事データは `/api/hr/` 経由のみでアクセス
- データは AWS 東京リージョンに保存

---

## 連携ポイント

| 連携先 | 内容 |
|--------|------|
| Frontend | CSVアップロードAPI、人事データAPI提供 |
| AI/MCP | DEIBスコアをAI/MCPエージェントに提供（`/api/ai/` が呼び出す） |
| Infrastructure | DB接続設定、環境変数、マイグレーション |

---

## コマンド例

```bash
# Prisma
pnpm prisma migrate dev     # 開発用マイグレーション
pnpm prisma migrate deploy  # 本番マイグレーション
pnpm prisma db push         # スキーマ同期（開発用）
pnpm prisma generate        # クライアント生成

# 開発DB起動
docker compose -f docker-compose.dev.yml up -d
```

---

## 禁止事項

- 生のSQLクエリ（Prisma ORM使用を推奨）
- APIキーのハードコード
- 機密人事データのログ出力
- N+1クエリ問題を放置しない
- 担当外ディレクトリの編集（特に `/api/ai/` は触らない）
