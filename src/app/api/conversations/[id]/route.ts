import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/db/client'

type Params = { params: Promise<{ id: string }> }

// 会話詳細取得（メッセージ含む）
export async function GET(request: NextRequest, { params }: Params) {
  try {
    // NextAuthセッションから認証済みユーザーを取得
    const session = await auth()
    const userId = session?.user?.id

    if (!userId) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      )
    }

    const { id } = await params

    // 自分の会話のみ取得可能
    const conversation = await prisma.conversation.findFirst({
      where: { id, userId },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    })

    if (!conversation) {
      return NextResponse.json(
        { error: '会話が見つかりません' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      id: conversation.id,
      title: conversation.title,
      messages: conversation.messages.map((msg) => ({
        id: msg.id,
        role: msg.role,
        content: msg.content,
        createdAt: msg.createdAt,
      })),
    })
  } catch (error) {
    console.error('Conversation fetch error:', error)
    return NextResponse.json(
      { error: '会話の取得に失敗しました' },
      { status: 500 }
    )
  }
}

// 会話タイトル更新
export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const session = await auth()
    const userId = session?.user?.id

    if (!userId) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      )
    }

    const { id } = await params
    const { title } = await request.json()

    // 自分の会話のみ更新可能
    const conversation = await prisma.conversation.updateMany({
      where: { id, userId },
      data: { title },
    })

    if (conversation.count === 0) {
      return NextResponse.json(
        { error: '会話が見つかりません' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      id,
      title,
    })
  } catch (error) {
    console.error('Conversation update error:', error)
    return NextResponse.json(
      { error: '会話の更新に失敗しました' },
      { status: 500 }
    )
  }
}

// 会話削除
export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const session = await auth()
    const userId = session?.user?.id

    if (!userId) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      )
    }

    const { id } = await params

    // 自分の会話のみ削除可能
    const result = await prisma.conversation.deleteMany({
      where: { id, userId },
    })

    if (result.count === 0) {
      return NextResponse.json(
        { error: '会話が見つかりません' },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Conversation delete error:', error)
    return NextResponse.json(
      { error: '会話の削除に失敗しました' },
      { status: 500 }
    )
  }
}
