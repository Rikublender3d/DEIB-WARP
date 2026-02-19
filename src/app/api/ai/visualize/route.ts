/**
 * 可視化用APIエンドポイント
 *
 * CLAUDE.md ルール: AI呼び出しは aiClient 経由で行う
 * 機能: テキストやCSVデータを分析し、可視化用のデータ構造を返す
 */

import { NextRequest, NextResponse } from 'next/server'
import { aiClient } from '@/lib/ai/provider'
import type {
  VisualizationRequest,
  VisualizationResponse,
  VisualizationData,
  VisualizationNode,
  VisualizationEdge,
} from '@/lib/ai/types'

// デフォルトオプションの型
interface VisualizationOptions {
  maxNodes: number
  minWeight: number
  includeKeywords: boolean
  includeTopics: boolean
  includeEntities: boolean
  language: 'ja' | 'en'
}

// デフォルトオプション
const DEFAULT_OPTIONS: VisualizationOptions = {
  maxNodes: 50,
  minWeight: 0.1,
  includeKeywords: true,
  includeTopics: true,
  includeEntities: true,
  language: 'ja',
}

// 可視化分析用のシステムプロンプト
const VISUALIZATION_SYSTEM_PROMPT = `あなたはテキストやCSVデータを分析して、可視化用のデータ構造を生成する専門AIです。

以下の形式でJSONレスポンスを生成してください（JSONのみ、他のテキストは含めないでください）:

{
  "nodes": [
    {
      "id": "unique_id",
      "label": "表示ラベル",
      "type": "keyword | topic | entity",
      "weight": 0.0-1.0,
      "metadata": {
        "count": 出現回数,
        "category": "カテゴリ名",
        "description": "簡単な説明"
      }
    }
  ],
  "edges": [
    {
      "source": "ソースノードID",
      "target": "ターゲットノードID",
      "strength": 0.0-1.0,
      "label": "関連性の説明"
    }
  ],
  "summary": "データ全体の要約",
  "totalKeywords": キーワード数,
  "totalTopics": トピック数,
  "totalEntities": エンティティ数
}

分析のポイント:
- keyword: 重要なキーワード（名詞、専門用語など）
- topic: テーマやトピック（複数のキーワードを包含する概念）
- entity: 固有名詞（人名、組織名、地名など）
- weight: 重要度（出現頻度、文脈的重要性から0-1で評価）
- strength: 関連度（共起頻度、意味的関連性から0-1で評価）
- DEIBに関連する分析の場合は、多様性・公平性・包摂性・帰属意識の観点も考慮してください`

