import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/db/client'

// 会話一覧取得
export async function GET() {
  try {
    // NextAuthセッションから認証済みユーザーを取得
    const session = await auth()
    const userId = session?.user?.id

    if (!userId) {
      return NextResponse.json(
        { conversations: [] },
        { status: 200 }
      )
    }

    const conversations = await prisma.conversation.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,
        messages: {
          take: 1,
          orderBy: { createdAt: 'desc' },
          select: {
            content: true,
            role: true,
          },
        },
      },
    })

    return NextResponse.json({
      conversations: conversations.map((conv) => ({
        id: conv.id,
        title: conv.title || '新しい会話',
        lastMessage: conv.messages[0]?.content?.slice(0, 50) || '',
        updatedAt: conv.updatedAt,
      })),
    })
  } catch (error) {
    console.error('Conversations fetch error:', error)
    return NextResponse.json(
      { error: '会話一覧の取得に失敗しました' },
      { status: 500 }
    )
  }
}

// 新規会話作成
export async function POST(request: NextRequest) {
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

    const { title } = await request.json().catch(() => ({ title: null }))

    const conversation = await prisma.conversation.create({
      data: {
        userId,
        title,
      },
    })

    return NextResponse.json({
      id: conversation.id,
      title: conversation.title,
      createdAt: conversation.createdAt,
    })
  } catch (error) {
    console.error('Conversation create error:', error)
    return NextResponse.json(
      { error: '会話の作成に失敗しました' },
      { status: 500 }
    )
  }
}
