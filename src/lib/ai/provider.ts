/**
 * AI Provider 抽象化レイヤー
 *
 * CLAUDE.md ルール: AI呼び出しは必ずこのファイル経由で行う
 */

import Anthropic from '@anthropic-ai/sdk'
import { AI_TOOLS, type ToolResult } from './tools'
import { executeToolCall } from './tool-executor'

type AIProvider = 'anthropic' | 'bedrock' | 'vertex'

const provider = (process.env.AI_PROVIDER || 'anthropic') as AIProvider

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export type ContentBlock =
  | { type: 'text'; text: string }
  | { type: 'image'; source: { type: 'base64'; media_type: string; data: string } }

export interface MultimodalMessage {
  role: 'user' | 'assistant'
  content: string | ContentBlock[]
}

export interface ChatOptions {
  model?: string
  maxTokens?: number
  system?: string
  tools?: boolean
}

export interface ChatWithToolsResponse {
  content: string
  toolResults: ToolResult[]
}

export interface FileUploadResult {
  id: string
  filename: string
  mimeType: string
  sizeBytes: number
}

interface ProcessedFile extends FileUploadResult {
  base64Data: string
}

export type SupportedFileType = 'csv' | 'pdf' | 'image'

export function detectFileType(mimeType: string): SupportedFileType | null {
  if (mimeType === 'text/csv' || mimeType === 'application/csv') return 'csv'
  if (mimeType === 'application/pdf') return 'pdf'
  if (mimeType.startsWith('image/')) return 'image'
  return null
}

const SYSTEM_PROMPT = `あなたはBridge-Worksの人事業務AIアシスタントです。

【重要: ツールの積極的な使用】
ユーザーが以下を求めた場合、必ず対応するツールを使用してください：

1. ダッシュボード・グラフ・チャート・UI → generate_html を使用
2. Excel・CSV・データファイル作成 → execute_code または create_file を使用
3. データ分析・統計 → execute_code を使用
4. レポート作成 → generate_html または create_file を使用

テキストで説明するだけでは不十分です。必ずツールを呼び出して実際に生成してください。

【generate_html使用時】
- 完全なHTMLドキュメントを生成
- TailwindCSSでモダンなデザイン
- Chart.jsでインタラクティブなグラフ
- 日本語UI

【execute_code使用時】
- Python 3でコードを書く
- ファイル出力は /output/ ディレクトリへ
- pandas, openpyxl, matplotlib が利用可能`

