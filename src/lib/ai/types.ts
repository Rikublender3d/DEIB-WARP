/**
 * AI関連の型定義
 */

// DEIBスコア
export interface DEIBScore {
  diversity: number // 0-100: 多様性
  equity: number // 0-100: 公平性
  inclusion: number // 0-100: 包摂性
  belonging: number // 0-100: 帰属意識
}

// 企業コンテキスト
export interface CompanyContext {
  industry?: string // 業界
  companySize?: string // 企業規模
  department?: string // 対象部門
}

// DEIB改善提案のカテゴリ
export type DEIBCategory = 'diversity' | 'equity' | 'inclusion' | 'belonging'

// 個別の改善インサイト
export interface DEIBInsight {
  category: DEIBCategory
  score: number
  assessment: string
  recommendations: string[]
}

// DEIB Insight APIのレスポンス
export interface DEIBInsightResponse {
  summary: string
  insights: DEIBInsight[]
  priorityActions: string[]
}

// Sandbox実行リクエスト
export interface SandboxExecuteRequest {
  code: string
  language: 'python' | 'javascript'
  input?: Record<string, unknown>
  timeout?: number
  collectFiles?: boolean // /home/sandbox/output からファイルを収集
}

// Sandbox実行で生成されたファイル
export interface SandboxOutputFile {
  name: string
  content: string // base64 encoded for binary, plain text for text files
}

// Sandbox実行レスポンス
export interface SandboxExecuteResponse {
  success: boolean
  output?: string
  error?: string
  executionTime?: number
  files?: SandboxOutputFile[] // 生成されたファイル一覧
}

// ============================================
// 可視化関連の型定義
// ============================================

// ノードのタイプ
export type VisualizationNodeType = 'keyword' | 'topic' | 'entity'

// 可視化用のノード
export interface VisualizationNode {
  id: string
  label: string
  type: VisualizationNodeType
  weight: number // 重要度 0-1
  metadata?: {
    count?: number // 出現回数
    category?: string // カテゴリ
    description?: string // 説明
  }
}

// 可視化用のエッジ（関連性）
export interface VisualizationEdge {
  source: string // ソースノードID
  target: string // ターゲットノードID
  strength: number // 関連度 0-1
  label?: string // 関連性のラベル
}

// 可視化データ全体
export interface VisualizationData {
  nodes: VisualizationNode[]
  edges: VisualizationEdge[]
  summary?: string // データの要約
  totalKeywords?: number
  totalTopics?: number
  totalEntities?: number
}

// 可視化APIリクエスト
export interface VisualizationRequest {
  // テキストデータ（直接入力）
  text?: string
  // CSVデータ（文字列形式）
  csvData?: string
  // 分析オプション
  options?: {
    maxNodes?: number // 最大ノード数（デフォルト: 50）
    minWeight?: number // 最小重要度閾値（デフォルト: 0.1）
    includeKeywords?: boolean // キーワード抽出を含む
    includeTopics?: boolean // トピック分析を含む
    includeEntities?: boolean // エンティティ抽出を含む
    language?: 'ja' | 'en' // 分析言語
  }
}

// 可視化APIレスポンス
export interface VisualizationResponse {
  success: boolean
  data?: VisualizationData
  error?: string
  processingTime?: number // 処理時間（ミリ秒）
}

// ファイルアップロード関連
export type SupportedFileType = 'csv' | 'pdf' | 'image'

export interface FileUploadMetadata {
  id: string
  externalId: string
  filename: string
  mimeType: string
  fileType: SupportedFileType
  sizeBytes: number
  status: 'uploaded' | 'processing' | 'processed' | 'error'
  metadata?: Record<string, unknown>
  createdAt: Date
  updatedAt: Date
}
