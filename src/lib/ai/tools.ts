/**
 * AI Tools 定義
 * Claudeのファイル作成機能を模倣した実装
 */

import Anthropic from '@anthropic-ai/sdk'

export type ToolDefinition = Anthropic.Messages.Tool

// 利用可能なツール一覧
export const AI_TOOLS: ToolDefinition[] = [
  {
    name: 'execute_code',
    description: `Pythonコードを実行してファイルを生成します。
サンドボックス環境で安全にコードを実行し、結果やファイルを返します。

利用可能なライブラリ:
- pandas: データ分析
- openpyxl: Excel生成
- matplotlib: グラフ生成
- json, csv: データ処理

ファイル生成時は /output/ ディレクトリに保存してください。
例: /output/report.xlsx, /output/chart.png

【必ずこのツールを使用する場面】
- Excel/CSVファイルの作成
- データ分析・統計計算
- グラフ・チャートの生成
- レポート作成`,
    input_schema: {
      type: 'object' as const,
      properties: {
        code: {
          type: 'string',
          description: '実行するPythonコード',
        },
        description: {
          type: 'string',
          description: '何を実行するかの説明',
        },
      },
      required: ['code', 'description'],
    },
  },
  {
    name: 'generate_html',
    description: `インタラクティブなHTMLダッシュボードを生成します。
TailwindCSSとChart.jsが利用可能です。

【必ずこのツールを使用する場面】
- ダッシュボード作成
- インタラクティブなUI
- リアルタイムチャート
- Webレポート`,
    input_schema: {
      type: 'object' as const,
      properties: {
        html: {
          type: 'string',
          description: '完全なHTMLドキュメント（<!DOCTYPE html>から）',
        },
        title: {
          type: 'string',
          description: 'タイトル',
        },
      },
      required: ['html', 'title'],
    },
  },
  {
    name: 'create_file',
    description: `テキストベースのファイルを生成します。
CSV, JSON, Markdown, テキストファイルに対応。

【必ずこのツールを使用する場面】
- CSVデータのエクスポート
- JSONデータの生成
- レポート文書の作成`,
    input_schema: {
      type: 'object' as const,
      properties: {
        filename: {
          type: 'string',
          description: 'ファイル名（拡張子含む）',
        },
        content: {
          type: 'string',
          description: 'ファイルの内容',
        },
        mimeType: {
          type: 'string',
          description: 'MIMEタイプ',
        },
      },
      required: ['filename', 'content', 'mimeType'],
    },
  },
]

// ツール結果の型
export interface ToolResult {
  type: 'html' | 'file' | 'code_execution' | 'error'
  data: {
    // HTML
    html?: string
    title?: string
    // File
    filename?: string
    content?: string
    mimeType?: string
    base64?: string
    // Code execution
    stdout?: string
    stderr?: string
    files?: Array<{
      filename: string
      base64: string
      mimeType: string
    }>
    // Error
    error?: string
  }
}

// ツール入力をパース
export function parseToolInput(toolName: string, input: Record<string, unknown>): {
  toolName: string
  input: Record<string, unknown>
} {
  return { toolName, input }
}

// HTMLにCDNを注入
export function injectCDNs(html: string): string {
  if (html.includes('tailwindcss') && html.includes('chart.js')) {
    return html
  }

  const cdnLinks = `
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; margin: 0; padding: 20px; }
    </style>
  `

  if (html.includes('</head>')) {
    return html.replace('</head>', `${cdnLinks}</head>`)
  }

  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  ${cdnLinks}
</head>
<body>
  ${html}
</body>
</html>`
}
