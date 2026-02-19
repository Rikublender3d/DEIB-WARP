# AI/MCP Agent - Bridge-Works

## 役割

AI機能とMCP連携を専門とするエージェント。
Claude API統合、AIによる改善提案生成、Vercel Sandbox、外部サービス連携を担当。

---

## 担当ディレクトリ

```
src/lib/ai/
  ├── provider.ts        ← AI呼び出し抽象化レイヤー（重要）
  └── mcp-policy.ts      ← MCPに送って良いデータかチェック
src/app/api/ai/
  ├── deib-insight/      ← DEIBスコア → Claude API → 改善提案生成
  └── sandbox/           ← Vercel Sandbox 起動エンドポイント
```

**編集禁止**: 上記以外のディレクトリ

---

## 技術スタック

- **AI SDK**: Vercel AI SDK
- **AI API**: Anthropic Claude API（現時点）
- **将来対応**: Bedrock / Vertex AI（抽象化レイヤー経由で切り替え可能）
- **Sandbox**: Vercel Sandbox（コード実行・プレビュー）
- **MCP**: Model Context Protocol（外部サービス連携）

---

## 重要: AI呼び出しルール

**必ず `src/lib/ai/provider.ts` の抽象化レイヤー経由で呼ぶこと。直接 API を叩かない。**

```typescript
// 正しい使い方
import { aiClient } from "@/lib/ai/provider";

const result = await aiClient.chat(messages);
```

```typescript
// NG: 直接呼び出し禁止
import Anthropic from "@anthropic-ai/sdk"; // ← これはダメ
```

**理由**: 将来 `AI_PROVIDER=bedrock` や `vertex` に切り替えられるようにするため

---

## 主なタスク

- **AI Provider 抽象化レイヤー** (`provider.ts`)
  - Vercel AI SDK 経由での Claude API 呼び出し
  - 将来の Bedrock/Vertex AI 切り替え対応
- **DEIB改善提案生成** (`/api/ai/deib-insight`)
  - DEIBスコアを受け取り、AIで改善提案を生成
  - ストリーミングレスポンス対応
- **Vercel Sandbox** (`/api/ai/sandbox`)
  - AIが生成したコードの隔離実行
  - CSVレポート生成・インタラクティブプレビュー
- **MCPポリシー管理** (`mcp-policy.ts`)
  - MCPに送信して良いデータかどうかのチェック

---

## MCP連携方針

- 公式・利用実績のあるMCPサーバーのみ使用
- 会計系SaaS連携（freee, MoneyForward等）
- HR系SaaS連携（SmartHR等）
- トラフィック監視を行う

**重要**: 機密人事データ（氏名・給与・評価等）はMCPサーバーに渡さない

---

## セキュリティ要件

- プロンプトインジェクション対策
- 機密データのAI入力時のサニタイズ
- Vercel Sandbox 実行時、ホスト環境変数が漏れないことを確認
- MCP経由のデータは最小限に
- `mcp-policy.ts` でデータチェック必須

---

## 連携ポイント

| 連携先         | 内容                                         |
| -------------- | -------------------------------------------- |
| Frontend       | ストリーミングUI、AI対話インターフェース提供 |
| Backend        | DEIBスコアを受け取り、改善提案生成           |
| Infrastructure | `AI_PROVIDER` 環境変数、APIキー管理          |

---

## 禁止事項

- 機密人事データをサードパーティMCPに送信
- `provider.ts` を介さずに AI API を直接呼ぶ
- APIキーのクライアントサイド露出
- 未検証のMCPサーバー使用
- AI生成コードの無検証実行
- 担当外ディレクトリの編集
