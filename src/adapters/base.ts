/**
 * Base Protocol Adapter
 * All protocol adapters must extend this class
 */

import {
  ProtocolType,
  UniversalMessage,
  MessageResponse,
  AgentInfo,
  ProtocolConfig,
  TranslationContext,
  ProtocolError,
} from '../core/types';

export abstract class BaseAdapter {
  protected name: ProtocolType;
  protected config: ProtocolConfig;
  protected connected: boolean = false;

  constructor(name: ProtocolType, config: ProtocolConfig) {
    this.name = name;
    this.config = config;
  }

  /**
   * Initialize the adapter
   */
  abstract initialize(): Promise<void>;

  /**
   * Connect to the protocol
   */
  abstract connect(): Promise<void>;

  /**
   * Disconnect from the protocol
   */
  abstract disconnect(): Promise<void>;

  /**
   * Send a message via this protocol
   * @param message Universal message format
   * @returns Response from the target agent
   */
  abstract send(message: UniversalMessage): Promise<MessageResponse>;

  /**
   * Receive a message from this protocol
   * @param data Protocol-specific data
   * @returns Universal message format
   */
  abstract receive(data: any): Promise<UniversalMessage>;

  /**
   * Translate from universal format to protocol-specific format
   * @param message Universal message
   * @returns Protocol-specific message
   */
  abstract toProtocolFormat(message: UniversalMessage): any;

  /**
   * Translate from protocol-specific format to universal format
   * @param data Protocol-specific data
   * @returns Universal message
   */
  abstract fromProtocolFormat(data: any): UniversalMessage;

  /**
   * Discover agents in this protocol
   */
  abstract discover(): Promise<AgentInfo[]>;

  /**
   * Validate agent registration
   * @param agent Agent info to validate
   */
  abstract validateAgent(agent: AgentInfo): Promise<boolean>;

  /**
   * Get protocol name
   */
  getName(): ProtocolType {
    return this.name;
  }

  /**
   * Check if adapter is connected
   */
  isConnected(): boolean {
    return this.connected;
  }

  /**
   * Check if adapter is enabled
   */
  isEnabled(): boolean {
    return this.config.enabled;
  }

  /**
   * Get protocol version
   */
  getVersion(): string | undefined {
    return this.config.version;
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<boolean> {
    return this.connected && this.config.enabled;
  }

  /**
   * Validate message format
   */
  protected validateMessage(message: UniversalMessage): void {
    if (!message.id) {
      throw new ProtocolError(this.name, 'Message ID is required');
    }
    if (!message.from || !message.from.id) {
      throw new ProtocolError(this.name, 'Message sender is required');
    }
    if (!message.to || !message.to.id) {
      throw new ProtocolError(this.name, 'Message recipient is required');
    }
    if (!message.action) {
      throw new ProtocolError(this.name, 'Message action is required');
    }
  }

  /**
   * Handle errors
   */
  protected handleError(error: any, context?: string): never {
    const message = context ? `${context}: ${error.message}` : error.message;
    throw new ProtocolError(this.name, message, error);
  }
}
