/**
 * MCP Policy - データ送信可否チェック
 *
 * CLAUDE.md ルール:
 * - 人事データ（氏名・給与・評価等）はサードパーティMCPサーバーに渡さない
 * - MCP利用は公式または利用実績が豊富なもののみ
 */

// 機密データのパターン（正規表現）
const SENSITIVE_PATTERNS = {
  // 個人識別情報
  name: /(?:氏名|名前|フルネーム|姓名|name)/i,
  email: /(?:メール|email|mail)/i,
  phone: /(?:電話|携帯|tel|phone)/i,
  address: /(?:住所|address)/i,

  // 給与・報酬関連
  salary: /(?:給与|年収|月収|報酬|賃金|salary|wage|compensation)/i,
  bonus: /(?:賞与|ボーナス|bonus)/i,

  // 評価・人事考課
  evaluation: /(?:評価|考課|査定|レビュー|evaluation|review|assessment)/i,
  performance: /(?:パフォーマンス|業績|performance)/i,
  rating: /(?:レーティング|rating|ランク|rank)/i,

  // 機密人事情報
  ssn: /(?:マイナンバー|社会保障番号|ssn|social.?security)/i,
  bankAccount: /(?:口座|銀行|bank.?account)/i,
  medicalInfo: /(?:健康|医療|診断|medical|health)/i,
}

// 許可されたMCPサーバー（公式または利用実績豊富）
const ALLOWED_MCP_SERVERS = [
  // Anthropic公式
  'anthropic.com',
  // 将来追加予定
  // 'slack.com',
  // 'notion.so',
  // 'github.com',
] as const

export interface PolicyCheckResult {
  allowed: boolean
  reasons: string[]
  sensitiveFields: string[]
  suggestions: string[]
}

/**
 * データがMCPに送信可能かチェック
 */
export function checkDataForMCP(
  data: Record<string, unknown>,
  serverHost?: string
): PolicyCheckResult {
  const reasons: string[] = []
  const sensitiveFields: string[] = []
  const suggestions: string[] = []

  // サーバーホストのチェック
  if (serverHost && !isAllowedServer(serverHost)) {
    reasons.push(`未許可のMCPサーバー: ${serverHost}`)
    suggestions.push('公式または許可されたMCPサーバーのみ使用してください')
  }

  // データフィールドのチェック
  const fields = flattenObject(data)

  for (const [fieldPath, value] of Object.entries(fields)) {
    const sensitiveType = detectSensitiveData(fieldPath, value)
    if (sensitiveType) {
      sensitiveFields.push(`${fieldPath} (${sensitiveType})`)
    }
  }

  if (sensitiveFields.length > 0) {
    reasons.push('機密人事データが含まれています')
    suggestions.push(
      '機密データは /api/hr/ 経由の自社APIでのみ処理してください'
    )
    suggestions.push('送信前にデータをマスキングまたは匿名化することを検討してください')
  }

  return {
    allowed: reasons.length === 0,
    reasons,
    sensitiveFields,
    suggestions,
  }
}

/**
 * テキストメッセージが機密情報を含むかチェック
 */
export function checkMessageForMCP(message: string): PolicyCheckResult {
  const reasons: string[] = []
  const sensitiveFields: string[] = []
  const suggestions: string[] = []

  // パターンマッチングで機密情報を検出
  for (const [type, pattern] of Object.entries(SENSITIVE_PATTERNS)) {
    if (pattern.test(message)) {
      // コンテキストをチェック（単なる質問vs実データ）
      const hasActualData = containsActualData(message, type)
      if (hasActualData) {
        sensitiveFields.push(type)
      }
    }
  }

  // 数値パターン（給与額など）の検出
  const salaryPattern = /(?:年収|月収|給与)[：:]\s*[\d,]+万?円?/
  const numberPattern = /(?:\d{1,3}(?:,\d{3})+|\d+)万?円/

  if (salaryPattern.test(message) || (numberPattern.test(message) && /(?:年収|月収|給与)/.test(message))) {
    sensitiveFields.push('salary_amount')
    reasons.push('具体的な給与額が含まれています')
  }

  if (sensitiveFields.length > 0 && !reasons.length) {
    reasons.push('機密性の高い人事情報が含まれている可能性があります')
    suggestions.push('具体的な個人情報や金額は送信前に削除してください')
  }

  return {
    allowed: reasons.length === 0,
    reasons,
    sensitiveFields,
    suggestions,
  }
}

