/**
 * ファイルアップロードAPI
 *
 * CLAUDE.md ルール: AI呼び出しは aiClient 経由で行う
 * 対応ファイル: CSV, PDF, 画像（PNG, JPG, GIF, WebP）
 */

import { NextRequest, NextResponse } from 'next/server'
import { aiClient, detectFileType, type FileUploadResult } from '@/lib/ai/provider'
import { prisma } from '@/lib/db/client'

// 許可されるMIMEタイプ
const ALLOWED_MIME_TYPES = [
  // CSV
  'text/csv',
  'application/csv',
  // PDF
  'application/pdf',
  // 画像
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
]

// ファイルサイズ制限 (10MB)
const MAX_FILE_SIZE = 10 * 1024 * 1024

export interface UploadResponse {
  id: string
  externalId: string
  filename: string
  mimeType: string
  fileType: string
  sizeBytes: number
  status: string
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const userId = formData.get('userId') as string | null

    if (!file) {
      return NextResponse.json(
        { error: 'ファイルが必要です' },
        { status: 400 }
      )
    }

    // MIMEタイプチェック
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return NextResponse.json(
        {
          error: `サポートされていないファイル形式です。対応形式: CSV, PDF, 画像（PNG, JPG, GIF, WebP）`,
        },
        { status: 400 }
      )
    }

    // ファイルサイズチェック
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'ファイルサイズは10MB以下にしてください' },
        { status: 400 }
      )
    }

    // ファイルタイプを検出
    const fileType = detectFileType(file.type)
    if (!fileType) {
      return NextResponse.json(
        { error: 'ファイルタイプを検出できませんでした' },
        { status: 400 }
      )
    }

    // aiClient 経由でAnthropic Files APIにアップロード
    let uploadResult: FileUploadResult
    try {
      uploadResult = await aiClient.uploadFile(file, file.name, file.type)
    } catch (uploadError) {
      console.error('Anthropic Files API upload error:', uploadError)
      return NextResponse.json(
        { error: 'ファイルのアップロードに失敗しました' },
        { status: 500 }
      )
    }

    // メタデータをDBに保存
    const uploadedFile = await prisma.uploadedFile.create({
      data: {
        userId: userId || null,
        externalId: uploadResult.id,
        filename: uploadResult.filename,
        mimeType: uploadResult.mimeType,
        fileType,
        sizeBytes: uploadResult.sizeBytes,
        status: 'uploaded',
      },
    })

    const response: UploadResponse = {
      id: uploadedFile.id,
      externalId: uploadedFile.externalId,
      filename: uploadedFile.filename,
      mimeType: uploadedFile.mimeType,
      fileType: uploadedFile.fileType,
      sizeBytes: uploadedFile.sizeBytes,
      status: uploadedFile.status,
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('File upload error:', error)

    return NextResponse.json(
      { error: 'ファイルのアップロードに失敗しました' },
      { status: 500 }
    )
  }
}

/**
 * アップロード済みファイル一覧を取得
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')
    const status = searchParams.get('status')
    const fileType = searchParams.get('fileType')

    const whereClause: {
      userId?: string | null
      status?: string
      fileType?: string
    } = {}

    if (userId) {
      whereClause.userId = userId
    }
    if (status) {
      whereClause.status = status
    }
    if (fileType) {
      whereClause.fileType = fileType
    }

    const files = await prisma.uploadedFile.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      take: 100,
    })

    return NextResponse.json({ files })
  } catch (error) {
    console.error('File list error:', error)
    return NextResponse.json(
      { error: 'ファイル一覧の取得に失敗しました' },
      { status: 500 }
    )
  }
}
