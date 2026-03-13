/**
 * A2A (Agent-to-Agent) Protocol Adapter
 * Developed by Google with 50+ industry partners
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
 * A2A Message Format
 */
interface A2AMessage {
  message_id: string;
  timestamp: string;
  sender: {
    agent_id: string;
    name?: string;
  };
  recipient: {
    agent_id: string;
  };
  message_type: 'task' | 'response' | 'event' | 'query';
  content: {
    skill: string;
    parameters: any;
  };
  metadata?: {
    priority?: string;
    timeout?: number;
    [key: string]: any;
  };
}

interface A2AResponse {
  message_id: string;
  status: 'success' | 'error' | 'pending';
  result?: any;
  error?: {
    code: string;
    message: string;
  };
}

interface A2ASkill {
  skill_id: string;
  name: string;
  description?: string;
  input_schema?: any;
  output_schema?: any;
  cost?: number;
}

export class A2AAdapter extends BaseAdapter {
  private client: AxiosInstance;
  private registeredAgents: Map<string, AgentInfo> = new Map();
  private discoveryEndpoint?: string;

  constructor(config: ProtocolConfig) {
    super('a2a', config);
    this.client = axios.create({
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
        'X-Protocol': 'A2A/1.0',
      },
    });
    this.discoveryEndpoint = config.options?.discoveryEndpoint;
  }

  async initialize(): Promise<void> {
    console.log(`Initializing A2A adapter (version: ${this.config.version})`);
  }

  async connect(): Promise<void> {
    try {
      this.connected = true;
      console.log('A2A adapter connected');

      // Optionally connect to discovery service
      if (this.discoveryEndpoint) {
        await this.registerWithDiscovery();
      }
    } catch (error: any) {
      this.handleError(error, 'Failed to connect to A2A');
    }
  }

  async disconnect(): Promise<void> {
    if (this.discoveryEndpoint) {
      await this.unregisterFromDiscovery();
    }
    this.connected = false;
    this.registeredAgents.clear();
    console.log('A2A adapter disconnected');
  }

  async send(message: UniversalMessage): Promise<MessageResponse> {
    this.validateMessage(message);

    try {
      const agent = this.registeredAgents.get(message.to.id);
      if (!agent) {
        throw new ProtocolError('a2a', `Agent not found: ${message.to.id}`);
      }

      // Translate to A2A format
      const a2aMessage = this.toProtocolFormat(message);

      // Send via HTTP POST to agent's endpoint
      const response = await this.client.post<A2AResponse>(
        `${agent.endpoint}/message`,
        a2aMessage
      );

      if (response.data.status === 'error') {
        return {
          messageId: message.id,
          status: 'error',
          error: {
            code: response.data.error?.code || 'A2A_ERROR',
            message: response.data.error?.message || 'Unknown error',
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
          code: 'A2A_SEND_ERROR',
          message: error.message,
          details: error,
        },
      };
    }
  }

  async receive(data: any): Promise<UniversalMessage> {
    return this.fromProtocolFormat(data);
  }

  toProtocolFormat(message: UniversalMessage): A2AMessage {
    return {
      message_id: message.id,
      timestamp: message.timestamp.toISOString(),
      sender: {
        agent_id: message.from.id,
        name: message.from.name,
      },
      recipient: {
        agent_id: message.to.id,
      },
      message_type: this.mapMessageType(message.type),
      content: {
        skill: message.action,
        parameters: message.payload,
      },
      metadata: message.metadata,
    };
  }

  fromProtocolFormat(data: any): UniversalMessage {
    const a2aMessage = data as A2AMessage;

    // Convert A2A metadata to universal format
    const metadata = a2aMessage.metadata ? {
      ...a2aMessage.metadata,
      priority: this.normalizePriority(a2aMessage.metadata.priority),
    } : undefined;

    return {
      id: a2aMessage.message_id,
      timestamp: new Date(a2aMessage.timestamp),
      from: {
        id: a2aMessage.sender.agent_id,
        protocol: 'a2a',
        name: a2aMessage.sender.name,
      },
      to: {
        id: a2aMessage.recipient.agent_id,
        protocol: 'a2a',
      },
      type: this.mapToUniversalType(a2aMessage.message_type),
      action: a2aMessage.content.skill,
      payload: a2aMessage.content.parameters,
      metadata,
    };
  }

  async discover(): Promise<AgentInfo[]> {
    if (!this.discoveryEndpoint) {
      // Return locally registered agents
      return Array.from(this.registeredAgents.values()).filter(
        (agent) => agent.status === 'active'
      );
    }

    try {
      // Query discovery service
      const response = await this.client.get(`${this.discoveryEndpoint}/agents`);
      return response.data.agents || [];
    } catch (error) {
      console.error('Failed to discover A2A agents:', error);
      return [];
    }
  }

  async validateAgent(agent: AgentInfo): Promise<boolean> {
    try {
      // Test connection by querying agent's skills
      const response = await this.client.get(`${agent.endpoint}/skills`);

      if (response.status !== 200) {
        return false;
      }

      // Extract skills as capabilities
      const skills = response.data.skills || [];
      agent.capabilities = skills.map((skill: A2ASkill) => ({
        name: skill.name,
        description: skill.description,
        inputSchema: skill.input_schema,
        outputSchema: skill.output_schema,
        cost: skill.cost,
      }));

      // Store agent
      this.registeredAgents.set(agent.id, agent);

      return true;
    } catch (error) {
      console.error(`Failed to validate A2A agent ${agent.id}:`, error);
      return false;
    }
  }

  /**
   * A2A-specific: Register with discovery service
   */
  private async registerWithDiscovery(): Promise<void> {
    if (!this.discoveryEndpoint) return;

    try {
      await this.client.post(`${this.discoveryEndpoint}/register`, {
        agent_id: 'bridge',
        type: 'bridge',
        capabilities: ['protocol-translation', 'routing'],
      });
      console.log('Registered with A2A discovery service');
    } catch (error) {
      console.warn('Failed to register with A2A discovery:', error);
    }
  }

  /**
   * A2A-specific: Unregister from discovery service
   */
  private async unregisterFromDiscovery(): Promise<void> {
    if (!this.discoveryEndpoint) return;

    try {
      await this.client.post(`${this.discoveryEndpoint}/unregister`, {
        agent_id: 'bridge',
      });
      console.log('Unregistered from A2A discovery service');
    } catch (error) {
      console.warn('Failed to unregister from A2A discovery:', error);
    }
  }

  /**
   * Map universal message type to A2A type
   */
  private mapMessageType(type: string): 'task' | 'response' | 'event' | 'query' {
    switch (type) {
      case 'request':
        return 'task';
      case 'response':
        return 'response';
      case 'event':
        return 'event';
      default:
        return 'query';
    }
  }

  /**
   * Map A2A message type to universal type
   */
  private mapToUniversalType(type: string): 'request' | 'response' | 'event' | 'error' | 'heartbeat' {
    switch (type) {
      case 'task':
      case 'query':
        return 'request';
      case 'response':
        return 'response';
      case 'event':
        return 'event';
      default:
        return 'request';
    }
  }

  /**
   * Normalize priority string to valid MessageMetadata priority
   */
  private normalizePriority(priority?: string): 'low' | 'normal' | 'high' | 'critical' | undefined {
    if (!priority) return undefined;

    const normalized = priority.toLowerCase();
    if (normalized === 'low' || normalized === 'normal' || normalized === 'high' || normalized === 'critical') {
      return normalized as 'low' | 'normal' | 'high' | 'critical';
    }

    return 'normal'; // Default fallback
  }
}
