/**
 * AI Module エントリーポイント
 *
 * 使用例:
 * import { aiClient } from '@/lib/ai'
 * const response = await aiClient.chat([{ role: 'user', content: 'Hello' }])
 */

export {
  aiClient,
  detectFileType,
  type ChatMessage,
  type ChatOptions,
  type ChatWithToolsResponse,
  type ContentBlock,
  type FileUploadResult,
  type MultimodalMessage,
  type SupportedFileType,
} from './provider'

export * from './types'

// AI Tools
export {
  AI_TOOLS,
  injectCDNs,
  type ToolDefinition,
  type ToolResult,
} from './tools'

// Tool Executor
export { executeToolCall } from './tool-executor'

// MCP Policy
export {
  checkDataForMCP,
  checkMessageForMCP,
  isAllowedServer,
  getAllowedServers,
  maskSensitiveData,
  type PolicyCheckResult,
} from './mcp-policy'

// MCP Client
export {
  mcpClient,
  validateMessageForMCP,
  forwardToolCallToMCP,
  type MCPServerConfig,
  type MCPTool,
  type MCPResource,
  type MCPCallResult,
} from './mcp-client'
