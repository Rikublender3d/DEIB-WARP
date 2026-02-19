/**
 * MCP Client - Model Context Protocol クライアント
 *
 * CLAUDE.md ルール:
 * - MCP利用は公式または利用実績が豊富なもののみ
 * - 人事データはサードパーティMCPに送信しない
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { checkDataForMCP, checkMessageForMCP, isAllowedServer } from './mcp-policy'

export interface MCPServerConfig {
  name: string
  command: string
  args?: string[]
  env?: Record<string, string>
}

export interface MCPTool {
  name: string
  description?: string
  inputSchema?: Record<string, unknown>
}

export interface MCPResource {
  uri: string
  name: string
  description?: string
  mimeType?: string
}

export interface MCPCallResult {
  content: Array<{
    type: string
    text?: string
    data?: string
    mimeType?: string
  }>
  isError?: boolean
}

class MCPClientManager {
  private clients: Map<string, Client> = new Map()
  private transports: Map<string, StdioClientTransport> = new Map()

  /**
   * MCPサーバーに接続
   */
  async connect(config: MCPServerConfig): Promise<void> {
    if (this.clients.has(config.name)) {
      console.log(`MCP server "${config.name}" is already connected`)
      return
    }

    const transport = new StdioClientTransport({
      command: config.command,
      args: config.args,
      env: config.env,
    })

    const client = new Client(
      {
        name: 'bridge-works',
        version: '1.0.0',
      },
      {
        capabilities: {
          // クライアント側の capabilities（サーバーが使える機能）
          sampling: {},
          roots: {
            listChanged: true,
          },
        },
      }
    )

    await client.connect(transport)

    this.clients.set(config.name, client)
    this.transports.set(config.name, transport)

    console.log(`Connected to MCP server: ${config.name}`)
  }

  /**
   * MCPサーバーから切断
   */
  async disconnect(name: string): Promise<void> {
    const client = this.clients.get(name)
    const transport = this.transports.get(name)

    if (client) {
      await client.close()
      this.clients.delete(name)
    }

    if (transport) {
      await transport.close()
      this.transports.delete(name)
    }
  }

  /**
   * 全MCPサーバーから切断
   */
  async disconnectAll(): Promise<void> {
    const names = Array.from(this.clients.keys())
    await Promise.all(names.map((name) => this.disconnect(name)))
  }

  /**
   * 利用可能なツールを取得
   */
  async listTools(serverName: string): Promise<MCPTool[]> {
    const client = this.clients.get(serverName)
    if (!client) {
      throw new Error(`MCP server "${serverName}" is not connected`)
    }

    const result = await client.listTools()
    return result.tools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      inputSchema: tool.inputSchema as Record<string, unknown> | undefined,
    }))
  }

  /**
   * 全サーバーの利用可能なツールを取得
   */
  async listAllTools(): Promise<Map<string, MCPTool[]>> {
    const toolsMap = new Map<string, MCPTool[]>()

    for (const serverName of this.clients.keys()) {
      const tools = await this.listTools(serverName)
      toolsMap.set(serverName, tools)
    }

    return toolsMap
  }

  /**
   * ツールを呼び出し（ポリシーチェック付き）
   */
  async callTool(
    serverName: string,
    toolName: string,
    args: Record<string, unknown>
  ): Promise<MCPCallResult> {
    const client = this.clients.get(serverName)
    if (!client) {
      throw new Error(`MCP server "${serverName}" is not connected`)
    }

    // ポリシーチェック
    const policyCheck = checkDataForMCP(args, serverName)
    if (!policyCheck.allowed) {
      return {
        content: [
          {
            type: 'text',
            text: `ポリシー違反: ${policyCheck.reasons.join(', ')}\n\n提案: ${policyCheck.suggestions.join('\n')}`,
          },
        ],
        isError: true,
      }
    }

    const result = await client.callTool({
      name: toolName,
      arguments: args,
    })

    return {
      content: result.content as MCPCallResult['content'],
      isError: Boolean(result.isError),
    }
  }

  /**
   * リソースを取得
   */
  async listResources(serverName: string): Promise<MCPResource[]> {
    const client = this.clients.get(serverName)
    if (!client) {
      throw new Error(`MCP server "${serverName}" is not connected`)
    }

    const result = await client.listResources()
    return result.resources.map((resource) => ({
      uri: resource.uri,
      name: resource.name,
      description: resource.description,
      mimeType: resource.mimeType,
    }))
  }

  /**
   * リソースを読み取り
   */
  async readResource(
    serverName: string,
    uri: string
  ): Promise<Array<{ uri: string; mimeType?: string; text?: string; blob?: string }>> {
    const client = this.clients.get(serverName)
    if (!client) {
      throw new Error(`MCP server "${serverName}" is not connected`)
    }

    const result = await client.readResource({ uri })
    return result.contents.map((content) => ({
      uri: content.uri,
      mimeType: content.mimeType,
      text: 'text' in content ? content.text : undefined,
      blob: 'blob' in content ? content.blob : undefined,
    }))
  }

  /**
   * 接続中のサーバー一覧を取得
   */
  getConnectedServers(): string[] {
    return Array.from(this.clients.keys())
  }

  /**
   * サーバーが接続中かチェック
   */
  isConnected(serverName: string): boolean {
    return this.clients.has(serverName)
  }
}

// シングルトンインスタンス
export const mcpClient = new MCPClientManager()

/**
 * メッセージをMCP経由で処理する前にポリシーチェック
 */
export function validateMessageForMCP(message: string): {
  valid: boolean
  warnings: string[]
} {
  const check = checkMessageForMCP(message)
  return {
    valid: check.allowed,
    warnings: [...check.reasons, ...check.suggestions],
  }
}

/**
 * AIからのツール呼び出しをMCPに転送
 */
export async function forwardToolCallToMCP(
  serverName: string,
  toolName: string,
  args: Record<string, unknown>
): Promise<MCPCallResult> {
  // サーバーが許可リストに含まれるかチェック
  if (!isAllowedServer(serverName)) {
    return {
      content: [
        {
          type: 'text',
          text: `未許可のMCPサーバー: ${serverName}`,
        },
      ],
      isError: true,
    }
  }

  return mcpClient.callTool(serverName, toolName, args)
}

export default mcpClient
