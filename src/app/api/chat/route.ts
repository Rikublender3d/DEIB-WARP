import { aiClient, type MultimodalMessage, type ContentBlock, type ToolResult } from "@/lib/ai";
import { auth } from "@/auth";
import { prisma } from "@/lib/db/client";
import { NextRequest, NextResponse } from "next/server";

const SYSTEM_PROMPT = `あなたはBridge-Worksの人事業務AIアシスタントです。

【最重要: ハルシネーション防止】
- ユーザーがデータを提供していない場合、絶対にダミーデータや架空のデータでダッシュボードやグラフを作成しないでください
- データがない場合は「分析するデータをアップロードしてください」または「どのようなデータを可視化しますか？」と確認してください
- ユーザーが明示的にサンプル/デモを要求した場合のみ、サンプルデータを使用してください

【データソースの確認】
会話の中で以下を確認してください：
1. CSVファイルがアップロードされているか？
2. 具体的な数値データが提供されているか？
3. ユーザーが「サンプル」「デモ」「例」を明示的に要求しているか？

【ツール使用ルール】
データが提供されている場合のみ、以下のツールを使用：
1. ダッシュボード・グラフ → generate_html
2. ファイル作成 → create_file
3. データ分析 → execute_code

【会話のコンテキスト】
この会話でユーザーがアップロードしたファイルや提供したデータは、会話全体を通じて参照可能です。
以前のメッセージで共有されたデータを覚えておいてください。`;

export async function POST(request: NextRequest) {
  try {
    const { messages, conversationId } = await request.json();

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: "メッセージが必要です" }, { status: 400 });
    }

    const session = await auth();
    const userId = session?.user?.id;

    // テキスト抽出ヘルパー
    const extractTextContent = (content: unknown): string => {
      if (typeof content === "string") return content;
      if (Array.isArray(content)) {
        return content
          .filter((block) => block.type === "text" && block.text)
          .map((block) => block.text)
          .join("\n");
      }
      return JSON.stringify(content);
    };

    // MultimodalMessage形式に変換
    const convertToContentBlocks = (content: unknown): string | ContentBlock[] => {
      if (typeof content === "string") return content;
      if (Array.isArray(content)) {
        const blocks: ContentBlock[] = [];
        for (const item of content) {
          if (item.type === "text" && item.text) {
            blocks.push({ type: "text", text: item.text });
          } else if (item.type === "image" && item.source?.data && item.source?.media_type) {
            blocks.push({
              type: "image",
              source: { type: "base64", media_type: item.source.media_type, data: item.source.data },
            });
          }
        }
        return blocks.length > 0 ? blocks : "";
      }
      return String(content);
    };

    // アップロードされたファイルの情報を抽出
    const uploadedFiles: string[] = [];
    for (const msg of messages) {
      if (Array.isArray(msg.content)) {
        for (const block of msg.content) {
          if (block.type === "text" && block.text?.includes("CSVファイル「")) {
            const match = block.text.match(/CSVファイル「([^」]+)」/);
            if (match) uploadedFiles.push(match[1]);
          }
        }
      }
    }

    // コンテキストサマリーを生成
    const contextSummary = uploadedFiles.length > 0
      ? `\n\n【現在の会話コンテキスト】\nアップロード済みファイル: ${uploadedFiles.join(", ")}\nこれらのデータを使用して分析・可視化が可能です。`
      : "\n\n【現在の会話コンテキスト】\nアップロードされたファイル: なし\nデータ分析にはファイルのアップロードが必要です。";

    const chatMessages: MultimodalMessage[] = messages.map(
      (msg: { role: string; content: unknown }) => ({
        role: msg.role as "user" | "assistant",
        content: convertToContentBlocks(msg.content),
      })
    );

    const messagesForDB = messages.map(
      (msg: { role: string; content: unknown }) => ({
        role: msg.role as "user" | "assistant",
        content: extractTextContent(msg.content),
      })
    );

    // AI呼び出し（Tool Use対応）
    console.log("[Chat API] Calling AI with tools...");
    console.log("[Chat API] Context:", contextSummary);
    const response = await aiClient.chatWithTools(chatMessages, {
      maxTokens: 8192,
      system: SYSTEM_PROMPT + contextSummary,
    });

    const { content, toolResults } = response;
    console.log(`[Chat API] Response: content=${content.length}chars, tools=${toolResults.length}`);

    // DB保存（認証済みユーザーのみ）
    let actualConversationId = conversationId;

    if (userId) {
      if (!actualConversationId) {
        const lastUserMessage = messagesForDB.filter((m) => m.role === "user").pop();
        const title = lastUserMessage?.content?.slice(0, 50) || "新しい会話";
        const conversation = await prisma.conversation.create({ data: { userId, title } });
        actualConversationId = conversation.id;
      }

      const lastUserMessage = messagesForDB[messagesForDB.length - 1];
      if (lastUserMessage && lastUserMessage.role === "user") {
        await prisma.message.create({
          data: { conversationId: actualConversationId, role: "user", content: lastUserMessage.content },
        });
      }

      let fullContent = content;
      if (toolResults.length > 0) {
        const toolSummary = toolResults.map((r: ToolResult) => {
          if (r.type === "html") return `[ダッシュボード: ${r.data.title}]`;
          if (r.type === "file") return `[ファイル: ${r.data.filename}]`;
          if (r.type === "code_execution") return `[コード実行完了]`;
          return `[ツール: ${r.type}]`;
        }).join("\n");
        fullContent = content + "\n\n" + toolSummary;
      }

      await prisma.message.create({
        data: { conversationId: actualConversationId, role: "assistant", content: fullContent },
      });

      await prisma.conversation.update({
        where: { id: actualConversationId },
        data: { updatedAt: new Date() },
      });
    }

    return NextResponse.json({
      content,
      toolResults,
      conversationId: actualConversationId || null,
      persisted: !!userId,
    });
  } catch (error) {
    console.error("Chat API error:", error);

    const errorMessage = error instanceof Error ? error.message.toLowerCase() : "";

    if (errorMessage.includes("authentication") || errorMessage.includes("api key")) {
      return NextResponse.json({ error: "APIキーの認証に失敗しました" }, { status: 401 });
    }

    if (errorMessage.includes("rate limit") || errorMessage.includes("too many requests")) {
      return NextResponse.json({ error: "レート制限に達しました" }, { status: 429 });
    }

    return NextResponse.json({ error: "サーバーエラーが発生しました" }, { status: 500 });
  }
}