export const aiClient = {
  async processFile(file: File | Blob, filename: string, mimeType: string): Promise<ProcessedFile> {
    const arrayBuffer = await (file as Blob).arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    const base64Data = buffer.toString('base64')
    const id = `file_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`
    return { id, filename, mimeType, sizeBytes: buffer.byteLength, base64Data }
  },

  async uploadFile(file: File | Blob, filename: string, mimeType: string): Promise<FileUploadResult> {
    const result = await this.processFile(file, filename, mimeType)
    return { id: result.id, filename: result.filename, mimeType: result.mimeType, sizeBytes: result.sizeBytes }
  },

  async chat(messages: ChatMessage[], options: ChatOptions = {}): Promise<string> {
    const { model = 'claude-sonnet-4-20250514', maxTokens = 2048, system = SYSTEM_PROMPT } = options

    if (provider === 'anthropic') {
      const response = await anthropic.messages.create({
        model,
        max_tokens: maxTokens,
        system,
        messages: messages.map((msg) => ({ role: msg.role, content: msg.content })),
      })
      const textBlock = response.content.find((block) => block.type === 'text')
      return textBlock?.type === 'text' ? textBlock.text : ''
    }

    throw new Error(`Provider "${provider}" is not yet implemented`)
  },

  /**
   * Tool Use対応チャット
   */
  async chatWithTools(
    messages: MultimodalMessage[],
    options: ChatOptions = {}
  ): Promise<ChatWithToolsResponse> {
    const { model = 'claude-sonnet-4-20250514', maxTokens = 8192, system = SYSTEM_PROMPT } = options

    if (provider !== 'anthropic') {
      throw new Error(`Provider "${provider}" is not yet implemented for tool use`)
    }

    // メッセージ変換
    const convertToApiMessages = (msgs: MultimodalMessage[]): Anthropic.Messages.MessageParam[] => {
      return msgs.map((msg) => ({
        role: msg.role,
        content: typeof msg.content === 'string'
          ? msg.content
          : msg.content.map((block) => {
              if (block.type === 'text') return { type: 'text' as const, text: block.text }
              if (block.type === 'image') {
                return {
                  type: 'image' as const,
                  source: {
                    type: 'base64' as const,
                    media_type: block.source.media_type as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp',
                    data: block.source.data,
                  },
                }
              }
              return { type: 'text' as const, text: '' }
            }),
      }))
    }

    let apiMessages = convertToApiMessages(messages)
    const allToolResults: ToolResult[] = []
    let finalTextContent = ''

    // Tool Useループ（最大5回）
    for (let iteration = 0; iteration < 5; iteration++) {
      console.log(`[AI] Iteration ${iteration + 1}`)

      const response = await anthropic.messages.create({
        model,
        max_tokens: maxTokens,
        system,
        tools: AI_TOOLS,
        messages: apiMessages,
      })

      console.log(`[AI] stop_reason: ${response.stop_reason}, blocks: ${response.content.length}`)

      // ツール呼び出しを収集
      const toolCalls: Array<{ id: string; name: string; input: Record<string, unknown> }> = []

      for (const block of response.content) {
        if (block.type === 'text') {
          finalTextContent += block.text
        } else if (block.type === 'tool_use') {
          console.log(`[AI] Tool call: ${block.name}`)
          toolCalls.push({
            id: block.id,
            name: block.name,
            input: block.input as Record<string, unknown>,
          })
        }
      }

      // ツール呼び出しがなければ終了
      if (toolCalls.length === 0) {
        console.log('[AI] No tool calls, finishing')
        break
      }

      // ツールを実行
      const toolResultsForApi: Anthropic.Messages.ToolResultBlockParam[] = []

      for (const call of toolCalls) {
        console.log(`[AI] Executing: ${call.name}`)
        const result = await executeToolCall(call.name, call.input)
        allToolResults.push(result)

        // APIに返すtool_result
        toolResultsForApi.push({
          type: 'tool_result',
          tool_use_id: call.id,
          content: JSON.stringify({
            success: result.type !== 'error',
            type: result.type,
            message: result.type === 'html'
              ? `HTMLダッシュボード「${result.data.title}」を生成しました`
              : result.type === 'file'
              ? `ファイル「${result.data.filename}」を生成しました`
              : result.type === 'code_execution'
              ? `コード実行完了。出力: ${result.data.stdout?.substring(0, 200) || '(なし)'}`
              : result.data.error || '処理完了',
          }),
        })
      }

      // 会話を継続
      apiMessages = [
        ...apiMessages,
        { role: 'assistant' as const, content: response.content as Anthropic.Messages.ContentBlockParam[] },
        { role: 'user' as const, content: toolResultsForApi },
      ]

      // 終了条件
      if (response.stop_reason === 'end_turn') {
        break
      }
    }

    console.log(`[AI] Final: text=${finalTextContent.length}chars, tools=${allToolResults.length}`)

    return {
      content: finalTextContent,
      toolResults: allToolResults,
    }
  },

  async *chatStream(messages: ChatMessage[], options: ChatOptions = {}): AsyncGenerator<string> {
    const { model = 'claude-sonnet-4-20250514', maxTokens = 2048, system = SYSTEM_PROMPT } = options

    if (provider === 'anthropic') {
      const stream = anthropic.messages.stream({
        model,
        max_tokens: maxTokens,
        system,
        messages: messages.map((msg) => ({ role: msg.role, content: msg.content })),
      })

      for await (const event of stream) {
        if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
          yield event.delta.text
        }
      }
      return
    }

    throw new Error(`Provider "${provider}" is not yet implemented`)
  },
}

export default aiClient