/**
 * MCPサーバーが許可リストに含まれるか
 */
export function isAllowedServer(host: string): boolean {
  const normalizedHost = host.toLowerCase().replace(/^https?:\/\//, '').split('/')[0]
  return ALLOWED_MCP_SERVERS.some(
    (allowed) =>
      normalizedHost === allowed || normalizedHost.endsWith(`.${allowed}`)
  )
}

/**
 * 許可されたMCPサーバーリストを取得
 */
export function getAllowedServers(): readonly string[] {
  return ALLOWED_MCP_SERVERS
}

/**
 * 機密データタイプを検出
 */
function detectSensitiveData(
  fieldPath: string,
  value: unknown
): string | null {
  const lowerPath = fieldPath.toLowerCase()

  for (const [type, pattern] of Object.entries(SENSITIVE_PATTERNS)) {
    if (pattern.test(lowerPath)) {
      return type
    }
  }

  // 値の内容もチェック（文字列の場合）
  if (typeof value === 'string') {
    // メールアドレスパターン
    if (/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(value)) {
      return 'email'
    }
    // 電話番号パターン（日本）
    if (/0\d{1,4}-?\d{1,4}-?\d{4}/.test(value)) {
      return 'phone'
    }
    // マイナンバーパターン
    if (/\d{4}-?\d{4}-?\d{4}/.test(value)) {
      return 'ssn'
    }
  }

  return null
}

/**
 * 実際のデータが含まれているか（単なる質問ではなく）
 */
function containsActualData(message: string, type: string): boolean {
  // 質問形式のパターン
  const questionPatterns = [
    /(?:とは|って|について|教えて|知りたい)/,
    /(?:how|what|where|when|why)\s+(?:is|are|do|does|can)/i,
    /\?$/,
  ]

  const isQuestion = questionPatterns.some((p) => p.test(message))

  // 実データのパターン（より具体的な値を含む）
  const dataPatterns: Record<string, RegExp> = {
    salary: /(?:\d{1,3}(?:,\d{3})+|\d+)万?円/,
    email: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/,
    phone: /0\d{1,4}-?\d{1,4}-?\d{4}/,
    name: /(?:さん|様|氏)/,
  }

  const hasData = dataPatterns[type]?.test(message) ?? false

  return hasData && !isQuestion
}

/**
 * ネストされたオブジェクトをフラット化
 */
function flattenObject(
  obj: Record<string, unknown>,
  prefix = ''
): Record<string, unknown> {
  const result: Record<string, unknown> = {}

  for (const [key, value] of Object.entries(obj)) {
    const newKey = prefix ? `${prefix}.${key}` : key

    if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(result, flattenObject(value as Record<string, unknown>, newKey))
    } else {
      result[newKey] = value
    }
  }

  return result
}

/**
 * データをマスキング（機密部分を隠す）
 */
export function maskSensitiveData(
  data: Record<string, unknown>
): Record<string, unknown> {
  const masked = JSON.parse(JSON.stringify(data))
  const fields = flattenObject(masked)

  for (const fieldPath of Object.keys(fields)) {
    const sensitiveType = detectSensitiveData(fieldPath, fields[fieldPath])
    if (sensitiveType) {
      setNestedValue(masked, fieldPath, '[MASKED]')
    }
  }

  return masked
}

/**
 * ネストされた値を設定
 */
function setNestedValue(
  obj: Record<string, unknown>,
  path: string,
  value: unknown
): void {
  const keys = path.split('.')
  let current = obj

  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i]
    if (typeof current[key] !== 'object' || current[key] === null) {
      current[key] = {}
    }
    current = current[key] as Record<string, unknown>
  }

  current[keys[keys.length - 1]] = value
}
