/**
 * Tool Executor - ツールの実際の実行を担当
 */

import { type ToolResult, injectCDNs } from './tools'
import { Sandbox } from '@vercel/sandbox'

// Pythonコードを実際に実行
async function executePythonCode(code: string): Promise<{
  stdout: string
  stderr: string
  files: Array<{ filename: string; base64: string; mimeType: string }>
}> {
  console.log('[Tool Executor] Python code execution requested')
  console.log('[Tool Executor] Code length:', code.length)

  try {
    // Vercel Sandboxを作成
    const sandbox = await Sandbox.create({
      runtime: 'python3.13',
      timeout: 120000, // 2分タイムアウト
    })

    try {
      // 必要なパッケージをインストール
      console.log('[Tool Executor] Installing packages...')
      await sandbox.runCommand('pip', ['install', 'pandas', 'openpyxl', 'matplotlib', '-q'])

      // /output ディレクトリを作成
      await sandbox.runCommand('mkdir', ['-p', '/output'])

      // コードをファイルに書き込んで実行
      const codeWithImports = `
import sys
import os
os.makedirs('/output', exist_ok=True)
${code}
`
      // コードを一時ファイルに保存して実行
      const result = await sandbox.runCommand('python3', ['-c', codeWithImports])

      const stdout = await result.stdout()
      const stderr = await result.stderr()

      console.log('[Tool Executor] stdout:', stdout.substring(0, 500))
      if (stderr) console.log('[Tool Executor] stderr:', stderr.substring(0, 500))

      // 生成されたファイルを収集
      const files: Array<{ filename: string; base64: string; mimeType: string }> = []

      try {
        // /output ディレクトリのファイルをリスト
        const lsResult = await sandbox.runCommand('ls', ['-la', '/output'])
        const lsOutput = await lsResult.stdout()
        console.log('[Tool Executor] /output contents:', lsOutput)

        // ファイル名を抽出
        const lines = lsOutput.split('\n').filter(line => !line.startsWith('total') && line.trim())
        for (const line of lines) {
          const parts = line.split(/\s+/)
          const filename = parts[parts.length - 1]
          if (filename && filename !== '.' && filename !== '..') {
            try {
              const content = await sandbox.readFileToBuffer({ path: `/output/${filename}` })
              if (content) {
                files.push({
                  filename,
                  base64: content.toString('base64'),
                  mimeType: getMimeTypeFromFilename(filename),
                })
                console.log(`[Tool Executor] Collected file: ${filename}`)
              }
            } catch (e) {
              console.log(`[Tool Executor] Could not read file: ${filename}`, e)
            }
          }
        }
      } catch (e) {
        console.log('[Tool Executor] Could not list /output directory', e)
      }

      return {
        stdout: stdout || '実行完了',
        stderr: stderr || '',
        files,
      }
    } finally {
      await sandbox.stop()
    }
  } catch (error) {
    console.error('[Tool Executor] Sandbox error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'

    // フォールバック: Sandboxが使えない場合
    if (errorMessage.includes('OIDC') || errorMessage.includes('authentication') || errorMessage.includes('Sandbox')) {
      console.log('[Tool Executor] Falling back to simulation mode')
      return {
        stdout: `注: Vercel Sandbox環境が利用できないため、コード実行をスキップしました。\n\n代わりにgenerate_htmlツールでグラフを生成するか、create_fileツールでデータファイルを生成してください。`,
        stderr: '',
        files: [],
      }
    }

    return {
      stdout: '',
      stderr: `実行エラー: ${errorMessage}`,
      files: [],
    }
  }
}

// ファイル名からMIMEタイプを取得
function getMimeTypeFromFilename(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase()
  const mimeTypes: Record<string, string> = {
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    xls: 'application/vnd.ms-excel',
    csv: 'text/csv',
    pdf: 'application/pdf',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    json: 'application/json',
    txt: 'text/plain',
    md: 'text/markdown',
    html: 'text/html',
  }
  return mimeTypes[ext || ''] || 'application/octet-stream'
}


/**
 * ツールを実行して結果を返す
 */
export async function executeToolCall(
  toolName: string,
  input: Record<string, unknown>
): Promise<ToolResult> {
  console.log(`[Tool Executor] Executing tool: ${toolName}`)

  switch (toolName) {
    case 'execute_code': {
      const code = input.code as string
      const description = input.description as string

      console.log(`[Tool Executor] Executing Python code: ${description}`)

      const result = await executePythonCode(code)

      return {
        type: 'code_execution',
        data: {
          stdout: result.stdout,
          stderr: result.stderr,
          files: result.files.map((f) => ({
            ...f,
            mimeType: f.mimeType || getMimeTypeFromFilename(f.filename),
          })),
        },
      }
    }

    case 'generate_html': {
      const html = input.html as string
      const title = input.title as string

      console.log(`[Tool Executor] Generating HTML: ${title}`)

      return {
        type: 'html',
        data: {
          html: injectCDNs(html),
          title,
        },
      }
    }

    case 'create_file': {
      const filename = input.filename as string
      const content = input.content as string
      const mimeType = input.mimeType as string

      console.log(`[Tool Executor] Creating file: ${filename}`)

      // テキストをBase64にエンコード
      const base64 = Buffer.from(content, 'utf-8').toString('base64')

      return {
        type: 'file',
        data: {
          filename,
          content,
          mimeType,
          base64,
        },
      }
    }

    default:
      return {
        type: 'error',
        data: {
          error: `Unknown tool: ${toolName}`,
        },
      }
  }
}
