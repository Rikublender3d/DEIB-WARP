/**
 * AI Sandbox API
 *
 * AIが生成したコードを隔離環境で実行するエンドポイント
 * 用途: CSVレポート生成、カスタム分析コード実行など
 *
 * POST /api/ai/sandbox
 *
 * @see https://vercel.com/docs/vercel-sandbox
 */

import { NextRequest, NextResponse } from 'next/server'
import { Sandbox } from '@vercel/sandbox'
import type { SandboxExecuteRequest, SandboxExecuteResponse } from '@/lib/ai/types'

// サポートするランタイム
const RUNTIME_MAP = {
  python: 'python3.13',
  javascript: 'node22',
} as const

export async function POST(request: NextRequest) {
  try {
    const body: SandboxExecuteRequest = await request.json()

    // バリデーション
    if (!body.code) {
      return NextResponse.json(
        { error: 'code is required' },
        { status: 400 }
      )
    }

    if (!body.language || !['python', 'javascript'].includes(body.language)) {
      return NextResponse.json(
        { error: 'language must be "python" or "javascript"' },
        { status: 400 }
      )
    }

    const runtime = RUNTIME_MAP[body.language as keyof typeof RUNTIME_MAP]
    const startTime = Date.now()

    // Vercel Sandbox を作成して実行
    const sandbox = await Sandbox.create({
      runtime,
      timeout: body.timeout || 60000, // デフォルト1分
    })

    try {
      let output: string
      const files: Array<{ name: string; content: string }> = []

      // コマンドを決定
      const cmd = body.language === 'python' ? 'python3' : 'node'
      const args = ['-c', body.code]

      // コードを実行
      const result = await sandbox.runCommand(cmd, args)

      // 出力を取得
      const stdout = await result.stdout()
      const stderr = await result.stderr()
      output = stdout + (stderr ? `\n[stderr]: ${stderr}` : '')

      // 終了コードを確認
      if (result.exitCode !== 0) {
        output = `[Exit code: ${result.exitCode}]\n${output}`
      }

      // 生成されたファイルを取得（オプション）
      if (body.collectFiles) {
        try {
          // output ディレクトリからファイルを読み取り
          const outputDir = '/vercel/sandbox/output'
          const content = await sandbox.readFileToBuffer({ path: outputDir })
          if (content) {
            files.push({
              name: 'output',
              content: content.toString('base64'),
            })
          }
        } catch {
          // output ディレクトリが存在しない場合は無視
        }
      }

      const executionTime = Date.now() - startTime

      return NextResponse.json({
        success: true,
        output,
        executionTime,
        files: files.length > 0 ? files : undefined,
      } satisfies SandboxExecuteResponse)
    } finally {
      // サンドボックスを終了
      await sandbox.stop()
    }
  } catch (error) {
    console.error('Sandbox API Error:', error)

    const errorMessage = error instanceof Error ? error.message : 'Unknown error'

    // 認証エラーの場合
    if (errorMessage.includes('OIDC') || errorMessage.includes('authentication')) {
      return NextResponse.json(
        {
          success: false,
          error: 'Sandbox authentication failed. Please ensure VERCEL_OIDC_TOKEN is configured.',
        },
        { status: 401 }
      )
    }

    return NextResponse.json(
      { success: false, error: `Sandbox execution failed: ${errorMessage}` },
      { status: 500 }
    )
  }
}

// GETでAPIの状態を確認できるようにする
export async function GET() {
  return NextResponse.json({
    status: 'ready',
    description: 'AI Sandbox API - Powered by Vercel Sandbox',
    supportedLanguages: ['python', 'javascript'],
    runtimes: RUNTIME_MAP,
    endpoint: '/api/ai/sandbox',
    method: 'POST',
    bodySchema: {
      code: 'string (required) - Code to execute',
      language: '"python" | "javascript" (required)',
      input: 'string (optional) - Input data',
      timeout: 'number (optional) - Timeout in ms',
      collectFiles: 'boolean (optional) - Collect output files from /home/sandbox/output',
    },
  })
}
