/**
 * DEIB Insight API
 *
 * DEIBスコアを受け取り、AIが改善提案を生成するエンドポイント
 *
 * POST /api/ai/deib-insight
 */

import { NextRequest, NextResponse } from 'next/server'
import { aiClient } from '@/lib/ai/provider'
import type { DEIBScore, DEIBInsightResponse } from '@/lib/ai/types'

// リクエストボディの型
interface InsightRequest {
  scores: DEIBScore
  context?: {
    industry?: string
    companySize?: string
    department?: string
  }
}

// システムプロンプト
const SYSTEM_PROMPT = `あなたはDEIB（Diversity, Equity, Inclusion, Belonging）の専門コンサルタントです。
企業の人事データから算出されたDEIBスコアを分析し、具体的で実行可能な改善提案を提供してください。

回答は以下のJSON形式で返してください：
{
  "summary": "全体的な評価の要約（2-3文）",
  "insights": [
    {
      "category": "diversity|equity|inclusion|belonging",
      "score": スコア値,
      "assessment": "この指標に対する詳細な評価",
      "recommendations": ["具体的な改善提案1", "具体的な改善提案2"]
    }
  ],
  "priorityActions": ["最優先で取り組むべきアクション1", "アクション2", "アクション3"]
}

注意事項：
- 日本企業の文化・法規制を考慮した提案を行うこと
- 具体的で実行可能なアクションを提案すること
- スコアが低い項目を優先的に改善提案すること`

export async function POST(request: NextRequest) {
  try {
    const body: InsightRequest = await request.json()

    // バリデーション
    if (!body.scores) {
      return NextResponse.json(
        { error: 'scores is required' },
        { status: 400 }
      )
    }

    const { scores, context } = body

    // ユーザープロンプトの構築
    const userPrompt = buildUserPrompt(scores, context)

    // AI呼び出し（provider.ts経由）
    const response = await aiClient.chat(
      [{ role: 'user', content: userPrompt }],
      { system: SYSTEM_PROMPT }
    )

    // JSONパース
    const insight = parseInsightResponse(response)

    return NextResponse.json(insight)
  } catch (error) {
    console.error('DEIB Insight API Error:', error)
    return NextResponse.json(
      { error: 'Failed to generate insight' },
      { status: 500 }
    )
  }
}

function buildUserPrompt(
  scores: DEIBScore,
  context?: InsightRequest['context']
): string {
  let prompt = `以下のDEIBスコアを分析し、改善提案を生成してください。

## DEIBスコア
- Diversity（多様性）: ${scores.diversity}/100
- Equity（公平性）: ${scores.equity}/100
- Inclusion（包摂性）: ${scores.inclusion}/100
- Belonging（帰属意識）: ${scores.belonging}/100`

  if (context) {
    prompt += '\n\n## 企業コンテキスト'
    if (context.industry) prompt += `\n- 業界: ${context.industry}`
    if (context.companySize) prompt += `\n- 企業規模: ${context.companySize}`
    if (context.department) prompt += `\n- 対象部門: ${context.department}`
  }

  return prompt
}

function parseInsightResponse(response: string): DEIBInsightResponse {
  // JSONブロックを抽出
  const jsonMatch = response.match(/\{[\s\S]*\}/)
  if (!jsonMatch) {
    throw new Error('Failed to parse AI response as JSON')
  }

  return JSON.parse(jsonMatch[0])
}