export async function POST(request: NextRequest) {
  const startTime = Date.now()

  try {
    const body = (await request.json()) as VisualizationRequest

    // 入力バリデーション
    if (!body.text && !body.csvData) {
      return NextResponse.json(
        { success: false, error: 'テキストまたはCSVデータが必要です' },
        { status: 400 }
      )
    }

    // オプションをマージ
    const options = { ...DEFAULT_OPTIONS, ...body.options }

    // 分析対象のコンテンツを構築
    let contentToAnalyze = ''
    if (body.text) {
      contentToAnalyze += `【テキストデータ】\n${body.text}\n\n`
    }
    if (body.csvData) {
      contentToAnalyze += `【CSVデータ】\n${body.csvData}\n\n`
    }

    // 分析指示を追加
    const analysisInstructions = `
以下の設定で分析してください:
- 最大ノード数: ${options.maxNodes}
- 最小重要度: ${options.minWeight}
- キーワード抽出: ${options.includeKeywords ? 'する' : 'しない'}
- トピック分析: ${options.includeTopics ? 'する' : 'しない'}
- エンティティ抽出: ${options.includeEntities ? 'する' : 'しない'}
- 分析言語: ${options.language === 'ja' ? '日本語' : '英語'}

【分析対象データ】
${contentToAnalyze}
`

    // aiClient経由でAI分析を実行
    const aiResponse = await aiClient.chat(
      [{ role: 'user', content: analysisInstructions }],
      {
        system: VISUALIZATION_SYSTEM_PROMPT,
        maxTokens: 4096,
      }
    )

    // JSONレスポンスをパース
    let visualizationData: VisualizationData
    try {
      // JSON部分を抽出（コードブロックで囲まれている場合に対応）
      const jsonMatch = aiResponse.match(/```(?:json)?\s*([\s\S]*?)```/) ||
        aiResponse.match(/(\{[\s\S]*\})/)

      const jsonString = jsonMatch ? jsonMatch[1].trim() : aiResponse.trim()
      const parsed = JSON.parse(jsonString)

      // バリデーションとフィルタリング
      visualizationData = validateAndFilterData(parsed, options)
    } catch (parseError) {
      console.error('JSON parse error:', parseError)
      console.error('AI response:', aiResponse)
      return NextResponse.json(
        {
          success: false,
          error: 'AI応答の解析に失敗しました',
        } as VisualizationResponse,
        { status: 500 }
      )
    }

    const processingTime = Date.now() - startTime

    const response: VisualizationResponse = {
      success: true,
      data: visualizationData,
      processingTime,
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Visualization API error:', error)

    const processingTime = Date.now() - startTime

    return NextResponse.json(
      {
        success: false,
        error: 'データの可視化処理に失敗しました',
        processingTime,
      } as VisualizationResponse,
      { status: 500 }
    )
  }
}

/**
 * パースされたデータをバリデーションしてフィルタリング
 */
function validateAndFilterData(
  data: unknown,
  options: VisualizationOptions
): VisualizationData {
  const parsed = data as {
    nodes?: unknown[]
    edges?: unknown[]
    summary?: string
    totalKeywords?: number
    totalTopics?: number
    totalEntities?: number
  }

  // ノードのバリデーション
  const validNodes: VisualizationNode[] = []
  if (Array.isArray(parsed.nodes)) {
    for (const node of parsed.nodes) {
      if (isValidNode(node) && node.weight >= options.minWeight) {
        // タイプに応じてフィルタリング
        if (
          (node.type === 'keyword' && options.includeKeywords) ||
          (node.type === 'topic' && options.includeTopics) ||
          (node.type === 'entity' && options.includeEntities)
        ) {
          validNodes.push(node)
        }
      }
    }
  }

  // 最大ノード数でカット（重要度順にソート）
  const sortedNodes = validNodes
    .sort((a, b) => b.weight - a.weight)
    .slice(0, options.maxNodes)

  // ノードIDのセットを作成
  const nodeIds = new Set(sortedNodes.map((n) => n.id))

  // エッジのバリデーション（存在するノードのみを参照）
  const validEdges: VisualizationEdge[] = []
  if (Array.isArray(parsed.edges)) {
    for (const edge of parsed.edges) {
      if (
        isValidEdge(edge) &&
        nodeIds.has(edge.source) &&
        nodeIds.has(edge.target)
      ) {
        validEdges.push(edge)
      }
    }
  }

  return {
    nodes: sortedNodes,
    edges: validEdges,
    summary: typeof parsed.summary === 'string' ? parsed.summary : undefined,
    totalKeywords:
      typeof parsed.totalKeywords === 'number'
        ? parsed.totalKeywords
        : sortedNodes.filter((n) => n.type === 'keyword').length,
    totalTopics:
      typeof parsed.totalTopics === 'number'
        ? parsed.totalTopics
        : sortedNodes.filter((n) => n.type === 'topic').length,
    totalEntities:
      typeof parsed.totalEntities === 'number'
        ? parsed.totalEntities
        : sortedNodes.filter((n) => n.type === 'entity').length,
  }
}

/**
 * ノードのバリデーション
 */
function isValidNode(node: unknown): node is VisualizationNode {
  if (typeof node !== 'object' || node === null) return false
  const n = node as Record<string, unknown>
  return (
    typeof n.id === 'string' &&
    typeof n.label === 'string' &&
    ['keyword', 'topic', 'entity'].includes(n.type as string) &&
    typeof n.weight === 'number' &&
    n.weight >= 0 &&
    n.weight <= 1
  )
}

/**
 * エッジのバリデーション
 */
function isValidEdge(edge: unknown): edge is VisualizationEdge {
  if (typeof edge !== 'object' || edge === null) return false
  const e = edge as Record<string, unknown>
  return (
    typeof e.source === 'string' &&
    typeof e.target === 'string' &&
    typeof e.strength === 'number' &&
    e.strength >= 0 &&
    e.strength <= 1
  )
}
