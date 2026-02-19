# Claude API接続手順

このドキュメントでは、DEIプラットフォームにClaude APIを接続する手順を説明します。

## 前提条件

- AnthropicのAPIキーが必要です
- Anthropic Console (https://console.anthropic.com/) にアカウントを作成し、APIキーを取得してください

## セットアップ手順

### 1. 環境変数の設定

プロジェクトのルートディレクトリに `.env.local` ファイルを作成し、以下の内容を追加してください：

```env
ANTHROPIC_API_KEY=your_api_key_here
```

**重要**: 
- `.env.local` ファイルはGitにコミットしないでください（既に `.gitignore` に含まれています）
- `your_api_key_here` を実際のAPIキーに置き換えてください

### 2. 依存関係のインストール

すでに `@anthropic-ai/sdk` はインストール済みですが、再インストールが必要な場合は：

```bash
npm install @anthropic-ai/sdk --legacy-peer-deps
```

### 3. 開発サーバーの再起動

環境変数を変更した場合は、開発サーバーを再起動してください：

```bash
npm run dev
```

## 実装された機能

### APIルート

- **場所**: `app/api/chat/route.ts`
- **機能**: Claude APIとの通信を処理
- **モデル**: `claude-3-5-sonnet-20241022`

### システムプロンプト

DEIプラットフォーム専用のシステムプロンプトが設定されており、以下のような役割を持ちます：

- 組織の多様性、公平性、インクルージョンに関する専門的なサポート
- データ駆動型の提案とベストプラクティスの提供
- 具体的な改善策やアクションプランの提案

### クライアント側

- **場所**: `app/ai-agent/page.tsx`
- **機能**: チャットUIとAPI呼び出しの実装
- エラーハンドリングとローディング状態の管理を含む

## 使用方法

1. ブラウザで `/ai-agent` ページにアクセス
2. チャット入力欄に質問を入力
3. Enterキーを押すか送信ボタンをクリック
4. Claude APIからの応答が表示されます

## トラブルシューティング

### APIキーが認識されない

- `.env.local` ファイルがプロジェクトルートにあることを確認
- 環境変数名が `ANTHROPIC_API_KEY` であることを確認
- 開発サーバーを再起動

### API呼び出しエラー

- ブラウザの開発者ツールのコンソールを確認
- サーバーログを確認（ターミナル出力）
- APIキーが有効であることを確認

### レスポンスが遅い

- Claude APIの利用状況によっては応答時間が変動します
- `max_tokens` の設定を調整することで応答時間を短縮できます（`app/api/chat/route.ts` を編集）

## カスタマイズ

### モデルの変更

`app/api/chat/route.ts` の `model` パラメータを変更：

```typescript
model: "claude-3-opus-20240229", // より高性能だが高価
model: "claude-3-haiku-20240307", // より高速で低コスト
```

### システムプロンプトのカスタマイズ

`app/api/chat/route.ts` の `SYSTEM_PROMPT` 定数を編集して、AIエージェントの振る舞いをカスタマイズできます。

### 応答の最大長を変更

`app/api/chat/route.ts` の `max_tokens` パラメータを変更：

```typescript
max_tokens: 2048, // より長い応答を許可
```

## セキュリティに関する注意事項

- APIキーは絶対に公開リポジトリにコミットしないでください
- 本番環境では環境変数管理サービス（Vercel、AWS Secrets Managerなど）を使用してください
- APIキーの使用量を監視し、予期しないコストが発生しないようにしてください

