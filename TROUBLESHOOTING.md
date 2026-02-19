# トラブルシューティングガイド

## Claude API接続エラー

### 1. 開発サーバーの再起動

環境変数（`.env.local`）を変更した場合は、**必ず開発サーバーを再起動**してください。

```bash
# サーバーを停止（Ctrl + C）
# その後、再起動
npm run dev
```

### 2. エラーメッセージの確認

#### ブラウザのコンソール
1. ブラウザの開発者ツールを開く（F12 または Cmd+Option+I）
2. 「Console」タブでエラーメッセージを確認
3. 「Network」タブで `/api/chat` のリクエストを確認
   - ステータスコードを確認（500, 401, 429など）
   - レスポンスの詳細を確認

#### サーバーのターミナル
Next.jsの開発サーバーを実行しているターミナルで、以下のようなエラーメッセージを確認：
- `ANTHROPIC_API_KEY is not set` → APIキーが読み込まれていない
- `api_key` 関連のエラー → APIキーが無効
- `rate_limit` 関連のエラー → レート制限に達している

### 3. よくある問題と解決方法

#### 問題: "APIキーが設定されていません"
**解決方法:**
1. `.env.local` ファイルがプロジェクトのルートディレクトリにあることを確認
2. ファイルの中身を確認：
   ```bash
   cat .env.local
   ```
   以下の形式であることを確認：
   ```
   ANTHROPIC_API_KEY=sk-ant-api03-...
   ```
3. スペースや余分な文字がないことを確認
4. 開発サーバーを再起動

#### 問題: "APIキーが無効です"
**解決方法:**
1. Anthropic Console (https://console.anthropic.com/) でAPIキーが有効か確認
2. APIキーが正しくコピーされているか確認（前後のスペースを削除）
3. 新しいAPIキーを生成して試す

#### 問題: "レート制限に達しました"
**解決方法:**
- Anthropicの無料プランでは使用量に制限があります
- しばらく待ってから再試行
- Anthropic Consoleで使用量を確認

#### 問題: "予期しないエラー"
**解決方法:**
1. サーバーのターミナルログを確認（詳細なエラー情報が表示されます）
2. `.env.local` ファイルの内容を再確認
3. `node_modules` を削除して再インストール：
   ```bash
   rm -rf node_modules
   npm install --legacy-peer-deps
   ```

### 4. デバッグ方法

#### APIキーの確認（テスト用）
一時的にAPIルートにログを追加して、環境変数が読み込まれているか確認：

`app/api/chat/route.ts` の最初に追加：
```typescript
console.log("API Key exists:", !!process.env.ANTHROPIC_API_KEY)
console.log("API Key length:", process.env.ANTHROPIC_API_KEY?.length || 0)
```

**注意**: 本番環境では削除してください。

### 5. 次のステップ

問題が解決しない場合：
1. サーバーのターミナルログ全体を確認
2. ブラウザのネットワークタブで `/api/chat` のレスポンス本文を確認
3. `.env.local` ファイルの内容を再確認
4. Anthropic ConsoleでAPIキーの状態を確認

