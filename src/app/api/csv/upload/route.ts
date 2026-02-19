import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'

// CSVパーサー（シンプルな実装）
function parseCSV(text: string): { headers: string[]; rows: Record<string, string>[] } {
  const lines = text.trim().split('\n')
  if (lines.length === 0) {
    return { headers: [], rows: [] }
  }

  // ヘッダー行をパース
  const headers = parseCSVLine(lines[0])

  // データ行をパース
  const rows = lines.slice(1).map((line) => {
    const values = parseCSVLine(line)
    const row: Record<string, string> = {}
    headers.forEach((header, index) => {
      row[header] = values[index] || ''
    })
    return row
  })

  return { headers, rows }
}

// CSV行をパース（カンマ区切り、クォート対応）
function parseCSVLine(line: string): string[] {
  const result: string[] = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const char = line[i]

    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim())
      current = ''
    } else {
      current += char
    }
  }

  result.push(current.trim())
  return result
}

// Shift-JIS を UTF-8 に変換
async function decodeFile(buffer: ArrayBuffer): Promise<string> {
  // まず UTF-8 として試す
  const utf8Text = new TextDecoder('utf-8').decode(buffer)
  
  // BOM または日本語文字化けチェック
  if (!utf8Text.includes('�')) {
    return utf8Text
  }

  // Shift-JIS として再試行
  try {
    return new TextDecoder('shift-jis').decode(buffer)
  } catch {
    return utf8Text
  }
}

export async function POST(request: NextRequest) {
  try {
    // TODO: 認証からorganizationIdを取得
    const organizationId = request.headers.get('x-organization-id') || 'temp-org'

    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const type = formData.get('type') as string | null

    if (!file) {
      return NextResponse.json(
        { error: 'ファイルが提供されていません' },
        { status: 400 }
      )
    }

    // ファイルサイズチェック（10MB制限）
    const maxSize = 10 * 1024 * 1024
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'ファイルサイズが大きすぎます。最大10MBまでアップロードできます。' },
        { status: 413 }
      )
    }

    // CSVファイルかチェック
    if (!file.name.endsWith('.csv')) {
      return NextResponse.json(
        { error: 'CSVファイルのみアップロード可能です' },
        { status: 400 }
      )
    }

    // ファイルを読み込み・パース
    const buffer = await file.arrayBuffer()
    const text = await decodeFile(buffer)
    const { headers, rows } = parseCSV(text)

    if (rows.length === 0) {
      return NextResponse.json(
        { error: 'CSVファイルにデータがありません' },
        { status: 400 }
      )
    }

    // DBに保存
    const hrData = await prisma.hRData.create({
      data: {
        organizationId,
        type: type || 'unknown',
        fileName: file.name,
        data: { headers, rows },
      },
    })

    return NextResponse.json({
      id: hrData.id,
      fileName: hrData.fileName,
      type: hrData.type,
      rowCount: rows.length,
      headers,
      preview: rows.slice(0, 5), // プレビュー用に最初の5行
    })
  } catch (error) {
    console.error('CSV upload error:', error)
    return NextResponse.json(
      {
        error: 'CSVのアップロード中にエラーが発生しました',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
