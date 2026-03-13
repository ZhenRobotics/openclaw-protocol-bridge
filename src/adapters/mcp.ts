/**
 * MCP (Model Context Protocol) Adapter
 * Specification: https://modelcontextprotocol.io/specification/2025-11-25
 */

import axios, { AxiosInstance } from 'axios';
import { BaseAdapter } from './base';
import {
  UniversalMessage,
  MessageResponse,
  AgentInfo,
  ProtocolConfig,
  ProtocolError,
} from '../core/types';

/**
 * MCP Message Format
 */
interface MCPRequest {
  jsonrpc: '2.0';
  id: string | number;
  method: string;
  params?: any;
}

interface MCPResponse {
  jsonrpc: '2.0';
  id: string | number;
  result?: any;
  error?: {
    code: number;
    message: string;
    data?: any;
  };
}

interface MCPTool {
  name: string;
  description?: string;
  inputSchema: any;
}

export class MCPAdapter extends BaseAdapter {
  private client: AxiosInstance;
  private registeredAgents: Map<string, AgentInfo> = new Map();

  constructor(config: ProtocolConfig) {
    super('mcp', config);
    this.client = axios.create({
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  async initialize(): Promise<void> {
    console.log(`Initializing MCP adapter (version: ${this.config.version})`);
    // MCP-specific initialization
  }

  async connect(): Promise<void> {
    try {
      // In MCP, connection is per-agent, not protocol-wide
      // This is a placeholder for protocol-level setup
      this.connected = true;
      console.log('MCP adapter connected');
    } catch (error: any) {
      this.handleError(error, 'Failed to connect to MCP');
    }
  }

  async disconnect(): Promise<void> {
    this.connected = false;
    this.registeredAgents.clear();
    console.log('MCP adapter disconnected');
  }

  async send(message: UniversalMessage): Promise<MessageResponse> {
    this.validateMessage(message);

    try {
      // Get target agent endpoint
      const agent = this.registeredAgents.get(message.to.id);
      if (!agent) {
        throw new ProtocolError('mcp', `Agent not found: ${message.to.id}`);
      }

      // Translate to MCP format
      const mcpRequest = this.toProtocolFormat(message);

      // Send via HTTP POST
      const response = await this.client.post<MCPResponse>(agent.endpoint, mcpRequest);

      // Handle MCP response
      if (response.data.error) {
        return {
          messageId: message.id,
          status: 'error',
          error: {
            code: response.data.error.code.toString(),
            message: response.data.error.message,
            details: response.data.error.data,
          },
        };
      }

      return {
        messageId: message.id,
        status: 'success',
        data: response.data.result,
      };
    } catch (error: any) {
      return {
        messageId: message.id,
        status: 'error',
        error: {
          code: 'MCP_SEND_ERROR',
          message: error.message,
          details: error,
        },
      };
    }
  }

  async receive(data: any): Promise<UniversalMessage> {
    return this.fromProtocolFormat(data);
  }

  toProtocolFormat(message: UniversalMessage): MCPRequest {
    return {
      jsonrpc: '2.0',
      id: message.id,
      method: message.action,
      params: message.payload,
    };
  }

  fromProtocolFormat(data: any): UniversalMessage {
    const mcpRequest = data as MCPRequest;

    return {
      id: mcpRequest.id.toString(),
      timestamp: new Date(),
      from: {
        id: 'unknown',
        protocol: 'mcp',
      },
      to: {
        id: 'bridge',
        protocol: 'mcp',
      },
      type: 'request',
      action: mcpRequest.method,
      payload: mcpRequest.params,
    };
  }

  async discover(): Promise<AgentInfo[]> {
    // In MCP, discovery happens through the tools/list method
    const agents: AgentInfo[] = [];

    for (const [id, agent] of this.registeredAgents) {
      if (agent.status === 'active') {
        agents.push(agent);
      }
    }

    return agents;
  }

  async validateAgent(agent: AgentInfo): Promise<boolean> {
    try {
      // Test connection by calling tools/list
      const response = await this.client.post<MCPResponse>(agent.endpoint, {
        jsonrpc: '2.0',
        id: 'validate',
        method: 'tools/list',
        params: {},
      });

      if (response.data.error) {
        return false;
      }

      // Extract tools as capabilities
      const tools = response.data.result?.tools || [];
      agent.capabilities = tools.map((tool: MCPTool) => ({
        name: tool.name,
        description: tool.description,
        inputSchema: tool.inputSchema,
      }));

      // Store agent
      this.registeredAgents.set(agent.id, agent);

      return true;
    } catch (error) {
      console.error(`Failed to validate MCP agent ${agent.id}:`, error);
      return false;
    }
  }

  /**
   * MCP-specific: Call a tool
   */
  async callTool(agentId: string, toolName: string, args: any): Promise<any> {
    const agent = this.registeredAgents.get(agentId);
    if (!agent) {
      throw new ProtocolError('mcp', `Agent not found: ${agentId}`);
    }

    const response = await this.client.post<MCPResponse>(agent.endpoint, {
      jsonrpc: '2.0',
      id: Date.now().toString(),
      method: 'tools/call',
      params: {
        name: toolName,
        arguments: args,
      },
    });

    if (response.data.error) {
      throw new ProtocolError('mcp', response.data.error.message);
    }

    return response.data.result;
  }

  /**
   * MCP-specific: List resources
   */
  async listResources(agentId: string): Promise<any[]> {
    const agent = this.registeredAgents.get(agentId);
    if (!agent) {
      throw new ProtocolError('mcp', `Agent not found: ${agentId}`);
    }

    const response = await this.client.post<MCPResponse>(agent.endpoint, {
      jsonrpc: '2.0',
      id: Date.now().toString(),
      method: 'resources/list',
      params: {},
    });

    if (response.data.error) {
      throw new ProtocolError('mcp', response.data.error.message);
    }

    return response.data.result?.resources || [];
  }
}
